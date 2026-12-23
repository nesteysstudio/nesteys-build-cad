/* ==========================================================================
   Nesteys Build CAD — Логика каталогов («Чертога» и «Чертежи»)
   Поддержка пошаговых гайдов (steps), фото шагов и прогресса в localStorage
   ========================================================================== */

const pageSection = document.body.dataset.section || "all";
let baseBlueprints = [];
let loadError = false;

const state = {
  query: "",
  scope: pageSection === "chertoga" ? "chertoga" : "all",
  category: "all",
  district: "all",
  size: "all",
  onlyVideo: false,
  sort: "default"
};

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function safeUrl(url, allowRelative = false) {
  if (!url || typeof url !== "string") return "";
  let trimmed = url.trim();
  if (!trimmed) return "";

  if (allowRelative && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !trimmed.startsWith("//")) {
    if (trimmed.startsWith("/")) trimmed = trimmed.slice(1);
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
  } catch (_) {
    return "";
  }
  return "";
}

function readSavedDoneCount(bpId) {
  if (!bpId) return 0;
  try {
    const raw = window.localStorage.getItem(`nesteys-progress:${bpId}`);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    if (!data || typeof data.completedSteps !== "object") return 0;
    return Object.values(data.completedSteps).filter(Boolean).length;
  } catch (_) {
    return 0;
  }
}

function getStepsCount(bp) {
  return Number(bp.stepsCount || bp.layersCount || 0);
}

function getArea(bp) {
  const x = Number(bp.dimensions?.x) || 0;
  const z = Number(bp.dimensions?.z) || 0;
  return x * z;
}

function getScopedBase() {
  if (pageSection === "chertoga") {
    return baseBlueprints.filter((bp) => (bp.sections || []).includes("chertoga"));
  }
  if (state.scope === "all") return baseBlueprints;
  return baseBlueprints.filter((bp) => (bp.sections || []).includes(state.scope));
}

