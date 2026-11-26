import os
import re
import uuid
from typing import TypedDict, Optional, Literal

import pandas as pd
from dotenv import load_dotenv
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, text
from fpdf import FPDF

from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langgraph.graph import StateGraph, END
import chromadb

load_dotenv()

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("DB_NAME", "company_db")
DB_USER = os.getenv("DB_USER", "botuser")
DB_PASSWORD = os.getenv("DB_PASSWORD", "change_this_password")
CHROMA_DIR = os.getenv("CHROMA_DIR", "./chroma_store")
MAX_SQL_RETRIES = 3

DATABASE_URL = f"postgresql+psycopg2://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
engine = create_engine(DATABASE_URL)

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")
llm = ChatGoogleGenerativeAI(model=GEMINI_MODEL, temperature=0, max_retries=2)
embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")

chroma_client = chromadb.PersistentClient(path=CHROMA_DIR)

SCHEMA_DESCRIPTION = """
Table: customers
  - customer_id (INTEGER, PRIMARY KEY, auto-increment)
  - name (VARCHAR, NOT NULL)
  - email (VARCHAR, NOT NULL)
  - city (VARCHAR, NOT NULL)
  - state (VARCHAR, NOT NULL)
  - tier (VARCHAR, NOT NULL -- one of: Bronze, Silver, Gold, Platinum)
  - signup_date (DATE, NOT NULL)

Table: suppliers
  - supplier_id (INTEGER, PRIMARY KEY, auto-increment)
  - supplier_name (VARCHAR, NOT NULL)
  - city (VARCHAR, NOT NULL)
  - contact_email (VARCHAR, NOT NULL)
  - lead_time_days (INTEGER, NOT NULL -- days for supplier to deliver)

Table: products
  - product_id (INTEGER, PRIMARY KEY, auto-increment)
  - product_name (VARCHAR, NOT NULL)
  - category (VARCHAR, NOT NULL -- one of: Electronics, Audio, Accessories, Furniture)
  - supplier_id (INTEGER, NOT NULL, FOREIGN KEY -> suppliers.supplier_id)
  - price (NUMERIC, NOT NULL -- selling price in INR)
  - cost_price (NUMERIC, NOT NULL -- cost price in INR)
  - stock_qty (INTEGER, NOT NULL)

Table: orders
  - order_id (INTEGER, PRIMARY KEY, auto-increment)
  - customer_id (INTEGER, NOT NULL, FOREIGN KEY -> customers.customer_id)
  - order_date (DATE, NOT NULL)
  - status (VARCHAR, NOT NULL -- one of: Pending, Shipped, Delivered, Cancelled, Returned)
  - total_amount (NUMERIC, NOT NULL, default 0.00 -- in INR)

Table: order_items
  - order_item_id (INTEGER, PRIMARY KEY, auto-increment)
  - order_id (INTEGER, NOT NULL, FOREIGN KEY -> orders.order_id)
  - product_id (INTEGER, NOT NULL, FOREIGN KEY -> products.product_id)
  - quantity (INTEGER, NOT NULL)
  - unit_price (NUMERIC, NOT NULL -- price per unit at time of order, in INR)

Table: payments
  - payment_id (INTEGER, PRIMARY KEY, auto-increment)
  - order_id (INTEGER, NOT NULL, FOREIGN KEY -> orders.order_id)
  - payment_method (VARCHAR, NOT NULL -- one of: Credit Card, Debit Card, UPI, Net Banking, COD)
  - payment_status (VARCHAR, NOT NULL -- one of: Paid, Pending, Failed, Refunded)
  - amount (NUMERIC, NOT NULL -- in INR)
  - paid_at (TIMESTAMP, NOT NULL)

Table: reviews
  - review_id (INTEGER, PRIMARY KEY, auto-increment)
  - customer_id (INTEGER, NOT NULL, FOREIGN KEY -> customers.customer_id)
  - product_id (INTEGER, NOT NULL, FOREIGN KEY -> products.product_id)
  - rating (INTEGER, NOT NULL -- 1 to 5)
  - comment (TEXT, nullable)
  - review_date (DATE, NOT NULL)
"""


class AgentState(TypedDict):
    question: str
    rag_context: str
    sql_query: str
    sql_error: Optional[str]
    df_result: Optional[pd.DataFrame]
    pdf_path: Optional[str]
    retry_count: int


class RouteDecision(BaseModel):
    route: Literal["vector_search", "direct_sql"] = Field(
        description=(
            "'vector_search' if the question needs business context/definitions "
            "not obvious from raw column names (e.g. 'high performer', 'who leads IT'). "
            "'direct_sql' if the question can be answered purely from the schema "
            "(e.g. simple counts, filters on explicit columns)."
        )
    )


def router_node(state: AgentState) -> dict:
    structured_llm = llm.with_structured_output(RouteDecision)
    prompt = (
        "You are a routing agent for a text-to-SQL system.\n"
        "The user question may be in English, Hinglish, or an Indian regional language; "
        "interpret its intent against the English schema.\n"
        f"Database schema:\n{SCHEMA_DESCRIPTION}\n"
        f"User question: {state['question']}\n"
        "Decide whether this question requires extra business context "
        "(vector_search) or can be answered directly from the schema (direct_sql)."
    )
    decision: RouteDecision = structured_llm.invoke(prompt)
    return {"_route": decision.route}


