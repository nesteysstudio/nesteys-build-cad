/* ==========================================================================
   Nesteys Build — Тёмная тема (Dark-Only) и Новогоднее оформление (js/theme.js) v5.0
   - Светлая тема полностью отключена (фиксированный data-theme="dark").
   - Сохранён совместимый API window.NesteysTheme для CAD (cad.js, furniture2d.js).
   - Кнопка [data-theme-toggle] на всех страницах превращается в «❄ Зима».
   - Чтобы выключить новогоднее оформление после праздников на всём сайте сразу,
     просто поменяй WINTER_SEASON_ACTIVE на false.
   ========================================================================== */

(function () {
  "use strict";

  // Главный рубильник праздников: true — зима включена, false — всё выключено и кнопка скрыта
  const WINTER_SEASON_ACTIVE = true;

  const LEGACY_THEME_KEY = "nesteys-theme-v4";
  const WINTER_STORAGE_KEY = "nesteys-winter-2027";
  const listeners = new Set();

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
