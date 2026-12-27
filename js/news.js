/* ==========================================================================
   Nesteys Build — Новостной модуль (js/news.js) v2.1
   - Главная (index.html): лента последних новостей с лайками и счётчиком
     комментариев; клик ведёт на отдельную страницу news.html?id=...
   - Статья (news.html?id=...): полноценный пост, лайк на пост, блок
     комментариев с лайками, сортировкой и удалением + «Другие новости».
   - Архив (news.html): все новости с фильтром по категориям.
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
    error: "",
    postLikeCounts: new Map(),
    postLikedByMe: new Set(),
    postCommentCounts: new Map(),
    comments: [],
    commentsLoaded: false,
    commentsError: "",
    commentSort: "new", // "new" | "top"
    commentLikeCounts: new Map(),
    commentLikedByMe: new Set(),
    pendingLikes: new Set()
  };

  let homeSectionEl = null;

  const HEART_SVG = `<svg class="nb-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
  const COMMENT_SVG = `<svg class="nb-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;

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

    const flushPara = () => {
      if (para.length) {
        out.push(`<p>${para.join("<br />")}</p>`);
        para = [];
      }
    };
    const closeList = () => {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) { flushPara(); closeList(); continue; }
      if (/^###\s+/.test(trimmed)) {
        flushPara(); closeList();
        out.push(`<h3>${formatInline(trimmed.replace(/^###\s+/, ""))}</h3>`);
      } else if (/^##\s+/.test(trimmed)) {
        flushPara(); closeList();
        out.push(`<h2>${formatInline(trimmed.replace(/^##\s+/, ""))}</h2>`);
      } else if (/^[-*•]\s+/.test(trimmed)) {
        flushPara();
        if (!inList) { out.push("<ul>"); inList = true; }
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

  function formatCommentBody(raw) {
    return escapeHtml(String(raw || "").trim()).replace(/\r\n|\r|\n/g, "<br />");
  }

  function formatDateRu(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  }

  function formatCommentDateRu(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec >= 0 && diffSec < 60) return "только что";
    if (diffSec >= 60 && diffSec < 3600) return `${Math.floor(diffSec / 60)} мин назад`;
    if (diffSec >= 3600 && diffSec < 86400) return `${Math.floor(diffSec / 3600)} ч назад`;
    return d.toLocaleString("ru-RU", {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
  }

  function estimateReadMin(post) {
    const text = `${post.summary || ""} ${post.content || ""}`.trim();
    const words = text ? text.split(/\s+/).length : 0;
    return Math.max(1, Math.round(words / 180));
  }

  function articleHref(id, hash = "") {
    return `news.html?id=${encodeURIComponent(id)}${hash}`;
  }

  function isDedicatedNewsPage() {
    return Boolean(document.getElementById("nbNewsPageMount"));
  }

  function getRequestedPostId() {
    const params = new URLSearchParams(window.location.search);
    return (params.get("id") || params.get("news") || "").trim();
  }

  function getPostByIdStr(idStr) {
    const target = String(idStr);
    if (state.currentPost && String(state.currentPost.id) === target) return state.currentPost;
    return state.posts.find((p) => String(p.id) === target) || null;
  }

  function escapeAttrSelector(val) {
    if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(val);
    return String(val).replace(/["\\]/g, "\\$&");
  }

  function injectStyles() {
    if (document.getElementById("nbNewsStyles")) return;
    const st = document.createElement("style");
    st.id = "nbNewsStyles";
    st.textContent = `
      .nb-news-head { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin-bottom: 22px; }
      .nb-news-head__right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .nb-news-pills { display: flex; flex-wrap: wrap; gap: 8px; }
      .nb-news-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
      .nb-news-card { border-radius: var(--radius-lg, 16px); border: 1px solid var(--border-subtle, rgba(255,255,255,0.1)); background: var(--bg-panel, #14161c); overflow: hidden; display: flex; flex-direction: column; color: inherit; transition: border-color .18s ease, transform .18s ease, box-shadow .18s ease; }
      .nb-news-card:hover { border-color: rgba(229,25,43,0.55); transform: translateY(-3px); box-shadow: 0 16px 36px rgba(0,0,0,0.35); }
      .nb-news-card.is-pinned { border-color: rgba(56,189,248,0.36); }
      .nb-news-card__main { display: flex; flex-direction: column; flex: 1; text-decoration: none; color: inherit; }
      .nb-news-card__media { position: relative; height: 172px; background: linear-gradient(135deg, rgba(229,25,43,0.18), rgba(18,22,34,0.95)); overflow: hidden; }
      .nb-news-card__media img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .35s ease; }
      .nb-news-card:hover .nb-news-card__media img { transform: scale(1.04); }
      .nb-news-card__body { padding: 18px 18px 12px; display: flex; flex-direction: column; gap: 9px; flex: 1; }
      .nb-news-card__meta, .nb-article__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-family: var(--font-mono, monospace); font-size: 10.5px; }
      .nb-article__meta { gap: 8px; font-size: 11px; }
      .nb-news-badge { padding: 3px 8px; border-radius: 6px; background: rgba(229,25,43,0.16); border: 1px solid rgba(229,25,43,0.35); color: #fda4af; font-weight: 700; text-transform: uppercase; }
      .nb-news-badge--pin { background: rgba(56,189,248,0.14); border-color: rgba(56,189,248,0.42); color: #7dd3fc; }
      .nb-news-badge--draft { background: rgba(250,204,21,0.12); border-color: rgba(250,204,21,0.4); color: #fde047; }
      .nb-news-badge--author { padding: 2px 7px; font-size: 10px; background: rgba(229,25,43,0.18); border: 1px solid rgba(229,25,43,0.45); color: #fda4af; border-radius: 99px; font-family: var(--font-mono, monospace); font-weight: 700; text-transform: uppercase; }
      .nb-news-date { color: var(--text-muted, #8a92a3); margin-left: auto; }
      .nb-news-card__title { margin: 0; font-family: var(--font-display, "Montserrat", system-ui, sans-serif); font-size: 16px; font-weight: 800; line-height: 1.3; color: var(--text-main, #fff); }
      .nb-news-card__desc { margin: 0; font-size: 13.5px; color: var(--text-muted, #8a92a3); line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
      .nb-news-card__foot { padding: 12px 18px 16px; border-top: 1px solid var(--border-subtle, rgba(255,255,255,0.08)); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .nb-card-stats { display: flex; align-items: center; gap: 6px; }
      .nb-card-read { font-family: var(--font-display, "Montserrat", system-ui, sans-serif); font-size: 11.5px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; color: var(--text-main, #fff); text-decoration: none; white-space: nowrap; }
      .nb-card-read:hover { color: var(--accent-red, #e5192b); }
      .nb-react-btn { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--border-subtle, rgba(255,255,255,0.12)); background: rgba(255,255,255,0.03); color: var(--text-muted, #9aa3b2); font-family: var(--font-mono, monospace); font-size: 12px; font-weight: 700; text-decoration: none; cursor: pointer; transition: border-color .15s ease, background .15s ease, color .15s ease, transform .12s ease; }
      .nb-react-btn:hover { border-color: rgba(255,255,255,0.28); background: rgba(255,255,255,0.07); color: #fff; }
      .nb-react-btn:active { transform: scale(0.96); }
      .nb-react-btn.is-liked { border-color: rgba(229,25,43,0.55); background: rgba(229,25,43,0.16); color: #fda4af; }
      .nb-react-btn.is-liked .nb-ico { fill: #e5192b; stroke: #e5192b; }
      .nb-react-btn--lg { height: 38px; padding: 0 14px; font-size: 13px; }
      .nb-react-btn--sm { height: 28px; padding: 0 8px; font-size: 11.5px; }
      .nb-react-btn[disabled] { opacity: .6; cursor: wait; }
      .nb-news-more { margin-top: 24px; display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
      .nb-news-empty-admin { padding: 22px; border-radius: var(--radius-lg, 16px); border: 1px dashed rgba(56,189,248,0.35); background: rgba(20,22,28,0.72); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; }
      .nb-news-state-card { max-width: 640px; margin: 32px auto; padding: 36px 28px; border-radius: var(--radius-lg, 16px); border: 1px solid var(--border-subtle, rgba(255,255,255,0.1)); background: var(--bg-panel, #14161c); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 14px; }
      .nb-article-wrap { max-width: 880px; margin: 0 auto; }
      .nb-article-topbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
      .nb-breadcrumbs { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-family: var(--font-mono, monospace); font-size: 11.5px; color: var(--text-muted, #8a92a3); }
      .nb-breadcrumbs a { color: var(--text-muted, #8a92a3); text-decoration: none; }
      .nb-breadcrumbs a:hover { color: #fff; }
      .nb-breadcrumbs__sep { opacity: .45; }
      .nb-article { border-radius: var(--radius-lg, 16px); border: 1px solid var(--border-subtle, rgba(255,255,255,0.1)); background: var(--bg-panel, #14161c); overflow: hidden; box-shadow: 0 22px 60px rgba(0,0,0,0.36); }
      .nb-article__cover-wrap { width: 100%; background: #0c0e14; border-bottom: 1px solid var(--border-subtle, rgba(255,255,255,0.08)); overflow: hidden; }
      .nb-article__cover { width: 100%; max-height: 460px; object-fit: cover; display: block; }
      .nb-article__inner { padding: 32px 36px 34px; display: flex; flex-direction: column; gap: 18px; }
      .nb-article__readtime { color: var(--text-muted, #8a92a3); opacity: .85; }
      .nb-article__title { margin: 0; font-family: var(--font-display, "Montserrat", system-ui, sans-serif); font-size: clamp(22px, 3.4vw, 34px); font-weight: 900; line-height: 1.18; color: #fff; }
      .nb-article__lead { margin: 0; padding-left: 14px; border-left: 3px solid var(--accent-red, #e5192b); font-size: 16px; line-height: 1.6; color: rgba(235,240,248,0.86); }
      .nb-article__content { font-size: 15.5px; line-height: 1.75; color: rgba(235,240,248,0.92); }
      .nb-article__content p { margin: 0 0 14px; }
      .nb-article__content p:last-child { margin-bottom: 0; }
      .nb-article__content h2 { margin: 24px 0 10px; font-family: var(--font-display, "Montserrat", system-ui, sans-serif); font-size: 20px; font-weight: 800; color: #fff; }
      .nb-article__content h3 { margin: 18px 0 8px; font-family: var(--font-display, "Montserrat", system-ui, sans-serif); font-size: 17px; font-weight: 800; color: #fff; }
      .nb-article__content ul { margin: 0 0 16px; padding-left: 22px; }
      .nb-article__content li { margin-bottom: 7px; }
      .nb-article__content code { padding: 2px 6px; border-radius: 5px; background: rgba(255,255,255,0.08); font-family: var(--font-mono, monospace); font-size: 13px; color: #e2e8f0; }
      .nb-article__foot { margin-top: 6px; padding-top: 20px; border-top: 1px solid var(--border-subtle, rgba(255,255,255,0.1)); display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
      .nb-comments { margin-top: 28px; padding: 26px 28px 28px; border-radius: var(--radius-lg, 16px); border: 1px solid var(--border-subtle, rgba(255,255,255,0.1)); background: var(--bg-panel, #14161c); }
      .nb-comments__head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; }
      .nb-comments__title { margin: 0; font-family: var(--font-display, "Montserrat", system-ui, sans-serif); font-size: 19px; font-weight: 900; text-transform: uppercase; color: #fff; }
      .nb-comments__sort { display: flex; gap: 6px; }
      .nb-comment-form { display: flex; flex-direction: column; gap: 10px; margin-bottom: 22px; padding: 16px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.02); }
      .nb-comment-form__user { display: flex; align-items: center; gap: 9px; font-size: 13px; font-weight: 600; color: rgba(235,240,248,0.9); }
      .nb-comment-ava { width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-family: var(--font-display, "Montserrat", system-ui, sans-serif); font-weight: 800; font-size: 13px; color: #fff; flex-shrink: 0; box-shadow: 0 2px 8px rgba(0,0,0,0.35); }
      .nb-comment-ava--sm { width: 26px; height: 26px; font-size: 11px; }
      .nb-comment-textarea { width: 100%; min-height: 86px; padding: 12px 14px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12); background: rgba(11,12,16,0.72); color: #fff; font-family: inherit; font-size: 14px; line-height: 1.55; resize: vertical; box-sizing: border-box; }
      .nb-comment-textarea:focus { outline: none; border-color: rgba(229,25,43,0.65); }
      .nb-comment-form__bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
      .nb-comment-counter { font-family: var(--font-mono, monospace); font-size: 11px; color: var(--text-muted, #8a92a3); }
      .nb-comment-guest { padding: 18px 20px; margin-bottom: 20px; border-radius: 12px; border: 1px dashed rgba(255,255,255,0.16); background: rgba(255,255,255,0.02); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
      .nb-comment-guest p { margin: 0; font-size: 14px; color: var(--text-muted, #9aa3b2); }
      .nb-comment-msg { font-size: 13px; padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.04); color: #e2e8f0; }
      .nb-comment-msg.is-error { border-color: rgba(229,25,43,0.5); background: rgba(229,25,43,0.14); color: #fecdd3; }
      .nb-comment-list { display: flex; flex-direction: column; gap: 12px; }
      .nb-comment-empty { margin: 0; padding: 18px 0 4px; text-align: center; font-size: 14px; color: var(--text-muted, #8a92a3); }
      .nb-comment-item { padding: 15px 16px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.02); display: flex; flex-direction: column; gap: 10px; }
      .nb-comment-item__head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .nb-comment-item__author { font-weight: 700; font-size: 14px; color: #fff; }
      .nb-comment-item__date { margin-left: auto; font-family: var(--font-mono, monospace); font-size: 11px; color: var(--text-muted, #8a92a3); }
      .nb-comment-item__body { margin: 0; font-size: 14.5px; line-height: 1.6; color: rgba(235,240,248,0.9); word-break: break-word; }
      .nb-comment-item__foot { display: flex; align-items: center; gap: 10px; }
      .nb-comment-del { margin-left: auto; border: 0; background: transparent; color: rgba(248,113,113,0.78); font-family: var(--font-mono, monospace); font-size: 11px; cursor: pointer; padding: 4px 6px; border-radius: 6px; }
      .nb-comment-del:hover { background: rgba(229,25,43,0.14); color: #fecdd3; }
      .nb-other-news { margin-top: 52px; padding-top: 38px; border-top: 1px solid var(--border-subtle, rgba(255,255,255,0.1)); }
      @media (max-width: 960px) { .nb-news-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (max-width: 680px) {
        .nb-news-grid { grid-template-columns: 1fr; }
        .nb-article__inner { padding: 20px 18px 24px; gap: 14px; }
        .nb-article__lead, .nb-article__content { font-size: 14.5px; }
        .nb-comments { padding: 20px 16px 22px; }
        .nb-other-news { margin-top: 38px; padding-top: 28px; }
      }
    `;
    document.head.appendChild(st);
  }

  // ---- Лайки и комментарии в Supabase ----
  async function loadPostsReactions(postIds) {
    const sb = auth()?.getClient?.();
    if (!sb || !postIds.length) return;
    const myUid = auth()?.getUser?.()?.id || null;

    try {
      const [likesRes, commentsRes] = await Promise.all([
        sb.from("site_news_likes").select("news_id, user_id").in("news_id", postIds),
        sb.from("site_news_comments").select("news_id").in("news_id", postIds)
      ]);

      state.postLikeCounts.clear();
      state.postLikedByMe.clear();
      if (!likesRes.error && Array.isArray(likesRes.data)) {
        for (const row of likesRes.data) {
          const key = String(row.news_id);
          state.postLikeCounts.set(key, (state.postLikeCounts.get(key) || 0) + 1);
          if (myUid && row.user_id === myUid) state.postLikedByMe.add(key);
        }
      }

      state.postCommentCounts.clear();
      if (!commentsRes.error && Array.isArray(commentsRes.data)) {
        for (const row of commentsRes.data) {
          const key = String(row.news_id);
          state.postCommentCounts.set(key, (state.postCommentCounts.get(key) || 0) + 1);
        }
      }
    } catch (_) {}
  }

  async function loadArticleComments(newsId) {
    const sb = auth()?.getClient?.();
    if (!sb) return;
    const myUid = auth()?.getUser?.()?.id || null;

    state.commentsError = "";
    try {
      const { data, error } = await sb
        .from("site_news_comments")
        .select("id, news_id, user_id, author_name, author_color, is_admin_author, body, created_at")
        .eq("news_id", newsId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) {
        state.commentsError = error.message || "Не удалось загрузить комментарии.";
        state.comments = [];
        state.commentsLoaded = true;
        return;
      }

      state.comments = Array.isArray(data) ? data : [];
      state.postCommentCounts.set(String(newsId), state.comments.length);
      state.commentLikeCounts.clear();
      state.commentLikedByMe.clear();

      const commentIds = state.comments.map((c) => c.id);
      if (commentIds.length) {
        const { data: clData, error: clErr } = await sb
          .from("site_news_comment_likes")
          .select("comment_id, user_id")
          .in("comment_id", commentIds);

        if (!clErr && Array.isArray(clData)) {
          for (const row of clData) {
            const key = String(row.comment_id);
            state.commentLikeCounts.set(key, (state.commentLikeCounts.get(key) || 0) + 1);
            if (myUid && row.user_id === myUid) state.commentLikedByMe.add(key);
          }
        }
      }
      state.commentsLoaded = true;
    } catch (_) {
      state.commentsError = "Ошибка загрузки комментариев.";
      state.commentsLoaded = true;
    }
  }

  function syncPostLikeButtons(newsIdStr) {
    const count = state.postLikeCounts.get(newsIdStr) || 0;
    const liked = state.postLikedByMe.has(newsIdStr);
    document.querySelectorAll(`[data-like-post="${escapeAttrSelector(newsIdStr)}"]`).forEach((btn) => {
      btn.classList.toggle("is-liked", liked);
      btn.setAttribute("aria-pressed", String(liked));
      const cntEl = btn.querySelector("[data-like-count]");
      if (cntEl) cntEl.textContent = String(count);
    });
  }

  function syncCommentLikeButtons(commentIdStr) {
    const count = state.commentLikeCounts.get(commentIdStr) || 0;
    const liked = state.commentLikedByMe.has(commentIdStr);
    document.querySelectorAll(`[data-like-comment="${escapeAttrSelector(commentIdStr)}"]`).forEach((btn) => {
      btn.classList.toggle("is-liked", liked);
      btn.setAttribute("aria-pressed", String(liked));
      const cntEl = btn.querySelector("[data-like-count]");
      if (cntEl) cntEl.textContent = String(count);
    });
  }

  function syncPostCommentCounters(newsIdStr) {
    const count = state.postCommentCounts.get(newsIdStr) || 0;
    document.querySelectorAll(`[data-comment-count-for="${escapeAttrSelector(newsIdStr)}"]`).forEach((el) => {
      el.textContent = String(count);
    });
  }

  async function togglePostLike(newsIdStr) {
    const ae = auth();
    const sb = ae?.getClient?.();
    const user = ae?.getUser?.();
    if (!sb) return;
    if (!user) { ae?.openAuthModal?.("signin"); return; }

    const lockKey = "post:" + newsIdStr;
    if (state.pendingLikes.has(lockKey)) return;
    state.pendingLikes.add(lockKey);

    const postObj = getPostByIdStr(newsIdStr);
    const dbNewsId = postObj ? postObj.id : newsIdStr;
    const wasLiked = state.postLikedByMe.has(newsIdStr);
    const prevCount = state.postLikeCounts.get(newsIdStr) || 0;

    if (wasLiked) {
      state.postLikedByMe.delete(newsIdStr);
      state.postLikeCounts.set(newsIdStr, Math.max(0, prevCount - 1));
    } else {
      state.postLikedByMe.add(newsIdStr);
      state.postLikeCounts.set(newsIdStr, prevCount + 1);
    }
    syncPostLikeButtons(newsIdStr);

    try {
      const res = wasLiked
        ? await sb.from("site_news_likes").delete().eq("news_id", dbNewsId).eq("user_id", user.id)
        : await sb.from("site_news_likes").insert({ news_id: dbNewsId, user_id: user.id });

      if (res.error && !String(res.error.message || "").toLowerCase().includes("duplicate")) {
        if (wasLiked) state.postLikedByMe.add(newsIdStr);
        else state.postLikedByMe.delete(newsIdStr);
        state.postLikeCounts.set(newsIdStr, prevCount);
        syncPostLikeButtons(newsIdStr);
      }
    } catch (_) {
      if (wasLiked) state.postLikedByMe.add(newsIdStr);
      else state.postLikedByMe.delete(newsIdStr);
      state.postLikeCounts.set(newsIdStr, prevCount);
      syncPostLikeButtons(newsIdStr);
    } finally {
      state.pendingLikes.delete(lockKey);
    }
  }

  async function toggleCommentLike(commentIdStr) {
    const ae = auth();
    const sb = ae?.getClient?.();
    const user = ae?.getUser?.();
    if (!sb) return;
    if (!user) { ae?.openAuthModal?.("signin"); return; }

    const lockKey = "comment:" + commentIdStr;
    if (state.pendingLikes.has(lockKey)) return;
    state.pendingLikes.add(lockKey);

    const wasLiked = state.commentLikedByMe.has(commentIdStr);
    const prevCount = state.commentLikeCounts.get(commentIdStr) || 0;

    if (wasLiked) {
      state.commentLikedByMe.delete(commentIdStr);
      state.commentLikeCounts.set(commentIdStr, Math.max(0, prevCount - 1));
    } else {
      state.commentLikedByMe.add(commentIdStr);
      state.commentLikeCounts.set(commentIdStr, prevCount + 1);
    }
    syncCommentLikeButtons(commentIdStr);

    try {
      const res = wasLiked
        ? await sb.from("site_news_comment_likes").delete().eq("comment_id", commentIdStr).eq("user_id", user.id)
        : await sb.from("site_news_comment_likes").insert({ comment_id: commentIdStr, user_id: user.id });

      if (res.error && !String(res.error.message || "").toLowerCase().includes("duplicate")) {
        if (wasLiked) state.commentLikedByMe.add(commentIdStr);
        else state.commentLikedByMe.delete(commentIdStr);
        state.commentLikeCounts.set(commentIdStr, prevCount);
        syncCommentLikeButtons(commentIdStr);
      }
    } catch (_) {
      if (wasLiked) state.commentLikedByMe.add(commentIdStr);
      else state.commentLikedByMe.delete(commentIdStr);
      state.commentLikeCounts.set(commentIdStr, prevCount);
      syncCommentLikeButtons(commentIdStr);
    } finally {
      state.pendingLikes.delete(lockKey);
    }
  }

  // ---- Карточка новости ----
  function renderCardHtml(post) {
    const idStr = String(post.id);
    const cover = safeUrl(post.cover_url);
    const previewText = (post.summary || "").trim() || String(post.content || "").replace(/[#*`_\[\]]/g, "").slice(0, 160);
    const likesCount = state.postLikeCounts.get(idStr) || 0;
    const isLiked = state.postLikedByMe.has(idStr);
    const commentsCount = state.postCommentCounts.get(idStr) || 0;

    return `
      <article class="nb-news-card ${post.is_pinned ? "is-pinned" : ""}">
        <a href="${escapeHtml(articleHref(post.id))}" class="nb-news-card__main">
          ${cover ? `<div class="nb-news-card__media"><img src="${escapeHtml(cover)}" alt="${escapeHtml(post.title)}" loading="lazy" onerror="this.parentNode.style.display='none'" /></div>` : ""}
          <div class="nb-news-card__body">
            <div class="nb-news-card__meta">
              <span class="nb-news-badge">${escapeHtml(post.category)}</span>
              ${post.is_pinned ? `<span class="nb-news-badge nb-news-badge--pin">★ Закреплено</span>` : ""}
              <span class="nb-news-date">${escapeHtml(formatDateRu(post.published_at))}</span>
            </div>
            <h3 class="nb-news-card__title">${escapeHtml(post.title)}</h3>
            ${previewText ? `<p class="nb-news-card__desc">${escapeHtml(previewText)}</p>` : ""}
          </div>
        </a>
        <div class="nb-news-card__foot">
          <div class="nb-card-stats">
            <button type="button" class="nb-react-btn ${isLiked ? "is-liked" : ""}" data-like-post="${escapeHtml(idStr)}" aria-pressed="${String(isLiked)}" title="Нравится">
              ${HEART_SVG}
              <span data-like-count>${likesCount}</span>
            </button>
            <a href="${escapeHtml(articleHref(post.id, "#comments"))}" class="nb-react-btn" title="Перейти к комментариям">
              ${COMMENT_SVG}
              <span data-comment-count-for="${escapeHtml(idStr)}">${commentsCount}</span>
            </a>
          </div>
          <a href="${escapeHtml(articleHref(post.id))}" class="nb-card-read">Читать <span class="text-accent">→</span></a>
        </div>
      </article>
    `;
  }

  // ---- РЕЖИМ 1: Лента на главной странице (index.html) ----
  function ensureHomeMount() {
    if (homeSectionEl) return homeSectionEl;
    const explicit = document.getElementById("nbNewsMount");
    if (explicit) { homeSectionEl = explicit; return homeSectionEl; }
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
    const filtered = state.category === "all" ? state.posts : state.posts.filter((p) => p.category === state.category);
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
        ${filtered.length > state.homeLimit ? `<div class="nb-news-more"><a href="news.html" class="btn btn--small btn--ghost">Смотреть все новости (${filtered.length}) →</a></div>` : ""}
      </div>
    `;

    mount.querySelectorAll("[data-news-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.newsCat;
        renderHomeFeed();
      });
    });
  }

  // ---- Комментарии под статьёй ----
  function getSortedComments() {
    const list = [...state.comments];
    if (state.commentSort === "top") {
      list.sort((a, b) => {
        const la = state.commentLikeCounts.get(String(a.id)) || 0;
        const lb = state.commentLikeCounts.get(String(b.id)) || 0;
        if (lb !== la) return lb - la;
        return new Date(b.created_at) - new Date(a.created_at);
      });
    } else {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return list;
  }

  function renderCommentsSectionHtml(post) {
    const ae = auth();
    const user = ae?.getUser?.() || null;
    const myUid = user?.id || null;
    const idStr = String(post.id);
    const sorted = getSortedComments();

    let formHtml = "";
    if (user) {
      const myName = ae?.getDisplayName?.() || "Строитель";
      const myColor = ae?.getAvatarColor?.() || "#E5192B";
      const myInitial = myName.charAt(0).toUpperCase();
      formHtml = `
        <form class="nb-comment-form" id="nbCommentForm">
          <div class="nb-comment-form__user">
            <span class="nb-comment-ava nb-comment-ava--sm" style="background:${escapeHtml(myColor)};">${escapeHtml(myInitial)}</span>
            <span>${escapeHtml(myName)}</span>
            ${state.isAdmin ? `<span class="nb-news-badge--author">Автор</span>` : ""}
          </div>
          <textarea id="nbCommentInput" class="nb-comment-textarea" maxlength="1500" placeholder="Напиши комментарий об обновлении, идею или отзыв…" required></textarea>
          <div class="nb-comment-msg" id="nbCommentMsg" hidden></div>
          <div class="nb-comment-form__bar">
            <span class="nb-comment-counter" id="nbCommentCounter">0 / 1500 · Ctrl+Enter для отправки</span>
            <button type="submit" class="btn btn--small btn--primary" id="nbCommentSubmit">Отправить комментарий</button>
          </div>
        </form>
      `;
    } else {
      formHtml = `
        <div class="nb-comment-guest">
          <p>Войди в аккаунт Nesteys Build, чтобы ставить лайки и оставлять комментарии.</p>
          <button type="button" class="btn btn--small btn--primary" id="nbCommentLoginBtn">Войти в аккаунт</button>
        </div>
      `;
    }

    let listHtml = "";
    if (!state.commentsLoaded) {
      listHtml = `<p class="nb-comment-empty">Загружаем комментарии…</p>`;
    } else if (state.commentsError) {
      listHtml = `<div class="nb-comment-msg is-error">${escapeHtml(state.commentsError)}</div>`;
    } else if (!sorted.length) {
      listHtml = `<p class="nb-comment-empty">Комментариев пока нет — стань первым!</p>`;
    } else {
      listHtml = `
        <div class="nb-comment-list">
          ${sorted.map((c) => {
            const cid = String(c.id);
            const author = c.author_name || "Строитель";
            const color = /^#[0-9a-f]{6}$/i.test(String(c.author_color || "")) ? c.author_color : "#E5192B";
            const initial = author.charAt(0).toUpperCase();
            const likes = state.commentLikeCounts.get(cid) || 0;
            const liked = state.commentLikedByMe.has(cid);
            const canDelete = Boolean(myUid && (c.user_id === myUid || state.isAdmin));
            return `
              <div class="nb-comment-item" data-comment-id="${escapeHtml(cid)}">
                <div class="nb-comment-item__head">
                  <span class="nb-comment-ava" style="background:${escapeHtml(color)};">${escapeHtml(initial)}</span>
                  <span class="nb-comment-item__author">${escapeHtml(author)}</span>
                  ${c.is_admin_author ? `<span class="nb-news-badge--author">Автор</span>` : ""}
                  <span class="nb-comment-item__date">${escapeHtml(formatCommentDateRu(c.created_at))}</span>
                </div>
                <p class="nb-comment-item__body">${formatCommentBody(c.body)}</p>
                <div class="nb-comment-item__foot">
                  <button type="button" class="nb-react-btn nb-react-btn--sm ${liked ? "is-liked" : ""}" data-like-comment="${escapeHtml(cid)}" aria-pressed="${String(liked)}" title="Нравится комментарий">
                    ${HEART_SVG}
                    <span data-like-count>${likes}</span>
                  </button>
                  ${canDelete ? `<button type="button" class="nb-comment-del" data-delete-comment="${escapeHtml(cid)}">Удалить</button>` : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    return `
      <section class="nb-comments" id="comments" aria-label="Комментарии">
        <div class="nb-comments__head">
          <h2 class="nb-comments__title">
            Комментарии <span class="text-accent" data-comment-count-for="${escapeHtml(idStr)}">${state.comments.length}</span>
          </h2>
          ${state.comments.length > 1 ? `
            <div class="nb-comments__sort">
              <button type="button" class="filter-pill ${state.commentSort === "new" ? "is-active" : ""}" data-comment-sort="new">Новые</button>
              <button type="button" class="filter-pill ${state.commentSort === "top" ? "is-active" : ""}" data-comment-sort="top">Популярные</button>
            </div>
          ` : ""}
        </div>
        ${formHtml}
        <div id="nbCommentsListWrap">${listHtml}</div>
      </section>
    `;
  }

  function bindCommentsEvents(post) {
    const sec = document.getElementById("comments");
    if (!sec) return;
    const idStr = String(post.id);

    sec.querySelector("#nbCommentLoginBtn")?.addEventListener("click", () => auth()?.openAuthModal?.("signin"));

    sec.querySelectorAll("[data-comment-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.commentSort = btn.dataset.commentSort === "top" ? "top" : "new";
        rerenderCommentsOnly(post);
      });
    });

    const form = sec.querySelector("#nbCommentForm");
    const input = sec.querySelector("#nbCommentInput");
    const counter = sec.querySelector("#nbCommentCounter");
    const msgEl = sec.querySelector("#nbCommentMsg");
    const submitBtn = sec.querySelector("#nbCommentSubmit");

    if (input && counter) {
      input.addEventListener("input", () => {
        counter.textContent = `${input.value.length} / 1500 · Ctrl+Enter для отправки`;
      });
      input.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          form?.requestSubmit();
        }
      });
    }

    if (form && input && submitBtn) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const sb = auth()?.getClient?.();
        const user = auth()?.getUser?.();
        if (!sb || !user) { auth()?.openAuthModal?.("signin"); return; }

        const text = input.value.trim();
        if (!text || text.length > 1500) {
          if (msgEl) {
            msgEl.hidden = false;
            msgEl.className = "nb-comment-msg is-error";
            msgEl.textContent = !text ? "Напиши текст комментария." : "Максимум 1500 символов.";
          }
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Отправляем…";
        if (msgEl) msgEl.hidden = true;

        try {
          const { data, error } = await sb
            .from("site_news_comments")
            .insert({
              news_id: post.id,
              user_id: user.id,
              author_name: auth()?.getDisplayName?.() || "Строитель",
              author_color: auth()?.getAvatarColor?.() || "#E5192B",
              body: text
            })
            .select("id, news_id, user_id, author_name, author_color, is_admin_author, body, created_at")
            .single();

          if (error) {
            if (msgEl) {
              msgEl.hidden = false;
              msgEl.className = "nb-comment-msg is-error";
              msgEl.textContent = error.message || "Не удалось отправить комментарий.";
            }
          } else if (data) {
            state.comments.unshift(data);
            state.postCommentCounts.set(idStr, state.comments.length);
            syncPostCommentCounters(idStr);
            rerenderCommentsOnly(post);
          }
        } catch (_) {
          if (msgEl) {
            msgEl.hidden = false;
            msgEl.className = "nb-comment-msg is-error";
            msgEl.textContent = "Ошибка соединения при отправке комментария.";
          }
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = "Отправить комментарий";
        }
      });
    }

    sec.querySelectorAll("[data-delete-comment]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const cid = btn.dataset.deleteComment;
        const sb = auth()?.getClient?.();
        if (!sb || !cid || !window.confirm("Удалить этот комментарий?")) return;
        btn.disabled = true;
        try {
          const { error } = await sb.from("site_news_comments").delete().eq("id", cid);
          if (!error) {
            state.comments = state.comments.filter((c) => String(c.id) !== cid);
            state.commentLikeCounts.delete(cid);
            state.commentLikedByMe.delete(cid);
            state.postCommentCounts.set(idStr, state.comments.length);
            syncPostCommentCounters(idStr);
            rerenderCommentsOnly(post);
          } else {
            btn.disabled = false;
          }
        } catch (_) {
          btn.disabled = false;
        }
      });
    });
  }

  function rerenderCommentsOnly(post) {
    const oldSec = document.getElementById("comments");
    if (!oldSec || !oldSec.parentNode) return;
    const temp = document.createElement("div");
    temp.innerHTML = renderCommentsSectionHtml(post);
    oldSec.parentNode.replaceChild(temp.firstElementChild, oldSec);
    bindCommentsEvents(post);
  }

  // ---- РЕЖИМ 2: Страница статьи (news.html?id=...) и архив (news.html) ----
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

    const idStr = String(post.id);
    const cover = safeUrl(post.cover_url);
    const actionUrl = safeUrl(post.action_url);
    const actionLabel = (post.action_label || "").trim();
    const ext = /^https?:\/\//i.test(actionUrl) ? ' target="_blank" rel="noopener noreferrer"' : "";
    const summaryText = (post.summary || "").trim();
    const contentText = (post.content || "").trim();
    const showLead = Boolean(summaryText && contentText && summaryText !== contentText);
    const bodyHtml = formatNewsBody(contentText || summaryText);
    const readMin = estimateReadMin(post);
    const likesCount = state.postLikeCounts.get(idStr) || 0;
    const isLiked = state.postLikedByMe.has(idStr);
    const commentsCount = state.postCommentCounts.get(idStr) || state.comments.length || 0;
    const otherPosts = state.posts.filter((p) => String(p.id) !== idStr).slice(0, 3);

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
            ${cover ? `<div class="nb-article__cover-wrap"><img src="${escapeHtml(cover)}" alt="${escapeHtml(post.title)}" class="nb-article__cover" onerror="this.parentNode.style.display='none'" /></div>` : ""}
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
                <button type="button" class="nb-react-btn nb-react-btn--lg ${isLiked ? "is-liked" : ""}" data-like-post="${escapeHtml(idStr)}" aria-pressed="${String(isLiked)}" title="Поставить лайк">
                  ${HEART_SVG}
                  <span>Нравится</span>
                  <span data-like-count>${likesCount}</span>
                </button>
                <a href="#comments" class="nb-react-btn nb-react-btn--lg" title="Перейти к комментариям">
                  ${COMMENT_SVG}
                  <span data-comment-count-for="${escapeHtml(idStr)}">${commentsCount}</span>
                </a>
                ${(actionLabel && actionUrl) ? `<a href="${escapeHtml(actionUrl)}" class="btn btn--small btn--primary"${ext}>${escapeHtml(actionLabel)}</a>` : ""}
                <button type="button" class="btn btn--small btn--ghost" id="nbCopyArticleLink">Скопировать ссылку</button>
                ${state.isAdmin ? `<a href="admin.html" class="btn btn--small btn--ghost">⚙ В админку</a>` : ""}
              </div>
            </div>
          </article>

          ${renderCommentsSectionHtml(post)}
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

    bindCommentsEvents(post);

    if (window.location.hash === "#comments") {
      setTimeout(() => {
        document.getElementById("comments")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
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
    const filtered = state.category === "all" ? state.posts : state.posts.filter((p) => p.category === state.category);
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
        ${filtered.length > state.archiveLimit ? `<div class="nb-news-more"><button type="button" class="btn btn--small btn--ghost" id="nbArchiveShowMore">Показать ещё (${filtered.length - state.archiveLimit})</button></div>` : ""}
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

  function bindGlobalReactionClicks() {
    if (window.__nbNewsReactionsBound) return;
    window.__nbNewsReactionsBound = true;

    document.addEventListener("click", (e) => {
      const postLikeBtn = e.target.closest("[data-like-post]");
      if (postLikeBtn) {
        e.preventDefault();
        e.stopPropagation();
        togglePostLike(postLikeBtn.dataset.likePost);
        return;
      }

      const commentLikeBtn = e.target.closest("[data-like-comment]");
      if (commentLikeBtn) {
        e.preventDefault();
        e.stopPropagation();
        toggleCommentLike(commentLikeBtn.dataset.likeComment);
      }
    });
  }

  async function fetchAndRender() {
    const sb = auth()?.getClient?.();
    if (!sb) return;

    const dedicated = isDedicatedNewsPage();
    const targetId = getRequestedPostId();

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
        let post = state.posts.find((p) => String(p.id) === targetId) || null;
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

        const idsToLoad = [...new Set([...state.posts.map((p) => p.id), ...(post ? [post.id] : [])])];
        if (post) {
          state.commentsLoaded = false;
          await Promise.all([loadPostsReactions(idsToLoad), loadArticleComments(post.id)]);
        } else {
          await loadPostsReactions(idsToLoad);
        }
        renderArticlePage(post);
      } else if (dedicated) {
        state.currentPost = null;
        state.loaded = true;
        await loadPostsReactions(state.posts.map((p) => p.id));
        renderArchivePage();
      } else {
        state.loaded = true;
        await loadPostsReactions(state.posts.map((p) => p.id));
        renderHomeFeed();
      }
    } catch (_) {
      state.error = "Не удалось связаться с сервером новостей.";
      if (dedicated) renderArchivePage();
    }
  }

  function start() {
    injectStyles();
    bindGlobalReactionClicks();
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