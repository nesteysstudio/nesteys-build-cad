/* ==========================================================================
   Nesteys Build CAD — Стартовое меню обзора чертежа (js/cad-intro.js) v1.2
   Показывает при выборе чертежа:
   - В центре: галерею скриншотов объекта (стрелки, миниатюры, свайпы, зум)
   - Ниже: ключевые параметры (блоки, сложность, время, габариты, шаги, версия)
   - Краткое описание «зачем, почему и как», план шагов и доступные дизайны
   - Внизу: большую зелёную кнопку «НАЧАТЬ СТРОИТЬ →» для перехода в 2D/3D CAD
   Подключается в cad.html ПОСЛЕ js/cad.js.
   ========================================================================== */

(function () {
  "use strict";

  const PROG_PREFIX = "nesteys-progress:";

  const state = {
    open: false,
    entry: null,
    bpJson: null,
    slides: [],
    slideIdx: 0,
    overlayEl: null,
    keyHandler: null
  };

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function safeUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^(https?:\/\/|\/|img\/|data\/|[a-z0-9._-]+\.(?:png|jpe?g|webp|gif|html))/i.test(raw)) return raw;
    return "";
  }

  function formatStacks(qty) {
    const n = Number(qty);
    if (!Number.isFinite(n) || n <= 0) return "";
    if (n < 64) return `${n} шт.`;
    const st = Math.floor(n / 64);
    const rem = n % 64;
    return rem === 0 ? `${st} ст.` : `${st} ст. + ${rem}`;
  }

  function diffTone(diff) {
    const d = String(diff || "").toLowerCase();
    if (d.includes("лёг") || d.includes("лег") || d.includes("прост")) return "easy";
    if (d.includes("сред")) return "medium";
    if (d.includes("слож")) return "hard";
    return "neutral";
  }

  function readLocalProgress(bpId) {
    if (!bpId) return { done: 0 };
    try {
      const raw = window.localStorage.getItem(PROG_PREFIX + bpId);
      if (!raw) return { done: 0 };
      const parsed = JSON.parse(raw);
      const map = parsed && typeof parsed.completedSteps === "object" ? parsed.completedSteps : {};
      return { done: Object.values(map).filter(Boolean).length };
    } catch (_) {
      return { done: 0 };
    }
  }

  function collectSlides(entry, bpJson) {
    const out = [];
    const seen = new Set();

    const add = (src, caption) => {
      const clean = safeUrl(src);
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      out.push({ src: clean, caption: String(caption || "").trim() });
    };

    if (entry?.preview) add(entry.preview, entry.title);

    if (Array.isArray(entry?.gallery)) {
      entry.gallery.forEach((it) => {
        if (typeof it === "string") add(it, entry.title);
        else if (it && typeof it === "object") add(it.src || it.image, it.caption || it.title || entry.title);
      });
    }

    if (Array.isArray(bpJson?.gallery)) {
      bpJson.gallery.forEach((it) => {
        if (typeof it === "string") add(it, bpJson.title || entry?.title);
        else if (it && typeof it === "object") add(it.src || it.image, it.caption || it.title || bpJson.title);
      });
    }

    if (Array.isArray(bpJson?.media?.references)) {
      bpJson.media.references.forEach((ref) => {
        if (ref && typeof ref === "object") add(ref.image || ref.src, ref.title || ref.caption || "");
      });
    }

    if (Array.isArray(bpJson?.steps)) {
      bpJson.steps.forEach((st) => {
        if (!Array.isArray(st?.images)) return;
        st.images.forEach((img) => {
          if (typeof img === "string") add(img, st.title || "");
          else if (img && typeof img === "object") add(img.src || img.image, img.caption || st.title || "");
        });
      });
    }

    if (!out.length) {
      const fallback = String(entry?.id || "").includes("1-464")
        ? "img/series-1-464.jpg"
        : "img/chertoga-cover.jpg";
      add(fallback, entry?.title || "Превью проекта");
    }

    return out;
  }

  function computeHeightFromJson(bpJson) {
    if (!bpJson || !Array.isArray(bpJson.steps) || !bpJson.steps.length) return null;
    let minY = Infinity;
    let maxY = -Infinity;
    bpJson.steps.forEach((st) => {
      if (Array.isArray(st.yRange) && st.yRange.length >= 2) {
        minY = Math.min(minY, Number(st.yRange[0]), Number(st.yRange[1]));
        maxY = Math.max(maxY, Number(st.yRange[0]), Number(st.yRange[1]));
      }
      (st.commands || []).forEach((c) => {
        ["y", "y1", "y2"].forEach((k) => {
          if (c && c[k] !== undefined && Number.isFinite(Number(c[k]))) {
            minY = Math.min(minY, Number(c[k]));
            maxY = Math.max(maxY, Number(c[k]));
          }
        });
      });
    });
    if (!Number.isFinite(minY) || !Number.isFinite(maxY)) return null;
    return { minY, maxY, totalH: maxY - minY + 1 };
  }

  function injectStyles() {
    if (document.getElementById("nbCadIntroStyles")) return;
    const st = document.createElement("style");
    st.id = "nbCadIntroStyles";
    st.textContent = `
      .nb-intro-overlay {
        position: fixed;
        inset: 0;
        z-index: 90;
        background:
          radial-gradient(circle at 50% 0%, rgba(229, 25, 43, 0.14), transparent 46%),
          radial-gradient(circle at 85% 90%, rgba(34, 197, 94, 0.11), transparent 44%),
          #0b0c10;
        color: #ffffff;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        opacity: 1;
        transition: opacity 0.22s ease;
      }
      .nb-intro-overlay.is-closing {
        opacity: 0;
        pointer-events: none;
      }
      .nb-intro-overlay[hidden] {
        display: none !important;
      }

      /* Верхняя полоса меню */
      .nb-intro-top {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 20px;
        background: rgba(18, 20, 26, 0.92);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        backdrop-filter: blur(12px);
      }
      .nb-intro-top__left,
      .nb-intro-top__right {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .nb-intro-back {
        height: 36px;
        padding: 0 13px;
        border-radius: 9px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.05);
        color: #ffffff;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        text-decoration: none;
        cursor: pointer;
        white-space: nowrap;
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      .nb-intro-back:hover {
        border-color: var(--accent-red, #e5192b);
        background: rgba(229, 25, 43, 0.14);
      }
      .nb-intro-brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-weight: 900;
        font-size: 13px;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: rgba(255, 255, 255, 0.85);
      }
      .nb-intro-brand img {
        width: 26px;
        height: 26px;
        border-radius: 6px;
        object-fit: cover;
      }

      /* Прокручиваемое тело */
      .nb-intro-scroll {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 24px 20px 36px;
      }
      .nb-intro-container {
        width: 100%;
        max-width: 960px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      /* Заголовок проекта */
      .nb-intro-head {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 10px;
      }
      .nb-intro-badges {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
      }
      .nb-intro-badge {
        padding: 4px 10px;
        border-radius: 99px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.05);
        font-family: var(--font-mono, monospace);
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        color: rgba(235, 240, 248, 0.86);
      }
      .nb-intro-badge--cat {
        border-color: rgba(229, 25, 43, 0.45);
        background: rgba(229, 25, 43, 0.16);
        color: #fda4af;
      }
      .nb-intro-badge--mc {
        border-color: rgba(56, 189, 248, 0.4);
        background: rgba(56, 189, 248, 0.13);
        color: #7dd3fc;
      }
      .nb-intro-title {
        margin: 0;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-weight: 900;
        font-size: clamp(22px, 3.6vw, 36px);
        line-height: 1.12;
        text-transform: uppercase;
        letter-spacing: -0.015em;
        color: #ffffff;
      }

      /* Центральная галерея скриншотов */
      .nb-intro-gallery {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .nb-intro-stage {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        max-height: 460px;
        border-radius: 16px;
        overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: #12141b;
        box-shadow: 0 22px 56px rgba(0, 0, 0, 0.52);
        user-select: none;
      }
      .nb-intro-stage__img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        cursor: zoom-in;
      }
      .nb-intro-stage__arrow {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 42px;
        height: 42px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(11, 12, 16, 0.72);
        backdrop-filter: blur(8px);
        color: #ffffff;
        font-size: 22px;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 3;
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
      }
      .nb-intro-stage__arrow:hover {
        background: rgba(229, 25, 43, 0.85);
        border-color: var(--accent-red, #e5192b);
      }
      .nb-intro-stage__arrow--prev { left: 12px; }
      .nb-intro-stage__arrow--next { right: 12px; }
      .nb-intro-stage__bar {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        padding: 28px 16px 12px;
        background: linear-gradient(180deg, transparent 0%, rgba(9, 10, 14, 0.88) 100%);
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 12px;
        pointer-events: none;
      }
      .nb-intro-stage__cap {
        font-size: 13px;
        color: rgba(241, 245, 249, 0.92);
        font-weight: 600;
      }
      .nb-intro-stage__cnt {
        padding: 3px 9px;
        border-radius: 99px;
        background: rgba(11, 12, 16, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.16);
        font-family: var(--font-mono, monospace);
        font-size: 11px;
        font-weight: 700;
        color: #ffffff;
        white-space: nowrap;
      }
      .nb-intro-thumbs {
        display: flex;
        justify-content: center;
        gap: 8px;
        overflow-x: auto;
        padding: 2px 0;
      }
      .nb-intro-thumb {
        width: 96px;
        aspect-ratio: 16 / 10;
        padding: 0;
        border-radius: 9px;
        overflow: hidden;
        border: 2px solid transparent;
        background: #14161c;
        opacity: 0.6;
        cursor: pointer;
        flex-shrink: 0;
        transition: opacity 0.15s ease, border-color 0.15s ease;
      }
      .nb-intro-thumb:hover { opacity: 0.9; }
      .nb-intro-thumb.is-active {
        opacity: 1;
        border-color: #22c55e;
        box-shadow: 0 0 14px rgba(34, 197, 94, 0.35);
      }
      .nb-intro-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      /* Карточки характеристик */
      .nb-intro-stats {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 10px;
      }
      .nb-intro-stat {
        padding: 13px 12px;
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.09);
        background: #14161c;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .nb-intro-stat__lbl {
        font-family: var(--font-mono, monospace);
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #8a92a3;
      }
      .nb-intro-stat__val {
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 15px;
        font-weight: 900;
        line-height: 1.2;
        color: #ffffff;
      }
      .nb-intro-stat__sub {
        font-family: var(--font-mono, monospace);
        font-size: 10.5px;
        color: #8a92a3;
      }
      .nb-intro-stat--easy .nb-intro-stat__val { color: #4ade80; }
      .nb-intro-stat--medium .nb-intro-stat__val { color: #fbbf24; }
      .nb-intro-stat--hard .nb-intro-stat__val { color: #fda4af; }

      /* Описание «Зачем, почему и как» + план шагов */
      .nb-intro-info-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.95fr);
        gap: 16px;
        align-items: start;
      }
      .nb-intro-card {
        padding: 20px 22px;
        border-radius: 14px;
        border: 1px solid rgba(255, 255, 255, 0.09);
        background: #14161c;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .nb-intro-card__title {
        margin: 0;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 13px;
        font-weight: 900;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: #ffffff;
      }
      .nb-intro-desc {
        margin: 0;
        font-size: 14px;
        line-height: 1.62;
        color: rgba(235, 240, 248, 0.86);
      }
      .nb-intro-why {
        margin: 0;
        padding: 0;
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .nb-intro-why li {
        padding-left: 13px;
        border-left: 2px solid #22c55e;
        font-size: 13.5px;
        line-height: 1.55;
        color: rgba(226, 232, 240, 0.86);
      }
      .nb-intro-steps {
        margin: 0;
        padding: 0;
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .nb-intro-steps li {
        display: flex;
        align-items: baseline;
        gap: 8px;
        font-size: 13px;
        line-height: 1.45;
        color: rgba(226, 232, 240, 0.86);
      }
      .nb-intro-steps__num {
        font-family: var(--font-mono, monospace);
        font-size: 11px;
        font-weight: 700;
        color: #4ade80;
        flex-shrink: 0;
      }
      .nb-intro-designs-note {
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(56, 189, 248, 0.1);
        border: 1px solid rgba(56, 189, 248, 0.3);
        font-size: 12.5px;
        line-height: 1.48;
        color: #bae6fd;
      }
      .nb-intro-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .nb-intro-tags span {
        padding: 3px 8px;
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.09);
        font-family: var(--font-mono, monospace);
        font-size: 10.5px;
        color: #8a92a3;
      }

      /* Закреплённая нижняя панель с большой зелёной кнопкой */
      .nb-intro-footer {
        flex-shrink: 0;
        padding: 14px 20px calc(14px + env(safe-area-inset-bottom, 0px));
        background: rgba(15, 17, 23, 0.96);
        border-top: 1px solid rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(14px);
      }
      .nb-intro-footer__inner {
        max-width: 960px;
        margin: 0 auto;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .nb-intro-start-btn {
        min-width: min(420px, 100%);
        height: 54px;
        padding: 0 32px;
        border-radius: 12px;
        border: 1px solid #4ade80;
        background: linear-gradient(180deg, #22c55e 0%, #16a34a 100%);
        color: #ffffff;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 15px;
        font-weight: 900;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        box-shadow: 0 12px 34px rgba(34, 197, 94, 0.42);
        transition: transform 0.15s ease, filter 0.15s ease, box-shadow 0.15s ease;
      }
      .nb-intro-start-btn:hover {
        transform: translateY(-2px);
        filter: brightness(1.07);
        box-shadow: 0 16px 40px rgba(34, 197, 94, 0.56);
      }
      .nb-intro-start-btn:active {
        transform: translateY(0);
      }
      .nb-intro-yt-btn {
        height: 54px;
        padding: 0 18px;
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(255, 255, 255, 0.05);
        color: #ffffff;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-size: 12px;
        font-weight: 800;
        text-transform: uppercase;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        text-decoration: none;
        white-space: nowrap;
      }
      .nb-intro-yt-btn:hover {
        border-color: var(--accent-red, #e5192b);
        background: rgba(229, 25, 43, 0.16);
      }

      /* Кнопка повторного открытия обзора внутри CAD */
      .nb-reopen-intro-btn {
        border-color: rgba(34, 197, 94, 0.42) !important;
        color: #86efac !important;
        flex-shrink: 0;
      }
      .nb-reopen-intro-btn:hover {
        border-color: #22c55e !important;
        background: rgba(34, 197, 94, 0.14) !important;
      }

      @media (max-width: 900px) {
        .nb-intro-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .nb-intro-info-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 768px) {
        .cad-topbar .topbar-right {
          flex-wrap: nowrap !important;
          justify-content: flex-start !important;
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
          gap: 6px !important;
          max-width: 100%;
        }
        .cad-topbar .topbar-right::-webkit-scrollbar,
        .cad-topbar .topbar-left::-webkit-scrollbar {
          display: none;
        }
        .cad-topbar .topbar-right > *,
        .cad-topbar .topbar-left > * {
          flex-shrink: 0 !important;
        }
        .nb-reopen-intro-btn {
          padding: 0 9px !important;
          font-size: 11px !important;
          height: 32px !important;
        }
      }
      @media (max-width: 560px) {
        .cad-topbar .topbar-left,
        .cad-topbar .topbar-right {
          width: 100% !important;
          margin-left: 0 !important;
          flex-wrap: nowrap !important;
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
          justify-content: flex-start !important;
        }
      }
      @media (max-width: 600px) {
        .nb-intro-top { padding: 10px 12px; }
        .nb-intro-brand span { display: none; }
        .nb-intro-scroll { padding: 16px 12px 24px; }
        .nb-intro-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .nb-intro-card { padding: 16px; }
        .nb-intro-stage__arrow { width: 34px; height: 34px; font-size: 18px; }
        .nb-intro-start-btn { width: 100%; min-width: 0; height: 50px; font-size: 14px; padding: 0 18px; }
        .nb-intro-yt-btn { width: 100%; justify-content: center; height: 42px; }
      }
    `;
    document.head.appendChild(st);
  }

  function openLightboxForSlide(slide) {
    if (!slide?.src) return;
    const box = document.getElementById("refLightbox");
    const img = document.getElementById("refLightboxImg");
    const cap = document.getElementById("refLightboxCaption");
    const src = document.getElementById("refLightboxSource");
    if (!box || !img) return;
    img.src = slide.src;
    img.alt = slide.caption || "Скриншот постройки";
    if (cap) cap.textContent = slide.caption || "Просмотр скриншота";
    if (src) src.hidden = true;
    box.hidden = false;
  }

  function updateSlideView() {
    if (!state.overlayEl || !state.slides.length) return;
    const s = state.slides[state.slideIdx] || state.slides[0];
    const imgEl = state.overlayEl.querySelector("#nbIntroMainImg");
    const capEl = state.overlayEl.querySelector("#nbIntroCap");
    const cntEl = state.overlayEl.querySelector("#nbIntroCnt");
    if (imgEl) {
      imgEl.src = s.src;
      imgEl.alt = s.caption || state.entry?.title || "Превью чертежа";
    }
    if (capEl) capEl.textContent = s.caption || "";
    if (cntEl) cntEl.textContent = `${state.slideIdx + 1} / ${state.slides.length}`;
    state.overlayEl.querySelectorAll("[data-intro-thumb]").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.introThumb) === state.slideIdx);
    });
  }

  function goSlide(delta) {
    if (state.slides.length < 2) return;
    state.slideIdx = (state.slideIdx + delta + state.slides.length) % state.slides.length;
    updateSlideView();
  }

  function closeIntro(triggerFit = true) {
    if (!state.overlayEl || !state.open) return;
    state.open = false;
    state.overlayEl.classList.add("is-closing");
    setTimeout(() => {
      if (state.overlayEl) {
        state.overlayEl.hidden = true;
        state.overlayEl.classList.remove("is-closing");
      }
      if (triggerFit) {
        window.dispatchEvent(new Event("resize"));
        document.getElementById("fitBtn")?.click();
      }
    }, 200);
  }

  function openIntro() {
    if (!state.overlayEl) return;
    state.open = true;
    state.overlayEl.classList.remove("is-closing");
    state.overlayEl.hidden = false;
    refreshStartButtonLabel();
  }

  function refreshStartButtonLabel() {
    if (!state.overlayEl || !state.entry) return;
    const btn = state.overlayEl.querySelector("#nbIntroStartBtn");
    if (!btn) return;
    const totalSteps = Number(state.bpJson?.steps?.length || state.entry.stepsCount || 0);
    const { done } = readLocalProgress(state.entry.id);
    if (totalSteps > 0 && done >= totalSteps) {
      btn.innerHTML = `<span>✓ Построено · Открыть CAD</span><span aria-hidden="true">→</span>`;
    } else if (done > 0 && totalSteps > 0) {
      btn.innerHTML = `<span>▶ Продолжить стройку (${done}/${totalSteps})</span><span aria-hidden="true">→</span>`;
    } else {
      btn.innerHTML = `<span>▶ Начать строить</span><span aria-hidden="true">→</span>`;
    }
  }

  function injectReopenButton() {
    if (document.getElementById("nbReopenIntroBtn")) return;
    const rightBar = document.querySelector(".cad-topbar .topbar-right");
    if (!rightBar) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "nbReopenIntroBtn";
    btn.className = "tb-btn nb-reopen-intro-btn";
    btn.title = "Открыть меню обзора чертежа";
    btn.textContent = "Обзор";
    btn.addEventListener("click", openIntro);
    rightBar.insertBefore(btn, rightBar.firstChild);
  }

  function buildOverlay(entry, bpJson) {
    state.entry = entry;
    state.bpJson = bpJson;
    state.slides = collectSlides(entry, bpJson);
    state.slideIdx = 0;

    const title = bpJson?.title || entry.title || "Чертёж";
    const desc = bpJson?.description || entry.description || "";
    const whyList = Array.isArray(bpJson?.whyBuild) && bpJson.whyBuild.length
      ? bpJson.whyBuild
      : (Array.isArray(entry.whyBuild) ? entry.whyBuild : []);
    const steps = Array.isArray(bpJson?.steps) ? bpJson.steps : [];
    const stepsCount = steps.length || Number(entry.stepsCount) || 0;
    const blocksCount = Number(entry.blocksCount) || 0;
    const difficulty = entry.difficulty || "Средний";
    const buildTime = entry.buildTime || (stepsCount <= 3 ? "~5 мин" : "~30 мин");
    const mcVersion = entry.mcVersion || "1.20.1+";
    const interior = entry.interior || entry.category || "Постройка 1:1";
    const videoUrl = safeUrl(bpJson?.media?.videoUrl || entry.videoUrl || "");
    const dims = bpJson?.dimensions || entry.dimensions || null;
    const hInfo = computeHeightFromJson(bpJson);
    const dimsStr = dims
      ? (hInfo ? `${dims.x}×${dims.z}×${hInfo.totalH}` : `${dims.x}×${dims.z}`)
      : "1:1";
    const isChertogaOnly = Array.isArray(entry.sections) && entry.sections.length === 1 && entry.sections[0] === "chertoga";
    const backHref = isChertogaOnly ? "chertoga.html" : "blueprints.html";
    const backLabel = isChertogaOnly ? "← В Чертогу" : "← К чертежам";
    const tags = Array.isArray(entry.tags) ? entry.tags : (Array.isArray(bpJson?.tags) ? bpJson.tags : []);
    const matGroups = Array.isArray(bpJson?.materials) ? bpJson.materials : [];
    const matOptionsCount = matGroups.reduce((sum, g) => sum + (Array.isArray(g.options) ? g.options.length : 0), 0);

    const multiSlides = state.slides.length > 1;
    const thumbsHtml = multiSlides
      ? `<div class="nb-intro-thumbs">${state.slides.map((s, i) => `
          <button type="button" class="nb-intro-thumb ${i === 0 ? "is-active" : ""}" data-intro-thumb="${i}" aria-label="Скриншот ${i + 1}">
            <img src="${esc(s.src)}" alt="${esc(s.caption || title)}" loading="lazy" onerror="this.onerror=null;this.src='img/chertoga-cover.jpg';" />
          </button>`).join("")}</div>`
      : "";

    const whyHtml = whyList.length
      ? `<ul class="nb-intro-why">${whyList.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>`
      : "";

    const stepsHtml = steps.length
      ? `<ol class="nb-intro-steps">${steps.map((st, idx) => `
          <li>
            <span class="nb-intro-steps__num">${String(idx + 1).padStart(2, "0")}.</span>
            <span>${esc(st.title || st.name || `Шаг ${idx + 1}`)}</span>
          </li>`).join("")}</ol>`
      : `<p class="nb-intro-desc">Пошаговая инструкция с 2D-планом, разрезами и 3D-видом откроется сразу после запуска CAD.</p>`;

    const designNoteHtml = matGroups.length
      ? `<div class="nb-intro-designs-note">
          <strong>Смена материалов в CAD:</strong> доступно групп — ${matGroups.length} (вариантов: ${matOptionsCount}). Переключаются во вкладке <strong>«Дизайн»</strong> прямо во время стройки.
        </div>`
      : "";

    const overlay = document.createElement("div");
    overlay.id = "nbCadIntroOverlay";
    overlay.className = "nb-intro-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "nbIntroTitle");

    overlay.innerHTML = `
      <div class="nb-intro-top">
        <div class="nb-intro-top__left">
          <a href="${esc(backHref)}" class="nb-intro-back">${esc(backLabel)}</a>
          <span class="nb-intro-brand">
            <img src="img/logo.jpg" alt="Nesteys Build" onerror="this.style.display='none'" />
            <span>NESTEYS <span class="text-accent">BUILD</span></span>
          </span>
        </div>
        <div class="nb-intro-top__right">
          <button type="button" class="nb-intro-back" id="nbIntroOpenLocalBtn">Открыть свой JSON</button>
        </div>
      </div>

      <div class="nb-intro-scroll">
        <div class="nb-intro-container">
          <header class="nb-intro-head">
            <div class="nb-intro-badges">
              <span class="nb-intro-badge nb-intro-badge--cat">${esc(entry.category || "Проект")}</span>
              <span class="nb-intro-badge nb-intro-badge--mc">MC ${esc(mcVersion)}</span>
              ${entry.district ? `<span class="nb-intro-badge">${esc(entry.district)}</span>` : ""}
            </div>
            <h1 class="nb-intro-title" id="nbIntroTitle">${esc(title)}</h1>
          </header>

          <section class="nb-intro-gallery" aria-label="Скриншоты постройки">
            <div class="nb-intro-stage" id="nbIntroStage">
              <img src="${esc(state.slides[0].src)}" alt="${esc(title)}" class="nb-intro-stage__img" id="nbIntroMainImg" onerror="this.onerror=null;this.src='img/chertoga-cover.jpg';" />
              ${multiSlides ? `
                <button type="button" class="nb-intro-stage__arrow nb-intro-stage__arrow--prev" id="nbIntroPrev" aria-label="Предыдущий скриншот">‹</button>
                <button type="button" class="nb-intro-stage__arrow nb-intro-stage__arrow--next" id="nbIntroNext" aria-label="Следующий скриншот">›</button>
              ` : ""}
              <div class="nb-intro-stage__bar">
                <span class="nb-intro-stage__cap" id="nbIntroCap">${esc(state.slides[0].caption)}</span>
                <span class="nb-intro-stage__cnt" id="nbIntroCnt">1 / ${state.slides.length}</span>
              </div>
            </div>
            ${thumbsHtml}
          </section>

          <section class="nb-intro-stats" aria-label="Характеристики чертежа">
            <div class="nb-intro-stat">
              <span class="nb-intro-stat__lbl">Блоков</span>
              <span class="nb-intro-stat__val">${blocksCount > 0 ? esc(blocksCount.toLocaleString("ru-RU")) : "—"}</span>
              <span class="nb-intro-stat__sub">${blocksCount > 0 ? esc(formatStacks(blocksCount)) : "см. смету"}</span>
            </div>
            <div class="nb-intro-stat nb-intro-stat--${diffTone(difficulty)}">
              <span class="nb-intro-stat__lbl">Сложность</span>
              <span class="nb-intro-stat__val">${esc(difficulty)}</span>
              <span class="nb-intro-stat__sub">масштаб 1:1</span>
            </div>
            <div class="nb-intro-stat">
              <span class="nb-intro-stat__lbl">Время</span>
              <span class="nb-intro-stat__val">${esc(buildTime)}</span>
              <span class="nb-intro-stat__sub">ориентировочно</span>
            </div>
            <div class="nb-intro-stat">
              <span class="nb-intro-stat__lbl">Габариты</span>
              <span class="nb-intro-stat__val">${esc(dimsStr)}</span>
              <span class="nb-intro-stat__sub">X × Z${hInfo ? " × H" : ""} бл.</span>
            </div>
            <div class="nb-intro-stat">
              <span class="nb-intro-stat__lbl">Шагов</span>
              <span class="nb-intro-stat__val">${stepsCount || "—"}</span>
              <span class="nb-intro-stat__sub">2D + 3D гайд</span>
            </div>
            <div class="nb-intro-stat">
              <span class="nb-intro-stat__lbl">Формат</span>
              <span class="nb-intro-stat__val">${esc(interior)}</span>
              <span class="nb-intro-stat__sub">MC ${esc(mcVersion)}</span>
            </div>
          </section>

          <section class="nb-intro-info-grid">
            <article class="nb-intro-card">
              <h2 class="nb-intro-card__title">О постройке: зачем, почему и как</h2>
              ${desc ? `<p class="nb-intro-desc">${esc(desc)}</p>` : ""}
              ${whyHtml}
              ${tags.length ? `<div class="nb-intro-tags">${tags.map((t) => `<span>#${esc(t)}</span>`).join("")}</div>` : ""}
            </article>

            <aside class="nb-intro-card">
              <h2 class="nb-intro-card__title">План сборки (${stepsCount})</h2>
              ${stepsHtml}
              ${designNoteHtml}
            </aside>
          </section>
        </div>
      </div>

      <div class="nb-intro-footer">
        <div class="nb-intro-footer__inner">
          <button type="button" class="nb-intro-start-btn" id="nbIntroStartBtn">
            <span>▶ Начать строить</span>
            <span aria-hidden="true">→</span>
          </button>
          ${videoUrl ? `<a href="${esc(videoUrl)}" target="_blank" rel="noopener noreferrer" class="nb-intro-yt-btn">YouTube-выпуск ↗</a>` : ""}
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    state.overlayEl = overlay;
    state.open = true;
    refreshStartButtonLabel();

    overlay.querySelector("#nbIntroStartBtn")?.addEventListener("click", () => closeIntro(true));

    overlay.querySelector("#nbIntroOpenLocalBtn")?.addEventListener("click", () => {
      closeIntro(false);
      document.getElementById("fileInput")?.click();
    });

    overlay.querySelector("#nbIntroPrev")?.addEventListener("click", () => goSlide(-1));
    overlay.querySelector("#nbIntroNext")?.addEventListener("click", () => goSlide(1));
    overlay.querySelector("#nbIntroMainImg")?.addEventListener("click", () => {
      openLightboxForSlide(state.slides[state.slideIdx]);
    });

    overlay.querySelectorAll("[data-intro-thumb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.slideIdx = Number(btn.dataset.introThumb) || 0;
        updateSlideView();
      });
    });

    // Свайп скриншотов на телефоне
    let touchX = 0;
    const stageEl = overlay.querySelector("#nbIntroStage");
    if (stageEl && multiSlides) {
      stageEl.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) touchX = e.touches[0].clientX;
      }, { passive: true });
      stageEl.addEventListener("touchend", (e) => {
        if (!touchX || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = 0;
        if (Math.abs(dx) > 40) goSlide(dx < 0 ? 1 : -1);
      }, { passive: true });
    }

    // Клавиатурная навигация внутри обзора (не мешает CAD-горячим клавишам)
    state.keyHandler = (e) => {
      if (!state.open) return;
      const lb = document.getElementById("refLightbox");
      if (lb && !lb.hidden) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopImmediatePropagation();
        goSlide(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        e.stopImmediatePropagation();
        goSlide(1);
      } else if (e.key === "Enter" && !e.target.closest("a, button")) {
        e.preventDefault();
        closeIntro(true);
      }
    };
    window.addEventListener("keydown", state.keyHandler, true);

    injectReopenButton();
  }

  async function fetchBlueprintMediaOverride(bpId) {
    const sb = window.NesteysAuth?.getClient?.();
    if (!sb || !bpId) return null;
    try {
      const req = sb
        .from("blueprint_media")
        .select("blueprint_id, preview_url, gallery")
        .eq("blueprint_id", bpId)
        .maybeSingle();
      const timeout = new Promise((resolve) => setTimeout(() => resolve({ data: null, error: true }), 4000));
      const res = await Promise.race([req, timeout]);
      if (!res || res.error || !res.data) return null;
      return res.data;
    } catch (_) {
      return null;
    }
  }

  function applyMediaOverride(entry, ov) {
    if (!ov) return entry;
    const out = { ...entry };
    const pv = safeUrl(ov.preview_url);
    if (pv) out.preview = pv;
    if (Array.isArray(ov.gallery)) {
      const cleanGal = ov.gallery
        .map((it) => {
          if (typeof it === "string") return { src: safeUrl(it), caption: "" };
          if (it && typeof it === "object") {
            return {
              src: safeUrl(it.src || it.image),
              caption: String(it.caption || it.title || "").trim()
            };
          }
          return null;
        })
        .filter((it) => it && it.src);
      out.gallery = cleanGal;
    }
    return out;
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("skipIntro") === "1" || params.get("start") === "1") return;

    const reqId = params.get("id");
    try {
      const idxPromise = fetch(`data/index.json?_=${Date.now()}`, { cache: "no-store" });
      const earlyOvPromise = reqId ? fetchBlueprintMediaOverride(reqId) : Promise.resolve(null);
      const [idxRes, earlyOv] = await Promise.all([idxPromise, earlyOvPromise]);
      if (!idxRes.ok) return;

      const idxData = await idxRes.json();
      const list = Array.isArray(idxData?.blueprints) ? idxData.blueprints : [];
      const baseEntry = reqId ? list.find((bp) => bp.id === reqId) : list[0];
      if (!baseEntry) return;

      const ovPromise = reqId ? Promise.resolve(earlyOv) : fetchBlueprintMediaOverride(baseEntry.id);
      const bpPromise = (async () => {
        if (!baseEntry.file) return null;
        const cleanFile = safeUrl(baseEntry.file);
        if (!cleanFile) return null;
        const bpRes = await fetch(`${cleanFile}${cleanFile.includes("?") ? "&" : "?"}_=${Date.now()}`, { cache: "no-store" });
        return bpRes.ok ? bpRes.json() : null;
      })();

      const [ov, bpJson] = await Promise.all([ovPromise, bpPromise]);
      const entry = applyMediaOverride(baseEntry, ov);

      injectStyles();
      buildOverlay(entry, bpJson);
    } catch (_) {
      // Если data/index.json недоступен (например, file://), не блокируем CAD
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();