def rag_node(state: AgentState) -> dict:
    collection = chroma_client.get_collection("business_context")
    query_vector = embeddings.embed_query(state["question"])
    results = collection.query(query_embeddings=[query_vector], n_results=3)
    docs = results.get("documents", [[]])[0]
    context = "\n".join(f"- {d}" for d in docs)
    return {"rag_context": context}


def _extract_text(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict) and "text" in block:
                parts.append(block["text"])
        return "".join(parts)
    return str(content)


def sql_gen_node(state: AgentState) -> dict:
    error_note = ""
    if state.get("sql_error"):
        error_note = (
            f"\nThe previous SQL attempt failed with this error:\n{state['sql_error']}\n"
            f"Previous query was:\n{state.get('sql_query', '')}\n"
            "Fix the query so it runs correctly against the schema below."
        )

    prompt = (
        "You are an expert PostgreSQL query writer.\n"
        "The user question may be in English, Hinglish, or an Indian regional language; "
        "understand its intent and write valid PostgreSQL SQL against the schema below.\n"
        f"Schema:\n{SCHEMA_DESCRIPTION}\n"
        f"Business context (may be empty):\n{state.get('rag_context', '')}\n"
        f"User question: {state['question']}\n"
        f"{error_note}\n"
        "Return ONLY the raw SQL query. No markdown fences, no explanation, "
        "no trailing semicolon commentary. Just the SQL statement."
    )
    response = llm.invoke(prompt)
    raw_sql = _extract_text(response.content).strip()

    raw_sql = re.sub(r"^```(sql)?", "", raw_sql, flags=re.IGNORECASE).strip()
    raw_sql = re.sub(r"```$", "", raw_sql).strip()

    return {
        "sql_query": raw_sql,
        "sql_error": None,
        "retry_count": state.get("retry_count", 0) + 1,
    }


def execution_node(state: AgentState) -> dict:
    query = state["sql_query"]

    forbidden = ("drop ", "delete ", "truncate ", "alter ", "update ", "insert ")
    if query.strip().lower().startswith(forbidden):
        return {"sql_error": "Refused: only read (SELECT) queries are permitted."}

    try:
        with engine.connect() as conn:
            df = pd.read_sql_query(text(query), conn)
        return {"df_result": df, "sql_error": None}
    except Exception as e:
        return {"sql_error": str(e), "df_result": None}


def execution_router(state: AgentState) -> str:
    if state.get("sql_error") and state.get("retry_count", 0) < MAX_SQL_RETRIES:
        return "retry"
    return "continue"


def _pdf_safe(value: object, limit: Optional[int] = None) -> str:
    text_val = str(value)
    if limit is not None:
        text_val = text_val[:limit]
    return text_val.encode("latin-1", "replace").decode("latin-1")


def pdf_node(state: AgentState) -> dict:
    df = state.get("df_result")
    if df is None or df.empty:
        df = pd.DataFrame({"message": ["No results found for this query."]})

    pdf = FPDF(orientation="L", unit="mm", format="A4")
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 14)
    pdf.cell(0, 10, "Query Report", ln=True)
    pdf.set_font("Helvetica", "", 9)
    pdf.multi_cell(0, 6, _pdf_safe(f"Question: {state['question']}"))
    pdf.ln(2)

    col_width = max(20, (pdf.w - 20) / max(len(df.columns), 1))
    row_height = 7

    pdf.set_font("Helvetica", "B", 9)
    for col in df.columns:
        pdf.cell(col_width, row_height, _pdf_safe(col, 25), border=1)
    pdf.ln(row_height)

    pdf.set_font("Helvetica", "", 8)
    for _, row in df.iterrows():
        for val in row:
            pdf.cell(col_width, row_height, _pdf_safe(val, 25), border=1)
        pdf.ln(row_height)

    sql_query = (state.get("sql_query") or "No SQL query executed.").strip()

    pdf.add_page()
    pdf.set_font("Helvetica", "B", 14)
    pdf.cell(0, 10, "Executed SQL Query", ln=True)
    pdf.ln(2)
    pdf.set_font("Courier", "", 10)
    pdf.multi_cell(0, 6, _pdf_safe(sql_query), border=1)

    out_path = f"/tmp/report_{uuid.uuid4().hex[:8]}.pdf"
    pdf.output(out_path)
    return {"pdf_path": out_path}


def build_graph():
    graph = StateGraph(AgentState)

    graph.add_node("router", router_node)
    graph.add_node("rag_search", rag_node)
    graph.add_node("sql_gen", sql_gen_node)
    graph.add_node("execute", execution_node)
    graph.add_node("make_pdf", pdf_node)

    graph.set_entry_point("router")

    graph.add_conditional_edges(
        "router",
        lambda s: s.get("_route", "direct_sql"),
        {"vector_search": "rag_search", "direct_sql": "sql_gen"},
    )
    graph.add_edge("rag_search", "sql_gen")
    graph.add_edge("sql_gen", "execute")

    graph.add_conditional_edges(
        "execute",
        execution_router,
        {"retry": "sql_gen", "continue": "make_pdf"},
    )
    graph.add_edge("make_pdf", END)

    return graph.compile()


app_graph = build_graph()


if __name__ == "__main__":
    import sys
    question = " ".join(sys.argv[1:]) or "Who are the high performers in IT?"
    result = app_graph.invoke({"question": question, "retry_count": 0})
    print("SQL used:", result.get("sql_query"))
    print("PDF at:", result.get("pdf_path"))
