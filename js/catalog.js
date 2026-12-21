// Демо-данные на случай локального открытия HTML с диска (file://)
const FALLBACK_BLUEPRINTS = [
  {
    id: "panel-1-464",
    title: "Панелька 1-464 (демо)",
    sections: ["chertoga", "general"],
    category: "Жилые",
    dimensions: { x: 19, z: 13 },
    layersCount: 3,
    tags: ["панелька", "5 этажей"],
    preview: "assets/card-panel-1-464.jpg",
    file: "data/blueprints/panel-1-464.json",
    videoUrl: "",
    description: "Типовой пятиэтажный панельный дом. В CAD удобно проверять совпадение лестничной клетки и несущих перегородок."
  },
  {
    id: "central-tower",
    title: "Высотный комплекс (демо)",
    sections: ["chertoga"],
    category: "Общественные",
    dimensions: { x: 61, z: 45 },
    layersCount: 6,
    tags: ["высотка", "шпиль"],
    preview: "assets/card-central-tower.jpg",
    file: "data/blueprints/central-tower.json",
    videoUrl: "",
    description: "Монументальная административная доминанта со ступенчатым силуэтом, боковыми крыльями и центральным ядром шахт."
  },
  {
    id: "metro-pavilion",
    title: "Павильон метро (демо)",
    sections: ["chertoga", "general"],
    category: "Инфраструктура",
    dimensions: { x: 29, z: 23 },
    layersCount: 2,
    tags: ["метро", "трамвай"],
    preview: "assets/card-metro-pavilion.jpg",
    file: "data/blueprints/metro-pavilion.json",
    videoUrl: "",
    description: "Наземный павильон станции метро с колоннадой и прилегающей остановкой трамвая."
  }
];

const pageSection = document.body.dataset.section || "all"; // "chertoga" | "all"
let baseBlueprints = [];
let isFallbackMode = false;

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
    // На GitHub Pages (проект в подпапке) путь без ведущего "/" надёжнее
    if (trimmed.startsWith("/")) trimmed = trimmed.slice(1);
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
  } catch (_) {
    return "";
  }
  return "";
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
        bp.category,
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
    list = [...list].sort((a, b) => (Number(b.layersCount) || 0) - (Number(a.layersCount) || 0));
  } else if (state.sort === "title-asc") {
    list = [...list].sort((a, b) => String(a.title).localeCompare(String(b.title), "ru"));
  }

  return list;
}

