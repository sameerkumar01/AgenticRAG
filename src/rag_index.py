import os
from dotenv import load_dotenv
from langchain_google_genai import GoogleGenerativeAIEmbeddings
import chromadb

load_dotenv()

CHROMA_DIR = os.getenv("CHROMA_DIR", "./chroma_store")
COLLECTION_NAME = "business_context"

BUSINESS_CONTEXT = [
    "Customer tiers are Bronze, Silver, Gold, and Platinum. Platinum is the highest tier.",
    "A 'loyal customer' is any customer who has placed more than 5 orders.",
    "A 'high-value order' is any order with a total_amount exceeding 500.",
    "Order statuses are: Pending, Shipped, Delivered, Cancelled, and Returned.",
    "Payment methods available are: Credit Card, Debit Card, UPI, Net Banking, and COD (Cash on Delivery).",
    "Payment statuses are: Paid, Pending, Failed, and Refunded.",
    "Product categories in the database are: Electronics, Audio, Accessories, and Furniture.",
    "Ratings in the reviews table range from 1 to 5. A product with an average rating above 4 is considered 'well-rated'.",
    "All monetary values (price, cost_price, unit_price, total_amount, payment amount) are in INR (Indian Rupees).",
    "Profit margin for a product can be calculated as (price - cost_price) / price * 100.",
    "The supplier lead_time_days column indicates how many days a supplier typically takes to deliver goods.",
    "'Recent orders' refers to orders placed within the last 30 days from today.",
]


def build_index():
    embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")
    client = chromadb.PersistentClient(path=CHROMA_DIR)

    try:
        client.delete_collection(COLLECTION_NAME)
    except Exception:
        pass

    collection = client.create_collection(COLLECTION_NAME)
    vectors = embeddings.embed_documents(BUSINESS_CONTEXT)

    collection.add(
        ids=[f"fact_{i}" for i in range(len(BUSINESS_CONTEXT))],
        documents=BUSINESS_CONTEXT,
        embeddings=vectors,
    )

    print(f"Indexed {len(BUSINESS_CONTEXT)} business-context facts into "
          f"Chroma collection '{COLLECTION_NAME}' at '{CHROMA_DIR}'.")


if __name__ == "__main__":
    build_index()
