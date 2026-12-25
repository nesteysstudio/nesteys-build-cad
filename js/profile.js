/* ==========================================================================
   Nesteys Build — Личный кабинет строителя (js/profile.js) v1.0
   Работает совместно с js/auth.js (window.NesteysAuth)
   ========================================================================== */

(function () {
  "use strict";

  const AVATAR_COLORS = ["#E5192B", "#D97706", "#059669", "#2563EB", "#7C3AED", "#DB2777", "#0891B2"];
  const STATUS_LABELS = {
    planned: "В планах",
    building: "Строится",
    done: "Построено"
  };

  const state = {
    tab: "palettes",
    palettes: [],
    builds: [],
    favorites: [],
    favFolder: "Все",
    selectedColor: "#E5192B"
  };

  const els = {};

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function encodeSharePayload(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function setMsg(el, text, type = "") {
    if (!el) return;
    el.textContent = text || "";
    el.hidden = !text;
    el.className = "nb-auth-msg" + (type ? " is-" + type : "");
  }

  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll("[data-proftab]").forEach((b) => b.classList.toggle("is-active", b.dataset.proftab === tab));
    els.panePalettes.hidden = tab !== "palettes";
    els.paneBuilds.hidden = tab !== "builds";
    els.paneFavs.hidden = tab !== "favs";
    els.paneSettings.hidden = tab !== "settings";
  }

  function renderHero(auth) {
    const user = auth.getUser();
    const prof = auth.getProfile();
    const name = auth.getDisplayName();
    const color = auth.getAvatarColor();

    els.heroAva.textContent = name.charAt(0).toUpperCase();
    els.heroAva.style.background = color;
    els.heroName.textContent = name;
    els.heroEmail.textContent = user?.email || "Вход через OAuth";
    els.heroMc.textContent = prof?.mc_nick ? `Minecraft: ${prof.mc_nick}` : "Ник в Minecraft не указан";
    els.heroStyle.textContent = prof?.favorite_style || "Городская застройка";
    els.heroBio.textContent = prof?.bio || "Добавь короткое описание в настройках профиля.";

    els.statPalettes.textContent = String(state.palettes.length);
    els.statBuilds.textContent = String(state.builds.length);
    els.statDone.textContent = String(state.builds.filter((b) => b.status === "done" || b.percent >= 100).length);
    els.statFavs.textContent = String(state.favorites.length);

    els.setUsername.value = name;
    els.setMcNick.value = prof?.mc_nick || "";
    els.setStyle.value = prof?.favorite_style || "Городская застройка";
    els.setBio.value = prof?.bio || "";
    state.selectedColor = color;
    els.setColors.querySelectorAll("[data-set-color]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.setColor.toUpperCase() === color.toUpperCase());
    });
  }

  function renderPalettes() {
    if (!state.palettes.length) {
      els.palettesList.innerHTML = `
        <div class="prof-empty">
          <p>У тебя пока нет сохранённых палитр в облаке.</p>
          <a href="palette.html" class="btn btn--small btn--primary">Открыть инструмент палитр</a>
        </div>
      `;
      return;
    }

    els.palettesList.innerHTML = state.palettes.map((p) => {
      const share = encodeSharePayload({ mode: p.mode, payload: p.payload });
      const openUrl = `palette.html?p=${share}`;
      const dt = p.created_at ? new Date(p.created_at).toLocaleDateString("ru-RU") : "";
      const modeLabel = p.mode === "mix" ? "Микс" : "Градиент";
      return `
        <article class="prof-card">
          <div class="prof-card__top">
            <span class="prof-chip">${escapeHtml(modeLabel)}${p.folder ? " · " + escapeHtml(p.folder) : ""}</span>
            <span class="prof-date">${escapeHtml(dt)}</span>
          </div>
          <h3 class="prof-card__title">${escapeHtml(p.title || "Без названия")}</h3>
          <div class="prof-card__actions">
            <a href="${escapeHtml(openUrl)}" class="btn btn--small btn--primary">Открыть в стене</a>
            <button type="button" class="btn btn--small btn--ghost" data-del-palette="${escapeHtml(p.id)}">Удалить</button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderBuilds() {
    if (!state.builds.length) {
      els.buildsList.innerHTML = `
        <div class="prof-empty">
          <p>Синхронизированного прогресса по чертежам CAD пока нет.</p>
          <a href="cad.html" class="btn btn--small btn--primary">Открыть CAD-мастерскую</a>
        </div>
      `;
      return;
    }

    els.buildsList.innerHTML = state.builds.map((b) => {
      const pct = Math.max(0, Math.min(100, Number(b.percent) || 0));
      const st = STATUS_LABELS[b.status] || (pct >= 100 ? "Построено" : "Строится");
      const dt = b.updated_at ? new Date(b.updated_at).toLocaleDateString("ru-RU") : "";
      return `
        <article class="prof-card">
          <div class="prof-card__top">
            <span class="prof-chip ${b.status === "done" || pct >= 100 ? "is-ok" : ""}">${escapeHtml(st)}</span>
            <span class="prof-date">${escapeHtml(dt)}</span>
          </div>
          <h3 class="prof-card__title">${escapeHtml(b.title || b.project_id)}</h3>
          <div class="prof-progress">
            <div class="prof-progress__bar"><span style="width:${pct}%;"></span></div>
            <span class="prof-progress__val">${pct}%</span>
          </div>
          <div class="prof-card__actions">
            <a href="cad.html?id=${encodeURIComponent(b.project_id)}" class="btn btn--small btn--primary">Продолжить</a>
            <button type="button" class="btn btn--small btn--ghost" data-del-build="${escapeHtml(b.project_id)}">Сбросить</button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderFavorites() {
    const folders = ["Все", ...new Set(state.favorites.map((f) => f.folder || "Общее"))];
    if (!folders.includes(state.favFolder)) state.favFolder = "Все";

    els.favFolderPills.innerHTML = folders.map((f) => `
      <button type="button" class="mini-pill ${state.favFolder === f ? "is-active" : ""}" data-fav-filter="${escapeHtml(f)}">${escapeHtml(f)}</button>
    `).join("");

    const visible = state.favFolder === "Все"
      ? state.favorites
      : state.favorites.filter((f) => (f.folder || "Общее") === state.favFolder);

    if (!visible.length) {
      els.favsList.innerHTML = `
        <div class="prof-empty">
          <p>В этой папке пока нет сохранённых чертежей. Нажимай «В закладки» на карточках в каталоге чертежей.</p>
          <a href="blueprints.html" class="btn btn--small btn--primary">Перейти к чертежам</a>
        </div>
      `;
      return;
    }

    els.favsList.innerHTML = visible.map((f) => `
      <article class="prof-card">
        <div class="prof-card__top">
          <span class="prof-chip">${escapeHtml(f.folder || "Общее")}</span>
          <span class="prof-date">${escapeHtml(f.item_type === "palette" ? "Палитра" : "Чертёж")}</span>
        </div>
        <h3 class="prof-card__title">${escapeHtml(f.title || f.item_id)}</h3>
        <div class="prof-card__actions">
          <a href="${escapeHtml(f.url || "blueprints.html")}" class="btn btn--small btn--primary">Открыть</a>
          <button type="button" class="btn btn--small btn--ghost" data-move-fav="${escapeHtml(f.id)}" data-cur-folder="${escapeHtml(f.folder || "Общее")}">Папка</button>
          <button type="button" class="btn btn--small btn--ghost" data-rm-fav-type="${escapeHtml(f.item_type)}" data-rm-fav-id="${escapeHtml(f.item_id)}">Убрать</button>
        </div>
      </article>
    `).join("");
  }

  async function loadUserData() {
    const auth = window.NesteysAuth;
    if (!auth || !auth.getUser()) {
      els.guestWall.hidden = false;
      els.cabinetWrap.hidden = true;
      return;
    }

    els.guestWall.hidden = true;
    els.cabinetWrap.hidden = false;

    const [palRes, buildRes, favRes] = await Promise.all([
      auth.loadPalettes(),
      auth.loadAllCadProgress(),
      auth.loadFavorites()
    ]);

    state.palettes = palRes.palettes || [];
    state.builds = buildRes.items || [];
    state.favorites = favRes.favorites || [];

    renderHero(auth);
    renderPalettes();
    renderBuilds();
    renderFavorites();
  }

  function bindEvents() {
    document.querySelectorAll("[data-proftab]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.proftab)));

    els.guestLoginBtn?.addEventListener("click", () => window.NesteysAuth?.openAuthModal("signin"));
    els.guestRegBtn?.addEventListener("click", () => window.NesteysAuth?.openAuthModal("signup"));
    els.heroSignOutBtn?.addEventListener("click", () => window.NesteysAuth?.signOut());

    els.setColors.innerHTML = AVATAR_COLORS.map((c) =>
      `<button type="button" class="nb-color-dot" data-set-color="${c}" style="background:${c};" aria-label="Цвет ${c}"></button>`
    ).join("");

    els.setColors.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-set-color]");
      if (!btn) return;
      state.selectedColor = btn.dataset.setColor;
      els.setColors.querySelectorAll("[data-set-color]").forEach((b) => b.classList.toggle("is-active", b === btn));
    });

    els.settingsForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const auth = window.NesteysAuth;
      if (!auth) return;
      setMsg(els.settingsMsg, "Сохраняем изменения…");
      const { error } = await auth.updateProfile({
        username: els.setUsername.value,
        mc_nick: els.setMcNick.value,
        favorite_style: els.setStyle.value,
        bio: els.setBio.value,
        avatar_color: state.selectedColor
      });
      if (error) setMsg(els.settingsMsg, error.message || "Ошибка сохранения.", "error");
      else {
        setMsg(els.settingsMsg, "Настройки профиля сохранены!", "ok");
        renderHero(auth);
      }
    });

    els.palettesList.addEventListener("click", async (e) => {
      const del = e.target.closest("[data-del-palette]");
      if (!del) return;
      const { error } = await window.NesteysAuth.deletePalette(del.dataset.delPalette);
      if (!error) {
        state.palettes = state.palettes.filter((p) => String(p.id) !== String(del.dataset.delPalette));
        renderHero(window.NesteysAuth);
        renderPalettes();
      }
    });

    els.buildsList.addEventListener("click", async (e) => {
      const del = e.target.closest("[data-del-build]");
      if (!del) return;
      const { error } = await window.NesteysAuth.deleteCadProgress(del.dataset.delBuild);
      if (!error) {
        state.builds = state.builds.filter((b) => b.project_id !== del.dataset.delBuild);
        renderHero(window.NesteysAuth);
        renderBuilds();
      }
    });

    els.favFolderPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fav-filter]");
      if (!btn) return;
      state.favFolder = btn.dataset.favFilter;
      renderFavorites();
    });

    els.favsList.addEventListener("click", async (e) => {
      const rm = e.target.closest("[data-rm-fav-id]");
      if (rm) {
        await window.NesteysAuth.toggleFavorite({
          item_type: rm.dataset.rmFavType || "blueprint",
          item_id: rm.dataset.rmFavId
        });
        state.favorites = window.NesteysAuth.getUser() ? (await window.NesteysAuth.loadFavorites()).favorites : [];
        renderHero(window.NesteysAuth);
        renderFavorites();
        return;
      }
      const mv = e.target.closest("[data-move-fav]");
      if (mv) {
        const nextFolder = window.prompt("Название папки (например: Панельки, Дворы, Центр):", mv.dataset.curFolder || "Общее");
        if (nextFolder && nextFolder.trim()) {
          await window.NesteysAuth.updateFavoriteFolder(mv.dataset.moveFav, nextFolder.trim());
          state.favorites = (await window.NesteysAuth.loadFavorites()).favorites;
          renderFavorites();
        }
      }
    });

    els.exportAllBtn?.addEventListener("click", () => {
      const auth = window.NesteysAuth;
      const dump = {
        exported_at: new Date().toISOString(),
        profile: auth?.getProfile?.() || null,
        palettes: state.palettes,
        cad_progress: state.builds,
        favorites: state.favorites
      };
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nesteys-account-backup.json";
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    });
  }

  function init() {
    [
      "guestWall", "guestLoginBtn", "guestRegBtn", "cabinetWrap",
      "heroAva", "heroName", "heroEmail", "heroMc", "heroStyle", "heroBio", "heroSignOutBtn",
      "statPalettes", "statBuilds", "statDone", "statFavs",
      "panePalettes", "paneBuilds", "paneFavs", "paneSettings",
      "palettesList", "buildsList", "favFolderPills", "favsList",
      "settingsForm", "setUsername", "setMcNick", "setStyle", "setBio", "setColors", "settingsMsg",
      "exportAllBtn"
    ].forEach((id) => { els[id] = document.getElementById(id); });

    bindEvents();

    const auth = window.NesteysAuth;
    if (auth?.subscribe) {
      auth.subscribe((snap) => {
        if (snap.initialized) loadUserData();
      });
      if (auth.isInitialized()) loadUserData();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
