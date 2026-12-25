/* ==========================================================================
   Nesteys Build — Тёмная тема (Dark-Only) и Новогоднее оформление (js/theme.js) v5.1
   - Светлая тема полностью отключена (фиксированный data-theme="dark").
   - Сохранён совместимый API window.NesteysTheme для CAD (cad.js, furniture2d.js).
   - Кнопка [data-theme-toggle] на всех страницах превращается в «❄ Зима».
   - Включает: падающий снег, гирлянду в шапке, шапку на логотипе и сугробы
     на главных кнопках, ключевых карточках и верхней границе подвала.
   - После праздников просто поменяй WINTER_SEASON_ACTIVE на false — всё исчезнет.
   ========================================================================== */

(function () {
  "use strict";

  // Главный рубильник праздников: true — зима включена, false — всё выключено и кнопка скрыта
  const WINTER_SEASON_ACTIVE = true;

  const LEGACY_THEME_KEY = "nesteys-theme-v4";
  const WINTER_STORAGE_KEY = "nesteys-winter-2027";
  const listeners = new Set();

  const SNOW_BTN_URI = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20180%2018'%20preserveAspectRatio='none'%3E%3Cpath%20d='M4,11%20C12,3%2034,2%2056,5%20C76,8%2096,1%20124,4%20C148,7%20166,3%20176,11%20C178,13%20174,15%20168,13%20C161,11%20157,17%20151,15%20C144,13%20136,11%20124,12%20C112,13%20106,17%2098,15%20C90,13%2078,11%2062,12%20C48,13%2042,17%2034,15%20C26,13%2018,12%2010,14%20C5,15%202,13%204,11%20Z'%20fill='%23F8FAFC'/%3E%3Cpath%20d='M8,12%20C22,10%2030,14%2035,14%20C42,14%2048,11%2062,11%20C78,10%2090,12%2098,14%20C105,15%20112,11%20124,11%20C136,10%20144,12%20151,14%20C156,15%20161,10%20168,12%20C172,13%20175,12%20175,11%20C175,14%20171,15%20166,13%20C160,11%20156,17%20150,15%20C143,13%20135,11%20123,12%20C111,13%20105,17%2097,15%20C89,13%2077,11%2061,12%20C47,13%2041,17%2033,15%20C25,13%2017,12%209,14%20C6,14%206,13%208,12%20Z'%20fill='%23BAE6FD'%20opacity='0.75'/%3E%3C/svg%3E";
  const SNOW_CARD_URI = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20360%2022'%20preserveAspectRatio='none'%3E%3Cpath%20d='M8,13%20C24,3%2058,2%2096,7%20C128,11%20162,1%20206,5%20C242,8%20274,2%20312,6%20C334,8%20348,6%20354,13%20C356,16%20350,18%20342,15%20C330,11%20320,19%20308,16%20C294,13%20276,12%20256,14%20C236,16%20226,20%20214,17%20C200,13%20178,12%20154,14%20C132,16%20122,20%20110,17%20C96,13%2074,12%2052,14%20C36,16%2026,19%2016,16%20C9,14%206,15%208,13%20Z'%20fill='%23F8FAFC'/%3E%3Cpath%20d='M12,14%20C28,17%2038,14%2054,13%20C76,11%2096,12%20110,16%20C121,19%20131,15%20153,13%20C177,11%20199,12%20213,16%20C225,19%20235,15%20255,13%20C275,11%20293,12%20307,15%20C319,18%20329,11%20341,14%20C347,16%20352,15%20353,13%20C355,16%20349,18%20341,15%20C329,12%20319,19%20307,16%20C293,13%20275,12%20255,14%20C235,16%20225,20%20213,17%20C199,13%20177,12%20153,14%20C131,16%20121,20%20109,17%20C95,13%2075,12%2053,14%20C37,16%2027,19%2016,16%20C11,15%2010,14%2012,14%20Z'%20fill='%23BAE6FD'%20opacity='0.7'/%3E%3C/svg%3E";
  const SNOW_FOOTER_URI = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20400%2026'%20preserveAspectRatio='none'%3E%3Cpath%20d='M0,12%20C35,4%2075,3%20115,10%20C155,16%20195,2%20245,5%20C290,8%20320,16%20355,10%20C375,7%20388,10%20400,12%20L400,19%20C382,21%20366,17%20346,20%20C324,23%20302,17%20278,19%20C252,22%20232,25%20206,20%20C178,16%20154,23%20128,20%20C100,17%2076,24%2048,20%20C28,17%2014,20%200,19%20Z'%20fill='%23F1F5F9'/%3E%3Cpath%20d='M0,17%20C14,18%2028,15%2048,18%20C76,22%20100,15%20128,18%20C154,21%20178,14%20206,18%20C232,23%20252,20%20278,17%20C302,15%20324,21%20346,18%20C366,15%20382,19%20400,17%20L400,19%20C382,21%20366,17%20346,20%20C324,23%20302,17%20278,19%20C252,22%20232,25%20206,20%20C178,16%20154,23%20128,20%20C100,17%2076,24%2048,20%20C28,17%2014,20%200,19%20Z'%20fill='%23BAE6FD'%20opacity='0.8'/%3E%3C/svg%3E";

  // Жёстко фиксируем тёмную тему и чистим старый выбор "light" из памяти браузера
  document.documentElement.setAttribute("data-theme", "dark");
  try { window.localStorage.removeItem(LEGACY_THEME_KEY); } catch (_) {}

  // Сразу прячем кнопку до инициализации DOM, чтобы не мигала старая надпись «Светлая»
  (function injectCriticalStyle() {
    const st = document.createElement("style");
    st.id = "nbThemeCritical";
    st.textContent = WINTER_SEASON_ACTIVE
      ? `[data-theme-toggle]:not(.is-winter-ready) { opacity: 0; pointer-events: none; }`
      : `[data-theme-toggle] { display: none !important; }`;
    (document.head || document.documentElement).appendChild(st);
  })();

  function getSavedWinter() {
    if (!WINTER_SEASON_ACTIVE) return false;
    try {
      const saved = window.localStorage.getItem(WINTER_STORAGE_KEY);
      if (saved === "off") return false;
      if (saved === "on") return true;
    } catch (_) {}
    return true;
  }

  let winterEnabled = getSavedWinter();
  let snowRaf = null;
  let snowCanvas = null;
  let snowFlakes = [];
  let snowResizeHandler = null;
  let snowVisHandler = null;

  // Совместимый API темы для 2D/3D CAD-движка (всегда "dark")
  window.NesteysTheme = {
    get() { return "dark"; },
    set() { document.documentElement.setAttribute("data-theme", "dark"); },
    toggle() { document.documentElement.setAttribute("data-theme", "dark"); },
    subscribe(fn) {
      if (typeof fn === "function") listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

  function injectWinterStyles() {
    if (document.getElementById("nbWinterStyles")) return;
    const st = document.createElement("style");
    st.id = "nbWinterStyles";
    st.textContent = `
      /* Кнопка зимнего режима в шапке */
      [data-theme-toggle].is-winter-ready {
        opacity: 1;
        pointer-events: auto;
        transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
      }
      [data-theme-toggle].is-winter-on {
        border-color: rgba(56, 189, 248, 0.55) !important;
        background: rgba(56, 189, 248, 0.14) !important;
        color: #e0f2fe !important;
        box-shadow: 0 0 14px rgba(56, 189, 248, 0.18);
      }
      [data-theme-toggle].is-winter-on .theme-toggle__icon {
        color: #7dd3fc;
      }

      /* Полотно со снегом поверх фона, не мешает кликам */
      #nbSnowCanvas {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 55;
      }

      /* Новогодняя гирлянда вдоль верхнего края шапки */
      .nb-garland {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 18px;
        pointer-events: none;
        z-index: 75;
        display: flex;
        justify-content: space-between;
        padding: 0 18px;
        overflow: hidden;
      }
      .nb-garland::before {
        content: "";
        position: absolute;
        top: 3px;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.18), rgba(255,255,255,0.06));
      }
      .nb-garland__bulb {
        position: relative;
        width: 7px;
        height: 10px;
        margin-top: 4px;
        border-radius: 50% 50% 55% 55%;
        background: var(--bulb-color, #ffd166);
        box-shadow: 0 0 8px 1px var(--bulb-color, #ffd166);
        opacity: 0.92;
        animation: nbBulbGlow 2.4s ease-in-out infinite alternate;
        animation-delay: var(--bulb-delay, 0s);
        flex-shrink: 0;
      }
      .nb-garland__bulb::before {
        content: "";
        position: absolute;
        top: -3px;
        left: 1.5px;
        width: 4px;
        height: 3px;
        border-radius: 1px;
        background: #272a34;
      }
      body.cad-page .nb-garland {
        height: 12px;
        opacity: 0.78;
      }
      body.cad-page .nb-garland__bulb {
        width: 5px;
        height: 7px;
        margin-top: 3px;
      }

      @keyframes nbBulbGlow {
        0% { opacity: 0.42; transform: scale(0.92); filter: brightness(0.85); }
        100% { opacity: 1; transform: scale(1.06); filter: brightness(1.18); }
      }

      /* Шапочка Деда Мороза на логотипе NESTEYS BUILD */
      .brand,
      .topbar-brand {
        position: relative;
      }
      .nb-santa-hat {
        position: absolute;
        top: -10px;
        left: -7px;
        width: 24px;
        height: 20px;
        pointer-events: none;
        transform: rotate(-16deg);
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45));
        z-index: 3;
      }
      .topbar-brand .nb-santa-hat {
        top: -7px;
        left: -3px;
        width: 18px;
        height: 15px;
      }

      /* ================================================================
         СУГРОБЫ НА КНОПКАХ, КАРТОЧКАХ И ПОДВАЛЕ (только в зимнем режиме)
         ================================================================ */

      /* 1. Снежная шапочка на главных красных кнопках (вне CAD и модалок) */
      html.is-winter-mode body:not(.cad-page) .btn--primary {
        position: relative;
      }
      html.is-winter-mode body:not(.cad-page) .btn--primary::before {
        content: "";
        position: absolute;
        top: -6px;
        left: 4px;
        right: 4px;
        height: 12px;
        background-image: url("${SNOW_BTN_URI}");
        background-repeat: no-repeat;
        background-size: 100% 100%;
        pointer-events: none;
        filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35));
        z-index: 2;
      }
      html.is-winter-mode body:not(.cad-page) .btn--primary.btn--small::before {
        top: -4px;
        left: 3px;
        right: 3px;
        height: 9px;
      }
      /* Убираем снег с кнопок в модалках и внутри карточек, у которых уже есть свой сугроб сверху */
      html.is-winter-mode .nb-modal .btn--primary::before,
      html.is-winter-mode .tool-modal .btn--primary::before,
      html.is-winter-mode .yt-banner-card .btn--primary::before,
      html.is-winter-mode .step-cta-card .btn--primary::before,
      html.is-winter-mode .tool-hub-card .btn--primary::before {
        display: none;
      }

      /* 2. Сугробы на ключевых карточках (статистика, «Начать строить», YouTube-баннер, карточки инструментов) */
      html.is-winter-mode .hero-stats,
      html.is-winter-mode .step-cta-card,
      html.is-winter-mode .yt-banner-card,
      html.is-winter-mode .tool-hub-card {
        position: relative;
      }
      html.is-winter-mode .hero-stats::before,
      html.is-winter-mode .step-cta-card::before,
      html.is-winter-mode .yt-banner-card::before,
      html.is-winter-mode .tool-hub-card::before {
        content: "";
        position: absolute;
        top: -9px;
        left: 10px;
        right: 10px;
        height: 17px;
        background-image: url("${SNOW_CARD_URI}");
        background-repeat: no-repeat;
        background-size: 100% 100%;
        pointer-events: none;
        filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.4));
        z-index: 2;
      }
      html.is-winter-mode .yt-banner-card::before {
        top: -10px;
        height: 19px;
      }

      /* 3. Заснеженный край (бесшовный сугроб) вдоль всей верхней границы подвала */
      html.is-winter-mode .site-footer {
        position: relative;
        border-top-color: rgba(186, 230, 253, 0.22);
      }
      html.is-winter-mode .site-footer::before {
        content: "";
        position: absolute;
        top: -14px;
        left: 0;
        right: 0;
        height: 24px;
        background-image: url("${SNOW_FOOTER_URI}");
        background-repeat: repeat-x;
        background-size: 400px 24px;
        pointer-events: none;
        filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.42));
        z-index: 3;
      }

      html:not(.is-winter-mode) .nb-garland,
      html:not(.is-winter-mode) .nb-santa-hat,
      html:not(.is-winter-mode) #nbSnowCanvas {
        display: none !important;
      }

      @media (prefers-reduced-motion: reduce) {
        .nb-garland__bulb { animation: none !important; opacity: 0.85; }
      }
      @media (max-width: 680px) {
        .nb-garland { padding: 0 8px; }
        .nb-garland__bulb:nth-child(even) { display: none; }
        html.is-winter-mode .site-footer::before {
          top: -11px;
          height: 19px;
          background-size: 300px 19px;
        }
      }
    `;
    document.head.appendChild(st);
  }

  function ensureGarlandAndHat() {
    if (!document.getElementById("nbWinterGarland")) {
      const garland = document.createElement("div");
      garland.id = "nbWinterGarland";
      garland.className = "nb-garland";
      garland.setAttribute("aria-hidden", "true");
      const colors = ["#E5192B", "#FFD166", "#38BDF8", "#22C55E"];
      const count = 24;
      let html = "";
      for (let i = 0; i < count; i++) {
        const col = colors[i % colors.length];
        const delay = ((i % 5) * 0.42).toFixed(2);
        html += `<span class="nb-garland__bulb" style="--bulb-color:${col};--bulb-delay:${delay}s;"></span>`;
      }
      garland.innerHTML = html;
      document.body.appendChild(garland);
    }

    const hatSvg = `
      <svg class="nb-santa-hat" viewBox="0 0 36 28" fill="none" aria-hidden="true">
        <path d="M5 20C7 9 16 3 27 5C29 5.4 31 7 32 9C27 8.5 23 11 21 15L24 20H5Z" fill="#E5192B"/>
        <path d="M7 18C10 10 17 6 25 6.8" stroke="#FF4D5E" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>
        <rect x="3" y="18.5" width="23" height="5.5" rx="2.75" fill="#F8FAFC"/>
        <circle cx="31.5" cy="9.5" r="3.4" fill="#F8FAFC"/>
      </svg>
    `;
    document.querySelectorAll(".site-header .brand, .cad-topbar .topbar-brand").forEach((el) => {
      if (!el.querySelector(".nb-santa-hat")) {
        el.insertAdjacentHTML("beforeend", hatSvg);
      }
    });
  }

  function stopSnow() {
    if (snowRaf) {
      cancelAnimationFrame(snowRaf);
      snowRaf = null;
    }
    if (snowResizeHandler) {
      window.removeEventListener("resize", snowResizeHandler);
      snowResizeHandler = null;
    }
    if (snowVisHandler) {
      document.removeEventListener("visibilitychange", snowVisHandler);
      snowVisHandler = null;
    }
    if (snowCanvas) {
      snowCanvas.remove();
      snowCanvas = null;
    }
    snowFlakes = [];
  }

  function startSnow() {
    // В CAD-мастерской снег на холсте не включаем, чтобы не мешать считать клетки
    if (document.body.classList.contains("cad-page")) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (snowCanvas) return;

    const canvas = document.createElement("canvas");
    canvas.id = "nbSnowCanvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    snowCanvas = canvas;

    const ctx = canvas.getContext("2d");
    if (!ctx) { stopSnow(); return; }

    let w = 0, h = 0;

    function initFlakes() {
      const isMobile = window.innerWidth <= 768;
      const targetCount = isMobile ? 24 : 52;
      snowFlakes = [];
      for (let i = 0; i < targetCount; i++) {
        snowFlakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.1 + Math.random() * 2.1,
          vy: 0.45 + Math.random() * 0.95,
          vx: (Math.random() - 0.5) * 0.45,
          sway: Math.random() * Math.PI * 2,
          swaySpeed: 0.008 + Math.random() * 0.014,
          alpha: 0.25 + Math.random() * 0.5
        });
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!snowFlakes.length) initFlakes();
    }

    function tick() {
      if (!snowCanvas || !winterEnabled) { snowRaf = null; return; }
      if (document.hidden) {
        snowRaf = requestAnimationFrame(tick);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < snowFlakes.length; i++) {
        const f = snowFlakes[i];
        f.sway += f.swaySpeed;
        f.x += f.vx + Math.sin(f.sway) * 0.35;
        f.y += f.vy;
        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        } else if (f.x < -6) {
          f.x = w + 6;
        } else if (f.x > w + 6) {
          f.x = -6;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 244, 255, ${f.alpha.toFixed(2)})`;
        ctx.fill();
      }
      snowRaf = requestAnimationFrame(tick);
    }

    resize();
    snowResizeHandler = resize;
    snowVisHandler = () => {
      if (!document.hidden && winterEnabled && !snowRaf && snowCanvas) {
        snowRaf = requestAnimationFrame(tick);
      }
    };
    window.addEventListener("resize", snowResizeHandler, { passive: true });
    document.addEventListener("visibilitychange", snowVisHandler);
    snowRaf = requestAnimationFrame(tick);
  }

  function syncWinterButtons() {
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      if (!WINTER_SEASON_ACTIVE) {
        btn.hidden = true;
        return;
      }
      btn.hidden = false;
      btn.classList.add("is-winter-ready");
      btn.classList.toggle("is-winter-on", winterEnabled);
      btn.setAttribute("aria-pressed", String(winterEnabled));
      btn.title = winterEnabled ? "Отключить новогоднее оформление" : "Включить новогоднее оформление";
      const icon = btn.querySelector(".theme-toggle__icon");
      const label = btn.querySelector(".theme-toggle__label");
      if (icon) icon.textContent = "❄";
      if (label) label.textContent = winterEnabled ? "Зима" : "Без снега";
    });
  }

  function applyWinter(next, persist = true) {
    winterEnabled = WINTER_SEASON_ACTIVE && Boolean(next);
    document.documentElement.classList.toggle("is-winter-mode", winterEnabled);
    if (persist && WINTER_SEASON_ACTIVE) {
      try { window.localStorage.setItem(WINTER_STORAGE_KEY, winterEnabled ? "on" : "off"); } catch (_) {}
    }
    syncWinterButtons();
    if (winterEnabled) {
      ensureGarlandAndHat();
      startSnow();
    } else {
      stopSnow();
    }
  }

  window.NesteysWinter = {
    isSeasonActive: () => WINTER_SEASON_ACTIVE,
    isEnabled: () => winterEnabled,
    set: (v) => applyWinter(v, true),
    toggle: () => applyWinter(!winterEnabled, true)
  };

  document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.setAttribute("data-theme", "dark");

    if (WINTER_SEASON_ACTIVE) {
      injectWinterStyles();
      document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => applyWinter(!winterEnabled, true));
      });
      applyWinter(winterEnabled, false);
    } else {
      syncWinterButtons();
    }

    // Прозрачная шапка плавно темнеет при прокрутке
    const header = document.querySelector(".site-header");
    if (header && !header.classList.contains("site-header--solid")) {
      const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    // Мобильное бургер-меню
    const burger = document.getElementById("navBurger");
    const nav = document.getElementById("headerNav");
    if (burger && nav) {
      burger.addEventListener("click", () => {
        const open = nav.classList.toggle("is-open");
        burger.setAttribute("aria-expanded", String(open));
        burger.textContent = open ? "×" : "☰";
      });
    }
  });
})();