function getFilteredBlueprints() {
  const q = state.query.trim().toLowerCase();

  let list = getScopedBase().filter((bp) => {
    if (state.category !== "all" && bp.category !== state.category) return false;
    if (state.district !== "all" && bp.district !== state.district) return false;
    if (state.onlyVideo && !safeUrl(bp.videoUrl)) return false;

    const area = getArea(bp);
    if (state.size === "small" && area > 400) return false;
    if (state.size === "medium" && (area <= 400 || area > 1500)) return false;
    if (state.size === "large" && area <= 1500) return false;

    if (q) {
      const hay = [
        bp.title,
        bp.category || "",
        bp.district || "",
        bp.description || "",
        ...(bp.tags || [])
      ].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  if (state.sort === "newest") {
    list = [...list].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  } else if (state.sort === "area-desc") {
    list = [...list].sort((a, b) => getArea(b) - getArea(a));
  } else if (state.sort === "area-asc") {
    list = [...list].sort((a, b) => getArea(a) - getArea(b));
  } else if (state.sort === "layers-desc") {
    list = [...list].sort((a, b) => getStepsCount(b) - getStepsCount(a));
  } else if (state.sort === "title-asc") {
    list = [...list].sort((a, b) => String(a.title).localeCompare(String(b.title), "ru"));
  }

  return list;
}

function renderFilterChips() {
  const scopeList = getScopedBase();

  const catWrap = document.getElementById("catalogCategories");
  if (catWrap) {
    const categories = Array.from(new Set(scopeList.map((bp) => bp.category).filter(Boolean)));
    if (state.category !== "all" && !categories.includes(state.category)) state.category = "all";

    catWrap.innerHTML = [
      `<button type="button" class="chip-btn ${state.category === "all" ? "is-active" : ""}" data-category="all" aria-pressed="${state.category === "all"}">Все</button>`,
      ...categories.map((cat) => {
        const active = state.category === cat;
        return `<button type="button" class="chip-btn ${active ? "is-active" : ""}" data-category="${escapeHtml(cat)}" aria-pressed="${active}">${escapeHtml(cat)}</button>`;
      })
    ].join("");
  }

  const distRow = document.getElementById("catalogDistrictsWrap");
  const distWrap = document.getElementById("catalogDistricts");
  if (distRow && distWrap) {
    const districts = Array.from(new Set(scopeList.map((bp) => bp.district).filter(Boolean)));
    if (districts.length === 0) {
      distRow.hidden = true;
      state.district = "all";
    } else {
      distRow.hidden = false;
      if (state.district !== "all" && !districts.includes(state.district)) state.district = "all";
      distWrap.innerHTML = [
        `<button type="button" class="chip-btn ${state.district === "all" ? "is-active" : ""}" data-district="all" aria-pressed="${state.district === "all"}">Все</button>`,
        ...districts.map((dist) => {
          const active = state.district === dist;
          return `<button type="button" class="chip-btn ${active ? "is-active" : ""}" data-district="${escapeHtml(dist)}" aria-pressed="${active}">${escapeHtml(dist)}</button>`;
        })
      ].join("");
    }
  }
}

function renderCatalog() {
  const scoped = getScopedBase();
  const filtered = getFilteredBlueprints();

  const totalEl = document.getElementById("catalogTotal");
  const shownEl = document.getElementById("catalogShown");
  const catCountEl = document.getElementById("catalogCategoriesCount");
  const countTextEl = document.getElementById("catalogCountText");

  const uniqueCats = new Set(scoped.map((bp) => bp.category).filter(Boolean));
  if (totalEl) totalEl.textContent = scoped.length;
  if (shownEl) shownEl.textContent = filtered.length;
  if (catCountEl) catCountEl.textContent = uniqueCats.size;
  if (countTextEl) countTextEl.textContent = `Показано: ${filtered.length} из ${scoped.length}`;

  const cardsEl = document.getElementById("catalogCards");
  const emptyEl = document.getElementById("catalogEmpty");
  const emptyTitleEl = document.getElementById("catalogEmptyTitle");
  const emptyDescEl = document.getElementById("catalogEmptyDesc");
  const emptyResetBtn = document.getElementById("catalogEmptyReset");
  if (!cardsEl || !emptyEl) return;

  if (filtered.length === 0) {
    cardsEl.innerHTML = "";
    emptyEl.hidden = false;
    if (scoped.length === 0) {
      if (emptyTitleEl) emptyTitleEl.textContent = loadError ? "Каталог недоступен локально" : "Раздел пока пуст";
      if (emptyDescEl) emptyDescEl.innerHTML = "Старые чертежи удалены. Добавьте новые пошаговые гайды в <code>data/index.json</code> или откройте свой JSON прямо в CAD-мастерской.";
      if (emptyResetBtn) emptyResetBtn.hidden = true;
    } else {
      if (emptyTitleEl) emptyTitleEl.textContent = "Ничего не найдено";
      if (emptyDescEl) emptyDescEl.textContent = "Попробуйте изменить поисковый запрос или сбросить выбранные фильтры.";
      if (emptyResetBtn) emptyResetBtn.hidden = false;
    }
    return;
  }

  emptyEl.hidden = true;
  cardsEl.innerHTML = filtered.map((bp) => {
    const stepsTotal = getStepsCount(bp);
    const doneCount = readSavedDoneCount(bp.id);
    const badges = [
      ...(bp.sections || []).map((sec) => sec === "chertoga"
        ? `<span class="badge badge--chertoga">Чертога</span>`
        : `<span class="badge badge--general">Гайд</span>`),
      doneCount > 0 && stepsTotal > 0
        ? `<span class="badge badge--progress">${Math.min(doneCount, stepsTotal)}/${stepsTotal}</span>`
        : ""
    ].join("");

    const previewUrl = safeUrl(bp.preview, true);
    const mediaInner = previewUrl
      ? `<img src="${escapeHtml(previewUrl)}" alt="${escapeHtml(bp.title)}" loading="lazy" />`
      : `<div class="bp-card__placeholder">${Number(bp.dimensions?.x) || 0}×${Number(bp.dimensions?.z) || 0} · 2D</div>`;
    const videoUrl = safeUrl(bp.videoUrl);
    const tags = (bp.tags || []).map((t) => `<span>#${escapeHtml(t)}</span>`).join("");
    const districtHtml = bp.district
      ? `<div class="bp-card__district">Район: ${escapeHtml(bp.district)}</div>`
      : "";
    const descHtml = bp.description
      ? `<p class="bp-card__desc">${escapeHtml(bp.description)}</p>`
      : "";
    const videoBtn = videoUrl
      ? `<a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--small btn--crimson">YouTube</a>`
      : "";

    return `
      <article class="bp-card">
        <button type="button" class="bp-card__media bp-card__media--btn" data-open-modal="${escapeHtml(bp.id)}" aria-label="Подробнее: ${escapeHtml(bp.title)}">
          ${mediaInner}
          <div class="bp-card__badges">${badges}</div>
        </button>
        <div class="bp-card__body">
          <div class="bp-card__meta">
            <span>${escapeHtml(bp.category || "Гайд")}</span>
            <span>${Number(bp.dimensions?.x) || 0}×${Number(bp.dimensions?.z) || 0} · ${stepsTotal} шаг.</span>
          </div>
          <h3 class="bp-card__title">${escapeHtml(bp.title)}</h3>
          ${districtHtml}
          ${descHtml}
          <div class="bp-card__tags">${tags}</div>
          <div class="bp-card__actions">
            <a href="cad.html?id=${encodeURIComponent(bp.id)}" class="btn btn--small btn--primary">Открыть в CAD</a>
            <button type="button" class="btn btn--small btn--ghost" data-open-modal="${escapeHtml(bp.id)}">Инфо</button>
            ${videoBtn}
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function resetFilters() {
  state.query = "";
  state.category = "all";
  state.district = "all";
  state.size = "all";
  state.onlyVideo = false;
  state.sort = "default";

  const searchInput = document.getElementById("catalogSearch");
  const sizeSelect = document.getElementById("catalogSize");
  const sortSelect = document.getElementById("catalogSort");
  const videoCheckbox = document.getElementById("catalogVideoOnly");

  if (searchInput) searchInput.value = "";
  if (sizeSelect) sizeSelect.value = "all";
  if (sortSelect) sortSelect.value = "default";
  if (videoCheckbox) videoCheckbox.checked = false;

  renderFilterChips();
  renderCatalog();
}

function renderRefsGrid(refs) {
  if (!Array.isArray(refs) || refs.length === 0) {
    return `<p class="modal-note">Фото-референсы пока не добавлены. Их можно указывать внутри каждого шага (<code>images</code>) или в <code>media.references</code>.</p>`;
  }

  return `
    <div class="refs-grid">
      ${refs.map((ref, idx) => {
        const imgUrl = safeUrl(ref.image || ref.src, true);
        const srcUrl = safeUrl(ref.sourceUrl || ref.source);
        const title = ref.title || ref.caption || `Фото ${idx + 1}`;
        const srcLink = srcUrl
          ? `<a href="${escapeHtml(srcUrl)}" target="_blank" rel="noopener noreferrer" class="ref-card__src">Источник ↗</a>`
          : "";

        return `
          <div class="ref-card">
            ${imgUrl ? `
              <button type="button" class="ref-card__imgbtn" data-lightbox-img="${escapeHtml(imgUrl)}" data-lightbox-title="${escapeHtml(title)}" data-lightbox-src="${escapeHtml(srcUrl)}">
                <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(title)}" loading="lazy" />
              </button>
            ` : ""}
            <div class="ref-card__info">
              <span>${escapeHtml(title)}</span>
              ${srcLink}
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

async function openModal(bpId) {
  const bp = baseBlueprints.find((item) => item.id === bpId);
  const modal = document.getElementById("bpModal");
  const titleEl = document.getElementById("bpModalTitle");
  const contentEl = document.getElementById("bpModalContent");
  if (!bp || !modal || !titleEl || !contentEl) return;

  titleEl.textContent = bp.title;
  modal.dataset.activeId = bp.id;
  modal.hidden = false;
  document.body.classList.add("modal-open");

  const previewUrl = safeUrl(bp.preview, true);
  const fileUrl = safeUrl(bp.file, true);
  const area = getArea(bp);

  const buildModalHtml = (details, jsonStatusNote) => {
    const steps = Array.isArray(details?.steps)
      ? details.steps
      : (Array.isArray(details?.layers) ? details.layers : []);
    const refs = Array.isArray(details?.media?.references) && details.media.references.length > 0
      ? details.media.references
      : (bp.references || []);
    const videoUrl = safeUrl(details?.media?.videoUrl || bp.videoUrl);
    const desc = details?.description || bp.description || "";
    const jsonLoadedOk = Boolean(details);

    const stepsHtml = steps.length > 0
      ? `
        <div class="layers-list">
          ${steps.map((st, idx) => {
            const name = st.title || st.name || st.id || `Шаг ${idx + 1}`;
            const yr = Array.isArray(st.yRange)
              ? `Y:${st.yRange[0]}..${st.yRange[1]}`
              : (st.height ? `H:${Number(st.height) || 1}` : "2D");
            const imgCount = Array.isArray(st.images) ? st.images.length : 0;
            return `
              <div class="layer-row">
                <span>${idx + 1}. ${escapeHtml(name)}</span>
                <span class="layer-row__meta">${yr}${imgCount ? ` · ${imgCount} фото` : ""}</span>
              </div>
            `;
          }).join("")}
        </div>
      `
      : `<p class="modal-note">${jsonStatusNote || "Шаги пока не добавлены в JSON-файл."}</p>`;

    const videoAction = videoUrl
      ? `<a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--small btn--crimson">Смотреть на YouTube</a>`
      : "";

    const downloadAction = (fileUrl && jsonLoadedOk)
      ? `<a href="${escapeHtml(fileUrl)}" download class="btn btn--small btn--ghost">Скачать JSON</a>`
      : "";

    return `
      ${previewUrl ? `<img src="${escapeHtml(previewUrl)}" alt="${escapeHtml(bp.title)}" class="modal-preview" />` : ""}
      <div class="modal-specs">
        <div class="modal-spec">
          <span class="modal-spec__lbl">Категория</span>
          <span class="modal-spec__val">${escapeHtml(bp.category || "—")}</span>
        </div>
        <div class="modal-spec">
          <span class="modal-spec__lbl">Габариты (X×Z)</span>
          <span class="modal-spec__val">${Number(bp.dimensions?.x) || 0}×${Number(bp.dimensions?.z) || 0} бл.</span>
        </div>
        <div class="modal-spec">
          <span class="modal-spec__lbl">Площадь</span>
          <span class="modal-spec__val">${area} бл²</span>
        </div>
        <div class="modal-spec">
          <span class="modal-spec__lbl">Шагов</span>
          <span class="modal-spec__val">${steps.length || getStepsCount(bp)}</span>
        </div>
      </div>
      ${desc ? `<p style="margin:0;color:var(--text-muted);font-size:13px;">${escapeHtml(desc)}</p>` : ""}
      <div class="modal-actions">
        <a href="cad.html?id=${encodeURIComponent(bp.id)}" class="btn btn--small btn--primary">Открыть в CAD-мастерской</a>
        ${videoAction}
        ${downloadAction}
      </div>
      <div class="modal-section">
        <h4>// Шаги постройки</h4>
        ${stepsHtml}
      </div>
      <div class="modal-section">
        <h4>// Общие референсы</h4>
        ${renderRefsGrid(refs)}
      </div>
    `;
  };

  contentEl.innerHTML = buildModalHtml(null, "Загружаю данные JSON-гайда…");

  if (!fileUrl) {
    contentEl.innerHTML = buildModalHtml(null, "Путь к JSON-файлу не указан в каталоге.");
    return;
  }

  try {
    const res = await fetch(`${fileUrl}${fileUrl.includes("?") ? "&" : "?"}_=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bpJson = await res.json();
    if (!modal.hidden && modal.dataset.activeId === bp.id) {
      contentEl.innerHTML = buildModalHtml(bpJson, "");
    }
  } catch (_) {
    if (!modal.hidden && modal.dataset.activeId === bp.id) {
      contentEl.innerHTML = buildModalHtml(
        null,
        `Файл <code>${escapeHtml(fileUrl)}</code> не найден или недоступен.`
      );
    }
  }
}

function closeModal() {
  const modal = document.getElementById("bpModal");
  if (modal) {
    modal.hidden = true;
    delete modal.dataset.activeId;
  }
  document.body.classList.remove("modal-open");
}

function openLightbox(imgUrl, title, srcUrl) {
  const box = document.getElementById("refLightbox");
  const img = document.getElementById("refLightboxImg");
  const caption = document.getElementById("refLightboxCaption");
  const srcLink = document.getElementById("refLightboxSource");
  if (!box || !img || !caption || !srcLink) return;

  img.src = imgUrl;
  img.alt = title;
  caption.textContent = title;
  if (srcUrl) {
    srcLink.href = srcUrl;
    srcLink.hidden = false;
  } else {
    srcLink.hidden = true;
  }
  box.hidden = false;
}

function closeLightbox() {
  const box = document.getElementById("refLightbox");
  if (box) box.hidden = true;
}

function bindEvents() {
  const burgerBtn = document.getElementById("burgerBtn");
  const mainNav = document.getElementById("mainNav");
  if (burgerBtn && mainNav) {
    burgerBtn.addEventListener("click", () => {
      const open = mainNav.classList.toggle("is-open");
      burgerBtn.setAttribute("aria-expanded", String(open));
    });
  }

  const scopeTabs = document.getElementById("catalogScopeTabs");
  if (scopeTabs) {
    scopeTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-scope]");
      if (!btn) return;
      state.scope = btn.dataset.scope;
      scopeTabs.querySelectorAll(".scope-tab").forEach((el) => {
        const active = el === btn;
        el.classList.toggle("is-active", active);
        el.setAttribute("aria-pressed", String(active));
      });
      renderFilterChips();
      renderCatalog();
    });
  }

  document.getElementById("catalogSearch")?.addEventListener("input", (e) => {
    state.query = e.target.value;
    renderCatalog();
  });
  document.getElementById("catalogSize")?.addEventListener("change", (e) => {
    state.size = e.target.value;
    renderCatalog();
  });
  document.getElementById("catalogSort")?.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });
  document.getElementById("catalogVideoOnly")?.addEventListener("change", (e) => {
    state.onlyVideo = e.target.checked;
    renderCatalog();
  });

  document.getElementById("catalogCategories")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    state.category = btn.dataset.category;
    renderFilterChips();
    renderCatalog();
  });

  document.getElementById("catalogDistricts")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-district]");
    if (!btn) return;
    state.district = btn.dataset.district;
    renderFilterChips();
    renderCatalog();
  });

  document.querySelectorAll("[data-reset-filters]").forEach((btn) => {
    btn.addEventListener("click", resetFilters);
  });

  document.getElementById("catalogCards")?.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-modal]");
    if (!trigger) return;
    openModal(trigger.dataset.openModal);
  });

  document.getElementById("bpModalClose")?.addEventListener("click", closeModal);
  document.getElementById("bpModalBackdrop")?.addEventListener("click", closeModal);
  document.getElementById("refLightboxClose")?.addEventListener("click", closeLightbox);
  document.getElementById("refLightbox")?.addEventListener("click", (e) => {
    if (e.target.id === "refLightbox") closeLightbox();
  });

  document.getElementById("bpModalContent")?.addEventListener("click", (e) => {
    const imgBtn = e.target.closest("[data-lightbox-img]");
    if (!imgBtn) return;
    openLightbox(
      imgBtn.dataset.lightboxImg,
      imgBtn.dataset.lightboxTitle || "Фото",
      imgBtn.dataset.lightboxSrc || ""
    );
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const lightbox = document.getElementById("refLightbox");
    const modal = document.getElementById("bpModal");
    if (lightbox && !lightbox.hidden) closeLightbox();
    else if (modal && !modal.hidden) closeModal();
  });
}

async function initCatalog() {
  bindEvents();

  try {
    const res = await fetch(`data/index.json?_=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    baseBlueprints = Array.isArray(data.blueprints) ? data.blueprints : [];
  } catch (_) {
    loadError = true;
    baseBlueprints = [];
    const notice = document.getElementById("demoNotice");
    if (notice) notice.hidden = false;
  }

  renderFilterChips();
  renderCatalog();
}

document.addEventListener("DOMContentLoaded", initCatalog);