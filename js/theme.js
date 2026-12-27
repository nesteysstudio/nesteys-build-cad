/* ==========================================================================
   Nesteys Build — Тёмная тема, Зима, Метрика, Админка и Мобильная адаптация
   (js/theme.js) v5.7
   - Светлая тема отключена (фиксированный data-theme="dark").
   - Совместимый API window.NesteysTheme для CAD (cad.js, furniture2d.js).
   - Подключает Яндекс.Метрику на всех страницах (укажи YANDEX_METRIKA_ID).
   - Читает настройки site_settings из Supabase: зимний сезон, полосу
     объявления на всех страницах и промо-баннер на главной (index.html).
   - Автоматически подключает ленту новостей js/news.js на главной странице.
   - Показывает кнопку «Админ» в шапке и в меню ТОЛЬКО администраторам.
   - v5.5: полноэкранное стеклянное мобильное меню без наложения кнопок
     фона, аккуратные карточки пунктов, блокировка скролла и автозакрытие.
   - v5.6: автоматическое добавление пункта «Новости» (news.html) в шапку
     и подвал всех страниц с подсветкой активного раздела.
   - v5.7: подключён счётчик Яндекс.Метрики (115938690) с актуальным tag.js?id=.
   ========================================================================== */

(function () {
  "use strict";

  // 1. Запасной рубильник зимнего сезона (переопределяется из админ-панели Supabase)
  let winterSeasonActive = true;

  // 2. ЯНДЕКС.МЕТРИКА: подключённый счётчик Nesteys Build
  const YANDEX_METRIKA_ID = 115938690;

  // 3. Запасные настройки промо-баннера (переопределяются из админ-панели Supabase)
  let holidayBannerConfig = {
    enabled: true,
    badge: "❄ НОВОГОДНИЙ АПДЕЙТ 2027",
    title: "Новогодний выпуск и зимние новинки на сайте",
    text: "Добавили зимние палитры с командами WorldEdit и открыли голосование за следующий пошаговый чертёж 1:1 для города Чертога.",
    primaryText: "Голосовать за чертёж →",
    primaryHref: "blueprints.html#vote",
    secondaryText: "Зимние палитры",
    secondaryHref: "palette.html",
    youtubeText: "Выпуск на YouTube",
    youtubeHref: "https://www.youtube.com/@nesteysbuild"
  };

  let announcementConfig = {
    enabled: false,
    text: "",
    linkText: "",
    linkUrl: ""
  };

  const LEGACY_THEME_KEY = "nesteys-theme-v4";
  const WINTER_STORAGE_KEY = "nesteys-winter-2027";
  const BANNER_DISMISS_KEY = "nesteys-holiday-banner-2027-closed";
  const ANN_DISMISS_KEY = "nesteys-ann-bar-closed";
  const listeners = new Set();

  const SNOW_BTN_URI = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20180%2018'%20preserveAspectRatio='none'%3E%3Cpath%20d='M4,11%20C12,3%2034,2%2056,5%20C76,8%2096,1%20124,4%20C148,7%20166,3%20176,11%20C178,13%20174,15%20168,13%20C161,11%20157,17%20151,15%20C144,13%20136,11%20124,12%20C112,13%20106,17%2098,15%20C90,13%2078,11%2062,12%20C48,13%2042,17%2034,15%20C26,13%2018,12%2010,14%20C5,15%202,13%204,11%20Z'%20fill='%23F8FAFC'/%3E%3Cpath%20d='M8,12%20C22,10%2030,14%2035,14%20C42,14%2048,11%2062,11%20C78,10%2090,12%2098,14%20C105,15%20112,11%20124,11%20C136,10%20144,12%20151,14%20C156,15%20161,10%20168,12%20C172,13%20175,12%20175,11%20C175,14%20171,15%20166,13%20C160,11%20156,17%20150,15%20C143,13%20135,11%20123,12%20C111,13%20105,17%2097,15%20C89,13%2077,11%2061,12%20C47,13%2041,17%2033,15%20C25,13%2017,12%209,14%20C6,14%206,13%208,12%20Z'%20fill='%23BAE6FD'%20opacity='0.75'/%3E%3C/svg%3E";
  const SNOW_CARD_URI = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20360%2022'%20preserveAspectRatio='none'%3E%3Cpath%20d='M8,13%20C24,3%2058,2%2096,7%20C128,11%20162,1%20206,5%20C242,8%20274,2%20312,6%20C334,8%20348,6%20354,13%20C356,16%20350,18%20342,15%20C330,11%20320,19%20308,16%20C294,13%20276,12%20256,14%20C236,16%20226,20%20214,17%20C200,13%20178,12%20154,14%20C132,16%20122,20%20110,17%20C96,13%2074,12%2052,14%20C36,16%2026,19%2016,16%20C9,14%206,15%208,13%20Z'%20fill='%23F8FAFC'/%3E%3Cpath%20d='M12,14%20C28,17%2038,14%2054,13%20C76,11%2096,12%20110,16%20C121,19%20131,15%20153,13%20C177,11%20199,12%20213,16%20C225,19%20235,15%20255,13%20C275,11%20293,12%20307,15%20C319,18%20329,11%20341,14%20C347,16%20352,15%20353,13%20C355,16%20349,18%20341,15%20C329,12%20319,19%20307,16%20C293,13%20275,12%20255,14%20C235,16%20225,20%20213,17%20C199,13%20177,12%20153,14%20C131,16%20121,20%20109,17%20C95,13%2075,12%2053,14%20C37,16%2027,19%2016,16%20C11,15%2010,14%2012,14%20Z'%20fill='%23BAE6FD'%20opacity='0.7'/%3E%3C/svg%3E";
  const SNOW_FOOTER_URI = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20400%2026'%20preserveAspectRatio='none'%3E%3Cpath%20d='M0,12%20C35,4%2075,3%20115,10%20C155,16%20195,2%20245,5%20C290,8%20320,16%20355,10%20C375,7%20388,10%20400,12%20L400,19%20C382,21%20366,17%20346,20%20C324,23%20302,17%20278,19%20C252,22%20232,25%20206,20%20C178,16%20154,23%20128,20%20C100,17%2076,24%2048,20%20C28,17%2014,20%200,19%20Z'%20fill='%23F1F5F9'/%3E%3Cpath%20d='M0,17%20C14,18%2028,15%2048,18%20C76,22%20100,15%20128,18%20C154,21%20178,14%20206,18%20C232,23%20252,20%20278,17%20C302,15%20324,21%20346,18%20C366,15%20382,19%20400,17%20L400,19%20C382,21%20366,17%20346,20%20C324,23%20302,17%20278,19%20C252,22%20232,25%20206,20%20C178,16%20154,23%20128,20%20C100,17%2076,24%2048,20%20C28,17%2014,20%200,19%20Z'%20fill='%23BAE6FD'%20opacity='0.8'/%3E%3C/svg%3E";

  document.documentElement.setAttribute("data-theme", "dark");
  try { window.localStorage.removeItem(LEGACY_THEME_KEY); } catch (_) {}

  // ---- Яндекс.Метрика ----
  function initYandexMetrika() {
    const id = Number(YANDEX_METRIKA_ID);
    if (!Number.isInteger(id) || id <= 0) return;
    const host = window.location.hostname;
    if (window.location.protocol === "file:" || host === "localhost" || host === "127.0.0.1") return;
    if (window.__nbYmLoaded) return;
    window.__nbYmLoaded = true;

    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (let j = 0; j < document.scripts.length; j++) {
        if (document.scripts[j].src === r) return;
      }
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      if (a && a.parentNode) a.parentNode.insertBefore(k, a);
      else (e.head || e.documentElement).appendChild(k);
    })(window, document, "script", `https://mc.yandex.ru/metrika/tag.js?id=${id}`, "ym");

    window.ym(id, "init", {
      ssr: true,
      webvisor: true,
      clickmap: true,
      ecommerce: "dataLayer",
      referrer: document.referrer,
      url: window.location.href,
      accurateTrackBounce: true,
      trackLinks: true
    });
  }
  initYandexMetrika();

  (function injectCriticalStyle() {
    const st = document.createElement("style");
    st.id = "nbThemeCritical";
    st.textContent = `[data-theme-toggle]:not(.is-winter-ready) { opacity: 0; pointer-events: none; }`;
    (document.head || document.documentElement).appendChild(st);
  })();

  function getSavedWinterPref() {
    try {
      const saved = window.localStorage.getItem(WINTER_STORAGE_KEY);
      if (saved === "off") return false;
      if (saved === "on") return true;
    } catch (_) {}
    return true;
  }

  let winterEnabled = winterSeasonActive && getSavedWinterPref();
  let snowRaf = null;
  let snowCanvas = null;
  let snowFlakes = [];
  let snowResizeHandler = null;
  let snowVisHandler = null;
  let settingsLoadedOnce = false;

  window.NesteysTheme = {
    get() { return "dark"; },
    set() { document.documentElement.setAttribute("data-theme", "dark"); },
    toggle() { document.documentElement.setAttribute("data-theme", "dark"); },
    subscribe(fn) {
      if (typeof fn === "function") listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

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

  function injectWinterStyles() {
    if (document.getElementById("nbWinterStyles")) return;
    const st = document.createElement("style");
    st.id = "nbWinterStyles";
    st.textContent = `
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
      [data-theme-toggle].is-winter-on .theme-toggle__icon { color: #7dd3fc; }

      /* Кнопка входа в админ-панель (видна только админам) */
      .nb-admin-btn {
        height: 36px;
        padding: 0 11px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        border-radius: var(--radius-sm, 8px);
        border: 1px solid rgba(229, 25, 43, 0.55);
        background: rgba(229, 25, 43, 0.16);
        color: #fecdd3;
        font-family: var(--font-mono, monospace);
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        white-space: nowrap;
        flex-shrink: 0;
        transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
      }
      .nb-admin-btn:hover {
        background: rgba(229, 25, 43, 0.3);
        border-color: var(--accent-red, #e5192b);
        color: #ffffff;
      }
      body.cad-page .nb-admin-btn { height: 34px; padding: 0 9px; }

      /* Пункты, которые показываются только внутри мобильного бургер-меню */
      .nb-mobile-nav-item,
      .nb-mobile-nav-divider { display: none; }

      /* Мобильные кнопки возврата в CAD (на ПК скрыты) */
      .nb-cad-mobile-nav { display: none !important; }

      /* Блокировка скролла при открытом мобильном меню */
      body.nb-nav-open { overflow: hidden !important; }

      /* Полоса объявления (из админки) */
      .nb-ann-bar {
        position: fixed;
        top: 76px;
        left: 0;
        right: 0;
        z-index: 58;
        padding: 9px 44px 9px 16px;
        background: linear-gradient(90deg, rgba(229, 25, 43, 0.94) 0%, rgba(185, 28, 45, 0.94) 100%);
        backdrop-filter: blur(10px);
        color: #ffffff;
        font-size: 13px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px;
        text-align: center;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
      }
      .nb-ann-bar__link {
        padding: 3px 10px;
        border-radius: 99px;
        background: rgba(255, 255, 255, 0.18);
        color: #ffffff;
        font-family: var(--font-mono, monospace);
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
      }
      .nb-ann-bar__link:hover { background: rgba(255, 255, 255, 0.3); }
      .nb-ann-bar__close {
        position: absolute;
        right: 10px;
        top: 50%;
        transform: translateY(-50%);
        width: 26px;
        height: 26px;
        border-radius: 6px;
        border: 0;
        background: rgba(0, 0, 0, 0.22);
        color: #ffffff;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
      }

      #nbSnowCanvas {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 55;
      }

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
      body.cad-page .nb-garland { height: 12px; opacity: 0.78; }
      body.cad-page .nb-garland__bulb { width: 5px; height: 7px; margin-top: 3px; }

      @keyframes nbBulbGlow {
        0% { opacity: 0.42; transform: scale(0.92); filter: brightness(0.85); }
        100% { opacity: 1; transform: scale(1.06); filter: brightness(1.18); }
      }

      .brand, .topbar-brand { position: relative; }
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
      .topbar-brand .nb-santa-hat { top: -7px; left: -3px; width: 18px; height: 15px; }

      /* Промо / праздничный баннер на главной */
      .nb-holiday-section { padding: 28px 0 4px; }
      .nb-holiday-banner {
        position: relative;
        padding: 22px 26px;
        border-radius: var(--radius-lg, 16px);
        border: 1px solid rgba(56, 189, 248, 0.32);
        background:
          radial-gradient(circle at 12% 20%, rgba(56, 189, 248, 0.16), transparent 46%),
          radial-gradient(circle at 88% 80%, rgba(229, 25, 43, 0.16), transparent 48%),
          linear-gradient(135deg, rgba(19, 24, 36, 0.96) 0%, rgba(15, 17, 24, 0.96) 100%);
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.36);
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 18px;
      }
      .nb-holiday-banner__info {
        max-width: 620px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-right: 24px;
      }
      .nb-holiday-banner__badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        width: fit-content;
        padding: 4px 10px;
        border-radius: 99px;
        border: 1px solid rgba(56, 189, 248, 0.42);
        background: rgba(56, 189, 248, 0.14);
        color: #bae6fd;
        font-family: var(--font-mono, monospace);
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }
      .nb-holiday-banner__title {
        margin: 2px 0 0;
        font-family: var(--font-display, "Montserrat", system-ui, sans-serif);
        font-weight: 900;
        font-size: clamp(18px, 2.2vw, 23px);
        line-height: 1.2;
        text-transform: uppercase;
        color: #ffffff;
      }
      .nb-holiday-banner__text {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.55;
        color: rgba(226, 232, 240, 0.8);
      }
      .nb-holiday-banner__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .nb-holiday-banner__close {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 28px;
        height: 28px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.04);
        color: rgba(226, 232, 240, 0.72);
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .nb-holiday-banner__close:hover {
        border-color: rgba(255, 255, 255, 0.3);
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
      }

      /* Сугробы на кнопках, карточках и подвале (только при активном зимнем режиме) */
      html.is-winter-mode body:not(.cad-page) .btn--primary { position: relative; }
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
      html.is-winter-mode .nb-modal .btn--primary::before,
      html.is-winter-mode .tool-modal .btn--primary::before,
      html.is-winter-mode .yt-banner-card .btn--primary::before,
      html.is-winter-mode .step-cta-card .btn--primary::before,
      html.is-winter-mode .tool-hub-card .btn--primary::before,
      html.is-winter-mode .nb-holiday-banner .btn--primary::before,
      html.is-winter-mode .header-nav .btn--primary::before {
        display: none;
      }

      html.is-winter-mode .hero-stats,
      html.is-winter-mode .step-cta-card,
      html.is-winter-mode .yt-banner-card,
      html.is-winter-mode .tool-hub-card,
      html.is-winter-mode .nb-holiday-banner { position: relative; }
      html.is-winter-mode .hero-stats::before,
      html.is-winter-mode .step-cta-card::before,
      html.is-winter-mode .yt-banner-card::before,
      html.is-winter-mode .tool-hub-card::before,
      html.is-winter-mode .nb-holiday-banner::before {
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
      html.is-winter-mode .yt-banner-card::before,
      html.is-winter-mode .nb-holiday-banner::before { top: -10px; height: 19px; }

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
      html:not(.is-winter-mode) #nbSnowCanvas { display: none !important; }

      /* ================================================================
         МОБИЛЬНАЯ АДАПТАЦИЯ ШАПКИ, МЕНЮ И CAD-МАСТЕРСКОЙ (v5.5)
         ================================================================ */

      /* 1. Мобильная навигация внутри CAD (возврат на главную и в каталог) */
      @media (max-width: 960px) {
        body.cad-page .cad-topbar .topbar-left {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: nowrap;
        }
        body.cad-page .nb-cad-mobile-nav {
          display: inline-flex !important;
          align-items: center;
          gap: 5px;
          height: 34px;
          padding: 0 10px;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
          text-decoration: none;
        }
        body.cad-page .nb-cad-mobile-nav--home {
          border-color: rgba(229, 25, 43, 0.45);
          background: rgba(229, 25, 43, 0.14);
          color: #ffffff;
        }
        body.cad-page #toggleLeftMobile {
          margin-left: auto;
        }
        body.cad-page .cad-topbar .topbar-right {
          width: 100%;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          justify-content: flex-start;
        }
        body.cad-page .cad-topbar .theme-toggle {
          width: 34px;
          padding: 0;
          justify-content: center;
        }
        body.cad-page .cad-topbar .theme-toggle .theme-toggle__label {
          display: none;
        }
        body.cad-page .cad-topbar .nb-admin-btn {
          width: 34px;
          padding: 0;
        }
        body.cad-page .cad-topbar .nb-admin-btn .nb-admin-btn__label {
          display: none;
        }
      }

      /* 2. Планшет и телефон: шапка сайта не вылезает за правый край */
      @media (max-width: 1080px) {
        .site-header .header-yt-btn span { display: none; }
        .site-header .theme-toggle .theme-toggle__label { display: none; }
        .site-header .theme-toggle {
          width: 36px;
          padding: 0;
          justify-content: center;
        }
      }

      @media (max-width: 900px) {
        body:not(.cad-page) { overflow-x: clip; }
        .site-header { height: 66px; }
        body.nb-nav-open .site-header {
          background: rgba(11, 12, 16, 0.98) !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        }
        .nb-ann-bar { top: 66px; }
        .site-header .container {
          padding-left: 14px;
          padding-right: 14px;
        }
        .site-header .header-inner {
          gap: 8px;
          min-width: 0;
        }
        .site-header .brand {
          font-size: 13px;
          gap: 8px;
          min-width: 0;
        }
        .site-header .brand__logo {
          width: 30px;
          height: 30px;
          flex-shrink: 0;
        }
        .site-header .header-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-left: auto;
          flex-shrink: 0;
        }
        .site-header .header-actions .header-yt-btn,
        .site-header .header-actions > a.btn--primary {
          display: none !important;
        }
        .site-header .theme-toggle {
          width: 34px;
          height: 34px;
          padding: 0;
          justify-content: center;
        }
        .site-header .nb-admin-btn {
          width: 34px;
          height: 34px;
          padding: 0;
        }
        .site-header .nb-admin-btn .nb-admin-btn__label {
          display: none;
        }
        .site-header .nav-burger {
          width: 36px;
          height: 36px;
          flex-shrink: 0;
        }
        .site-header .header-actions .nb-auth-btn,
        .site-header .header-actions .nb-user-btn,
        .site-header .header-actions .nb-auth-trigger {
          height: 34px !important;
          padding: 0 9px !important;
          font-size: 11px !important;
          max-width: 108px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Полноэкранное стеклянное мобильное меню (v5.5) */
        .site-header .header-nav.is-open {
          position: fixed !important;
          top: 66px !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          height: calc(100dvh - 66px) !important;
          padding: 18px 16px 32px !important;
          background: rgba(11, 12, 16, 0.96) !important;
          backdrop-filter: blur(18px) !important;
          -webkit-backdrop-filter: blur(18px) !important;
          border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
          border-bottom: none !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          gap: 6px !important;
          overflow-y: auto !important;
          z-index: 70 !important;
          box-shadow: none !important;
        }
        .site-header .header-nav.is-open .header-nav__link {
          width: 100% !important;
          padding: 13px 16px !important;
          border-radius: 12px !important;
          border: 1px solid transparent !important;
          background: rgba(255, 255, 255, 0.025) !important;
          font-size: 14px !important;
          font-weight: 700 !important;
          letter-spacing: 0.05em !important;
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          color: rgba(235, 240, 248, 0.88) !important;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease !important;
        }
        .site-header .header-nav.is-open .header-nav__link::after {
          display: none !important;
          content: none !important;
        }
        .site-header .header-nav.is-open .header-nav__link:hover {
          background: rgba(255, 255, 255, 0.06) !important;
          color: #ffffff !important;
        }
        .site-header .header-nav.is-open .header-nav__link.is-active {
          background: rgba(229, 25, 43, 0.14) !important;
          border-color: rgba(229, 25, 43, 0.42) !important;
          color: #ffffff !important;
          box-shadow: inset 3px 0 0 var(--accent-red, #e5192b) !important;
        }
        .site-header .header-nav.is-open .nb-mobile-nav-divider {
          display: block !important;
          height: 1px;
          margin: 10px 4px;
          background: rgba(255, 255, 255, 0.09);
          flex-shrink: 0;
        }
        .site-header .header-nav.is-open .nb-mobile-nav-item {
          display: flex !important;
        }
        .site-header .header-nav.is-open .nb-mobile-nav-item--yt {
          background: rgba(255, 255, 255, 0.04) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          color: #ffffff !important;
        }
        .site-header .header-nav.is-open .nb-mobile-nav-item--admin {
          background: rgba(229, 25, 43, 0.12) !important;
          border: 1px solid rgba(229, 25, 43, 0.36) !important;
          color: #fecdd3 !important;
        }
        .site-header .header-nav.is-open .nb-mobile-nav-item--cad {
          margin-top: 8px !important;
          padding: 15px 18px !important;
          border-radius: 12px !important;
          border: none !important;
          background: var(--accent-red, #e5192b) !important;
          color: #ffffff !important;
          font-weight: 800 !important;
          justify-content: center !important;
          box-shadow: 0 10px 26px rgba(229, 25, 43, 0.34) !important;
        }
      }

      @media (max-width: 400px) {
        .site-header .brand { font-size: 12px; gap: 6px; }
        .site-header .brand__logo { width: 26px; height: 26px; }
        .site-header .header-actions { gap: 5px; }
        .site-header .header-actions .nb-auth-btn span,
        .site-header .header-actions .nb-user-name {
          display: none;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .nb-garland__bulb { animation: none !important; opacity: 0.85; }
      }
      @media (max-width: 680px) {
        .nb-garland { padding: 0 8px; }
        .nb-garland__bulb:nth-child(even) { display: none; }
        .nb-holiday-banner { padding: 18px 16px; }
        html.is-winter-mode .site-footer::before {
          top: -11px;
          height: 19px;
          background-size: 300px 19px;
        }
      }
    `;
    document.head.appendChild(st);
  }

  // ---- Автоматический пункт «Новости» в шапке и подвале всех страниц (v5.6) ----
  function ensureNewsNavLink() {
    const isNewsPage = /(?:^|\/)news\.html$/i.test(window.location.pathname);

    const nav = document.getElementById("headerNav");
    if (nav) {
      let newsLink = nav.querySelector('a[href="news.html"], a[href="./news.html"]');
      if (!newsLink) {
        newsLink = document.createElement("a");
        newsLink.href = "news.html";
        newsLink.className = "header-nav__link";
        newsLink.textContent = "Новости";
        const divider = nav.querySelector(".nb-mobile-nav-divider");
        if (divider) nav.insertBefore(newsLink, divider);
        else nav.appendChild(newsLink);
      }
      if (isNewsPage) {
        nav.querySelectorAll(".header-nav__link.is-active").forEach((el) => {
          if (el !== newsLink) el.classList.remove("is-active");
        });
        newsLink.classList.add("is-active");
      }
    }

    const footerNavLists = document.querySelectorAll(".site-footer .footer-links");
    for (const ul of footerNavLists) {
      if (ul.querySelector('a[href="index.html"]') && !ul.querySelector('a[href="news.html"]')) {
        const li = document.createElement("li");
        li.innerHTML = '<a href="news.html">Новости</a>';
        ul.appendChild(li);
        break;
      }
    }
  }

  // ---- Мобильные кнопки возврата в CAD и дополнительные ссылки в бургер-меню ----
  function enhanceMobileNavigation() {
    if (document.body.classList.contains("cad-page")) {
      const topLeft = document.querySelector(".cad-topbar .topbar-left");
      if (topLeft && !topLeft.querySelector(".nb-cad-mobile-nav--home")) {
        const homeBtn = document.createElement("a");
        homeBtn.href = "index.html";
        homeBtn.className = "tb-btn nb-cad-mobile-nav nb-cad-mobile-nav--home";
        homeBtn.title = "Вернуться на главную Nesteys Build";
        homeBtn.textContent = "← Главная";

        const bpBtn = document.createElement("a");
        bpBtn.href = "blueprints.html";
        bpBtn.className = "tb-btn nb-cad-mobile-nav";
        bpBtn.title = "Каталог чертежей";
        bpBtn.textContent = "Чертежи";

        const toggleBtn = document.getElementById("toggleLeftMobile");
        if (toggleBtn) {
          topLeft.insertBefore(homeBtn, toggleBtn);
          topLeft.insertBefore(bpBtn, toggleBtn);
        } else {
          topLeft.appendChild(homeBtn);
          topLeft.appendChild(bpBtn);
        }
      }
    }

    const nav = document.getElementById("headerNav");
    if (nav && !nav.querySelector(".nb-mobile-nav-item--cad")) {
      const divider = document.createElement("div");
      divider.className = "nb-mobile-nav-divider";
      divider.setAttribute("aria-hidden", "true");
      nav.appendChild(divider);

      const ytLink = document.createElement("a");
      ytLink.href = "https://www.youtube.com/@nesteysbuild";
      ytLink.target = "_blank";
      ytLink.rel = "noopener noreferrer";
      ytLink.className = "header-nav__link nb-mobile-nav-item nb-mobile-nav-item--yt";
      ytLink.innerHTML = `<span>YouTube-канал</span><span aria-hidden="true">↗</span>`;
      nav.appendChild(ytLink);

      const cadLink = document.createElement("a");
      cadLink.href = "cad.html";
      cadLink.className = "header-nav__link nb-mobile-nav-item nb-mobile-nav-item--cad";
      cadLink.textContent = "Открыть CAD →";
      nav.appendChild(cadLink);
    }
  }

  function renderAnnouncementBar() {
    const existing = document.getElementById("nbAnnouncementBar");
    if (document.body.classList.contains("cad-page")) {
      if (existing) existing.remove();
      return;
    }
    const txt = String(announcementConfig?.text || "").trim();
    if (!announcementConfig?.enabled || !txt) {
      if (existing) existing.remove();
      return;
    }
    try {
      if (window.sessionStorage.getItem(ANN_DISMISS_KEY) === txt) {
        if (existing) existing.remove();
        return;
      }
    } catch (_) {}

    const bar = existing || document.createElement("div");
    bar.id = "nbAnnouncementBar";
    bar.className = "nb-ann-bar";
    const linkUrl = safeUrl(announcementConfig.linkUrl);
    const linkText = String(announcementConfig.linkText || "").trim();
    const ext = /^https?:\/\//i.test(linkUrl) ? ' target="_blank" rel="noopener noreferrer"' : "";

    bar.innerHTML = `
      <span>${escapeHtml(txt)}</span>
      ${(linkText && linkUrl) ? `<a href="${escapeHtml(linkUrl)}" class="nb-ann-bar__link"${ext}>${escapeHtml(linkText)}</a>` : ""}
      <button type="button" class="nb-ann-bar__close" aria-label="Скрыть объявление">×</button>
    `;
    if (!existing) document.body.appendChild(bar);
    bar.querySelector(".nb-ann-bar__close")?.addEventListener("click", () => {
      bar.remove();
      try { window.sessionStorage.setItem(ANN_DISMISS_KEY, txt); } catch (_) {}
    });
  }

  function renderHolidayBanner() {
    const directionsSection = document.getElementById("directions");
    const existing = document.getElementById("nbHolidayBannerSection");
    if (!directionsSection) return;

    if (!holidayBannerConfig?.enabled || !String(holidayBannerConfig?.title || "").trim()) {
      if (existing) existing.remove();
      return;
    }
    try {
      if (window.sessionStorage.getItem(BANNER_DISMISS_KEY) === "1") {
        if (existing) existing.remove();
        return;
      }
    } catch (_) {}

    const sec = existing || document.createElement("section");
    sec.id = "nbHolidayBannerSection";
    sec.className = "nb-holiday-section";
    sec.setAttribute("aria-label", "Анонс проекта");

    const pHref = safeUrl(holidayBannerConfig.primaryHref) || "blueprints.html#vote";
    const sHref = safeUrl(holidayBannerConfig.secondaryHref);
    const yHref = safeUrl(holidayBannerConfig.youtubeHref);
    const pExt = /^https?:\/\//i.test(pHref) ? ' target="_blank" rel="noopener noreferrer"' : "";
    const sExt = /^https?:\/\//i.test(sHref) ? ' target="_blank" rel="noopener noreferrer"' : "";
    const yExt = /^https?:\/\//i.test(yHref) ? ' target="_blank" rel="noopener noreferrer"' : "";

    const pBtn = holidayBannerConfig.primaryText
      ? `<a href="${escapeHtml(pHref)}" class="btn btn--small btn--primary"${pExt}>${escapeHtml(holidayBannerConfig.primaryText)}</a>`
      : "";
    const sBtn = (holidayBannerConfig.secondaryText && sHref)
      ? `<a href="${escapeHtml(sHref)}" class="btn btn--small btn--ghost"${sExt}>${escapeHtml(holidayBannerConfig.secondaryText)}</a>`
      : "";
    const yBtn = (holidayBannerConfig.youtubeText && yHref)
      ? `<a href="${escapeHtml(yHref)}" class="btn btn--small btn--ghost"${yExt}>${escapeHtml(holidayBannerConfig.youtubeText)}</a>`
      : "";

    sec.innerHTML = `
      <div class="container">
        <div class="nb-holiday-banner">
          <button type="button" class="nb-holiday-banner__close" id="nbHolidayBannerClose" aria-label="Скрыть баннер" title="Скрыть">×</button>
          <div class="nb-holiday-banner__info">
            ${holidayBannerConfig.badge ? `<span class="nb-holiday-banner__badge">${escapeHtml(holidayBannerConfig.badge)}</span>` : ""}
            <h2 class="nb-holiday-banner__title">${escapeHtml(holidayBannerConfig.title)}</h2>
            ${holidayBannerConfig.text ? `<p class="nb-holiday-banner__text">${escapeHtml(holidayBannerConfig.text)}</p>` : ""}
          </div>
          <div class="nb-holiday-banner__actions">${pBtn}${sBtn}${yBtn}</div>
        </div>
      </div>
    `;

    if (!existing) directionsSection.parentNode.insertBefore(sec, directionsSection);
    sec.querySelector("#nbHolidayBannerClose")?.addEventListener("click", () => {
      sec.remove();
      try { window.sessionStorage.setItem(BANNER_DISMISS_KEY, "1"); } catch (_) {}
    });
  }

  function ensureGarlandAndHat() {
    if (!document.getElementById("nbWinterGarland")) {
      const garland = document.createElement("div");
      garland.id = "nbWinterGarland";
      garland.className = "nb-garland";
      garland.setAttribute("aria-hidden", "true");
      const colors = ["#E5192B", "#FFD166", "#38BDF8", "#22C55E"];
      let html = "";
      for (let i = 0; i < 24; i++) {
        html += `<span class="nb-garland__bulb" style="--bulb-color:${colors[i % 4]};--bulb-delay:${((i % 5) * 0.42).toFixed(2)}s;"></span>`;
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
      if (!el.querySelector(".nb-santa-hat")) el.insertAdjacentHTML("beforeend", hatSvg);
    });
  }

  function stopSnow() {
    if (snowRaf) { cancelAnimationFrame(snowRaf); snowRaf = null; }
    if (snowResizeHandler) { window.removeEventListener("resize", snowResizeHandler); snowResizeHandler = null; }
    if (snowVisHandler) { document.removeEventListener("visibilitychange", snowVisHandler); snowVisHandler = null; }
    if (snowCanvas) { snowCanvas.remove(); snowCanvas = null; }
    snowFlakes = [];
  }

  function startSnow() {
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
      const count = window.innerWidth <= 768 ? 24 : 52;
      snowFlakes = [];
      for (let i = 0; i < count; i++) {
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
      if (document.hidden) { snowRaf = requestAnimationFrame(tick); return; }
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < snowFlakes.length; i++) {
        const f = snowFlakes[i];
        f.sway += f.swaySpeed;
        f.x += f.vx + Math.sin(f.sway) * 0.35;
        f.y += f.vy;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        else if (f.x < -6) { f.x = w + 6; }
        else if (f.x > w + 6) { f.x = -6; }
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
      if (!winterSeasonActive) {
        btn.hidden = true;
        btn.style.display = "none";
        return;
      }
      btn.hidden = false;
      btn.style.display = "";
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
    winterEnabled = winterSeasonActive && Boolean(next);
    document.documentElement.classList.toggle("is-winter-mode", winterEnabled);
    if (persist && winterSeasonActive) {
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

  // ---- Кнопка «Админ» только для администраторов ----
  function syncAdminButton(isAdmin) {
    const existing = document.querySelectorAll(".nb-admin-btn, .nb-mobile-nav-item--admin");
    if (!isAdmin) {
      existing.forEach((el) => el.remove());
      return;
    }
    if (window.location.pathname.endsWith("/admin.html")) return;

    if (!document.querySelector(".nb-admin-btn")) {
      const actions = document.querySelector(".header-actions, .topbar-right");
      if (actions) {
        const link = document.createElement("a");
        link.href = "admin.html";
        link.className = "nb-admin-btn";
        link.title = "Открыть админ-панель Nesteys Build";
        link.innerHTML = `<span aria-hidden="true">⚙</span><span class="nb-admin-btn__label">Админ</span>`;
        actions.insertBefore(link, actions.firstChild);
      }
    }

    const nav = document.getElementById("headerNav");
    if (nav && !nav.querySelector(".nb-mobile-nav-item--admin")) {
      const admNav = document.createElement("a");
      admNav.href = "admin.html";
      admNav.className = "header-nav__link nb-mobile-nav-item nb-mobile-nav-item--admin";
      admNav.innerHTML = `<span>⚙ Админ-панель</span><span aria-hidden="true">→</span>`;
      const cadItem = nav.querySelector(".nb-mobile-nav-item--cad");
      if (cadItem) nav.insertBefore(admNav, cadItem);
      else nav.appendChild(admNav);
    }
  }

  // ---- Загрузка живых настроек из Supabase site_settings ----
  async function loadRemoteSettings() {
    const sb = window.NesteysAuth?.getClient?.();
    if (!sb) return;
    try {
      const { data, error } = await sb.from("site_settings").select("key, value");
      if (error || !Array.isArray(data)) return;
      const map = {};
      data.forEach((r) => { map[r.key] = r.value || {}; });

      if (map.winter_mode && typeof map.winter_mode.season_active === "boolean") {
        winterSeasonActive = map.winter_mode.season_active;
        applyWinter(winterSeasonActive && getSavedWinterPref(), false);
      }
      if (map.holiday_banner) {
        holidayBannerConfig = { ...holidayBannerConfig, ...map.holiday_banner };
        renderHolidayBanner();
      }
      if (map.announcement_bar) {
        announcementConfig = { ...announcementConfig, ...map.announcement_bar };
        renderAnnouncementBar();
      }
    } catch (_) {}
  }

  async function checkAdminUi() {
    const ae = window.NesteysAuth;
    const sb = ae?.getClient?.();
    if (!sb || !ae?.getUser?.()) {
      syncAdminButton(false);
      return;
    }
    try {
      const { data } = await sb.rpc("is_admin");
      syncAdminButton(data === true);
    } catch (_) {
      syncAdminButton(false);
    }
  }

  function bindAuthHooks() {
    const ae = window.NesteysAuth;
    if (!ae?.subscribe || window.__nbThemeAuthBound) return;
    window.__nbThemeAuthBound = true;
    ae.subscribe((snap) => {
      if (!snap.initialized) return;
      if (!settingsLoadedOnce) {
        settingsLoadedOnce = true;
        loadRemoteSettings();
      }
      checkAdminUi();
    });
    if (ae.isInitialized?.()) {
      settingsLoadedOnce = true;
      loadRemoteSettings();
      checkAdminUi();
    }
  }

  function autoLoadNewsScript() {
    if (!document.getElementById("directions") && !document.getElementById("nbNewsMount")) return;
    if (window.__nbNewsLoaded || document.querySelector('script[src*="js/news.js"]')) return;
    const sc = document.createElement("script");
    sc.src = "js/news.js?v=19";
    sc.async = true;
    document.body.appendChild(sc);
  }

  window.NesteysWinter = {
    isSeasonActive: () => winterSeasonActive,
    isEnabled: () => winterEnabled,
    set: (v) => applyWinter(v, true),
    toggle: () => applyWinter(!winterEnabled, true)
  };

  window.NesteysSiteSettings = {
    reload: loadRemoteSettings
  };

  document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.setAttribute("data-theme", "dark");
    injectWinterStyles();
    ensureNewsNavLink();
    enhanceMobileNavigation();

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => applyWinter(!winterEnabled, true));
    });
    applyWinter(winterEnabled, false);
    renderHolidayBanner();
    renderAnnouncementBar();
    autoLoadNewsScript();
    bindAuthHooks();

    // Прозрачная шапка плавно темнеет при прокрутке
    const header = document.querySelector(".site-header");
    if (header && !header.classList.contains("site-header--solid")) {
      const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    // Мобильное бургер-меню с блокировкой скролла и автозакрытием
    const burger = document.getElementById("navBurger");
    const nav = document.getElementById("headerNav");
    if (burger && nav) {
      const setMenuState = (open) => {
        nav.classList.toggle("is-open", open);
        document.body.classList.toggle("nb-nav-open", open);
        burger.setAttribute("aria-expanded", String(open));
        burger.textContent = open ? "×" : "☰";
      };
      burger.addEventListener("click", () => {
        setMenuState(!nav.classList.contains("is-open"));
      });
      nav.addEventListener("click", (e) => {
        if (e.target.closest("a")) setMenuState(false);
      });
    }
  });

  window.addEventListener("load", bindAuthHooks);
})();