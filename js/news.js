/* ==========================================================================
   Nesteys Build — Новостной модуль (js/news.js) v2.0
   Работает в двух режимах без всплывающих модалок поверх главной:
   1. На главной (index.html): выводит компактную ленту последних новостей;
      каждая карточка ведёт на отдельную страницу news.html?id=...
   2. На странице news.html:
      - news.html?id=<ID> — полноценная страница новости + блок «Другие новости»
        внизу страницы.
      - news.html — полный архив новостей с фильтром по категориям.
   ========================================================================== */

(function () {
  "use strict";

  if (window.__nbNewsLoaded) return;
  window.__nbNewsLoaded = true;

  const auth = () => window.NesteysAuth || null;
  const state = {
    posts: [],
    currentPost: null,
    category: "all",
    homeLimit: 3,
    archiveLimit: 12,
    isAdmin: false,
    loaded: false,
    error: ""
  };

  let homeSectionEl = null;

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
      if (/^###\s+/.test(trimmed)) {
        flushPara();
        closeList();
        out.push(`<h3>${formatInline(trimmed.replace(/^###\s+/, ""))}</h3>`);
      } else if (/^##\s+/.test(trimmed)) {
        flushPara();
        closeList();
        out.push(`<h2>${formatInline(trimmed.replace(/^##\s+/, ""))}</h2>`);
      } else if (/^[-*•]\s+/.test(trimmed)) {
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

  function estimateReadMin(post) {
    const text = `${post.summary || ""} ${post.content || ""}`.trim();
    const words = text ? text.split(/\s+/).length : 0;
    return Math.max(1, Math.round(words / 180));
  }

  function articleHref(id) {
    return `news.html?id=${encodeURIComponent(id)}`;
  }

  function isDedicatedNewsPage() {
    return Boolean(document.getElementById("nbNewsPageMount"));
  }

  function getRequestedPostId() {
    const params = new URLSearchParams(window.location.search);
    return (params.get("id") || params.get("news") || "").trim();
  }

  function injectStyles() {
    if (document.getElementById("nbNewsStyles")) return;
    const st = document.createElement("style");
    st.id = "nbNewsStyles";
    st.textContent = `
      /* Общая сетка и карточки новостей (главная + архив + «Другие новости») */
      .nb-news-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 16px;
        margin-bottom: 22px;
      }
      .nb-news-head__right {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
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
        text-decoration: none;
        color: inherit;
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
        height: 172px;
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
      .nb-news-badge--draft {
        background: rgba(250, 204, 21, 0.12);
        border-color: rgba(250, 204, 21, 0.4);
        color: #fde047;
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
        margin-top: 24px;
        display: flex;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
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

      /* Полноценная страница отдельной новости (news.html?id=...) */
      .nb-news-state-card {
        max-width: 640px;
        margin: 32px auto;
        padding: 36px 28px;
        border-radius: var(--radius-lg, 16px);
        border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
        background: var(--bg-panel, #14161c);
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
      }
      .nb-article-wrap {
        max-width: 880px;
        margin: 0 auto;
      }
      .nb-article-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 20px;
      }
      .nb-breadcrumbs {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        font-family: var(--font-mono, monospace);
        font-size: 11.5px;
        color: var(--text-muted, #8a92a3);
      }
      .nb-breadcrumbs a {
        color: var(--text-muted, #8a92a3);
        text-decoration: none;
        transition: color 0.15s ease;
      }
      .nb-breadcrumbs a:hover { color: #ffffff; }
      .nb-breadcrumbs__sep { opacity: 0.45; }

      .nb-article {
        border-radius: var(--radius-lg, 16px);
        border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
        background: var(--bg-panel, #14161c);
        overflow: hidden;
        box-shadow: 0 22px 60px rgba(0, 0, 0, 0.36);
      }
      .nb-article__cover-wrap {
        width: 100%;
        background: #0c0e14;
        border-bottom: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
        overflow: hidden;
      }
      .nb-article__cover {
        width: 100%;
        max-height: 460px;
        object-fit: cover;
        display: block;
      }
      .nb-article__inner {
        padding: 32px 36px 34px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .nb-article__meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        font-family: var(--font-mono, monospace);
        font-size: 11px;
      }
      .nb-article__readtime {
        color: var(--text-muted, #8a92a3);
        opacity: 0.85;
      }
      .nb-article__title {
        margin: 0;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: clamp(22px, 3.4vw, 34px);
        font-weight: 900;
        line-height: 1.18;
        color: #ffffff;
      }
      .nb-article__lead {
        margin: 0;
        padding-left: 14px;
        border-left: 3px solid var(--accent-red, #e5192b);
        font-size: 16px;
        line-height: 1.6;
        color: rgba(235, 240, 248, 0.86);
      }
      .nb-article__content {
        font-size: 15.5px;
        line-height: 1.75;
        color: rgba(235, 240, 248, 0.92);
      }
      .nb-article__content p { margin: 0 0 14px; }
      .nb-article__content p:last-child { margin-bottom: 0; }
      .nb-article__content h2 {
        margin: 24px 0 10px;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 20px;
        font-weight: 800;
        color: #ffffff;
      }
      .nb-article__content h3 {
        margin: 18px 0 8px;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 17px;
        font-weight: 800;
        color: #ffffff;
      }
      .nb-article__content ul {
        margin: 0 0 16px;
        padding-left: 22px;
      }
      .nb-article__content li {
        margin-bottom: 7px;
      }
      .nb-article__content code {
        padding: 2px 6px;
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.08);
        font-family: var(--font-mono, monospace);
        font-size: 13px;
        color: #e2e8f0;
      }
      .nb-article__foot {
        margin-top: 6px;
        padding-top: 20px;
        border-top: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }

      /* Блок «Другие новости» под статьёй */
      .nb-other-news {
        margin-top: 52px;
        padding-top: 38px;
        border-top: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
      }

      @media (max-width: 960px) {
        .nb-news-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 680px) {
        .nb-news-grid { grid-template-columns: 1fr; }
        .nb-article__inner { padding: 20px 18px 24px; gap: 14px; }
        .nb-article__lead { font-size: 14.5px; }
        .nb-article__content { font-size: 14.5px; line-height: 1.68; }
        .nb-other-news { margin-top: 38px; padding-top: 28px; }
      }
    `;
    document.head.appendChild(st);
  }

  function renderCardHtml(post) {
    const cover = safeUrl(post.cover_url);
    const previewText = (post.summary || "").trim() || String(post.content || "").replace(/[#*`_\[\]]/g, "").slice(0, 160);
    return `
      <a href="${escapeHtml(articleHref(post.id))}" class="nb-news-card ${post.is_pinned ? "is-pinned" : ""}">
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
            <span>Читать новость</span>
            <span class="text-accent">→</span>
          </div>
        </div>
      </a>
    `;
  }

  // ---- РЕЖИМ 1: Лента на главной странице (index.html) ----
  function ensureHomeMount() {
    if (homeSectionEl) return homeSectionEl;
    const explicit = document.getElementById("nbNewsMount");
    if (explicit) {
      homeSectionEl = explicit;
      return homeSectionEl;
    }
    const directions = document.getElementById("directions");
    if (!directions || !directions.parentNode) return null;
    homeSectionEl = document.createElement("section");
    homeSectionEl.id = "news";
    homeSectionEl.className = "section";
    directions.parentNode.insertBefore(homeSectionEl, directions.nextSibling);
    return homeSectionEl;
  }

  function renderHomeFeed() {
    const mount = ensureHomeMount();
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
    const visible = filtered.slice(0, state.homeLimit);

    const pillsHtml = cats.length > 1
      ? [
          `<button type="button" class="filter-pill ${state.category === "all" ? "is-active" : ""}" data-news-cat="all">Все (${state.posts.length})</button>`,
          ...cats.map((c) => `<button type="button" class="filter-pill ${state.category === c ? "is-active" : ""}" data-news-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
        ].join("")
      : "";

    mount.innerHTML = `
      <div class="container">
        <div class="nb-news-head">
          <div class="section-head section-head--left" style="margin:0;">
            <span class="mono-label">// Лента проекта</span>
            <h2 class="section-title">НОВОСТИ И <span class="text-accent">ОБНОВЛЕНИЯ</span></h2>
            <p class="section-sub">Апдейты сайта, новые инструменты, выпуски канала и прогресс стройки Чертоги.</p>
          </div>
          <div class="nb-news-head__right">
            ${pillsHtml ? `<div class="nb-news-pills">${pillsHtml}</div>` : ""}
            <a href="news.html" class="btn btn--small btn--ghost">Все новости →</a>
            ${state.isAdmin ? `<a href="admin.html" class="btn btn--small btn--primary">+ Добавить</a>` : ""}
          </div>
        </div>

        <div class="nb-news-grid">${visible.map(renderCardHtml).join("")}</div>

        ${filtered.length > state.homeLimit ? `
          <div class="nb-news-more">
            <a href="news.html" class="btn btn--small btn--ghost">Смотреть все новости (${filtered.length}) →</a>
          </div>
        ` : ""}
      </div>
    `;

    mount.querySelectorAll("[data-news-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.newsCat;
        renderHomeFeed();
      });
    });
  }

  // ---- РЕЖИМ 2: Полноценная страница новости (news.html?id=...) и архив (news.html) ----
  function renderArticlePage(post) {
    const mount = document.getElementById("nbNewsPageMount");
    if (!mount) return;

    if (!post) {
      document.title = "Новость не найдена — Nesteys Build";
      mount.innerHTML = `
        <div class="container">
          <div class="nb-news-state-card">
            <span class="mono-label">// 404 · НОВОСТЬ НЕ НАЙДЕНА</span>
            <h1 class="nb-article__title" style="margin:0;">Запись не найдена или скрыта</h1>
            <p style="margin:0;color:var(--text-muted);font-size:14px;line-height:1.6;">
              Возможно, ссылка устарела или публикация перенесена в черновики.
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
              <a href="news.html" class="btn btn--small btn--primary">Ко всем новостям</a>
              <a href="index.html" class="btn btn--small btn--ghost">На главную</a>
            </div>
          </div>
        </div>
      `;
      return;
    }

    document.title = `${post.title} — Nesteys Build`;

    const cover = safeUrl(post.cover_url);
    const actionUrl = safeUrl(post.action_url);
    const actionLabel = (post.action_label || "").trim();
    const ext = /^https?:\/\//i.test(actionUrl) ? ' target="_blank" rel="noopener noreferrer"' : "";
    const summaryText = (post.summary || "").trim();
    const contentText = (post.content || "").trim();
    const showLead = Boolean(summaryText && contentText && summaryText !== contentText);
    const bodyHtml = formatNewsBody(contentText || summaryText);
    const readMin = estimateReadMin(post);

    // Подбираем до 3 других опубликованных новостей для блока внизу
    const othersPool = state.posts.filter((p) => p.id !== post.id);
    const otherPosts = othersPool.slice(0, 3);

    mount.innerHTML = `
      <div class="container">
        <div class="nb-article-wrap">
          <div class="nb-article-topbar">
            <nav class="nb-breadcrumbs" aria-label="Навигация">
              <a href="index.html">Главная</a>
              <span class="nb-breadcrumbs__sep">/</span>
              <a href="news.html">Новости</a>
              <span class="nb-breadcrumbs__sep">/</span>
              <span>${escapeHtml(post.category)}</span>
            </nav>
            <a href="news.html" class="btn btn--small btn--ghost">← Все новости</a>
          </div>

          <article class="nb-article">
            ${cover ? `
              <div class="nb-article__cover-wrap">
                <img src="${escapeHtml(cover)}" alt="${escapeHtml(post.title)}" class="nb-article__cover" onerror="this.parentNode.style.display='none'" />
              </div>
            ` : ""}

            <div class="nb-article__inner">
              <div class="nb-article__meta">
                <span class="nb-news-badge">${escapeHtml(post.category)}</span>
                ${post.is_pinned ? `<span class="nb-news-badge nb-news-badge--pin">★ Закреплено</span>` : ""}
                ${post.is_published === false ? `<span class="nb-news-badge nb-news-badge--draft">Черновик</span>` : ""}
                <span class="nb-article__readtime">· ~${readMin} мин чтения</span>
                <span class="nb-news-date">${escapeHtml(formatDateRu(post.published_at))}</span>
              </div>

              <h1 class="nb-article__title">${escapeHtml(post.title)}</h1>

              ${showLead ? `<p class="nb-article__lead">${escapeHtml(summaryText)}</p>` : ""}

              <div class="nb-article__content">${bodyHtml}</div>

              <div class="nb-article__foot">
                ${(actionLabel && actionUrl) ? `<a href="${escapeHtml(actionUrl)}" class="btn btn--small btn--primary"${ext}>${escapeHtml(actionLabel)}</a>` : ""}
                <button type="button" class="btn btn--small btn--ghost" id="nbCopyArticleLink">Скопировать ссылку</button>
                ${state.isAdmin ? `<a href="admin.html" class="btn btn--small btn--ghost">⚙ В админку</a>` : ""}
                <a href="news.html" class="btn btn--small btn--ghost" style="margin-left:auto;">← Все новости</a>
              </div>
            </div>
          </article>
        </div>

        ${otherPosts.length ? `
          <section class="nb-other-news" aria-label="Другие новости">
            <div class="nb-news-head">
              <div class="section-head section-head--left" style="margin:0;">
                <span class="mono-label">// Читайте также</span>
                <h2 class="section-title">ДРУГИЕ <span class="text-accent">НОВОСТИ</span></h2>
              </div>
              <a href="news.html" class="btn btn--small btn--ghost">Все новости (${state.posts.length}) →</a>
            </div>
            <div class="nb-news-grid">${otherPosts.map(renderCardHtml).join("")}</div>
          </section>
        ` : ""}
      </div>
    `;

    mount.querySelector("#nbCopyArticleLink")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const url = `${window.location.origin}${window.location.pathname}?id=${encodeURIComponent(post.id)}`;
      navigator.clipboard?.writeText(url).then(() => {
        btn.textContent = "✓ Ссылка скопирована";
        setTimeout(() => { btn.textContent = "Скопировать ссылку"; }, 2200);
      }).catch(() => {});
    });
  }

  function renderArchivePage() {
    const mount = document.getElementById("nbNewsPageMount");
    if (!mount) return;
    document.title = "Новости и обновления — Nesteys Build";

    if (state.error) {
      mount.innerHTML = `
        <div class="container">
          <div class="nb-news-state-card">
            <span class="mono-label">// ОШИБКА ЗАГРУЗКИ</span>
            <h1 class="nb-article__title" style="margin:0;">Не удалось загрузить новости</h1>
            <p style="margin:0;color:var(--text-muted);font-size:14px;">${escapeHtml(state.error)}</p>
            <a href="index.html" class="btn btn--small btn--ghost">На главную</a>
          </div>
        </div>
      `;
      return;
    }

    if (!state.posts.length) {
      mount.innerHTML = `
        <div class="container">
          <div class="nb-news-state-card">
            <span class="mono-label">// ЛЕНТА ПРОЕКТА</span>
            <h1 class="nb-article__title" style="margin:0;">Новостей пока нет</h1>
            <p style="margin:0;color:var(--text-muted);font-size:14px;">
              Первые публикации об обновлениях сайта, чертежах и стройке Чертоги появятся здесь совсем скоро.
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
              ${state.isAdmin ? `<a href="admin.html" class="btn btn--small btn--primary">+ Добавить первую новость</a>` : ""}
              <a href="index.html" class="btn btn--small btn--ghost">На главную</a>
            </div>
          </div>
        </div>
      `;
      return;
    }

    const cats = [...new Set(state.posts.map((p) => p.category).filter(Boolean))];
    const filtered = state.category === "all"
      ? state.posts
      : state.posts.filter((p) => p.category === state.category);
    const visible = filtered.slice(0, state.archiveLimit);

    const pillsHtml = cats.length > 1
      ? [
          `<button type="button" class="filter-pill ${state.category === "all" ? "is-active" : ""}" data-news-cat="all">Все (${state.posts.length})</button>`,
          ...cats.map((c) => `<button type="button" class="filter-pill ${state.category === c ? "is-active" : ""}" data-news-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
        ].join("")
      : "";

    mount.innerHTML = `
      <div class="container">
        <div class="nb-news-head">
          <div class="section-head section-head--left" style="margin:0;">
            <span class="mono-label">// Архив проекта</span>
            <h1 class="section-title" style="font-size:clamp(26px,3.6vw,40px);">НОВОСТИ И <span class="text-accent">ОБНОВЛЕНИЯ</span></h1>
            <p class="section-sub">Полная история обновлений Nesteys Build, релизы чертежей и анонсы YouTube-канала.</p>
          </div>
          <div class="nb-news-head__right">
            ${pillsHtml ? `<div class="nb-news-pills">${pillsHtml}</div>` : ""}
            ${state.isAdmin ? `<a href="admin.html" class="btn btn--small btn--primary">+ Новая новость</a>` : ""}
          </div>
        </div>

        <div class="nb-news-grid">${visible.map(renderCardHtml).join("")}</div>

        ${filtered.length > state.archiveLimit ? `
          <div class="nb-news-more">
            <button type="button" class="btn btn--small btn--ghost" id="nbArchiveShowMore">Показать ещё (${filtered.length - state.archiveLimit})</button>
          </div>
        ` : ""}
      </div>
    `;

    mount.querySelectorAll("[data-news-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.newsCat;
        state.archiveLimit = 12;
        renderArchivePage();
      });
    });

    mount.querySelector("#nbArchiveShowMore")?.addEventListener("click", () => {
      state.archiveLimit += 12;
      renderArchivePage();
    });
  }

  // ---- Загрузка данных из Supabase ----
  async function fetchAndRender() {
    const sb = auth()?.getClient?.();
    if (!sb) return;

    const dedicated = isDedicatedNewsPage();
    const targetId = getRequestedPostId();

    // Поддержка старых ссылок вида index.html?news=ID — переводим на отдельную страницу
    if (!dedicated && targetId) {
      window.location.replace(articleHref(targetId));
      return;
    }

    try {
      const { data, error } = await sb
        .from("site_news")
        .select("id, category, title, summary, content, cover_url, action_label, action_url, is_pinned, is_published, published_at")
        .eq("is_published", true)
        .order("is_pinned", { ascending: false })
        .order("published_at", { ascending: false })
        .limit(60);

      if (error) {
        state.error = error.message || "Ошибка чтения базы новостей.";
      } else {
        state.error = "";
        state.posts = Array.isArray(data) ? data : [];
      }

      if (auth()?.getUser?.()) {
        const { data: adm } = await sb.rpc("is_admin");
        state.isAdmin = adm === true;
      } else {
        state.isAdmin = false;
      }

      if (dedicated && targetId) {
        let post = state.posts.find((p) => p.id === targetId) || null;
        // Если запись старше последних 60 или это черновик (видит только админ) — дозапрашиваем по ID
        if (!post) {
          const { data: single } = await sb
            .from("site_news")
            .select("id, category, title, summary, content, cover_url, action_label, action_url, is_pinned, is_published, published_at")
            .eq("id", targetId)
            .maybeSingle();
          if (single) post = single;
        }
        state.currentPost = post;
        state.loaded = true;
        renderArticlePage(post);
      } else if (dedicated) {
        state.currentPost = null;
        state.loaded = true;
        renderArchivePage();
      } else {
        state.loaded = true;
        renderHomeFeed();
      }
    } catch (_) {
      state.error = "Не удалось связаться с сервером новостей.";
      if (dedicated) renderArchivePage();
    }
  }

  function start() {
    injectStyles();
    const ae = auth();
    if (ae?.subscribe) {
      ae.subscribe((snap) => {
        if (snap.initialized) fetchAndRender();
      });
      if (ae.isInitialized?.()) fetchAndRender();
    } else {
      setTimeout(fetchAndRender, 400);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();