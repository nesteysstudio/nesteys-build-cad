/* ==========================================================================
   Nesteys Build — Полноценная система аккаунтов на Supabase (js/auth.js) v2.3
   Подключается на всех страницах (рекомендуется локально: js/supabase.js):
   <script src="js/supabase.js"></script>
   или после CDN:
   <script src="[https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js](https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js)"></script>
   Приоритет загрузки: local (js/supabase.js) -> jsDelivr (15s) -> unpkg (15s)
   с подробной диагностикой ошибок (onerror / timeout / loaded-no-global).
   ========================================================================== */

(function () {
  "use strict";

  // 1. Вставь свой Publishable (или anon public) ключ из Supabase -> Project Settings -> API Keys
  const SUPABASE_URL = "[https://gdzfykmpfeiuwsygouke.supabase.co](https://gdzfykmpfeiuwsygouke.supabase.co)";
  const SUPABASE_KEY = "sb_publishable_hrRtM2cZkZ_kE3ktiQEaxQ_KbMLdaKi";

  // 2. Провайдеры входа OAuth (включаются в Supabase -> Authentication -> Sign In / Providers)
  const ENABLE_GOOGLE = true;
  const ENABLE_GITHUB = true;
  const ENABLE_YANDEX = true; // Кастомный провайдер custom:yandex

  const SUPPORT_COOLDOWN_KEY = "nesteys_support_cooldown_v1";
  const LOCAL_FAVS_KEY = "nesteys_local_favorites_v1";
  const AVATAR_COLORS = ["#E5192B", "#D97706", "#059669", "#2563EB", "#7C3AED", "#DB2777", "#0891B2"];

  const isKeyConfigured =
    typeof SUPABASE_KEY === "string" &&
    SUPABASE_KEY.trim().length > 20 &&
    !SUPABASE_KEY.includes("ВСТАВЬ_СЮДА");

  const CURRENT_SCRIPT_SRC = (document.currentScript && document.currentScript.src) || "";

  function resolveLocalSupabaseUrl() {
    try {
      if (CURRENT_SCRIPT_SRC) {
        return new URL("supabase.js", CURRENT_SCRIPT_SRC).href;
      }
    } catch (_) {}
    return "js/supabase.js";
  }

  const LOCAL_SUPABASE_URL = resolveLocalSupabaseUrl();
  const SUPABASE_SOURCES = [
    { tag: "local", url: LOCAL_SUPABASE_URL, timeoutMs: 8000, isLocal: true },
    {
      tag: "jsDelivr",
      url: "[https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js](https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js)",
      timeoutMs: 15000,
      isLocal: false
    },
    {
      tag: "unpkg",
      url: "[https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js](https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js)",
      timeoutMs: 15000,
      isLocal: false
    }
  ];

  let sb = null;
  let sbInitError = null;
  let ensurePromise = null;
  let authListenerBound = false;
  let sessionHydrated = false;
  let initialLoadPassDone = false;
  let loadAttempts = [];

  function inspectSupabaseGlobal() {
    if (typeof window.supabase === "undefined") {
      return { ok: false, reason: "undefined", detail: "" };
    }
    if (!window.supabase || (typeof window.supabase !== "object" && typeof window.supabase !== "function")) {
      return { ok: false, reason: "bad-global", detail: `тип: ${typeof window.supabase}` };
    }
    if (typeof window.supabase.createClient !== "function") {
      let keys = "";
      try { keys = Object.keys(window.supabase).slice(0, 5).join(", "); } catch (_) {}
      return {
        ok: false,
        reason: "bad-global",
        detail: `createClient: ${typeof window.supabase.createClient}${keys ? `, ключи: ${keys}` : ""}`
      };
    }
    return { ok: true, reason: "ok", detail: "" };
  }

  function hasValidSupabaseGlobal() {
    return inspectSupabaseGlobal().ok;
  }

  function tryCreateClient() {
    if (sb) return sb;
    if (!isKeyConfigured || !hasValidSupabaseGlobal()) return null;
    try {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY.trim(), {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
      sbInitError = null;
      return sb;
    } catch (err) {
      sbInitError = err;
      sb = null;
      console.error("NesteysAuth createClient error:", err);
      return null;
    }
  }

  function formatAttemptEntry(tag, reason, detail) {
    return `${tag}: ${reason}${detail ? ` (${detail})` : ""}`;
  }

  function getClientInitErrorMessage() {
    if (!isKeyConfigured) {
      return "Сначала вставь публичный ключ Supabase в файл js/auth.js.";
    }
    if (sbInitError) {
      return `Ошибка инициализации Supabase: ${sbInitError.message || sbInitError}`;
    }
    const g = inspectSupabaseGlobal();
    if (g.reason === "bad-global") {
      const tried = loadAttempts.length ? ` Попытки: ${loadAttempts.join(" | ")}.` : "";
      return `Библиотека Supabase загружена некорректно (${g.detail}).${tried}`;
    }
    if (!g.ok) {
      const tried = loadAttempts.length ? ` Попытки: ${loadAttempts.join(" | ")}.` : "";
      return `Не удалось загрузить библиотеку Supabase.${tried} Проверь js/supabase.js, сеть, расширения Safari или кэш.`;
    }
    return "Клиент Supabase не инициализирован. Обнови страницу и попробуй снова.";
  }

  function hasExplicitScriptTag(source) {
    const scripts = document.querySelectorAll("script[src]");
    const targetBase = source.url.split("?")[0];
    for (let i = 0; i < scripts.length; i++) {
      const rawSrc = scripts[i].getAttribute("src") || "";
      if (!rawSrc) continue;
      if (source.isLocal && /(^|\/)supabase\.js(\?|$)/i.test(rawSrc) && !/^https?:\/\//i.test(rawSrc)) {
        return true;
      }
      try {
        const resolved = new URL(rawSrc, window.location.href).href.split("?")[0];
        if (resolved === targetBase) return true;
      } catch (_) {}
    }
    return false;
  }

  async function probeLocalStatus(url) {
    if (typeof window.fetch !== "function") return "";
    let timer = null;
    try {
      const ctrl = typeof AbortController === "function" ? new AbortController() : null;
      if (ctrl) timer = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch(url, {
        method: "HEAD",
        cache: "no-store",
        signal: ctrl ? ctrl.signal : undefined
      });
      return `HTTP ${res.status}`;
    } catch (err) {
      if (err && err.name === "AbortError") return "HEAD timeout";
      return String(err?.message || "fetch error").slice(0, 60);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function loadExternalScript(source) {
    return new Promise((resolve) => {
      let settled = false;
      let runtimeError = "";
      const sc = document.createElement("script");
      sc.src = source.url;
      sc.async = true;

      const baseSrc = source.url.split("?")[0];
      const onWinError = (ev) => {
        if (runtimeError) return;
        const fname = String(ev?.filename || "");
        const msg = String(ev?.message || "").trim();
        const isMatch =
          !fname ||
          fname.split("?")[0] === baseSrc ||
          fname.toLowerCase().includes("supabase");
        if (isMatch && msg) {
          const loc = ev?.lineno ? `:${ev.lineno}` : "";
          runtimeError = `${msg}${loc}`.slice(0, 140);
        }
      };

      const cleanup = () => {
        clearTimeout(timer);
        window.removeEventListener("error", onWinError);
      };

      const finish = (result) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (!result.ok && sc.parentNode) sc.parentNode.removeChild(sc);
        resolve(result);
      };

      const timer = setTimeout(() => {
        finish({
          ok: false,
          tag: source.tag,
          reason: "timeout",
          detail: `${Math.round(source.timeoutMs / 1000)}s`
        });
      }, source.timeoutMs);

      window.addEventListener("error", onWinError);

      sc.onload = () => {
        const g = inspectSupabaseGlobal();
        if (g.ok) {
          finish({ ok: true, tag: source.tag, reason: "ok", detail: "" });
          return;
        }
        if (g.reason === "bad-global") {
          finish({
            ok: false,
            tag: source.tag,
            reason: "loaded-bad-global",
            detail: runtimeError || g.detail
          });
          return;
        }
        finish({
          ok: false,
          tag: source.tag,
          reason: "loaded-no-global",
          detail: runtimeError || "window.supabase не создан"
        });
      };

      sc.onerror = async () => {
        cleanup();
        let detail = runtimeError;
        if (source.isLocal && !detail) {
          detail = await probeLocalStatus(source.url);
        }
        finish({
          ok: false,
          tag: source.tag,
          reason: "onerror",
          detail
        });
      };

      (document.head || document.documentElement).appendChild(sc);
    });
  }

  function bindAuthStateChange() {
    if (!sb || authListenerBound) return;
    authListenerBound = true;
    sb.auth.onAuthStateChange(async (event, session) => {
      if (event === "PASSWORD_RECOVERY" && ui.recoveryModal) {
        setStatusMsg(ui.recMsg, "");
        ui.recoveryModal.hidden = false;
      }
      const prevId = state.user?.id || null;
      state.session = session || null;
      state.user = session?.user || null;
      if (state.user && state.user.id !== prevId) {
        await fetchOrInitProfile(state.user);
        await loadFavorites();
      } else if (!state.user) {
        state.profile = null;
        state.favorites = readLocalFavorites();
      }
      renderHeaderSlot();
      notify();
    });
  }

  async function hydrateSessionFromClient() {
    if (!sb || sessionHydrated) return;
    sessionHydrated = true;
    try {
      const { data } = await sb.auth.getSession();
      state.session = data?.session || null;
      state.user = state.session?.user || null;
      if (state.user) {
        await fetchOrInitProfile(state.user);
        await loadFavorites();
      } else {
        state.favorites = readLocalFavorites();
      }
    } catch (err) {
      console.error("NesteysAuth getSession error:", err);
      state.favorites = readLocalFavorites();
    }
    bindAuthStateChange();
  }

  async function ensureSupabaseClient(skipHydrate = false) {
    if (tryCreateClient()) {
      state.ready = true;
      if (!skipHydrate && !sessionHydrated) {
        await hydrateSessionFromClient();
        renderHeaderSlot();
        notify();
      }
      return sb;
    }
    if (!isKeyConfigured) return null;
    if (ensurePromise) return ensurePromise;

    const isRetry = initialLoadPassDone;
    initialLoadPassDone = true;
    loadAttempts = [];

    ensurePromise = (async () => {
      const candidates = [];
      for (const source of SUPABASE_SOURCES) {
        if (!isRetry && hasExplicitScriptTag(source)) {
          loadAttempts.push(formatAttemptEntry(source.tag, "html-no-global", "тег уже в HTML"));
          continue;
        }
        candidates.push(source);
      }

      const listToTry = candidates.length ? candidates : SUPABASE_SOURCES;
      for (const source of listToTry) {
        const res = await loadExternalScript(source);
        loadAttempts.push(formatAttemptEntry(res.tag, res.reason, res.detail));
        if (res.ok && tryCreateClient()) {
          state.ready = true;
          if (!skipHydrate && !sessionHydrated) {
            await hydrateSessionFromClient();
            renderHeaderSlot();
            notify();
          }
          return sb;
        }
      }

      console.error("NesteysAuth supabase load attempts:", loadAttempts);
      return null;
    })().finally(() => {
      ensurePromise = null;
    });

    return ensurePromise;
  }

  // Попытка синхронного создания (если CDN-скрипт уже успел загрузиться до js/auth.js)
  tryCreateClient();

  const state = {
    ready: Boolean(sb),
    initialized: false,
    session: null,
    user: null,
    profile: null,
    favorites: [],
    modalMode: "signin" // signin | signup | support
  };

  const listeners = new Set();
  const ui = {};

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function getRedirectUrl() {
    return window.location.origin + window.location.pathname + window.location.search;
  }

  function notify() {
    const payload = {
      session: state.session,
      user: state.user,
      profile: state.profile,
      favorites: state.favorites,
      ready: state.ready,
      initialized: state.initialized
    };
    listeners.forEach((fn) => {
      try { fn(payload); }
      catch (err) { console.error("NesteysAuth listener error:", err); }
    });
    syncFavoriteButtonsInDom();
  }

  function getDisplayName() {
    if (state.profile?.username) return state.profile.username;
    const meta = state.user?.user_metadata || {};
    if (meta.username) return meta.username;
    if (meta.user_name) return meta.user_name;
    if (meta.preferred_username) return meta.preferred_username;
    if (meta.full_name) return meta.full_name;
    if (meta.name) return meta.name;
    if (state.user?.email) return state.user.email.split("@")[0];
    return "Строитель";
  }

  function getAvatarColor() {
    if (state.profile?.avatar_color) return state.profile.avatar_color;
    const name = getDisplayName();
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = ((hash << 5) - hash) + name.charCodeAt(i);
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  }

  function translateAuthError(err) {
    const msg = String(err?.message || err || "Неизвестная ошибка");
    const low = msg.toLowerCase();
    if (low.includes("invalid login credentials")) return "Неверная почта или пароль.";
    if (low.includes("user already registered")) return "Пользователь с такой почтой уже зарегистрирован.";
    if (low.includes("email not confirmed")) return "Почта не подтверждена (отключи Confirm email в Supabase).";
    if (low.includes("password should be at least")) return "Пароль должен быть не короче 6 символов.";
    if (low.includes("new password should be different")) return "Новый пароль должен отличаться от старого.";
    if (low.includes("unsupported provider") || low.includes("provider is not enabled")) {
      return "Этот способ входа ещё не включён в Supabase (Authentication → Providers).";
    }
    if (low.includes("rate limit") || low.includes("too many requests")) {
      return "Слишком много попыток. Подожди немного и попробуй снова.";
    }
    if (low.includes("failed to fetch") || low.includes("networkerror")) {
      return "Нет связи с сервером авторизации. Проверь интернет или VPN.";
    }
    return msg;
  }

  function setStatusMsg(el, text, type = "info") {
    if (!el) return;
    el.textContent = text || "";
    el.hidden = !text;
    el.className = "nb-auth-msg" + (type === "error" ? " is-error" : type === "ok" ? " is-ok" : "");
  }

  // ---- Работа с профилем в таблице public.profiles ----
  async function fetchOrInitProfile(user) {
    if (!sb || !user) { state.profile = null; return null; }
    try {
      const { data, error } = await sb
        .from("profiles")
        .select("id, username, mc_nick, bio, favorite_style, avatar_color, updated_at")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        const fallback = await sb
          .from("profiles")
          .select("id, username, mc_nick, updated_at")
          .eq("id", user.id)
          .maybeSingle();
        if (fallback.data) {
          state.profile = fallback.data;
          return fallback.data;
        }
        console.warn("NesteysAuth profile load:", error.message);
        state.profile = null;
        return null;
      }

      if (data) {
        state.profile = data;
        return data;
      }

      const meta = user.user_metadata || {};
      const fallbackNick = (
        meta.username || meta.user_name || meta.preferred_username || meta.full_name || meta.name ||
        (user.email ? user.email.split("@")[0] : "Builder")
      ).trim().slice(0, 32);

      const { data: created } = await sb
        .from("profiles")
        .upsert({
          id: user.id,
          username: fallbackNick,
          mc_nick: "",
          bio: "",
          favorite_style: "Городская застройка",
          avatar_color: "#E5192B",
          updated_at: new Date().toISOString()
        }, { onConflict: "id" })
        .select("id, username, mc_nick, bio, favorite_style, avatar_color, updated_at")
        .single();

      state.profile = created || { id: user.id, username: fallbackNick, mc_nick: "", bio: "", favorite_style: "", avatar_color: "#E5192B" };
      return state.profile;
    } catch (err) {
      console.warn("NesteysAuth profile init failed:", err);
      state.profile = null;
      return null;
    }
  }

  async function updateProfile(fields) {
    if (!sb || !state.user) return { error: new Error("Не выполнен вход.") };
    const cleanUser = String(fields?.username ?? getDisplayName()).trim().slice(0, 32);
    const cleanMc = String(fields?.mc_nick ?? state.profile?.mc_nick ?? "").trim().slice(0, 24);
    const cleanBio = String(fields?.bio ?? state.profile?.bio ?? "").trim().slice(0, 240);
    const cleanStyle = String(fields?.favorite_style ?? state.profile?.favorite_style ?? "").trim().slice(0, 48);
    const cleanColor = /^#[0-9a-f]{6}$/i.test(String(fields?.avatar_color || ""))
      ? String(fields.avatar_color).toUpperCase()
      : getAvatarColor();

    if (cleanUser.length < 2) return { error: new Error("Никнейм должен быть не короче 2 символов.") };

    const row = {
      id: state.user.id,
      username: cleanUser,
      mc_nick: cleanMc,
      bio: cleanBio,
      favorite_style: cleanStyle,
      avatar_color: cleanColor,
      updated_at: new Date().toISOString()
    };

    let { data, error } = await sb
      .from("profiles")
      .upsert(row, { onConflict: "id" })
      .select("id, username, mc_nick, bio, favorite_style, avatar_color, updated_at")
      .single();

    if (error && String(error.message || "").includes("column")) {
      const res2 = await sb
        .from("profiles")
        .upsert({ id: state.user.id, username: cleanUser, mc_nick: cleanMc, updated_at: row.updated_at }, { onConflict: "id" })
        .select("id, username, mc_nick, updated_at")
        .single();
      data = res2.data;
      error = res2.error;
    }

    if (!error && data) {
      state.profile = data;
      renderHeaderSlot();
      notify();
    }
    return { profile: data || null, error };
  }

  // ---- Избранное и папки (облако + резерв localStorage) ----
  function readLocalFavorites() {
    try {
      const raw = localStorage.getItem(LOCAL_FAVS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }

  function writeLocalFavorites(arr) {
    try { localStorage.setItem(LOCAL_FAVS_KEY, JSON.stringify(arr)); } catch (_) {}
  }

  async function loadFavorites() {
    if (!sb || !state.user) {
      state.favorites = readLocalFavorites();
      return { favorites: state.favorites, error: null };
    }
    const { data, error } = await sb
      .from("favorites")
      .select("id, item_type, item_id, title, folder, url, created_at")
      .order("created_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      state.favorites = data;
    }
    return { favorites: state.favorites, error };
  }

  function isFavorite(itemType, itemId) {
    return state.favorites.some((f) => f.item_type === itemType && String(f.item_id) === String(itemId));
  }

  async function toggleFavorite({ item_type = "blueprint", item_id, title = "", folder = "Общее", url = "" }) {
    if (!item_id) return { saved: false, error: new Error("Не указан ID объекта.") };
    const existing = state.favorites.find((f) => f.item_type === item_type && String(f.item_id) === String(item_id));

    if (!sb || !state.user) {
      const list = readLocalFavorites();
      if (existing) {
        const next = list.filter((f) => !(f.item_type === item_type && String(f.item_id) === String(item_id)));
        writeLocalFavorites(next);
        state.favorites = next;
        notify();
        return { saved: false, error: null };
      }
      const entry = {
        id: "loc_fav_" + Date.now(),
        item_type,
        item_id: String(item_id),
        title: String(title || item_id).slice(0, 80),
        folder: String(folder || "Общее").slice(0, 32),
        url: String(url || window.location.pathname).slice(0, 240),
        created_at: new Date().toISOString()
      };
      list.unshift(entry);
      writeLocalFavorites(list);
      state.favorites = list;
      notify();
      return { saved: true, item: entry, error: null };
    }

    if (existing) {
      const { error } = await sb.from("favorites").delete().eq("id", existing.id);
      if (!error) {
        state.favorites = state.favorites.filter((f) => f.id !== existing.id);
        notify();
      }
      return { saved: false, error };
    }

    const { data, error } = await sb
      .from("favorites")
      .insert({
        item_type,
        item_id: String(item_id),
        title: String(title || item_id).slice(0, 80),
        folder: String(folder || "Общее").slice(0, 32),
        url: String(url || window.location.pathname).slice(0, 240)
      })
      .select("id, item_type, item_id, title, folder, url, created_at")
      .single();

    if (!error && data) {
      state.favorites.unshift(data);
      notify();
    }
    return { saved: Boolean(data), item: data || null, error };
  }

  async function updateFavoriteFolder(favId, folderName) {
    const clean = String(folderName || "Общее").trim().slice(0, 32) || "Общее";
    if (!sb || !state.user) {
      const list = readLocalFavorites().map((f) => String(f.id) === String(favId) ? { ...f, folder: clean } : f);
      writeLocalFavorites(list);
      state.favorites = list;
      notify();
      return { error: null };
    }
    const { error } = await sb.from("favorites").update({ folder: clean }).eq("id", favId);
    if (!error) {
      state.favorites = state.favorites.map((f) => String(f.id) === String(favId) ? { ...f, folder: clean } : f);
      notify();
    }
    return { error };
  }

  function syncFavoriteButtonsInDom() {
    document.querySelectorAll("[data-fav-id]").forEach((btn) => {
      const type = btn.dataset.favType || "blueprint";
      const id = btn.dataset.favId;
      const active = isFavorite(type, id);
      btn.classList.toggle("is-favorited", active);
      btn.setAttribute("aria-pressed", String(active));
      const label = btn.querySelector("[data-fav-label]");
      if (label) label.textContent = active ? "В избранном" : "В закладки";
    });
  }

  // ---- Заявки в поддержку (восстановление доступа) ----
  async function submitSupportRequest({ email, contact, details }) {
    if (!sb) { await ensureSupabaseClient(false); if (!sb) return { error: new Error(getClientInitErrorMessage()) }; }
    const lastTs = Number(localStorage.getItem(SUPPORT_COOLDOWN_KEY) || "0");
    if (Date.now() - lastTs < 60000) {
      return { error: new Error("Заявка уже отправлялась меньше минуты назад. Подожди немного.") };
    }

    const cleanEmail = String(email || "").trim().slice(0, 120);
    const cleanContact = String(contact || "").trim().slice(0, 100);
    const cleanDetails = String(details || "").trim().slice(0, 600);

    if (!cleanEmail.includes("@")) return { error: new Error("Укажи корректную почту аккаунта.") };
    if (cleanContact.length < 2) return { error: new Error("Укажи Telegram или другой контакт для ответа.") };

    const { error } = await sb.from("support_requests").insert({
      account_email: cleanEmail,
      contact: cleanContact,
      details: cleanDetails || "Запрос ссылки восстановления пароля"
    });

    if (!error) {
      try { localStorage.setItem(SUPPORT_COOLDOWN_KEY, String(Date.now())); } catch (_) {}
    }
    return { error };
  }

  // ---- Построение UI в шапке и модальных окон ----
  function injectHeaderSlot() {
    const host =
      document.querySelector(".header-actions") ||
      document.querySelector(".topbar-right");
    if (!host || document.getElementById("nbAuthSlot")) return;

    const slot = document.createElement("div");
    slot.id = "nbAuthSlot";
    slot.className = "nb-auth-slot";

    const burger = host.querySelector(".nav-burger");
    if (burger) host.insertBefore(slot, burger);
    else host.appendChild(slot);

    ui.slot = slot;
    renderHeaderSlot();
  }

  function renderHeaderSlot() {
    if (!ui.slot) return;
    if (!state.user) {
      ui.slot.innerHTML = `
        <button type="button" class="nb-auth-btn" id="nbOpenAuthBtn" title="Войти или создать аккаунт Nesteys Build">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
          <span>Войти</span>
        </button>
      `;
      document.getElementById("nbOpenAuthBtn")?.addEventListener("click", () => openAuthModal("signin"));
      return;
    }

    const name = getDisplayName();
    const initial = name.charAt(0).toUpperCase();
    const color = getAvatarColor();
    const mcLine = state.profile?.mc_nick ? `MC: ${state.profile.mc_nick}` : (state.user.email || "Аккаунт");

    ui.slot.innerHTML = `
      <div class="nb-user-menu" id="nbUserMenu">
        <button type="button" class="nb-user-pill" id="nbUserPill" aria-expanded="false" title="${escapeHtml(state.user.email || name)}">
          <span class="nb-user-pill__ava" style="background:${escapeHtml(color)};">${escapeHtml(initial)}</span>
          <span class="nb-user-pill__name">${escapeHtml(name)}</span>
        </button>
        <div class="nb-user-dropdown" id="nbUserDropdown" hidden>
          <div class="nb-user-dropdown__head">
            <strong>${escapeHtml(name)}</strong>
            <span>${escapeHtml(mcLine)}</span>
          </div>
          <a href="profile.html" class="nb-user-dropdown__item">Личный кабинет</a>
          <button type="button" class="nb-user-dropdown__item" id="nbOpenProfileBtn">Быстрые настройки ника</button>
          <a href="palette.html" class="nb-user-dropdown__item">Мои палитры</a>
          <a href="cad.html" class="nb-user-dropdown__item">CAD-мастерская</a>
          <button type="button" class="nb-user-dropdown__item is-danger" id="nbSignOutBtn">Выйти</button>
        </div>
      </div>
    `;

    const pill = document.getElementById("nbUserPill");
    const drop = document.getElementById("nbUserDropdown");
    pill?.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = drop.hidden;
      drop.hidden = !willOpen;
      pill.setAttribute("aria-expanded", String(willOpen));
    });
    document.getElementById("nbOpenProfileBtn")?.addEventListener("click", () => {
      drop.hidden = true;
      openProfileModal();
    });
    document.getElementById("nbSignOutBtn")?.addEventListener("click", async () => {
      drop.hidden = true;
      await signOut();
    });
  }

  function injectModals() {
    if (document.getElementById("nbAuthModal")) return;

    const oauthHtml = (ENABLE_GOOGLE || ENABLE_GITHUB || ENABLE_YANDEX) ? `
      <div class="nb-oauth-group">
        ${ENABLE_YANDEX ? `
          <button type="button" class="nb-oauth-btn nb-oauth-btn--yandex" data-oauth-provider="custom:yandex">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#FC3F1D"/><path fill="#fff" d="M13.3 18h2.2V6h-3.1c-2.6 0-4.3 1.4-4.3 3.7 0 1.7.8 2.8 2.3 3.5L7.6 18h2.4l2.5-4.3h.8V18zm0-6h-.8c-1.3 0-2.1-.7-2.1-2.1 0-1.4.8-2.1 2.1-2.1h.8V12z"/></svg>
            <span>Войти через Яндекс ID</span>
          </button>
        ` : ""}
        ${ENABLE_GOOGLE ? `
          <button type="button" class="nb-oauth-btn" data-oauth-provider="google">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"/></svg>
            <span>Продолжить через Google</span>
          </button>
        ` : ""}
        ${ENABLE_GITHUB ? `
          <button type="button" class="nb-oauth-btn" data-oauth-provider="github">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>
            <span>Продолжить через GitHub</span>
          </button>
        ` : ""}
      </div>
      <div class="nb-auth-divider" id="nbOauthDivider"><span>или по почте и паролю</span></div>
    ` : "";

    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <!-- Модалка входа, регистрации и помощи поддержки -->
      <div class="nb-modal" id="nbAuthModal" hidden role="dialog" aria-modal="true" aria-labelledby="nbAuthTitle">
        <div class="nb-modal__backdrop" data-close-auth></div>
        <div class="nb-modal__dialog">
          <div class="nb-modal__head">
            <h3 id="nbAuthTitle">Аккаунт Nesteys Build</h3>
            <button type="button" class="nb-modal__close" data-close-auth aria-label="Закрыть">×</button>
          </div>
          <div class="nb-modal__body">
            <div id="nbOauthBlock">${oauthHtml}</div>

            <div class="nb-auth-tabs" role="tablist">
              <button type="button" class="nb-auth-tab is-active" data-auth-mode="signin">Вход</button>
              <button type="button" class="nb-auth-tab" data-auth-mode="signup">Регистрация</button>
              <button type="button" class="nb-auth-tab" data-auth-mode="support">Помощь</button>
            </div>

            <!-- Форма входа и регистрации -->
            <form id="nbAuthForm" class="nb-auth-form" novalidate>
              <div class="nb-field" id="nbNickField" hidden>
                <label for="nbAuthNick">Никнейм на сайте</label>
                <input type="text" id="nbAuthNick" class="nb-input" placeholder="Например: Nesteys" maxlength="32" autocomplete="nickname" />
              </div>

              <div class="nb-field">
                <label for="nbAuthEmail">Электронная почта</label>
                <input type="email" id="nbAuthEmail" class="nb-input" placeholder="you@example.com" required autocomplete="email" />
              </div>

              <div class="nb-field" id="nbEmailConfirmField" hidden>
                <label for="nbAuthEmailConfirm">Повтори почту (защита от опечатки)</label>
                <input type="email" id="nbAuthEmailConfirm" class="nb-input" placeholder="you@example.com" autocomplete="email" />
              </div>

              <div class="nb-field">
                <label for="nbAuthPass">Пароль</label>
                <input type="password" id="nbAuthPass" class="nb-input" placeholder="Минимум 6 символов" minlength="6" required autocomplete="current-password" />
              </div>

              <p class="nb-auth-note" id="nbSignupNote" hidden>
                Проверь почту перед регистрацией. Для быстрого входа без паролей удобнее использовать Яндекс ID, Google или GitHub.
              </p>

              <div class="nb-auth-msg" id="nbAuthMsg" hidden></div>

              <button type="submit" class="btn btn--primary btn--full" id="nbAuthSubmitBtn">Войти</button>

              <button type="button" class="nb-link-btn" id="nbForgotBtn">Забыл пароль / не получается войти?</button>
            </form>

            <!-- Форма обращения в поддержку -->
            <form id="nbSupportForm" class="nb-auth-form" hidden novalidate>
              <p class="nb-auth-note">
                Если забыл пароль, отправь заявку: админ проверит владение аккаунтом (спросит ник или названия палитр) и пришлёт одноразовую ссылку сброса.
              </p>
              <div class="nb-field">
                <label for="nbSupEmail">Почта от аккаунта</label>
                <input type="email" id="nbSupEmail" class="nb-input" placeholder="you@example.com" required />
              </div>
              <div class="nb-field">
                <label for="nbSupContact">Куда прислать ответ (Telegram @ник / почта)</label>
                <input type="text" id="nbSupContact" class="nb-input" placeholder="@username в Telegram" maxlength="100" required />
              </div>
              <div class="nb-field">
                <label for="nbSupDetails">Подтверждение владения (ник в MC, названия 1–2 палитр)</label>
                <textarea id="nbSupDetails" class="nb-textarea" rows="3" maxlength="600" placeholder="Например: ник в Minecraft Steve123, сохранял палитру «Фасад 1-464»"></textarea>
              </div>
              <div class="nb-auth-msg" id="nbSupMsg" hidden></div>
              <button type="submit" class="btn btn--primary btn--full" id="nbSupSubmitBtn">Отправить заявку в поддержку</button>
            </form>
          </div>
        </div>
      </div>

      <!-- Модалка быстрого профиля -->
      <div class="nb-modal" id="nbProfileModal" hidden role="dialog" aria-modal="true" aria-labelledby="nbProfileTitle">
        <div class="nb-modal__backdrop" data-close-profile></div>
        <div class="nb-modal__dialog">
          <div class="nb-modal__head">
            <h3 id="nbProfileTitle">Профиль строителя</h3>
            <button type="button" class="nb-modal__close" data-close-profile aria-label="Закрыть">×</button>
          </div>
          <div class="nb-modal__body">
            <form id="nbProfileForm" class="nb-auth-form">
              <div class="nb-field">
                <label>Почта аккаунта</label>
                <input type="text" id="nbProfEmail" class="nb-input" disabled />
              </div>
              <div class="nb-field">
                <label for="nbProfNick">Никнейм на сайте</label>
                <input type="text" id="nbProfNick" class="nb-input" maxlength="32" required />
              </div>
              <div class="nb-field">
                <label for="nbProfMc">Ник в Minecraft (необязательно)</label>
                <input type="text" id="nbProfMc" class="nb-input" placeholder="Например: Nesteys" maxlength="24" />
              </div>
              <div class="nb-field">
                <label>Цвет аватарки</label>
                <div class="nb-color-dots" id="nbProfColors">
                  ${AVATAR_COLORS.map((c) => `<button type="button" class="nb-color-dot" data-ava-color="${c}" style="background:${c};" aria-label="Цвет ${c}"></button>`).join("")}
                </div>
              </div>

              <div class="nb-auth-msg" id="nbProfMsg" hidden></div>

              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="submit" class="btn btn--primary" style="flex:1;" id="nbProfSaveBtn">Сохранить</button>
                <a href="profile.html" class="btn btn--ghost">Личный кабинет</a>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Модалка установки нового пароля (по ссылке восстановления PASSWORD_RECOVERY) -->
      <div class="nb-modal" id="nbRecoveryModal" hidden role="dialog" aria-modal="true" aria-labelledby="nbRecoveryTitle">
        <div class="nb-modal__backdrop" data-close-recovery></div>
        <div class="nb-modal__dialog">
          <div class="nb-modal__head">
            <h3 id="nbRecoveryTitle">Новый пароль</h3>
            <button type="button" class="nb-modal__close" data-close-recovery aria-label="Закрыть">×</button>
          </div>
          <div class="nb-modal__body">
            <form id="nbRecoveryForm" class="nb-auth-form">
              <p class="nb-auth-note">Ссылка восстановления принята. Придумай новый пароль для своего аккаунта.</p>
              <div class="nb-field">
                <label for="nbRecPass1">Новый пароль (минимум 6 символов)</label>
                <input type="password" id="nbRecPass1" class="nb-input" minlength="6" required autocomplete="new-password" />
              </div>
              <div class="nb-field">
                <label for="nbRecPass2">Повтори новый пароль</label>
                <input type="password" id="nbRecPass2" class="nb-input" minlength="6" required autocomplete="new-password" />
              </div>
              <div class="nb-auth-msg" id="nbRecMsg" hidden></div>
              <button type="submit" class="btn btn--primary btn--full" id="nbRecSubmitBtn">Сохранить новый пароль</button>
            </form>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(wrap);

    ui.authModal = document.getElementById("nbAuthModal");
    ui.profileModal = document.getElementById("nbProfileModal");
    ui.recoveryModal = document.getElementById("nbRecoveryModal");
    ui.oauthBlock = document.getElementById("nbOauthBlock");
    ui.authForm = document.getElementById("nbAuthForm");
    ui.supportForm = document.getElementById("nbSupportForm");
    ui.authMsg = document.getElementById("nbAuthMsg");
    ui.supMsg = document.getElementById("nbSupMsg");
    ui.authSubmitBtn = document.getElementById("nbAuthSubmitBtn");
    ui.supSubmitBtn = document.getElementById("nbSupSubmitBtn");
    ui.nickField = document.getElementById("nbNickField");
    ui.emailConfirmField = document.getElementById("nbEmailConfirmField");
    ui.signupNote = document.getElementById("nbSignupNote");
    ui.forgotBtn = document.getElementById("nbForgotBtn");
    ui.authNick = document.getElementById("nbAuthNick");
    ui.authEmail = document.getElementById("nbAuthEmail");
    ui.authEmailConfirm = document.getElementById("nbAuthEmailConfirm");
    ui.authPass = document.getElementById("nbAuthPass");
    ui.supEmail = document.getElementById("nbSupEmail");
    ui.supContact = document.getElementById("nbSupContact");
    ui.supDetails = document.getElementById("nbSupDetails");

    ui.profForm = document.getElementById("nbProfileForm");
    ui.profEmail = document.getElementById("nbProfEmail");
    ui.profNick = document.getElementById("nbProfNick");
    ui.profMc = document.getElementById("nbProfMc");
    ui.profMsg = document.getElementById("nbProfMsg");
    ui.selectedColor = "#E5192B";

    ui.recForm = document.getElementById("nbRecoveryForm");
    ui.recPass1 = document.getElementById("nbRecPass1");
    ui.recPass2 = document.getElementById("nbRecPass2");
    ui.recMsg = document.getElementById("nbRecMsg");
    ui.recSubmitBtn = document.getElementById("nbRecSubmitBtn");

    document.querySelectorAll("[data-close-auth]").forEach((el) => el.addEventListener("click", closeAuthModal));
    document.querySelectorAll("[data-close-profile]").forEach((el) => el.addEventListener("click", closeProfileModal));
    document.querySelectorAll("[data-close-recovery]").forEach((el) => el.addEventListener("click", () => { ui.recoveryModal.hidden = true; }));

    document.querySelectorAll("[data-auth-mode]").forEach((btn) => {
      btn.addEventListener("click", () => setAuthMode(btn.dataset.authMode));
    });
    ui.forgotBtn?.addEventListener("click", () => setAuthMode("support"));

    document.querySelectorAll("[data-ava-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.selectedColor = btn.dataset.avaColor;
        document.querySelectorAll("[data-ava-color]").forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });

    document.querySelectorAll("[data-oauth-provider]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!sb) {
          setStatusMsg(ui.authMsg, "Подключаем библиотеку Supabase…");
          await ensureSupabaseClient(false);
        }
        if (!sb) {
          setStatusMsg(ui.authMsg, getClientInitErrorMessage(), "error");
          return;
        }
        setStatusMsg(ui.authMsg, "Перенаправление на страницу входа…");
        const { error } = await sb.auth.signInWithOAuth({
          provider: btn.dataset.oauthProvider,
          options: { redirectTo: getRedirectUrl() }
        });
        if (error) setStatusMsg(ui.authMsg, translateAuthError(error), "error");
      });
    });

    ui.authForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb) {
        setStatusMsg(ui.authMsg, "Подключаем библиотеку Supabase…");
        await ensureSupabaseClient(false);
      }
      if (!sb) {
        setStatusMsg(ui.authMsg, getClientInitErrorMessage(), "error");
        return;
      }
      const email = ui.authEmail.value.trim();
      const password = ui.authPass.value;
      if (!email || !email.includes("@")) {
        setStatusMsg(ui.authMsg, "Введи корректную электронную почту.", "error");
        return;
      }
      if (!password || password.length < 6) {
        setStatusMsg(ui.authMsg, "Пароль должен быть не короче 6 символов.", "error");
        return;
      }
      if (state.modalMode === "signup") {
        const confirmEmail = ui.authEmailConfirm.value.trim();
        if (email.toLowerCase() !== confirmEmail.toLowerCase()) {
          setStatusMsg(ui.authMsg, "Адреса почты в двух полях не совпадают — проверь опечатку.", "error");
          return;
        }
      }

      ui.authSubmitBtn.disabled = true;
      setStatusMsg(ui.authMsg, state.modalMode === "signup" ? "Создаём аккаунт…" : "Выполняем вход…");

      try {
        if (state.modalMode === "signup") {
          const nick = ui.authNick.value.trim().slice(0, 32) || email.split("@")[0];
          const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: {
              data: { username: nick },
              emailRedirectTo: getRedirectUrl()
            }
          });
          if (error) setStatusMsg(ui.authMsg, translateAuthError(error), "error");
          else if (data?.session) {
            setStatusMsg(ui.authMsg, "Аккаунт создан! Выполняем вход…", "ok");
            setTimeout(closeAuthModal, 500);
          } else {
            setStatusMsg(ui.authMsg, "Аккаунт создан. Проверь почту для подтверждения.", "ok");
          }
        } else {
          const { error } = await sb.auth.signInWithPassword({ email, password });
          if (error) setStatusMsg(ui.authMsg, translateAuthError(error), "error");
          else {
            setStatusMsg(ui.authMsg, "Вход выполнен!", "ok");
            setTimeout(closeAuthModal, 350);
          }
        }
      } catch (err) {
        setStatusMsg(ui.authMsg, translateAuthError(err), "error");
      } finally {
        ui.authSubmitBtn.disabled = false;
      }
    });

    ui.supportForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      ui.supSubmitBtn.disabled = true;
      setStatusMsg(ui.supMsg, "Отправляем заявку…");
      const { error } = await submitSupportRequest({
        email: ui.supEmail.value,
        contact: ui.supContact.value,
        details: ui.supDetails.value
      });
      ui.supSubmitBtn.disabled = false;
      if (error) {
        setStatusMsg(ui.supMsg, translateAuthError(error), "error");
      } else {
        setStatusMsg(ui.supMsg, "Заявка отправлена! Администратор свяжется с тобой по указанному контакту.", "ok");
        ui.supportForm.reset();
      }
    });

    ui.profForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      setStatusMsg(ui.profMsg, "Сохраняем профиль…");
      const { error } = await updateProfile({
        username: ui.profNick.value,
        mc_nick: ui.profMc.value,
        avatar_color: ui.selectedColor
      });
      if (error) setStatusMsg(ui.profMsg, translateAuthError(error), "error");
      else setStatusMsg(ui.profMsg, "Профиль сохранён!", "ok");
    });

    ui.recForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb) return;
      const p1 = ui.recPass1.value;
      const p2 = ui.recPass2.value;
      if (p1.length < 6) { setStatusMsg(ui.recMsg, "Пароль должен быть не короче 6 символов.", "error"); return; }
      if (p1 !== p2) { setStatusMsg(ui.recMsg, "Пароли не совпадают.", "error"); return; }
      ui.recSubmitBtn.disabled = true;
      setStatusMsg(ui.recMsg, "Обновляем пароль…");
      const { error } = await sb.auth.updateUser({ password: p1 });
      ui.recSubmitBtn.disabled = false;
      if (error) {
        setStatusMsg(ui.recMsg, translateAuthError(error), "error");
      } else {
        setStatusMsg(ui.recMsg, "Пароль обновлён! Теперь можешь входить с новым паролем.", "ok");
        ui.recForm.reset();
        setTimeout(() => { ui.recoveryModal.hidden = true; }, 1200);
      }
    });

    document.addEventListener("click", async (e) => {
      const favBtn = e.target.closest("[data-fav-id]");
      if (favBtn) {
        e.preventDefault();
        e.stopPropagation();
        await toggleFavorite({
          item_type: favBtn.dataset.favType || "blueprint",
          item_id: favBtn.dataset.favId,
          title: favBtn.dataset.favTitle || favBtn.dataset.favId,
          folder: favBtn.dataset.favFolder || "Общее",
          url: favBtn.dataset.favUrl || window.location.pathname + window.location.search
        });
        return;
      }
      const drop = document.getElementById("nbUserDropdown");
      const pill = document.getElementById("nbUserPill");
      if (drop && !drop.hidden) {
        drop.hidden = true;
        pill?.setAttribute("aria-expanded", "false");
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAuthModal();
        closeProfileModal();
        if (ui.recoveryModal) ui.recoveryModal.hidden = true;
      }
    });
  }

  function setAuthMode(mode) {
    state.modalMode = (mode === "signup" || mode === "support") ? mode : "signin";
    const isUp = state.modalMode === "signup";
    const isSup = state.modalMode === "support";
    document.querySelectorAll("[data-auth-mode]").forEach((b) => b.classList.toggle("is-active", b.dataset.authMode === state.modalMode));
    if (ui.oauthBlock) ui.oauthBlock.hidden = isSup;
    if (ui.authForm) ui.authForm.hidden = isSup;
    if (ui.supportForm) ui.supportForm.hidden = !isSup;
    if (ui.nickField) ui.nickField.hidden = !isUp;
    if (ui.emailConfirmField) ui.emailConfirmField.hidden = !isUp;
    if (ui.signupNote) ui.signupNote.hidden = !isUp;
    if (ui.forgotBtn) ui.forgotBtn.hidden = isUp;
    if (ui.authPass) ui.authPass.autocomplete = isUp ? "new-password" : "current-password";
    if (ui.authSubmitBtn) ui.authSubmitBtn.textContent = isUp ? "Создать аккаунт" : "Войти";
    setStatusMsg(ui.authMsg, "");
    setStatusMsg(ui.supMsg, "");
  }

  function openAuthModal(mode = "signin") {
    if (!ui.authModal) injectModals();
    setAuthMode(mode);
    ui.authModal.hidden = false;
    if (mode === "support") ui.supEmail?.focus();
    else ui.authEmail?.focus();
  }

  function closeAuthModal() {
    if (ui.authModal) ui.authModal.hidden = true;
  }

  function openProfileModal() {
    if (!state.user) { openAuthModal("signin"); return; }
    if (!ui.profileModal) injectModals();
    ui.profEmail.value = state.user.email || "";
    ui.profNick.value = getDisplayName();
    ui.profMc.value = state.profile?.mc_nick || "";
    ui.selectedColor = getAvatarColor();
    document.querySelectorAll("[data-ava-color]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.avaColor.toUpperCase() === ui.selectedColor.toUpperCase());
    });
    setStatusMsg(ui.profMsg, "");
    ui.profileModal.hidden = false;
  }

  function closeProfileModal() {
    if (ui.profileModal) ui.profileModal.hidden = true;
  }

  async function signOut() {
    if (!sb) return;
    await sb.auth.signOut();
    state.session = null;
    state.user = null;
    state.profile = null;
    state.favorites = readLocalFavorites();
    renderHeaderSlot();
    notify();
  }

  // ---- Облачные методы: палитры ----
  async function loadPalettes() {
    if (!sb || !state.user) return { palettes: [], error: null };
    const { data, error } = await sb
      .from("palettes")
      .select("id, title, mode, payload, folder, created_at")
      .order("created_at", { ascending: false });
    if (error && String(error.message || "").includes("column")) {
      const fb = await sb
        .from("palettes")
        .select("id, title, mode, payload, created_at")
        .order("created_at", { ascending: false });
      return { palettes: fb.data || [], error: fb.error };
    }
    return { palettes: data || [], error };
  }

  async function savePalette(title, mode, payload, folder = "Общее") {
    if (!sb || !state.user) return { palette: null, error: new Error("Войди в аккаунт, чтобы сохранять в облако.") };
    const baseRow = { title: String(title || "Без названия").trim().slice(0, 60), mode, payload };
    let { data, error } = await sb
      .from("palettes")
      .insert({ ...baseRow, folder: String(folder || "Общее").trim().slice(0, 32) })
      .select("id, title, mode, payload, folder, created_at")
      .single();
    if (error && String(error.message || "").includes("column")) {
      const fb = await sb.from("palettes").insert(baseRow).select("id, title, mode, payload, created_at").single();
      data = fb.data; error = fb.error;
    }
    return { palette: data || null, error };
  }

  async function deletePalette(id) {
    if (!sb || !state.user) return { error: new Error("Нет авторизации.") };
    const { error } = await sb.from("palettes").delete().eq("id", id);
    return { error };
  }

  // ---- Облачные методы: прогресс в CAD ----
  async function loadCadProgress(projectId) {
    if (!sb || !state.user || !projectId) return { data: null, error: null };
    const { data, error } = await sb
      .from("cad_progress")
      .select("project_id, title, status, percent, progress, design, updated_at")
      .eq("project_id", projectId)
      .maybeSingle();
    if (error && String(error.message || "").includes("column")) {
      const fb = await sb
        .from("cad_progress")
        .select("project_id, progress, design, updated_at")
        .eq("project_id", projectId)
        .maybeSingle();
      return { data: fb.data || null, error: fb.error };
    }
    return { data: data || null, error };
  }

  async function loadAllCadProgress() {
    if (!sb || !state.user) return { items: [], error: null };
    const { data, error } = await sb
      .from("cad_progress")
      .select("project_id, title, status, percent, progress, design, updated_at")
      .order("updated_at", { ascending: false });
    if (error && String(error.message || "").includes("column")) {
      const fb = await sb
        .from("cad_progress")
        .select("project_id, progress, design, updated_at")
        .order("updated_at", { ascending: false });
      return { items: fb.data || [], error: fb.error };
    }
    return { items: data || [], error };
  }

  async function saveCadProgress(projectId, progress, design, meta = {}) {
    if (!sb || !state.user || !projectId) return { error: null };
    const row = {
      user_id: state.user.id,
      project_id: projectId,
      progress: progress || {},
      design: design || {},
      title: String(meta.title || projectId).slice(0, 80),
      status: ["planned", "building", "done"].includes(meta.status) ? meta.status : "building",
      percent: Math.max(0, Math.min(100, Math.round(Number(meta.percent) || 0))),
      updated_at: new Date().toISOString()
    };
    let { error } = await sb.from("cad_progress").upsert(row, { onConflict: "user_id,project_id" });
    if (error && String(error.message || "").includes("column")) {
      const fb = await sb.from("cad_progress").upsert({
        user_id: state.user.id,
        project_id: projectId,
        progress: row.progress,
        design: row.design,
        updated_at: row.updated_at
      }, { onConflict: "user_id,project_id" });
      error = fb.error;
    }
    return { error };
  }

  async function deleteCadProgress(projectId) {
    if (!sb || !state.user || !projectId) return { error: null };
    const { error } = await sb.from("cad_progress").delete().eq("project_id", projectId);
    return { error };
  }

  // ---- Инициализация ----
  async function init() {
    injectHeaderSlot();
    injectModals();

    if (!sb) {
      await ensureSupabaseClient(true);
    }

    if (!sb) {
      state.ready = false;
      state.favorites = readLocalFavorites();
      state.initialized = true;
      renderHeaderSlot();
      notify();
      return;
    }

    state.ready = true;
    await hydrateSessionFromClient();
    state.initialized = true;
    renderHeaderSlot();
    notify();
  }

  window.NesteysAuth = {
    isReady: () => state.ready,
    isInitialized: () => state.initialized,
    getClient: () => sb,
    getClientError: () => (sb ? "" : getClientInitErrorMessage()),
    getLoadAttempts: () => loadAttempts.slice(),
    ensureClient: () => ensureSupabaseClient(false),
    getSession: () => state.session,
    getUser: () => state.user,
    getProfile: () => state.profile,
    getDisplayName,
    getAvatarColor,
    openAuthModal,
    openProfileModal,
    signOut,
    updateProfile,
    loadPalettes,
    savePalette,
    deletePalette,
    loadCadProgress,
    loadAllCadProgress,
    saveCadProgress,
    deleteCadProgress,
    loadFavorites,
    toggleFavorite,
    isFavorite,
    updateFavoriteFolder,
    syncFavoriteButtons: syncFavoriteButtonsInDom,
    submitSupportRequest,
    subscribe(fn) {
      if (typeof fn === "function") listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

  document.addEventListener("DOMContentLoaded", init);
})();