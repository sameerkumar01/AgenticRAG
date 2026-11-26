(function () {
  const { SpringGroup, project, rubberband, prefersReducedMotion } = window.FluidSpring;
  const STORAGE_KEY = "agenticrag_lang_rotation_v1";
  const packs = window.LANGUAGE_PACKS || [];
  const botUsername = window.BOT_USERNAME || "agenticragdb_bot";

  const pageShell = document.getElementById("page-shell");
  const topbar = document.getElementById("topbar");
  const langTrack = document.getElementById("lang-track");
  const langIndicator = document.getElementById("lang-indicator");
  const queryCard = document.getElementById("query-card");
  const queryCounter = document.getElementById("query-counter");
  const hubTag = document.getElementById("hub-tag");
  const queryTextEl = document.getElementById("query-text");
  const queryMeaningEl = document.getElementById("query-meaning");
  const deckDots = document.getElementById("deck-dots");
  const tryNowBtn = document.getElementById("try-now-btn");
  const rotateBtn = document.getElementById("rotate-btn");
  const copyBtn = document.getElementById("copy-btn");
  const statusToast = document.getElementById("status-toast");

  // Inspector Sheet elements
  const sheetBackdrop = document.getElementById("sheet-backdrop");
  const sheetPanel = document.getElementById("sheet-panel");
  const sheetGrab = document.getElementById("sheet-grab");
  const sheetTitle = document.getElementById("sheet-title");
  const sheetBody = document.getElementById("sheet-body");
  const sheetClose = document.getElementById("sheet-close");
  const inspectDataBtn = document.getElementById("inspect-data-btn");

  let rotationState = {};
  try {
    rotationState = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    rotationState = {};
  }

  let activeCode = packs[0]?.code || "en";
  let toastTimer = null;

  function hapticSnap() {
    if (navigator.vibrate) {
      navigator.vibrate(8);
    }
  }

  function showToast(msg) {
    statusToast.textContent = msg;
    statusToast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      statusToast.classList.remove("visible");
    }, 1700);
  }

  function saveRotation() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rotationState));
    } catch {
      // Ignore storage errors
    }
  }

  function getPack(code) {
    return packs.find((p) => p.code === code) || packs[0];
  }

  function getIndex(code) {
    const pack = getPack(code);
    const current = Number(rotationState[code] ?? 0);
    if (!Number.isFinite(current) || current < 0) return 0;
    return current % pack.queries.length;
  }

  function setIndex(code, nextIdx) {
    const pack = getPack(code);
    const len = pack.queries.length;
    rotationState[code] = ((nextIdx % len) + len) % len;
    saveRotation();
  }

  function buildTelegramUrl(code, idx) {
    return `https://t.me/${botUsername}?start=q_${code}_${idx}`;
  }

  // ── 1. Scroll-edge translucent navbar (§12) ─────────────────────────────────
  function updateScrollChrome() {
    topbar.classList.toggle("scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", updateScrollChrome, { passive: true });
  updateScrollChrome();

  // ── 2. Instant pointer-down spring feedback on buttons/cards (§1, §10) ──────
  function bindTactilePress(el, pressedScale = 0.965) {
    const pressSpring = new SpringGroup(
      { scale: 1 },
      (v) => {
        el.style.transform = `scale(${v.scale.toFixed(4)})`;
      },
      { dampingRatio: 1.0, response: 0.24 }
    );

    let downPos = null;
    let isPressed = false;

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      downPos = { x: e.clientX, y: e.clientY };
      isPressed = true;
      pressSpring.to({ scale: pressedScale }, { dampingRatio: 1.0, response: 0.16 });
    });

    el.addEventListener("pointermove", (e) => {
      if (!isPressed || !downPos) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 14) {
        isPressed = false;
        pressSpring.to({ scale: 1 }, { dampingRatio: 0.9, response: 0.26 });
      }
    });

    const release = () => {
      if (!isPressed) return;
      isPressed = false;
      pressSpring.to({ scale: 1 }, { dampingRatio: 0.85, response: 0.28 });
    };

    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("pointerleave", release);
  }

  document.querySelectorAll(".fluid-btn, .node-card").forEach((el) => bindTactilePress(el));

  // ── 3. Independent X/Y Spring Sliding Language Indicator (§3, §4) ──────────
  const indicatorSpring = new SpringGroup(
    { x: 0, y: 0, w: 80, h: 44 },
    (v) => {
      langIndicator.style.transform = `translate3d(${v.x}px, ${v.y}px, 0)`;
      langIndicator.style.width = `${v.w}px`;
      langIndicator.style.height = `${v.h}px`;
    },
    { dampingRatio: 1.0, response: 0.32 }
  );

  let indicatorInitialized = false;

  function moveIndicatorToActive(immediate = false) {
    const activeBtn = langTrack.querySelector(`.lang-btn[data-code="${activeCode}"]`);
    if (!activeBtn) return;
    const target = {
      x: activeBtn.offsetLeft,
      y: activeBtn.offsetTop,
      w: activeBtn.offsetWidth,
      h: activeBtn.offsetHeight,
    };
    if (immediate || !indicatorInitialized) {
      indicatorSpring.setImmediate(target);
      indicatorInitialized = true;
    } else {
      // Critically damped (1.0) for crisp segmented indicator selection
      indicatorSpring.to(target, { dampingRatio: 1.0, response: 0.32 });
    }
    if (langTrack.scrollWidth > langTrack.clientWidth) {
      const scrollTarget =
        activeBtn.offsetLeft - (langTrack.clientWidth - activeBtn.offsetWidth) / 2;
      langTrack.scrollTo({
        left: Math.max(0, scrollTarget),
        behavior: immediate || prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  }

  window.addEventListener("resize", () => moveIndicatorToActive(true), { passive: true });

  // ── 4. Draggable & Interruptible Query Card Deck (§2, §3, §5, §6, §9, §11) ─
  const cardSpring = new SpringGroup(
    { x: 0, opacity: 1, scale: 1 },
    (v) => {
      // Subtle speed-based tilt (§11) when moving horizontally
      const tilt = Math.max(-2.5, Math.min(2.5, v.x * 0.015));
      queryCard.style.transform = `translate3d(${v.x}px, 0, 0) scale(${v.scale.toFixed(4)}) rotate(${tilt.toFixed(2)}deg)`;
      queryCard.style.opacity = `${Math.max(0, Math.min(1, v.opacity))}`;
    },
    { dampingRatio: 0.85, response: 0.34 }
  );

  function renderCardContent() {
    const pack = getPack(activeCode);
    const idx = getIndex(pack.code);
    const item = pack.queries[idx];

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.code === pack.code);
    });

    queryCounter.textContent = `${pack.name} · ${idx + 1}/${pack.queries.length}`;
    hubTag.textContent = pack.hub;
    queryTextEl.textContent = item.text;
    queryMeaningEl.textContent = pack.code === "en" ? "" : item.meaning;
    tryNowBtn.href = buildTelegramUrl(pack.code, idx);

    deckDots.innerHTML = "";
    pack.queries.forEach((_, dotIdx) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "deck-dot" + (dotIdx === idx ? " active" : "");
      dot.setAttribute("aria-label", `Select query ${dotIdx + 1}`);
      dot.addEventListener("click", () => {
        const dir = dotIdx >= idx ? 1 : -1;
        setIndex(pack.code, dotIdx);
        animateCardSwap(dir, 0);
      });
      deckDots.appendChild(dot);
    });
  }

  function animateCardSwap(direction /* 1 = next (slides left), -1 = prev */, releaseVx = 0) {
    if (prefersReducedMotion()) {
      renderCardContent();
      cardSpring.setImmediate({ x: 0, opacity: 1, scale: 1 });
      return;
    }

    const exitX = direction > 0 ? -70 : 70;
    const enterX = direction > 0 ? 75 : -75;

    // Brief momentum exit then spring in from opposite side
    cardSpring.to(
      { x: exitX, opacity: 0.15, scale: 0.98 },
      {
        dampingRatio: 1.0,
        response: 0.16,
        velocity: { x: releaseVx },
        onRest: () => {
          renderCardContent();
          cardSpring.setImmediate({ x: enterX, opacity: 0.25, scale: 0.985 });
          // Slight bounce (~0.82) because a flick/swap carried momentum
          cardSpring.to(
            { x: 0, opacity: 1, scale: 1 },
            { dampingRatio: 0.84, response: 0.34, velocity: { x: direction * -160 } }
          );
          hapticSnap();
        },
      }
    );
  }

  // 1:1 Pointer drag tracking with hysteresis & velocity history
  let dragState = null;

  queryCard.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    // Interrupt any active card spring immediately from live presentation value (§3)
    cardSpring.stop();
    const currentX = cardSpring.values.x;
    dragState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: currentX,
      committed: false,
      cancelled: false,
      history: [{ x: e.clientX, t: performance.now() }],
    };
  });

  queryCard.addEventListener("pointermove", (e) => {
    if (!dragState || dragState.pointerId !== e.pointerId || dragState.cancelled) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;

    // Hysteresis (~10px) before locking to horizontal drag (§10)
    if (!dragState.committed) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        dragState.cancelled = true;
        cardSpring.to({ x: 0, opacity: 1, scale: 1 }, { dampingRatio: 1.0, response: 0.3 });
        return;
      }
      if (Math.abs(dx) < 10) return;
      dragState.committed = true;
      queryCard.classList.add("dragging");
      queryCard.setPointerCapture(e.pointerId);
    }

    const now = performance.now();
    dragState.history.push({ x: e.clientX, t: now });
    if (dragState.history.length > 6) dragState.history.shift();

    const width = queryCard.offsetWidth || 400;
    const rawX = dragState.baseX + dx;
    // Gentle rubber-band past 140px (§9)
    const maxFree = 120;
    const x =
      Math.abs(rawX) <= maxFree
        ? rawX
        : Math.sign(rawX) * (maxFree + rubberband(Math.abs(rawX) - maxFree, width * 0.5, 0.55));
    const fade = 1 - Math.min(0.45, Math.abs(x) / 360);

    cardSpring.setImmediate({ x, opacity: fade, scale: 0.992 });
  });

  function finishCardDrag(e) {
    if (!dragState || dragState.pointerId !== e.pointerId) return;
    const wasCommitted = dragState.committed;
    const history = dragState.history;
    dragState = null;
    queryCard.classList.remove("dragging");

    if (!wasCommitted) return;

    // Calculate release velocity (px/s) over recent pointer samples
    let vx = 0;
    if (history.length >= 2) {
      const latest = history[history.length - 1];
      const older = history[0];
      const dtSec = Math.max((latest.t - older.t) / 1000, 0.012);
      vx = (latest.x - older.x) / dtSec;
    }

    // Apple momentum projection (§6) to decide snap vs commit
    const projectedX = cardSpring.values.x + project(vx, 0.997);
    const threshold = 95;

    if (projectedX <= -threshold) {
      setIndex(activeCode, getIndex(activeCode) + 1);
      animateCardSwap(1, vx);
    } else if (projectedX >= threshold) {
      setIndex(activeCode, getIndex(activeCode) - 1);
      animateCardSwap(-1, vx);
    } else {
      // Snap back with velocity handoff (§5)
      cardSpring.to(
        { x: 0, opacity: 1, scale: 1 },
        { dampingRatio: 0.85, response: 0.34, velocity: { x: vx } }
      );
    }
  }

  queryCard.addEventListener("pointerup", finishCardDrag);
  queryCard.addEventListener("pointercancel", finishCardDrag);

  // ── 5. Language buttons + Try Now + Rotate + Copy ──────────────────────────
  function renderLanguageButtons() {
    langTrack.querySelectorAll(".lang-btn").forEach((n) => n.remove());
    packs.forEach((pack) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-btn";
      btn.dataset.code = pack.code;
      btn.innerHTML = `
        <span class="lang-native">${pack.native}</span>
        <span class="lang-meta">${pack.name}</span>
      `;
      bindTactilePress(btn, 0.96);
      btn.addEventListener("click", () => {
        if (activeCode === pack.code) {
          setIndex(pack.code, getIndex(pack.code) + 1);
          animateCardSwap(1, 0);
        } else {
          activeCode = pack.code;
          renderCardContent();
          moveIndicatorToActive(false);
          cardSpring.setImmediate({ x: 24, opacity: 0.4, scale: 0.99 });
          cardSpring.to({ x: 0, opacity: 1, scale: 1 }, { dampingRatio: 1.0, response: 0.32 });
          hapticSnap();
        }
      });
      langTrack.appendChild(btn);
    });
  }

  tryNowBtn.addEventListener("click", () => {
    const pack = getPack(activeCode);
    const idx = getIndex(pack.code);
    tryNowBtn.href = buildTelegramUrl(pack.code, idx);
    hapticSnap();
    showToast("Opening Telegram — tap Start to run query");
    setTimeout(() => {
      setIndex(pack.code, idx + 1);
      animateCardSwap(1, 0);
    }, 260);
  });

  rotateBtn.addEventListener("click", () => {
    setIndex(activeCode, getIndex(activeCode) + 1);
    animateCardSwap(1, -180);
  });

  copyBtn.addEventListener("click", async () => {
    const pack = getPack(activeCode);
    const currentQuery = pack.queries[getIndex(pack.code)].text;
    try {
      await navigator.clipboard.writeText(currentQuery);
      hapticSnap();
      showToast("Query copied to clipboard");
    } catch {
      showToast("Copy failed");
    }
  });

  // ── 6. Anchored Spring Inspector Sheet (§7, §12, §2, §9) ───────────────────
  const NODE_DETAILS = {
    router: {
      title: "01 · Intent Router (LangGraph)",
      body: `
        <p>Every incoming Telegram message enters <code>router_node</code> in <code>src/agent.py</code>.
        Using Gemini structured output (<code>RouteDecision</code>), the router classifies the request into one of two paths:</p>
        <ul class="sheet-list">
          <li><code>vector_search</code> — when the question uses business terms not obvious from raw column names (e.g. <em>loyal customer</em>, <em>high-value order</em>, <em>well-rated</em>, <em>recent orders</em>).</li>
          <li><code>direct_sql</code> — when the question maps directly to columns and tables without extra business definitions.</li>
        </ul>
      `,
    },
    rag: {
      title: "02 · ChromaDB Vector Search",
      body: `
        <p>When routed to <code>rag_node</code>, the question is embedded via <code>models/gemini-embedding-001</code> and queried against the local embedded ChromaDB collection (<code>business_context</code>).</p>
        <ul class="sheet-list">
          <li>Stores <strong>12 atomic facts</strong> (one self-contained statement per vector) so top-3 retrieval injects crisp rules without noisy paragraphs.</li>
          <li>Runs embedded inside the bot process via <code>PersistentClient</code> — zero external vector server overhead.</li>
        </ul>
      `,
    },
    sqlgen: {
      title: "03 · Multilingual SQL Generation",
      body: `
        <p><code>sql_gen_node</code> combines the 7-table PostgreSQL schema, any retrieved RAG facts, and the user's question (whether in English, Hinglish, or Indian regional scripts) using <code>gemini-3.6-flash</code>.</p>
        <ul class="sheet-list">
          <li>Returns a raw PostgreSQL <code>SELECT</code> query (markdown fences stripped cleanly).</li>
          <li>Understands INR currency, table joins, and schema constraints natively across all 10 supported languages.</li>
        </ul>
      `,
    },
    execute: {
      title: "04 · PostgreSQL Execution & 3× Self-Healing",
      body: `
        <p><code>execution_node</code> blocks destructive SQL verbs and executes the query via SQLAlchemy + <code>psycopg2</code> against <code>company_db</code>.</p>
        <ul class="sheet-list">
          <li>If PostgreSQL returns an error (syntax, column, or grouping issue), <code>execution_router</code> routes back to <code>sql_gen_node</code> with the exact error trace and retries up to <strong>3 times</strong>.</li>
        </ul>
      `,
    },
    pdf: {
      title: "05 · 2-Page PDF Delivery on Telegram",
      body: `
        <p><code>pdf_node</code> formats the resulting DataFrame with <code>fpdf2</code> as a landscape A4 report and sends it back via <code>python-telegram-bot</code>:</p>
        <ul class="sheet-list">
          <li><strong>Page 1+:</strong> Query title, question header, and bordered data table.</li>
          <li><strong>Final Page:</strong> Complete <em>Executed SQL Query</em> in monospace Courier for full transparency.</li>
          <li><strong>Unicode-safe:</strong> Non-Latin-1 scripts are safely sanitized so regional-language queries never fail PDF rendering.</li>
        </ul>
      `,
    },
    schema: {
      title: "PostgreSQL Schema & RAG Business Facts",
      body: `
        <p>Live <code>company_db</code> contains <strong>7 relational tables (592 rows)</strong>:</p>
        <div class="sheet-table-grid">
          <div class="sheet-chip">customers<span>20 rows · Bronze–Platinum</span></div>
          <div class="sheet-chip">suppliers<span>5 rows · lead_time_days</span></div>
          <div class="sheet-chip">products<span>16 rows · price, cost_price</span></div>
          <div class="sheet-chip">orders<span>120 rows · status, total_amount</span></div>
          <div class="sheet-chip">order_items<span>230 rows · qty, unit_price</span></div>
          <div class="sheet-chip">payments<span>120 rows · UPI, Card, COD</span></div>
          <div class="sheet-chip">reviews<span>81 rows · rating 1–5</span></div>
        </div>
        <p><strong>Indexed Business Definitions (ChromaDB):</strong></p>
        <ul class="sheet-list">
          <li><strong>Loyal customer:</strong> placed more than 5 orders.</li>
          <li><strong>High-value order:</strong> <code>total_amount &gt; 500</code> INR.</li>
          <li><strong>Well-rated product:</strong> average rating above 4.</li>
          <li><strong>Profit margin:</strong> <code>(price - cost_price) / price * 100</code>.</li>
          <li><strong>Recent orders:</strong> placed within the last 30 days.</li>
        </ul>
      `,
    },
  };

  let sheetOpen = false;
  let sheetHeight = 460;

  const sheetSpring = new SpringGroup(
    { y: 520, scale: 0.92, opacity: 0, bgScale: 1 },
    (v) => {
      sheetPanel.style.transform = `translate3d(-50%, ${v.y}px, 0) scale(${v.scale.toFixed(4)})`;
      sheetPanel.style.opacity = `${Math.max(0, Math.min(1, v.opacity))}`;
      sheetBackdrop.style.opacity = `${Math.max(0, Math.min(1, v.opacity))}`;
      if (!prefersReducedMotion()) {
        pageShell.style.transform = `scale(${v.bgScale.toFixed(4)})`;
      }
    },
    { dampingRatio: 0.86, response: 0.34 }
  );

  function openSheet(key, triggerEl) {
    const info = NODE_DETAILS[key];
    if (!info) return;

    sheetTitle.textContent = info.title;
    sheetBody.innerHTML = info.body;

    // Anchor transform-origin toward the trigger element (§7)
    if (triggerEl) {
      const rect = triggerEl.getBoundingClientRect();
      const ox = ((rect.left + rect.width / 2) / window.innerWidth) * 100;
      sheetPanel.style.transformOrigin = `${ox.toFixed(1)}% 100%`;
    } else {
      sheetPanel.style.transformOrigin = "50% 100%";
    }

    sheetOpen = true;
    sheetPanel.classList.add("open");
    sheetBackdrop.classList.add("open");
    sheetPanel.setAttribute("aria-hidden", "false");
    sheetHeight = sheetPanel.offsetHeight || 460;

    if (sheetSpring.values.opacity < 0.05) {
      sheetSpring.setImmediate({ y: 120, scale: 0.92, opacity: 0, bgScale: 1 });
    }
    sheetSpring.to(
      { y: 0, scale: 1, opacity: 1, bgScale: 0.975 },
      { dampingRatio: 0.85, response: 0.34 }
    );
    hapticSnap();
  }

  function closeSheet(velocityY = 0) {
    if (!sheetOpen) return;
    sheetOpen = false;
    sheetPanel.classList.remove("open");
    sheetBackdrop.classList.remove("open");
    sheetPanel.setAttribute("aria-hidden", "true");
    sheetHeight = sheetPanel.offsetHeight || 460;

    sheetSpring.to(
      { y: sheetHeight + 48, scale: 0.95, opacity: 0, bgScale: 1 },
      {
        dampingRatio: 1.0,
        response: 0.28,
        velocity: { y: velocityY },
        onRest: () => {
          if (!sheetOpen) {
            pageShell.style.transform = "";
          }
        },
      }
    );
  }

  document.querySelectorAll(".node-card").forEach((card) => {
    card.addEventListener("click", () => openSheet(card.dataset.node, card));
  });
  inspectDataBtn.addEventListener("click", () => openSheet("schema", inspectDataBtn));
  sheetClose.addEventListener("click", () => closeSheet(0));
  sheetBackdrop.addEventListener("click", () => closeSheet(0));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sheetOpen) closeSheet(0);
  });

  // 1:1 Drag-to-dismiss on the sheet grabber with rubber-band + momentum projection (§2, §5, §6, §9)
  let sheetDrag = null;

  sheetGrab.addEventListener("pointerdown", (e) => {
    if (!sheetOpen) return;
    sheetSpring.stop();
    sheetGrab.setPointerCapture(e.pointerId);
    sheetHeight = sheetPanel.offsetHeight || 460;
    sheetDrag = {
      pointerId: e.pointerId,
      startY: e.clientY,
      baseY: sheetSpring.values.y,
      history: [{ y: e.clientY, t: performance.now() }],
    };
  });

  sheetGrab.addEventListener("pointermove", (e) => {
    if (!sheetDrag || sheetDrag.pointerId !== e.pointerId) return;
    const dy = e.clientY - sheetDrag.startY;
    const rawY = sheetDrag.baseY + dy;
    // Rubber-band upward past 0 (§9); track 1:1 downward
    const y = rawY < 0 ? -rubberband(-rawY, sheetHeight, 0.45) : rawY;
    const progress = Math.max(0, Math.min(1, y / sheetHeight));

    const now = performance.now();
    sheetDrag.history.push({ y: e.clientY, t: now });
    if (sheetDrag.history.length > 6) sheetDrag.history.shift();

    sheetSpring.setImmediate({
      y,
      scale: 1 - progress * 0.04,
      opacity: 1 - progress * 0.45,
      bgScale: 0.975 + progress * 0.025,
    });
  });

  function finishSheetDrag(e) {
    if (!sheetDrag || sheetDrag.pointerId !== e.pointerId) return;
    const history = sheetDrag.history;
    sheetDrag = null;

    let vy = 0;
    if (history.length >= 2) {
      const latest = history[history.length - 1];
      const older = history[0];
      const dtSec = Math.max((latest.t - older.t) / 1000, 0.012);
      vy = (latest.y - older.y) / dtSec;
    }

    const projectedY = sheetSpring.values.y + project(vy, 0.996);
    if (projectedY > sheetHeight * 0.35) {
      closeSheet(vy);
    } else {
      sheetSpring.to(
        { y: 0, scale: 1, opacity: 1, bgScale: 0.975 },
        { dampingRatio: 0.85, response: 0.32, velocity: { y: vy } }
      );
    }
  }

  sheetGrab.addEventListener("pointerup", finishSheetDrag);
  sheetGrab.addEventListener("pointercancel", finishSheetDrag);

  // Initialize
  renderLanguageButtons();
  renderCardContent();
  requestAnimationFrame(() => moveIndicatorToActive(true));
})();
