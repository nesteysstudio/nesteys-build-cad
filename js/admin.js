/* ==========================================================================
   Nesteys Build — Админ-панель (js/admin.js) v1.0
   Работает на admin.html поверх Supabase RLS (is_admin(), site_news,
   site_settings, get_admin_stats(), Storage bucket news-media).
   ========================================================================== */

(function () {
  "use strict";

  const auth = () => window.NesteysAuth || null;
  const els = {};
  let toastTimer = null;

  const state = {
    isAdmin: false,
    loaded: false,
    news: [],
    newsFilter: "all",
    editingId: ""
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
      if (/^[-*•]\s+/.test(trimmed)) {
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

  function toDatetimeLocalValue(isoStr) {
    const d = isoStr ? new Date(isoStr) : new Date();
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatDateRu(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "short", year: "numeric" });
  }

  function showToast(msg, ms = 3400) {
    if (!els.adminToast) return;
    els.adminToast.textContent = msg;
    els.adminToast.hidden = false;
    clearTimeout(toastTimer);
    if (ms > 0) toastTimer = setTimeout(() => { els.adminToast.hidden = true; }, ms);
  }

  function switchTab(tab) {
    document.querySelectorAll("[data-admtab]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.admtab === tab);
    });
    if (els.admPaneDashboard) els.admPaneDashboard.hidden = tab !== "dashboard";
    if (els.admPaneNews) els.admPaneNews.hidden = tab !== "news";
    if (els.admPaneSettings) els.admPaneSettings.hidden = tab !== "settings";
  }

  // ---- Дашборд ----
  async function loadStats() {
    const sb = auth()?.getClient?.();
    if (!sb) return;
    try {
      const { data, error } = await sb.rpc("get_admin_stats");
      if (error || !data) {
        showToast("Не удалось загрузить статистику: " + (error?.message || ""));
        return;
      }
      if (els.stUsersTotal) els.stUsersTotal.textContent = String(data.users_total ?? 0);
      if (els.stUsers7d) els.stUsers7d.textContent = `+${data.users_7d ?? 0} за 7 дней`;
      if (els.stNewsPub) els.stNewsPub.textContent = String(data.news_published ?? 0);
      if (els.stNewsDrafts) els.stNewsDrafts.textContent = `Черновиков: ${data.news_drafts ?? 0}`;
      if (els.stPalettes) els.stPalettes.textContent = String(data.palettes_total ?? 0);
      if (els.stCad) els.stCad.textContent = String(data.cad_total ?? 0);
      if (els.stCadDone) els.stCadDone.textContent = `Завершено: ${data.cad_done ?? 0}`;
      if (els.stVotes) els.stVotes.textContent = String(data.votes_total ?? 0);
      if (els.stFavs) els.stFavs.textContent = String(data.favorites_total ?? 0);
    } catch (_) {
      showToast("Ошибка сети при загрузке статистики.");
    }
  }

  // ---- Новости (CRUD + превью + загрузка обложки) ----
  function renderLivePreview() {
    if (!els.newsLivePreview) return;
    const cat = els.newsCategory?.value || "Обновление сайта";
    const title = (els.newsTitle?.value || "").trim() || "Заголовок твоей новости";
    const summary = (els.newsSummary?.value || "").trim();
    const content = (els.newsContent?.value || "").trim();
    const cover = safeUrl(els.newsCover?.value || "");
    const actionLabel = (els.newsActionLabel?.value || "").trim();
    const actionUrl = safeUrl(els.newsActionUrl?.value || "");
    const isPinned = Boolean(els.newsPinned?.checked);
    const isPub = Boolean(els.newsPublished?.checked);
    const dt = els.newsPubDate?.value ? formatDateRu(els.newsPubDate.value) : formatDateRu(new Date().toISOString());

    const coverHtml = cover
      ? `<img src="${escapeHtml(cover)}" alt="${escapeHtml(title)}" class="adm-preview-card__img" onerror="this.style.display='none'" />`
      : "";
    const btnHtml = (actionLabel && actionUrl)
      ? `<div style="margin-top:6px;"><span class="btn btn--small btn--primary" style="pointer-events:none;">${escapeHtml(actionLabel)}</span></div>`
      : "";

    els.newsLivePreview.innerHTML = `
      <article class="adm-preview-card">
        ${coverHtml}
        <div class="adm-preview-card__body">
          <div class="adm-news-item__meta">
            <span class="adm-pill">${escapeHtml(cat)}</span>
            ${isPinned ? `<span class="adm-pill adm-pill--pin">★ Закреплено</span>` : ""}
            <span class="adm-pill ${isPub ? "adm-pill--pub" : "adm-pill--draft"}">${isPub ? "На сайте" : "Черновик"}</span>
            <span style="color:var(--text-muted);margin-left:auto;">${escapeHtml(dt)}</span>
          </div>
          <h3 class="adm-news-item__title" style="font-size:16px;">${escapeHtml(title)}</h3>
          ${summary ? `<p class="adm-news-item__sum">${escapeHtml(summary)}</p>` : ""}
          ${content ? `<div class="adm-preview-card__content">${formatNewsBody(content)}</div>` : ""}
          ${btnHtml}
        </div>
      </article>
    `;
  }

  function resetNewsForm() {
    state.editingId = "";
    if (els.newsEditId) els.newsEditId.value = "";
    if (els.newsCategory) els.newsCategory.value = "Обновление сайта";
    if (els.newsPubDate) els.newsPubDate.value = toDatetimeLocalValue();
    if (els.newsTitle) els.newsTitle.value = "";
    if (els.newsSummary) els.newsSummary.value = "";
    if (els.newsContent) els.newsContent.value = "";
    if (els.newsCover) els.newsCover.value = "";
    if (els.newsActionLabel) els.newsActionLabel.value = "";
    if (els.newsActionUrl) els.newsActionUrl.value = "";
    if (els.newsPublished) els.newsPublished.checked = true;
    if (els.newsPinned) els.newsPinned.checked = false;
    if (els.newsFormHeading) els.newsFormHeading.textContent = "Новая запись";
    if (els.newsSaveBtn) els.newsSaveBtn.textContent = "Опубликовать новость";
    if (els.newsResetBtn) els.newsResetBtn.hidden = true;
    renderLivePreview();
    renderNewsList();
  }

  function loadPostIntoForm(post) {
    if (!post) return;
    state.editingId = post.id;
    if (els.newsEditId) els.newsEditId.value = post.id;
    if (els.newsCategory) els.newsCategory.value = post.category || "Обновление сайта";
    if (els.newsPubDate) els.newsPubDate.value = toDatetimeLocalValue(post.published_at || post.created_at);
    if (els.newsTitle) els.newsTitle.value = post.title || "";
    if (els.newsSummary) els.newsSummary.value = post.summary || "";
    if (els.newsContent) els.newsContent.value = post.content || "";
    if (els.newsCover) els.newsCover.value = post.cover_url || "";
    if (els.newsActionLabel) els.newsActionLabel.value = post.action_label || "";
    if (els.newsActionUrl) els.newsActionUrl.value = post.action_url || "";
    if (els.newsPublished) els.newsPublished.checked = Boolean(post.is_published);
    if (els.newsPinned) els.newsPinned.checked = Boolean(post.is_pinned);
    if (els.newsFormHeading) els.newsFormHeading.textContent = "Редактирование записи";
    if (els.newsSaveBtn) els.newsSaveBtn.textContent = "Сохранить изменения";
    if (els.newsResetBtn) els.newsResetBtn.hidden = false;
    renderLivePreview();
    renderNewsList();
    els.newsTitle?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function loadNews() {
    const sb = auth()?.getClient?.();
    if (!sb) return;
    const { data, error } = await sb
      .from("site_news")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false });

    if (error) {
      if (els.adminNewsList) els.adminNewsList.innerHTML = `<p class="adm-hint" style="color:#fca5a5;">Ошибка загрузки: ${escapeHtml(error.message)}</p>`;
      return;
    }
    state.news = data || [];
    renderNewsList();
  }

  function renderNewsList() {
    if (!els.adminNewsList) return;
    const list = state.news.filter((n) => {
      if (state.newsFilter === "pub") return n.is_published;
      if (state.newsFilter === "draft") return !n.is_published;
      return true;
    });

    if (!list.length) {
      els.adminNewsList.innerHTML = `<p class="adm-hint">Записей в этом разделе пока нет.</p>`;
      return;
    }

    els.adminNewsList.innerHTML = list.map((n) => `
      <div class="adm-news-item ${state.editingId === n.id ? "is-editing" : ""}">
        <div class="adm-news-item__meta">
          <span class="adm-pill">${escapeHtml(n.category)}</span>
          <span class="adm-pill ${n.is_published ? "adm-pill--pub" : "adm-pill--draft"}">${n.is_published ? "На сайте" : "Черновик"}</span>
          ${n.is_pinned ? `<span class="adm-pill adm-pill--pin">★ Закреплено</span>` : ""}
          <span style="color:var(--text-muted);margin-left:auto;">${escapeHtml(formatDateRu(n.published_at))}</span>
        </div>
        <h3 class="adm-news-item__title">${escapeHtml(n.title)}</h3>
        ${n.summary ? `<p class="adm-news-item__sum">${escapeHtml(n.summary)}</p>` : ""}
        <div class="adm-news-item__btns">
          <button type="button" class="adm-mini-btn" data-news-edit="${escapeHtml(n.id)}">Редактировать</button>
          <button type="button" class="adm-mini-btn" data-news-toggle-pub="${escapeHtml(n.id)}">${n.is_published ? "В черновик" : "Опубликовать"}</button>
          <button type="button" class="adm-mini-btn" data-news-toggle-pin="${escapeHtml(n.id)}">${n.is_pinned ? "Открепить" : "Закрепить"}</button>
          <button type="button" class="adm-mini-btn adm-mini-btn--danger" data-news-del="${escapeHtml(n.id)}">Удалить</button>
        </div>
      </div>
    `).join("");
  }

  async function saveNewsForm(e) {
    e.preventDefault();
    const sb = auth()?.getClient?.();
    if (!sb) return;

    const title = (els.newsTitle?.value || "").trim();
    if (title.length < 2) {
      showToast("Введи заголовок новости (от 2 символов).");
      return;
    }

    const pubVal = els.newsPubDate?.value;
    const pubDate = pubVal ? new Date(pubVal) : new Date();
    const publishedIso = Number.isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString();

    const payload = {
      category: els.newsCategory?.value || "Обновление сайта",
      title,
      summary: (els.newsSummary?.value || "").trim(),
      content: (els.newsContent?.value || "").trim(),
      cover_url: (els.newsCover?.value || "").trim(),
      action_label: (els.newsActionLabel?.value || "").trim(),
      action_url: (els.newsActionUrl?.value || "").trim(),
      is_published: Boolean(els.newsPublished?.checked),
      is_pinned: Boolean(els.newsPinned?.checked),
      published_at: publishedIso,
      updated_at: new Date().toISOString()
    };

    els.newsSaveBtn.disabled = true;
    try {
      let err = null;
      if (state.editingId) {
        const res = await sb.from("site_news").update(payload).eq("id", state.editingId);
        err = res.error;
      } else {
        const res = await sb.from("site_news").insert(payload);
        err = res.error;
      }

      if (err) {
        showToast("Ошибка сохранения: " + err.message);
        return;
      }

      showToast(state.editingId ? "Новость обновлена!" : (payload.is_published ? "Новость опубликована на сайте!" : "Сохранено в черновики!"));
      resetNewsForm();
      await Promise.all([loadNews(), loadStats()]);
    } finally {
      els.newsSaveBtn.disabled = false;
    }
  }

  async function uploadCoverFile(file) {
    const sb = auth()?.getClient?.();
    if (!sb || !file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Выбери изображение (.jpg, .png, .webp).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Файл больше 5 МБ. Сожми картинку перед загрузкой.");
      return;
    }

    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `covers/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    showToast("Загружаем обложку в Supabase Storage…", 0);

    const { error } = await sb.storage.from("news-media").upload(path, file, {
      cacheControl: "31536000",
      upsert: false
    });

    if (error) {
      showToast("Ошибка загрузки фото: " + error.message);
      return;
    }

    const { data } = sb.storage.from("news-media").getPublicUrl(path);
    if (data?.publicUrl && els.newsCover) {
      els.newsCover.value = data.publicUrl;
      renderLivePreview();
      showToast("Обложка загружена!");
    }
  }

  async function quickPatchNews(id, patch, okMsg) {
    const sb = auth()?.getClient?.();
    if (!sb) return;
    const { error } = await sb
      .from("site_news")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      showToast("Ошибка: " + error.message);
      return;
    }
    showToast(okMsg);
    await Promise.all([loadNews(), loadStats()]);
  }

  async function deleteNews(id) {
    const post = state.news.find((x) => x.id === id);
    if (!window.confirm(`Удалить запись «${post?.title || "без названия"}»? Это действие нельзя отменить.`)) return;
    const sb = auth()?.getClient?.();
    if (!sb) return;
    const { error } = await sb.from("site_news").delete().eq("id", id);
    if (error) {
      showToast("Ошибка удаления: " + error.message);
      return;
    }
    if (state.editingId === id) resetNewsForm();
    showToast("Новость удалена.");
    await Promise.all([loadNews(), loadStats()]);
  }

  // ---- Настройки сайта (site_settings) ----
  async function loadSettings() {
    const sb = auth()?.getClient?.();
    if (!sb) return;
    const { data, error } = await sb.from("site_settings").select("key, value");
    if (error) {
      showToast("Ошибка чтения настроек: " + error.message);
      return;
    }
    const map = {};
    (data || []).forEach((r) => { map[r.key] = r.value || {}; });

    const w = map.winter_mode || { season_active: true };
    if (els.setWinterActive) els.setWinterActive.checked = w.season_active !== false;

    const a = map.announcement_bar || {};
    if (els.annEnabled) els.annEnabled.checked = Boolean(a.enabled);
    if (els.annText) els.annText.value = a.text || "";
    if (els.annLinkText) els.annLinkText.value = a.linkText || "";
    if (els.annLinkUrl) els.annLinkUrl.value = a.linkUrl || "";

    const b = map.holiday_banner || {};
    if (els.banEnabled) els.banEnabled.checked = b.enabled !== false;
    if (els.banBadge) els.banBadge.value = b.badge || "";
    if (els.banTitle) els.banTitle.value = b.title || "";
    if (els.banText) els.banText.value = b.text || "";
    if (els.banPrimaryText) els.banPrimaryText.value = b.primaryText || "";
    if (els.banPrimaryHref) els.banPrimaryHref.value = b.primaryHref || "";
    if (els.banSecondaryText) els.banSecondaryText.value = b.secondaryText || "";
    if (els.banSecondaryHref) els.banSecondaryHref.value = b.secondaryHref || "";
    if (els.banYtText) els.banYtText.value = b.youtubeText || "";
    if (els.banYtHref) els.banYtHref.value = b.youtubeHref || "";
  }

  async function saveSetting(key, value, btn, okMsg) {
    const sb = auth()?.getClient?.();
    const user = auth()?.getUser?.();
    if (!sb || !user) return;
    if (btn) btn.disabled = true;
    try {
      const { error } = await sb.from("site_settings").upsert(
        {
          key,
          value,
          updated_at: new Date().toISOString(),
          updated_by: user.id
        },
        { onConflict: "key" }
      );
      if (error) {
        showToast("Ошибка сохранения настроек: " + error.message);
        return;
      }
      showToast(okMsg);
      window.NesteysSiteSettings?.reload?.();
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ---- Проверка прав и инициализация ----
  async function checkAccess() {
    const ae = auth();
    const sb = ae?.getClient?.();
    const user = ae?.getUser?.();

    if (!sb || !ae?.isInitialized?.()) return;

    if (!user) {
      state.isAdmin = false;
      state.loaded = false;
      if (els.adminLoading) els.adminLoading.hidden = true;
      if (els.adminApp) els.adminApp.hidden = true;
      if (els.adminDenied) els.adminDenied.hidden = false;
      if (els.deniedTitle) els.deniedTitle.textContent = "ТРЕБУЕТСЯ ВХОД АДМИНИСТРАТОРА";
      if (els.deniedText) els.deniedText.textContent = "Войди в свой аккаунт Nesteys Build, чтобы открыть панель управления сайтом.";
      if (els.adminLoginBtn) els.adminLoginBtn.hidden = false;
      return;
    }

    const { data: ok, error } = await sb.rpc("is_admin");
    if (error || ok !== true) {
      state.isAdmin = false;
      state.loaded = false;
      if (els.adminLoading) els.adminLoading.hidden = true;
      if (els.adminApp) els.adminApp.hidden = true;
      if (els.adminDenied) els.adminDenied.hidden = false;
      if (els.deniedTitle) els.deniedTitle.textContent = "ДОСТУП ЗАПРЕЩЁН";
      if (els.deniedText) {
        els.deniedText.textContent = error
          ? `Ошибка проверки прав: ${error.message}. Убедись, что SQL-скрипт админ-панели выполнен.`
          : `У аккаунта ${user.email || "текущего пользователя"} нет прав администратора. Добавь свой аккаунт в таблицу admin_users через Supabase SQL Editor.`;
      }
      if (els.adminLoginBtn) els.adminLoginBtn.hidden = true;
      return;
    }

    state.isAdmin = true;
    if (els.adminLoading) els.adminLoading.hidden = true;
    if (els.adminDenied) els.adminDenied.hidden = true;
    if (els.adminApp) els.adminApp.hidden = false;

    if (!state.loaded) {
      state.loaded = true;
      resetNewsForm();
      await Promise.all([loadStats(), loadNews(), loadSettings()]);
    }
  }

  function bindEvents() {
    els.adminLoginBtn?.addEventListener("click", () => auth()?.openAuthModal?.("signin"));

    document.querySelectorAll("[data-admtab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.admtab));
    });
    document.querySelectorAll("[data-jump-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.jumpTab));
    });

    els.quickNewPostBtn?.addEventListener("click", () => {
      switchTab("news");
      resetNewsForm();
      els.newsTitle?.focus();
    });

    els.refreshStatsBtn?.addEventListener("click", async () => {
      await loadStats();
      showToast("Статистика обновлена.");
    });

    els.newsForm?.addEventListener("submit", saveNewsForm);
    els.newsResetBtn?.addEventListener("click", resetNewsForm);
    els.newsClearBtn?.addEventListener("click", resetNewsForm);

    [
      els.newsCategory, els.newsPubDate, els.newsTitle, els.newsSummary,
      els.newsContent, els.newsCover, els.newsActionLabel, els.newsActionUrl,
      els.newsPublished, els.newsPinned
    ].forEach((el) => {
      el?.addEventListener("input", renderLivePreview);
      el?.addEventListener("change", renderLivePreview);
    });

    els.newsCoverFile?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (file) uploadCoverFile(file);
    });

    els.newsFilterPills?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-nf]");
      if (!btn) return;
      state.newsFilter = btn.dataset.nf;
      els.newsFilterPills.querySelectorAll("[data-nf]").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderNewsList();
    });

    els.adminNewsList?.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-news-edit]");
      if (editBtn) {
        const post = state.news.find((x) => x.id === editBtn.dataset.newsEdit);
        loadPostIntoForm(post);
        return;
      }
      const pubBtn = e.target.closest("[data-news-toggle-pub]");
      if (pubBtn) {
        const post = state.news.find((x) => x.id === pubBtn.dataset.newsTogglePub);
        if (post) quickPatchNews(post.id, { is_published: !post.is_published }, post.is_published ? "Перенесено в черновики." : "Опубликовано на сайте!");
        return;
      }
      const pinBtn = e.target.closest("[data-news-toggle-pin]");
      if (pinBtn) {
        const post = state.news.find((x) => x.id === pinBtn.dataset.newsTogglePin);
        if (post) quickPatchNews(post.id, { is_pinned: !post.is_pinned }, post.is_pinned ? "Запись откреплена." : "Запись закреплена наверху!");
        return;
      }
      const delBtn = e.target.closest("[data-news-del]");
      if (delBtn) {
        deleteNews(delBtn.dataset.newsDel);
      }
    });

    els.saveWinterBtn?.addEventListener("click", () => {
      saveSetting(
        "winter_mode",
        { season_active: Boolean(els.setWinterActive?.checked) },
        els.saveWinterBtn,
        els.setWinterActive?.checked ? "Зимний сезон включён на всём сайте!" : "Зимний сезон отключён на всём сайте."
      );
    });

    els.announceForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      saveSetting(
        "announcement_bar",
        {
          enabled: Boolean(els.annEnabled?.checked),
          text: (els.annText?.value || "").trim(),
          linkText: (els.annLinkText?.value || "").trim(),
          linkUrl: (els.annLinkUrl?.value || "").trim()
        },
        els.saveAnnBtn,
        "Полоса объявления сохранена!"
      );
    });

    els.bannerForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      saveSetting(
        "holiday_banner",
        {
          enabled: Boolean(els.banEnabled?.checked),
          badge: (els.banBadge?.value || "").trim(),
          title: (els.banTitle?.value || "").trim(),
          text: (els.banText?.value || "").trim(),
          primaryText: (els.banPrimaryText?.value || "").trim(),
          primaryHref: (els.banPrimaryHref?.value || "").trim(),
          secondaryText: (els.banSecondaryText?.value || "").trim(),
          secondaryHref: (els.banSecondaryHref?.value || "").trim(),
          youtubeText: (els.banYtText?.value || "").trim(),
          youtubeHref: (els.banYtHref?.value || "").trim()
        },
        els.saveBannerBtn,
        "Баннер на главной сохранён!"
      );
    });
  }

  function init() {
    [
      "adminLoading", "adminDenied", "deniedTitle", "deniedText", "adminLoginBtn", "adminApp",
      "quickNewPostBtn", "admPaneDashboard", "admPaneNews", "admPaneSettings",
      "stUsersTotal", "stUsers7d", "stNewsPub", "stNewsDrafts", "stPalettes", "stCad", "stCadDone", "stVotes", "stFavs",
      "refreshStatsBtn",
      "newsFormHeading", "newsResetBtn", "newsForm", "newsEditId",
      "newsCategory", "newsPubDate", "newsTitle", "newsSummary", "newsContent",
      "newsCover", "newsCoverFile", "newsActionLabel", "newsActionUrl",
      "newsPublished", "newsPinned", "newsSaveBtn", "newsClearBtn",
      "newsLivePreview", "newsFilterPills", "adminNewsList",
      "setWinterActive", "saveWinterBtn",
      "announceForm", "annEnabled", "annText", "annLinkText", "annLinkUrl", "saveAnnBtn",
      "bannerForm", "banEnabled", "banBadge", "banTitle", "banText",
      "banPrimaryText", "banPrimaryHref", "banSecondaryText", "banSecondaryHref",
      "banYtText", "banYtHref", "saveBannerBtn",
      "adminToast"
    ].forEach((id) => { els[id] = document.getElementById(id); });

    bindEvents();

    const ae = auth();
    if (ae?.subscribe) {
      ae.subscribe((snap) => {
        if (snap.initialized) checkAccess();
      });
      if (ae.isInitialized?.()) checkAccess();
    } else {
      if (els.adminLoading) els.adminLoading.hidden = true;
      if (els.adminDenied) els.adminDenied.hidden = false;
      if (els.deniedText) els.deniedText.textContent = "Не удалось загрузить модуль авторизации (js/auth.js).";
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();