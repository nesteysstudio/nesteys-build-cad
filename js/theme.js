/* ==========================================================================
   Nesteys Build CAD — Переключатель темы (js/theme.js) v4.0
   Тёмная тема по умолчанию (стиль Region RP), поддержка светлой темы и
   подписки для 2D/3D CAD-движка.
   ========================================================================== */

(function () {
  const STORAGE_KEY = "nesteys-theme-v4";
  const listeners = new Set();

  function getSavedTheme() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return "dark";
  }

  let currentTheme = getSavedTheme();
  document.documentElement.setAttribute("data-theme", currentTheme);

  function syncButtons() {
    const isDark = currentTheme === "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.title = isDark ? "Включить светлую тему" : "Включить тёмную тему";
      const icon = btn.querySelector(".theme-toggle__icon");
      const label = btn.querySelector(".theme-toggle__label");
      if (icon) icon.textContent = isDark ? "☀" : "☾";
      if (label) label.textContent = isDark ? "Светлая" : "Тёмная";
    });
  }

  function applyTheme(next, persist = true) {
    currentTheme = next === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", currentTheme);
    if (persist) {
      try { window.localStorage.setItem(STORAGE_KEY, currentTheme); } catch (_) {}
    }
    syncButtons();
    listeners.forEach((fn) => {
      try { fn(currentTheme); } catch (_) {}
    });
  }

  window.NesteysTheme = {
    get() { return currentTheme; },
    set(theme) { applyTheme(theme, true); },
    toggle() { applyTheme(currentTheme === "dark" ? "light" : "dark", true); },
    subscribe(fn) {
      if (typeof fn === "function") listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    syncButtons();
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => window.NesteysTheme.toggle());
    });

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
