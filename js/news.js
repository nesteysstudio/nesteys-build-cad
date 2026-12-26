/* ==========================================================================
   Nesteys Build — Лента «Новости и обновления» из Supabase (js/news.js) v1.0
   Автоматически монтируется на главной странице (index.html) после секции
   «Направления» (#directions) или в контейнер #nbNewsMount.
   Поддерживает категории, закреплённые посты, окно чтения и ссылки ?news=ID.
   ========================================================================== */

(function () {
  "use strict";

  if (window.__nbNewsLoaded) return;
  window.__nbNewsLoaded = true;

  const auth = () => window.NesteysAuth || null;
  const state = {
    posts: [],
    category: "all",
    limit: 6,
    isAdmin: false,
    loaded: false
  };

  let sectionEl = null;
  let modalEl = null;

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function safeUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^(https?:\/\/|\/|#|img\/|[a-z0-9._-]+\.html)/i.test(raw)) return raw;
    return "";
  }

  function formatInline(text) {
    let s = escapeHtml(text);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      const clean = safeUrl(href.replace(/&amp;/g, "&"));
      if (!clean) return label;
      const ext = /^https?:\/\//i.test(clean) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${escapeHtml(clean)}" class="text-link"${ext}>${label}</a>`;
    });
    return s;
  }

  function formatNewsBody(raw) {
    const lines = String(raw || "").replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let inList = false;
    let para = [];

    function flushPara() {
      if (para.length) {
        out.push(`<p>${para.join("<br />")}</p>`);
        para = [];
      }
    }
    function closeList() {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
    }

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        flushPara();
        closeList();
        continue;
      }
      if (/^[-*•]\s+/.test(trimmed)) {
        flushPara();
        if (!inList) {
          out.push("<ul>");
          inList = true;
        }
        out.push(`<li>${formatInline(trimmed.replace(/^[-*•]\s+/, ""))}</li>`);
      } else {
        closeList();
        para.push(formatInline(trimmed));
      }
    }
    flushPara();
    closeList();
    return out.join("");
  }

  function formatDateRu(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  }

  function injectStyles() {
    if (document.getElementById("nbNewsStyles")) return;
    const st = document.createElement("style");
    st.id = "nbNewsStyles";
    st.textContent = `
      .nb-news-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 16px;
        margin-bottom: 22px;
      }
      .nb-news-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .nb-news-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 18px;
      }
      .nb-news-card {
        border-radius: var(--radius-lg, 16px);
        border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
        background: var(--bg-panel, #14161c);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        cursor: pointer;
        transition: border-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
      }
      .nb-news-card:hover {
        border-color: rgba(229, 25, 43, 0.55);
        transform: translateY(-3px);
        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.35);
      }
      .nb-news-card.is-pinned {
        border-color: rgba(56, 189, 248, 0.36);
      }
      .nb-news-card__media {
        position: relative;
        height: 164px;
        background: linear-gradient(135deg, rgba(229, 25, 43, 0.18), rgba(18, 22, 34, 0.95));
        overflow: hidden;
      }
      .nb-news-card__media img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.35s ease;
      }
      .nb-news-card:hover .nb-news-card__media img {
        transform: scale(1.04);
      }
      .nb-news-card__body {
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        flex: 1;
      }
      .nb-news-card__meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        font-family: var(--font-mono, monospace);
        font-size: 10.5px;
      }
      .nb-news-badge {
        padding: 3px 8px;
        border-radius: 6px;
        background: rgba(229, 25, 43, 0.16);
        border: 1px solid rgba(229, 25, 43, 0.35);
        color: #fda4af;
        font-weight: 700;
        text-transform: uppercase;
      }
      .nb-news-badge--pin {
        background: rgba(56, 189, 248, 0.14);
        border-color: rgba(56, 189, 248, 0.42);
        color: #7dd3fc;
      }
      .nb-news-date {
        color: var(--text-muted, #8a92a3);
        margin-left: auto;
      }
      .nb-news-card__title {
        margin: 0;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 16px;
        font-weight: 800;
        line-height: 1.3;
        color: var(--text-main, #ffffff);
      }
      .nb-news-card__desc {
        margin: 0;
        font-size: 13.5px;
        color: var(--text-muted, #8a92a3);
        line-height: 1.55;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .nb-news-card__foot {
        margin-top: auto;
        padding-top: 10px;
        border-top: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 11.5px;
        font-weight: 800;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--text-main, #ffffff);
      }
      .nb-news-more {
        margin-top: 22px;
        display: flex;
        justify-content: center;
      }
      .nb-news-empty-admin {
        padding: 22px;
        border-radius: var(--radius-lg, 16px);
        border: 1px dashed rgba(56, 189, 248, 0.35);
        background: rgba(20, 22, 28, 0.72);
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
      }

      /* Модальное окно чтения полной новости */
      .nb-news-modal {
        position: fixed;
        inset: 0;
        z-index: 120;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      .nb-news-modal[hidden] { display: none !important; }
      .nb-news-modal__backdrop {
        position: absolute;
        inset: 0;
        background: rgba(6, 7, 11, 0.78);
        backdrop-filter: blur(8px);
      }
      .nb-news-modal__dialog {
        position: relative;
        z-index: 1;
        width: 100%;
        max-width: 720px;
        max-height: 88vh;
        overflow-y: auto;
        border-radius: var(--radius-lg, 16px);
        border: 1px solid var(--border-strong, rgba(255, 255, 255, 0.16));
        background: var(--bg-panel, #14161c);
        box-shadow: 0 28px 80px rgba(0, 0, 0, 0.65);
      }
      .nb-news-modal__close {
        position: absolute;
        top: 14px;
        right: 14px;
        z-index: 3;
        width: 34px;
        height: 34px;
        border-radius: 9px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(11, 12, 16, 0.78);
        color: #ffffff;
        font-size: 20px;
        line-height: 1;
        cursor: pointer;
      }
      .nb-news-modal__close:hover { border-color: var(--accent-red, #e5192b); }
      .nb-news-modal__cover {
        width: 100%;
        max-height: 300px;
        object-fit: cover;
        display: block;
      }
      .nb-news-modal__body {
        padding: 26px 28px 28px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .nb-news-modal__title {
        margin: 0;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: clamp(20px, 2.8vw, 28px);
        font-weight: 900;
        line-height: 1.2;
      }
      .nb-news-modal__content {
        font-size: 14.5px;
        line-height: 1.7;
        color: rgba(235, 240, 248, 0.9);
      }
      .nb-news-modal__content p { margin: 0 0 12px; }
      .nb-news-modal__content ul { margin: 0 0 14px; padding-left: 20px; }
      .nb-news-modal__content li { margin-bottom: 6px; }
      .nb-news-modal__content code {
        padding: 2px 6px;
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.08);
        font-family: var(--font-mono, monospace);
        font-size: 12.5px;
      }
      .nb-news-modal__foot {
        padding-top: 12px;
        border-top: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }

      @media (max-width: 960px) {
        .nb-news-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 640px) {
        .nb-news-grid { grid-template-columns: 1fr; }
        .nb-news-modal__body { padding: 20px; }
      }
    `;
    document.head.appendChild(st);
  }

  function ensureMount() {
    if (sectionEl) return sectionEl;
    const explicit = document.getElementById("nbNewsMount");
    if (explicit) {
      sectionEl = explicit;
      return sectionEl;
    }
    const directions = document.getElementById("directions");
    if (!directions || !directions.parentNode) return null;
    sectionEl = document.createElement("section");
    sectionEl.id = "news";
    sectionEl.className = "section";
    directions.parentNode.insertBefore(sectionEl, directions.nextSibling);
    return sectionEl;
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "nbNewsModal";
    modalEl.className = "nb-news-modal";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.innerHTML = `
      <div class="nb-news-modal__backdrop" data-news-close></div>
      <div class="nb-news-modal__dialog" id="nbNewsModalDialog"></div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-news-close]")) closeModal();
      const copyBtn = e.target.closest("[data-news-copy]");
      if (copyBtn) {
        const id = copyBtn.dataset.newsCopy;
        const url = `${window.location.origin}${window.location.pathname}?news=${encodeURIComponent(id)}`;
        navigator.clipboard?.writeText(url).then(() => {
          copyBtn.textContent = "✓ Ссылка скопирована";
          setTimeout(() => { copyBtn.textContent = "Скопировать ссылку"; }, 2200);
        }).catch(() => {});
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalEl && !modalEl.hidden) closeModal();
    });
    return modalEl;
  }

  function openPost(post) {
    if (!post) return;
    const modal = ensureModal();
    const dialog = modal.querySelector("#nbNewsModalDialog");
    const cover = safeUrl(post.cover_url);
    const actionUrl = safeUrl(post.action_url);
    const actionLabel = (post.action_label || "").trim();
    const ext = /^https?:\/\//i.test(actionUrl) ? ' target="_blank" rel="noopener noreferrer"' : "";
    const bodyText = (post.content || "").trim() || (post.summary || "").trim();

    dialog.innerHTML = `
      <button type="button" class="nb-news-modal__close" data-news-close aria-label="Закрыть">×</button>
      ${cover ? `<img src="${escapeHtml(cover)}" alt="${escapeHtml(post.title)}" class="nb-news-modal__cover" onerror="this.style.display='none'" />` : ""}
      <div class="nb-news-modal__body">
        <div class="nb-news-card__meta">
          <span class="nb-news-badge">${escapeHtml(post.category)}</span>
          ${post.is_pinned ? `<span class="nb-news-badge nb-news-badge--pin">★ Закреплено</span>` : ""}
          <span class="nb-news-date">${escapeHtml(formatDateRu(post.published_at))}</span>
        </div>
        <h2 class="nb-news-modal__title">${escapeHtml(post.title)}</h2>
        <div class="nb-news-modal__content">${formatNewsBody(bodyText)}</div>
        <div class="nb-news-modal__foot">
          ${(actionLabel && actionUrl) ? `<a href="${escapeHtml(actionUrl)}" class="btn btn--small btn--primary"${ext}>${escapeHtml(actionLabel)}</a>` : ""}
          <button type="button" class="btn btn--small btn--ghost" data-news-copy="${escapeHtml(post.id)}">Скопировать ссылку</button>
          <button type="button" class="btn btn--small" data-news-close style="margin-left:auto;">Закрыть</button>
        </div>
      </div>
    `;

    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    document.body.style.overflow = "";
  }

  function render() {
    const mount = ensureMount();
    if (!mount) return;

    if (!state.posts.length) {
      if (state.isAdmin) {
        mount.hidden = false;
        mount.innerHTML = `
          <div class="container">
            <div class="nb-news-empty-admin">
              <div>
                <span class="mono-label">// ВИДИТ ТОЛЬКО АДМИНИСТРАТОР</span>
                <p style="margin:6px 0 0;font-size:14px;color:var(--text-muted);">
                  Лента «Новости и обновления» готова! Опубликуй первую запись в админ-панели — и этот блок сразу увидят все гости сайта.
                </p>
              </div>
              <a href="admin.html" class="btn btn--small btn--primary">Открыть админ-панель →</a>
            </div>
          </div>
        `;
      } else {
        mount.hidden = true;
        mount.innerHTML = "";
      }
      return;
    }

    mount.hidden = false;
    const cats = [...new Set(state.posts.map((p) => p.category).filter(Boolean))];
    const filtered = state.category === "all"
      ? state.posts
      : state.posts.filter((p) => p.category === state.category);
    const visible = filtered.slice(0, state.limit);

    const pillsHtml = cats.length > 1
      ? [
          `<button type="button" class="filter-pill ${state.category === "all" ? "is-active" : ""}" data-news-cat="all">Все (${state.posts.length})</button>`,
          ...cats.map((c) => `<button type="button" class="filter-pill ${state.category === c ? "is-active" : ""}" data-news-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
        ].join("")
      : "";

    const cardsHtml = visible.map((post) => {
      const cover = safeUrl(post.cover_url);
      const previewText = (post.summary || "").trim() || String(post.content || "").replace(/[#*`_\[\]]/g, "").slice(0, 160);
      return `
        <article class="nb-news-card ${post.is_pinned ? "is-pinned" : ""}" data-news-open="${escapeHtml(post.id)}" role="button" tabindex="0">
          ${cover ? `<div class="nb-news-card__media"><img src="${escapeHtml(cover)}" alt="${escapeHtml(post.title)}" loading="lazy" onerror="this.parentNode.style.display='none'" /></div>` : ""}
          <div class="nb-news-card__body">
            <div class="nb-news-card__meta">
              <span class="nb-news-badge">${escapeHtml(post.category)}</span>
              ${post.is_pinned ? `<span class="nb-news-badge nb-news-badge--pin">★ Закреплено</span>` : ""}
              <span class="nb-news-date">${escapeHtml(formatDateRu(post.published_at))}</span>
            </div>
            <h3 class="nb-news-card__title">${escapeHtml(post.title)}</h3>
            ${previewText ? `<p class="nb-news-card__desc">${escapeHtml(previewText)}</p>` : ""}
            <div class="nb-news-card__foot">
              <span>Читать полностью</span>
              <span class="text-accent">→</span>
            </div>
          </div>
        </article>
      `;
    }).join("");

    mount.innerHTML = `
      <div class="container">
        <div class="nb-news-head">
          <div class="section-head section-head--left" style="margin:0;">
            <span class="mono-label">// Лента проекта</span>
            <h2 class="section-title">НОВОСТИ И <span class="text-accent">ОБНОВЛЕНИЯ</span></h2>
            <p class="section-sub">Апдейты сайта, новые инструменты, выпуски канала и прогресс стройки Чертоги.</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            ${pillsHtml ? `<div class="nb-news-pills">${pillsHtml}</div>` : ""}
            ${state.isAdmin ? `<a href="admin.html" class="btn btn--small btn--ghost">+ Добавить</a>` : ""}
          </div>
        </div>

        <div class="nb-news-grid">${cardsHtml}</div>

        ${filtered.length > state.limit ? `
          <div class="nb-news-more">
            <button type="button" class="btn btn--small btn--ghost" id="nbNewsShowMore">Показать ещё (${filtered.length - state.limit})</button>
          </div>
        ` : ""}
      </div>
    `;

    mount.querySelectorAll("[data-news-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.newsCat;
        state.limit = 6;
        render();
      });
    });

    mount.querySelectorAll("[data-news-open]").forEach((card) => {
      const open = () => {
        const post = state.posts.find((p) => p.id === card.dataset.newsOpen);
        openPost(post);
      };
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });

    mount.querySelector("#nbNewsShowMore")?.addEventListener("click", () => {
      state.limit += 6;
      render();
    });
  }

  async function fetchNews() {
    const sb = auth()?.getClient?.();
    if (!sb) return;
    try {
      const { data, error } = await sb
        .from("site_news")
        .select("id, category, title, summary, content, cover_url, action_label, action_url, is_pinned, published_at")
        .eq("is_published", true)
        .order("is_pinned", { ascending: false })
        .order("published_at", { ascending: false })
        .limit(30);

      if (!error && Array.isArray(data)) {
        state.posts = data;
      }

      if (auth()?.getUser?.()) {
        const { data: adm } = await sb.rpc("is_admin");
        state.isAdmin = adm === true;
      } else {
        state.isAdmin = false;
      }
      state.loaded = true;
      render();

      const params = new URLSearchParams(window.location.search);
      const targetId = params.get("news");
      if (targetId) {
        const found = state.posts.find((p) => p.id === targetId);
        if (found) openPost(found);
      }
    } catch (_) {}
  }

  function start() {
    injectStyles();
    const ae = auth();
    if (ae?.subscribe) {
      ae.subscribe((snap) => {
        if (snap.initialized) fetchNews();
      });
      if (ae.isInitialized?.()) fetchNews();
    } else {
      setTimeout(fetchNews, 400);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();