/* ==========================================================================
   Nesteys Build CAD — Управление темой (light по умолчанию / dark)
   ========================================================================== */
(function () {
  const STORAGE_KEY = "nesteys-build-theme";
  const listeners = new Set();

  function normalize(value) {
    return value === "dark" ? "dark" : "light";
  }

  function readSaved() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return "light";
  }

  function syncButtons(theme) {
    const isDark = theme === "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("title", isDark ? "Включить светлую тему" : "Включить тёмную тему");
      const iconEl = btn.querySelector(".theme-toggle__icon");
      const labelEl = btn.querySelector(".theme-toggle__label");
      if (iconEl) iconEl.textContent = isDark ? "☀" : "☾";
      if (labelEl) labelEl.textContent = isDark ? "Светлая" : "Тёмная";
      if (!iconEl && !labelEl) {
        btn.textContent = isDark ? "☀ Светлая" : "☾ Тёмная";
      }
    });
  }

  function applyTheme(theme, persist = false) {
    const next = normalize(theme);
    document.documentElement.setAttribute("data-theme", next);
    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch (_) {}
    }
    syncButtons(next);
    listeners.forEach((fn) => {
      try { fn(next); } catch (_) {}
    });
    return next;
  }

  function getTheme() {
    return normalize(document.documentElement.getAttribute("data-theme") || readSaved());
  }

  function toggleTheme() {
    return applyTheme(getTheme() === "dark" ? "light" : "dark", true);
  }

  // Применяем тему сразу при чтении <head>, чтобы не было мигания
  applyTheme(readSaved(), false);

  document.addEventListener("DOMContentLoaded", () => {
    syncButtons(getTheme());
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-theme-toggle]");
      if (!btn) return;
      toggleTheme();
    });
  });

  window.NesteysTheme = {
    get: getTheme,
    set: (t) => applyTheme(t, true),
    toggle: toggleTheme,
    subscribe(fn) {
      if (typeof fn === "function") listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})();
