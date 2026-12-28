/* ==========================================================================
   Nesteys Build — Админ-панель (js/admin.js) v1.2
   Работает на admin.html поверх Supabase RLS (is_admin(), site_news,
   site_settings, blueprint_media, get_admin_stats(), buckets news-media & blueprint-media).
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
    editingId: "",
    blueprints: [],
    mediaOverrides: {},
    selectedBpId: "",
    mediaDraftPreview: "",
    mediaDraftGallery: [],
    mediaDirty: false,
    mediaUploading: false,
    mediaTableError: ""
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

  function safeMediaUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^(https?:\/\/|\/|img\/)/i.test(raw)) return raw;
    return "";
  }

  function fallbackBpPreview(bp) {
    if (bp?.preview && safeMediaUrl(bp.preview)) return safeMediaUrl(bp.preview);
    if (String(bp?.id || "").includes("1-464")) return "img/series-1-464.jpg";
    return "img/chertoga-cover.jpg";
  }

  function normalizeGalleryItems(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((it) => {
        if (typeof it === "string") return { src: it.trim(), caption: "" };
        if (it && typeof it === "object") {
          return {
            src: String(it.src || it.image || "").trim(),
            caption: String(it.caption || it.title || "").trim()
          };
        }
        return null;
      })
      .filter((it) => it && it.src);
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
    if (els.admPaneMedia) els.admPaneMedia.hidden = tab !== "media";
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

  // ---- Превью и галереи чертежей (Supabase blueprint_media + bucket blueprint-media) ----
  const MEDIA_BUCKET = "blueprint-media";
  const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
  const MEDIA_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

  function setMediaDirty(flag) {
    state.mediaDirty = Boolean(flag);
    if (els.mediaDirtyPill) els.mediaDirtyPill.hidden = !state.mediaDirty;
  }

  function getSelectedBp() {
    return state.blueprints.find((b) => b.id === state.selectedBpId) || null;
  }

  function getEffectivePreviewForList(bp) {
    const ov = state.mediaOverrides[bp.id];
    const ovPrev = safeMediaUrl(ov?.preview_url || "");
    if (ovPrev) return ovPrev;
    const ovGal = normalizeGalleryItems(ov?.gallery);
    if (ovGal.length && safeMediaUrl(ovGal[0].src) && !bp.preview) return safeMediaUrl(ovGal[0].src);
    return fallbackBpPreview(bp);
  }

  function updateMediaPreviewBox() {
    if (!els.mediaPreviewBox) return;
    els.mediaPreviewBox.innerHTML = "";
    const clean = safeMediaUrl(state.mediaDraftPreview);
    if (!clean) {
      const span = document.createElement("span");
      span.className = "adm-media-preview-empty";
      span.textContent = "Обложка не задана — на сайте покажется заглушка (или путь из JSON)";
      els.mediaPreviewBox.appendChild(span);
      return;
    }
    const img = document.createElement("img");
    img.src = clean;
    img.alt = "Превью чертежа";
    img.addEventListener("error", () => {
      if (!els.mediaPreviewBox) return;
      els.mediaPreviewBox.innerHTML = "";
      const span = document.createElement("span");
      span.className = "adm-media-preview-empty";
      span.textContent = "Не удалось загрузить изображение по этому адресу";
      els.mediaPreviewBox.appendChild(span);
    }, { once: true });
    els.mediaPreviewBox.appendChild(img);
  }

  function renderMediaList() {
    if (!els.mediaBpList) return;
    if (!state.blueprints.length) {
      els.mediaBpList.innerHTML = `<p class="adm-hint">В <code>data/index.json</code> пока нет чертежей.</p>`;
      return;
    }

    els.mediaBpList.innerHTML = state.blueprints.map((bp) => {
      const ov = state.mediaOverrides[bp.id];
      const hasOverride = Boolean(ov);
      const galCount = hasOverride
        ? normalizeGalleryItems(ov.gallery).length
        : normalizeGalleryItems(bp.gallery).length;
      const thumb = getEffectivePreviewForList(bp);
      const isSel = bp.id === state.selectedBpId;
      return `
        <button type="button" class="adm-bp-item ${isSel ? "is-selected" : ""}" data-media-select="${escapeHtml(bp.id)}">
          <img src="${escapeHtml(thumb)}" alt="${escapeHtml(bp.title)}" class="adm-bp-item__thumb" loading="lazy" onerror="this.onerror=null;this.src='img/chertoga-cover.jpg';" />
          <div class="adm-bp-item__info">
            <span class="adm-bp-item__title">${escapeHtml(bp.title)}</span>
            <span class="adm-bp-item__id">${escapeHtml(bp.id)}</span>
            <div class="adm-bp-item__meta">
              <span class="adm-pill ${hasOverride ? "adm-pill--pub" : ""}">${hasOverride ? "Supabase" : "JSON"}</span>
              <span class="adm-pill">Фото: ${galCount}</span>
            </div>
          </div>
        </button>
      `;
    }).join("");
  }

  function renderMediaGallery() {
    if (els.mediaGalleryCount) els.mediaGalleryCount.textContent = String(state.mediaDraftGallery.length);
    if (!els.mediaGalleryList) return;

    if (!state.mediaDraftGallery.length) {
      els.mediaGalleryList.innerHTML = `<p class="adm-hint">Скриншотов пока нет — в окне обзора покажется обложка.</p>`;
      return;
    }

    const total = state.mediaDraftGallery.length;
    els.mediaGalleryList.innerHTML = state.mediaDraftGallery.map((item, idx) => {
      const cleanSrc = safeMediaUrl(item.src);
      const thumbSrc = cleanSrc || "img/chertoga-cover.jpg";
      return `
        <div class="adm-gallery-item" data-gal-row="${idx}">
          <img src="${escapeHtml(thumbSrc)}" alt="Слайд ${idx + 1}" class="adm-gallery-item__thumb" loading="lazy" onerror="this.onerror=null;this.src='img/chertoga-cover.jpg';" />
          <div class="adm-gallery-item__fields">
            <div class="adm-gallery-item__head">
              <span class="adm-pill">Слайд ${idx + 1}</span>
              <div class="adm-gallery-item__btns">
                <button type="button" class="adm-mini-btn" data-gal-act="up" data-gal-idx="${idx}" ${idx === 0 ? "disabled" : ""} title="Выше">↑</button>
                <button type="button" class="adm-mini-btn" data-gal-act="down" data-gal-idx="${idx}" ${idx === total - 1 ? "disabled" : ""} title="Ниже">↓</button>
                <button type="button" class="adm-mini-btn" data-gal-act="cover" data-gal-idx="${idx}" title="Использовать как обложку карточки">Обложка</button>
                <button type="button" class="adm-mini-btn adm-mini-btn--danger" data-gal-act="del" data-gal-idx="${idx}">Удалить</button>
              </div>
            </div>
            <input type="text" class="adm-input" data-gal-field="src" data-gal-idx="${idx}" value="${escapeHtml(item.src)}" maxlength="600" placeholder="img/... или https://..." />
            <input type="text" class="adm-input" data-gal-field="caption" data-gal-idx="${idx}" value="${escapeHtml(item.caption)}" maxlength="220" placeholder="Подпись к скриншоту (необязательно)" />
          </div>
        </div>
      `;
    }).join("");
  }

  function renderMediaEditor() {
    const bp = getSelectedBp();
    if (!bp) {
      if (els.mediaEditorEmpty) els.mediaEditorEmpty.hidden = false;
      if (els.mediaEditorBody) els.mediaEditorBody.hidden = true;
      if (els.mediaEditorTitle) els.mediaEditorTitle.textContent = "Выбери чертёж";
      if (els.mediaEditorMeta) els.mediaEditorMeta.textContent = "";
      if (els.mediaOpenPreviewLink) els.mediaOpenPreviewLink.hidden = true;
      setMediaDirty(false);
      return;
    }

    const ov = state.mediaOverrides[bp.id];
    if (els.mediaEditorEmpty) els.mediaEditorEmpty.hidden = true;
    if (els.mediaEditorBody) els.mediaEditorBody.hidden = false;
    if (els.mediaEditorTitle) els.mediaEditorTitle.textContent = bp.title;
    if (els.mediaEditorMeta) {
      els.mediaEditorMeta.textContent = `id: ${bp.id} · источник: ${ov ? "Supabase (переопределено)" : "data/index.json"}`;
    }
    if (els.mediaOpenPreviewLink) {
      els.mediaOpenPreviewLink.href = `cad.html?id=${encodeURIComponent(bp.id)}`;
      els.mediaOpenPreviewLink.hidden = false;
    }
    if (els.mediaPreviewUrl) els.mediaPreviewUrl.value = state.mediaDraftPreview;
    if (els.mediaResetBtn) els.mediaResetBtn.hidden = !ov;
    if (els.mediaUpdatedHint) {
      els.mediaUpdatedHint.textContent = ov?.updated_at
        ? `Последнее сохранение в Supabase: ${new Date(ov.updated_at).toLocaleString("ru-RU")}.`
        : "Сейчас показываются данные из файла data/index.json.";
    }
    updateMediaPreviewBox();
    renderMediaGallery();
  }

  function selectBlueprint(bpId, forceDiscard = false) {
    if (!forceDiscard && state.mediaDirty && bpId !== state.selectedBpId) {
      if (!window.confirm("Есть несохранённые изменения в превью/галерее. Переключиться без сохранения?")) return;
    }
    const bp = state.blueprints.find((b) => b.id === bpId);
    if (!bp) return;

    state.selectedBpId = bp.id;
    const ov = state.mediaOverrides[bp.id];
    if (ov) {
      state.mediaDraftPreview = String(ov.preview_url || "").trim();
      state.mediaDraftGallery = normalizeGalleryItems(ov.gallery);
    } else {
      state.mediaDraftPreview = String(bp.preview || "").trim();
      state.mediaDraftGallery = normalizeGalleryItems(bp.gallery);
    }
    setMediaDirty(false);
    renderMediaList();
    renderMediaEditor();
  }

  async function loadBlueprintMedia(keepSelection = true) {
    const sb = auth()?.getClient?.();
    state.mediaTableError = "";

    try {
      const idxPromise = fetch(`data/index.json?_=${Date.now()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      const dbPromise = sb
        ? sb.from("blueprint_media").select("*")
        : Promise.resolve({ data: [], error: null });

      const [idxData, dbRes] = await Promise.all([idxPromise, dbPromise]);

      state.blueprints = Array.isArray(idxData?.blueprints) ? idxData.blueprints : [];
      state.mediaOverrides = {};

      if (dbRes?.error) {
        state.mediaTableError = `Таблица blueprint_media пока недоступна (${dbRes.error.message}). Выполни SQL-скрипт supabase_blueprint_media.sql в Supabase → SQL Editor.`;
      } else {
        (dbRes?.data || []).forEach((row) => {
          if (row && row.blueprint_id) state.mediaOverrides[row.blueprint_id] = row;
        });
      }

      if (els.mediaTableWarn) {
        if (state.mediaTableError) {
          els.mediaTableWarn.textContent = state.mediaTableError;
          els.mediaTableWarn.hidden = false;
        } else {
          els.mediaTableWarn.hidden = true;
        }
      }

      const targetId = (keepSelection && state.blueprints.some((b) => b.id === state.selectedBpId))
        ? state.selectedBpId
        : (state.blueprints[0]?.id || "");

      if (targetId) {
        selectBlueprint(targetId, true);
      } else {
        state.selectedBpId = "";
        renderMediaList();
        renderMediaEditor();
      }
    } catch (err) {
      if (els.mediaBpList) {
        els.mediaBpList.innerHTML = `<p class="adm-hint" style="color:#fca5a5;">Ошибка загрузки списка чертежей: ${escapeHtml(err?.message || err)}</p>`;
      }
    }
  }

  function detectImageMime(file) {
    const rawType = String(file?.type || "").toLowerCase().trim();
    if (rawType === "image/jpg") return "image/jpeg";
    if (rawType) return rawType;
    const ext = (String(file?.name || "").split(".").pop() || "").toLowerCase();
    if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
    if (ext === "png") return "image/png";
    if (ext === "webp") return "image/webp";
    if (ext === "heic" || ext === "heif") return "image/heic";
    return "";
  }

  function convertImageToJpegBlob(file, maxSide = 1920, quality = 0.88) {
    return new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width || 0;
          let h = img.naturalHeight || img.height || 0;
          if (!w || !h) {
            URL.revokeObjectURL(objUrl);
            reject(new Error("Пустое изображение"));
            return;
          }
          const scale = Math.min(1, maxSide / Math.max(w, h));
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(objUrl);
            reject(new Error("Canvas недоступен"));
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objUrl);
              if (!blob) reject(new Error("Не удалось перекодировать фото"));
              else resolve(blob);
            },
            "image/jpeg",
            quality
          );
        } catch (err) {
          URL.revokeObjectURL(objUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error("Браузер не смог прочитать этот формат изображения"));
      };
      img.src = objUrl;
    });
  }

  async function prepareMediaFile(file) {
    if (!file) return { error: "Файл не выбран." };
    const mime = detectImageMime(file);
    const isAllowed = MEDIA_ALLOWED_TYPES.includes(mime);

    if (isAllowed && file.size <= MEDIA_MAX_BYTES) {
      const extMap = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
      return { blob: file, contentType: mime, ext: extMap[mime] || "jpg" };
    }

    if (mime && !mime.startsWith("image/")) {
      return { error: `Файл «${file.name}» не является изображением. Выбери JPG, PNG или WebP.` };
    }

    try {
      let blob = await convertImageToJpegBlob(file, 1920, 0.88);
      if (blob.size > MEDIA_MAX_BYTES) {
        blob = await convertImageToJpegBlob(file, 1440, 0.78);
      }
      if (blob.size > MEDIA_MAX_BYTES) {
        return { error: `Файл «${file.name}» всё ещё больше 5 МБ после сжатия.` };
      }
      return { blob, contentType: "image/jpeg", ext: "jpg" };
    } catch (_) {
      if (!isAllowed) {
        return { error: `Формат «${file.name}» не поддерживается. Выбери JPG, PNG или WebP.` };
      }
      return { error: `Файл «${file.name}» больше 5 МБ. Сожми картинку перед загрузкой.` };
    }
  }

  async function uploadBlueprintFiles(fileList, mode) {
    const sb = auth()?.getClient?.();
    const bp = getSelectedBp();
    if (!sb) {
      showToast("Нет подключения к Supabase. Обнови страницу и войди в аккаунт.");
      return;
    }
    if (!bp) {
      showToast("Сначала выбери чертёж из списка.");
      return;
    }
    if (state.mediaUploading) {
      showToast("Дождись завершения текущей загрузки…");
      return;
    }

    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;

    const safeBpId = String(bp.id || "bp").replace(/[^a-z0-9_-]/gi, "-").toLowerCase();
    const folder = mode === "preview" ? "previews" : "gallery";

    state.mediaUploading = true;
    const uploadedUrls = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        showToast(
          files.length > 1
            ? `Подготовка и загрузка фото ${i + 1} из ${files.length}…`
            : "Загружаем фото в Supabase Storage…",
          0
        );

        const prepared = await prepareMediaFile(file);
        if (prepared.error) {
          showToast(prepared.error, 4500);
          continue;
        }

        const path = `${folder}/${safeBpId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${prepared.ext}`;

        const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, prepared.blob, {
          cacheControl: "31536000",
          upsert: false,
          contentType: prepared.contentType
        });

        if (error) {
          showToast("Ошибка загрузки фото: " + error.message, 5000);
          continue;
        }

        const { data } = sb.storage.from(MEDIA_BUCKET).getPublicUrl(path);
        if (data?.publicUrl) {
          uploadedUrls.push(data.publicUrl);
        }
      }

      if (!uploadedUrls.length) return;

      if (mode === "preview") {
        state.mediaDraftPreview = uploadedUrls[0];
        if (els.mediaPreviewUrl) els.mediaPreviewUrl.value = state.mediaDraftPreview;
        updateMediaPreviewBox();
        setMediaDirty(true);
        showToast("Обложка загружена! Нажми «Сохранить превью и галерею», чтобы применить на сайте.");
      } else {
        uploadedUrls.forEach((url) => {
          state.mediaDraftGallery.push({ src: url, caption: "" });
        });
        renderMediaGallery();
        setMediaDirty(true);
        showToast(`Добавлено фото в галерею: ${uploadedUrls.length}. Не забудь нажать «Сохранить превью и галерею».`);
      }
    } catch (err) {
      showToast("Сбой при загрузке фото: " + (err?.message || err), 5000);
    } finally {
      state.mediaUploading = false;
    }
  }

  async function saveBlueprintMedia() {
    const sb = auth()?.getClient?.();
    const user = auth()?.getUser?.();
    const bp = getSelectedBp();
    if (!sb || !user || !bp) return;

    const previewUrl = String(state.mediaDraftPreview || "").trim();
    if (previewUrl && !safeMediaUrl(previewUrl)) {
      showToast("Некорректный адрес обложки. Используй путь img/... или ссылку https://...");
      return;
    }

    const cleanGallery = [];
    for (let i = 0; i < state.mediaDraftGallery.length; i++) {
      const it = state.mediaDraftGallery[i];
      const src = String(it?.src || "").trim();
      if (!src) continue;
      if (!safeMediaUrl(src)) {
        showToast(`Некорректная ссылка в слайде ${i + 1}. Используй img/... или https://...`);
        return;
      }
      cleanGallery.push({
        src,
        caption: String(it?.caption || "").trim()
      });
    }

    const payload = {
      blueprint_id: bp.id,
      preview_url: previewUrl,
      gallery: cleanGallery,
      updated_at: new Date().toISOString(),
      updated_by: user.id
    };

    if (els.mediaSaveBtn) els.mediaSaveBtn.disabled = true;
    try {
      const { data, error } = await sb
        .from("blueprint_media")
        .upsert(payload, { onConflict: "blueprint_id" })
        .select("*")
        .single();

      if (error) {
        showToast("Ошибка сохранения: " + error.message);
        return;
      }

      state.mediaOverrides[bp.id] = data || payload;
      state.mediaDraftPreview = previewUrl;
      state.mediaDraftGallery = cleanGallery;
      state.mediaTableError = "";
      if (els.mediaTableWarn) els.mediaTableWarn.hidden = true;
      setMediaDirty(false);
      renderMediaList();
      renderMediaEditor();
      showToast("Превью и галерея сохранены! Обнови каталог или окно обзора, чтобы увидеть изменения.");
    } finally {
      if (els.mediaSaveBtn) els.mediaSaveBtn.disabled = false;
    }
  }

  async function resetBlueprintMedia() {
    const sb = auth()?.getClient?.();
    const bp = getSelectedBp();
    if (!sb || !bp || !state.mediaOverrides[bp.id]) return;
    if (!window.confirm(`Удалить переопределения из Supabase для «${bp.title}» и вернуть данные из data/index.json?`)) return;

    if (els.mediaResetBtn) els.mediaResetBtn.disabled = true;
    try {
      const { error } = await sb.from("blueprint_media").delete().eq("blueprint_id", bp.id);
      if (error) {
        showToast("Ошибка сброса: " + error.message);
        return;
      }
      delete state.mediaOverrides[bp.id];
      selectBlueprint(bp.id, true);
      showToast("Возвращены обложка и галерея из data/index.json.");
    } finally {
      if (els.mediaResetBtn) els.mediaResetBtn.disabled = false;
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
      await Promise.all([loadStats(), loadNews(), loadSettings(), loadBlueprintMedia()]);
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
    // ---- События вкладки 4: Превью и галереи чертежей ----
    els.mediaReloadBtn?.addEventListener("click", async () => {
      if (state.mediaDirty && !window.confirm("Есть несохранённые изменения. Перезагрузить список без сохранения?")) return;
      await loadBlueprintMedia(true);
      showToast("Список чертежей и медиа обновлён.");
    });

    els.mediaBpList?.addEventListener("click", (e) => {
      const item = e.target.closest("[data-media-select]");
      if (!item) return;
      selectBlueprint(item.dataset.mediaSelect, false);
    });

    els.mediaPreviewUrl?.addEventListener("input", (e) => {
      state.mediaDraftPreview = e.target.value;
      updateMediaPreviewBox();
      setMediaDirty(true);
    });

    els.mediaPreviewFile?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (file) uploadBlueprintFiles([file], "preview");
    });

    els.mediaClearPreviewBtn?.addEventListener("click", () => {
      state.mediaDraftPreview = "";
      if (els.mediaPreviewUrl) els.mediaPreviewUrl.value = "";
      updateMediaPreviewBox();
      setMediaDirty(true);
    });

    els.mediaPushPreviewToGalleryBtn?.addEventListener("click", () => {
      const pv = String(state.mediaDraftPreview || "").trim();
      if (!pv || !safeMediaUrl(pv)) {
        showToast("Сначала укажи или загрузи корректную обложку.");
        return;
      }
      if (state.mediaDraftGallery.some((g) => g.src === pv)) {
        showToast("Эта картинка уже есть в галерее.");
        return;
      }
      const bp = getSelectedBp();
      state.mediaDraftGallery.unshift({ src: pv, caption: bp?.title || "" });
      renderMediaGallery();
      setMediaDirty(true);
      showToast("Обложка добавлена первым слайдом в галерею.");
    });

    els.mediaGalleryFile?.addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = "";
      if (files.length) uploadBlueprintFiles(files, "gallery");
    });

    els.mediaAddGalleryUrlBtn?.addEventListener("click", () => {
      state.mediaDraftGallery.push({ src: "", caption: "" });
      renderMediaGallery();
      setMediaDirty(true);
      const inputs = els.mediaGalleryList?.querySelectorAll('[data-gal-field="src"]');
      if (inputs?.length) inputs[inputs.length - 1].focus();
    });

    els.mediaGalleryList?.addEventListener("input", (e) => {
      const inp = e.target.closest("[data-gal-field]");
      if (!inp) return;
      const idx = Number(inp.dataset.galIdx);
      const field = inp.dataset.galField;
      if (!state.mediaDraftGallery[idx]) return;
      state.mediaDraftGallery[idx][field] = inp.value;
      if (field === "src") {
        const row = inp.closest("[data-gal-row]");
        const img = row?.querySelector(".adm-gallery-item__thumb");
        if (img) img.src = safeMediaUrl(inp.value) || "img/chertoga-cover.jpg";
      }
      setMediaDirty(true);
    });

    els.mediaGalleryList?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-gal-act]");
      if (!btn) return;
      const idx = Number(btn.dataset.galIdx);
      const act = btn.dataset.galAct;
      const arr = state.mediaDraftGallery;
      if (!arr[idx]) return;

      if (act === "up" && idx > 0) {
        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
        renderMediaGallery();
        setMediaDirty(true);
      } else if (act === "down" && idx < arr.length - 1) {
        [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
        renderMediaGallery();
        setMediaDirty(true);
      } else if (act === "cover") {
        const src = String(arr[idx].src || "").trim();
        if (!src || !safeMediaUrl(src)) {
          showToast("Сначала укажи корректный адрес картинки.");
          return;
        }
        state.mediaDraftPreview = src;
        if (els.mediaPreviewUrl) els.mediaPreviewUrl.value = src;
        updateMediaPreviewBox();
        setMediaDirty(true);
        showToast("Скриншот назначен обложкой. Не забудь сохранить!");
      } else if (act === "del") {
        arr.splice(idx, 1);
        renderMediaGallery();
        setMediaDirty(true);
      }
    });

    els.mediaSaveBtn?.addEventListener("click", saveBlueprintMedia);
    els.mediaResetBtn?.addEventListener("click", resetBlueprintMedia);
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
      "admPaneMedia", "mediaReloadBtn", "mediaTableWarn", "mediaBpList",
      "mediaEditorCard", "mediaEditorTitle", "mediaEditorMeta", "mediaDirtyPill", "mediaOpenPreviewLink",
      "mediaEditorEmpty", "mediaEditorBody", "mediaPreviewBox", "mediaPreviewUrl", "mediaPreviewFile",
      "mediaClearPreviewBtn", "mediaPushPreviewToGalleryBtn", "mediaGalleryCount", "mediaGalleryFile",
      "mediaAddGalleryUrlBtn", "mediaGalleryList", "mediaSaveBtn", "mediaResetBtn", "mediaUpdatedHint",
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