function renderFilterChips() {
  const scopeList = getScopedBase();

  // Категории
  const catWrap = document.getElementById("catalogCategories");
  if (catWrap) {
    const categories = Array.from(new Set(scopeList.map((bp) => bp.category).filter(Boolean)));
    if (state.category !== "all" && !categories.includes(state.category)) {
      state.category = "all";
    }

    catWrap.innerHTML = [
      `<button type="button" class="chip-btn ${state.category === "all" ? "is-active" : ""}" data-category="all" aria-pressed="${state.category === "all"}">Все</button>`,
      ...categories.map((cat) => {
        const active = state.category === cat;
        return `<button type="button" class="chip-btn ${active ? "is-active" : ""}" data-category="${escapeHtml(cat)}" aria-pressed="${active}">${escapeHtml(cat)}</button>`;
      })
    ].join("");
  }

  // Районы (блок показывается только если в index.json заполнено поле district)
  const distRow = document.getElementById("catalogDistrictsWrap");
  const distWrap = document.getElementById("catalogDistricts");
  if (distRow && distWrap) {
    const districts = Array.from(new Set(scopeList.map((bp) => bp.district).filter(Boolean)));
    if (districts.length === 0) {
      distRow.hidden = true;
      state.district = "all";
    } else {
      distRow.hidden = false;
      if (state.district !== "all" && !districts.includes(state.district)) {
        state.district = "all";
      }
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

  // Статистика в шапке
  const totalEl = document.getElementById("catalogTotal");
  const shownEl = document.getElementById("catalogShown");
  const catCountEl = document.getElementById("catalogCategoriesCount");
  const countTextEl = document.getElementById("catalogCountText");

  const uniqueCats = new Set(scoped.map((bp) => bp.category).filter(Boolean));
  if (totalEl) totalEl.textContent = scoped.length;
  if (shownEl) shownEl.textContent = filtered.length;
  if (catCountEl) catCountEl.textContent = uniqueCats.size;
  if (countTextEl) countTextEl.textContent = `Показано: ${filtered.length} из ${scoped.length}`;

  // Сетка карточек
  const cardsEl = document.getElementById("catalogCards");
  const emptyEl = document.getElementById("catalogEmpty");
  if (!cardsEl || !emptyEl) return;

  if (filtered.length === 0) {
    cardsEl.innerHTML = "";
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  cardsEl.innerHTML = filtered.map((bp) => {
    const badges = (bp.sections || []).map((sec) => {
      if (sec === "chertoga") return `<span class="badge badge--chertoga">Чертога</span>`;
      return `<span class="badge badge--general">Чертёж</span>`;
    }).join("");

    const previewUrl = safeUrl(bp.preview, true);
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
          <img src="${escapeHtml(previewUrl)}" alt="${escapeHtml(bp.title)}" loading="lazy" />
          <div class="bp-card__badges">${badges}</div>
        </button>
        <div class="bp-card__body">
          <div class="bp-card__meta">
            <span>${escapeHtml(bp.category || "Без категории")}</span>
            <span>${Number(bp.dimensions?.x) || 0}×${Number(bp.dimensions?.z) || 0} · ${Number(bp.layersCount) || 0} сл.</span>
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
    return `<p class="modal-note">Референсы пока не добавлены. Их можно указать в блоке <code>media.references</code> внутри JSON-чертежа.</p>`;
  }

  return `
    <div class="refs-grid">
      ${refs.map((ref, idx) => {
        const imgUrl = safeUrl(ref.image, true);
        const srcUrl = safeUrl(ref.sourceUrl);
        const title = ref.title || `Референс ${idx + 1}`;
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
  modal.hidden = false;
  document.body.classList.add("modal-open");

  const previewUrl = safeUrl(bp.preview, true);
  const fileUrl = safeUrl(bp.file, true);
  const area = getArea(bp);

  // Сначала мгновенно показываем данные из реестра
  const buildModalHtml = (details, jsonStatusNote) => {
    const layers = details?.layers || [];
    const refs = details?.media?.references || bp.references || [];
    const videoUrl = safeUrl(details?.media?.videoUrl || bp.videoUrl);
    const desc = details?.description || bp.description || "";
    const jsonLoadedOk = Boolean(details);

    const layersHtml = layers.length > 0
      ? `
        <div class="layers-list">
          ${layers.map((layer) => {
            const h = Number(layer.height) || 1;
            const rep = Number(layer.repeat) || 1;
            return `
              <div class="layer-row">
                <span>${escapeHtml(layer.name || layer.id)}</span>
                <span class="layer-row__meta">H:${h} × ${rep}</span>
              </div>
            `;
          }).join("")}
        </div>
      `
      : `<p class="modal-note">${jsonStatusNote}</p>`;

    const videoAction = videoUrl
      ? `<a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--small btn--crimson">Смотреть на YouTube</a>`
      : "";

    const downloadAction = (fileUrl && jsonLoadedOk && !isFallbackMode)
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
          <span class="modal-spec__lbl">Площадь этажа</span>
          <span class="modal-spec__val">${area} бл²</span>
        </div>
        <div class="modal-spec">
          <span class="modal-spec__lbl">Слоёв</span>
          <span class="modal-spec__val">${layers.length || Number(bp.layersCount) || 0}</span>
        </div>
      </div>
      ${desc ? `<p style="margin:0;color:var(--line-muted);font-size:13px;">${escapeHtml(desc)}</p>` : ""}
      <div class="modal-actions">
        <a href="cad.html?id=${encodeURIComponent(bp.id)}" class="btn btn--small btn--primary">Открыть в CAD-мастерской</a>
        ${videoAction}
        ${downloadAction}
      </div>
      <div class="modal-section">
        <h4>// Слои здания</h4>
        ${layersHtml}
      </div>
      <div class="modal-section">
        <h4>// Референсы</h4>
        ${renderRefsGrid(refs)}
      </div>
    `;
  };

  contentEl.innerHTML = buildModalHtml(
    null,
    "Загружаю данные JSON-чертежа…"
  );

  if (isFallbackMode || !fileUrl) {
    contentEl.innerHTML = buildModalHtml(
      null,
      "В локальном демо-режиме состав слоёв недоступен. После публикации на GitHub Pages и загрузки файла в <code>data/blueprints/</code> список слоёв подтянется автоматически."
    );
    return;
  }

  try {
    const res = await fetch(fileUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bpJson = await res.json();
    // Проверяем, не открыл ли пользователь уже другое окно
    if (!modal.hidden && titleEl.textContent === bp.title) {
      contentEl.innerHTML = buildModalHtml(bpJson, "");
    }
  } catch (_) {
    if (!modal.hidden && titleEl.textContent === bp.title) {
      contentEl.innerHTML = buildModalHtml(
        null,
        `Файл <code>${escapeHtml(fileUrl)}</code> пока не загружен в репозиторий. Как только он появится, здесь отобразятся этажи и референсы.`
      );
    }
  }
}

function closeModal() {
  const modal = document.getElementById("bpModal");
  if (modal) modal.hidden = true;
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
  // Мобильное меню
  const burgerBtn = document.getElementById("burgerBtn");
  const mainNav = document.getElementById("mainNav");
  if (burgerBtn && mainNav) {
    burgerBtn.addEventListener("click", () => {
      const open = mainNav.classList.toggle("is-open");
      burgerBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // Переключатель области на blueprints.html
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

  // Поиск
  const searchInput = document.getElementById("catalogSearch");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      renderCatalog();
    });
  }

  // Размер и сортировка
  const sizeSelect = document.getElementById("catalogSize");
  if (sizeSelect) {
    sizeSelect.addEventListener("change", (e) => {
      state.size = e.target.value;
      renderCatalog();
    });
  }

  const sortSelect = document.getElementById("catalogSort");
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderCatalog();
    });
  }

  const videoCheckbox = document.getElementById("catalogVideoOnly");
  if (videoCheckbox) {
    videoCheckbox.addEventListener("change", (e) => {
      state.onlyVideo = e.target.checked;
      renderCatalog();
    });
  }

  // Чипы категорий и районов
  const catWrap = document.getElementById("catalogCategories");
  if (catWrap) {
    catWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-category]");
      if (!btn) return;
      state.category = btn.dataset.category;
      renderFilterChips();
      renderCatalog();
    });
  }

  const distWrap = document.getElementById("catalogDistricts");
  if (distWrap) {
    distWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-district]");
      if (!btn) return;
      state.district = btn.dataset.district;
      renderFilterChips();
      renderCatalog();
    });
  }

  // Кнопки сброса фильтров
  document.querySelectorAll("[data-reset-filters]").forEach((btn) => {
    btn.addEventListener("click", resetFilters);
  });

  // Открытие модалки из карточки
  const cardsEl = document.getElementById("catalogCards");
  if (cardsEl) {
    cardsEl.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-open-modal]");
      if (!trigger) return;
      openModal(trigger.dataset.openModal);
    });
  }

  // Закрытие модалки и лайтбокса
  document.getElementById("bpModalClose")?.addEventListener("click", closeModal);
  document.getElementById("bpModalBackdrop")?.addEventListener("click", closeModal);
  document.getElementById("refLightboxClose")?.addEventListener("click", closeLightbox);
  document.getElementById("refLightbox")?.addEventListener("click", (e) => {
    if (e.target.id === "refLightbox") closeLightbox();
  });

  // Делегирование клика по картинке референса внутри модалки
  document.getElementById("bpModalContent")?.addEventListener("click", (e) => {
    const imgBtn = e.target.closest("[data-lightbox-img]");
    if (!imgBtn) return;
    openLightbox(
      imgBtn.dataset.lightboxImg,
      imgBtn.dataset.lightboxTitle || "Референс",
      imgBtn.dataset.lightboxSrc || ""
    );
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const lightbox = document.getElementById("refLightbox");
    const modal = document.getElementById("bpModal");
    if (lightbox && !lightbox.hidden) {
      closeLightbox();
    } else if (modal && !modal.hidden) {
      closeModal();
    }
  });
}

async function initCatalog() {
  bindEvents();

  try {
    const res = await fetch("data/index.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    baseBlueprints = Array.isArray(data.blueprints) ? data.blueprints : [];
  } catch (_) {
    isFallbackMode = true;
    baseBlueprints = FALLBACK_BLUEPRINTS;
    const notice = document.getElementById("demoNotice");
    if (notice) notice.hidden = false;
  }

  renderFilterChips();
  renderCatalog();
}

document.addEventListener("DOMContentLoaded", initCatalog);