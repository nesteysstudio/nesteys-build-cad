// Демо-данные используются только если index.html открыт локально с диска (file://)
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
    videoUrl: "",
    isDemo: true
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
    videoUrl: "",
    isDemo: true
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
    videoUrl: "",
    isDemo: true
  }
];

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function renderStats(list) {
  const totalEl = document.getElementById("statTotal");
  const chertogaEl = document.getElementById("statChertoga");
  if (!totalEl || !chertogaEl) return;

  totalEl.textContent = list.length;
  chertogaEl.textContent = list.filter((bp) => bp.sections.includes("chertoga")).length;
}

function renderCards(list) {
  const container = document.getElementById("featuredCards");
  if (!container) return;

  container.innerHTML = list.slice(0, 3).map((bp) => {
    const badges = bp.sections.map((sec) => {
      if (sec === "chertoga") return `<span class="badge badge--chertoga">Чертога</span>`;
      return `<span class="badge badge--general">Чертёж</span>`;
    }).join("");

    const tags = (bp.tags || []).map((t) => `<span>#${escapeHtml(t)}</span>`).join("");
    const videoBtn = bp.videoUrl
      ? `<a href="${escapeHtml(bp.videoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--small btn--crimson">YouTube</a>`
      : "";

    return `
      <article class="bp-card">
        <div class="bp-card__media">
          <img src="${escapeHtml(bp.preview)}" alt="${escapeHtml(bp.title)}" loading="lazy" />
          <div class="bp-card__badges">${badges}</div>
        </div>
        <div class="bp-card__body">
          <div class="bp-card__meta">
            <span>${escapeHtml(bp.category)}</span>
            <span>${Number(bp.dimensions.x)}×${Number(bp.dimensions.z)} · ${Number(bp.layersCount)} сл.</span>
          </div>
          <h3 class="bp-card__title">${escapeHtml(bp.title)}</h3>
          <div class="bp-card__tags">${tags}</div>
          <div class="bp-card__actions">
            <a href="cad.html?id=${encodeURIComponent(bp.id)}" class="btn btn--small btn--primary">Открыть в CAD</a>
            ${videoBtn}
          </div>
        </div>
      </article>
    `;
  }).join("");
}

async function initHome() {
  // Мобильное меню
  const burgerBtn = document.getElementById("burgerBtn");
  const mainNav = document.getElementById("mainNav");
  if (burgerBtn && mainNav) {
    burgerBtn.addEventListener("click", () => {
      const open = mainNav.classList.toggle("is-open");
      burgerBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // Загрузка реестра чертежей
  try {
    const res = await fetch("data/index.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const blueprints = Array.isArray(data.blueprints) ? data.blueprints : [];
    renderStats(blueprints);
    renderCards(blueprints);
  } catch (err) {
    const notice = document.getElementById("demoNotice");
    if (notice) notice.hidden = false;
    renderStats(FALLBACK_BLUEPRINTS);
    renderCards(FALLBACK_BLUEPRINTS);
  }
}

document.addEventListener("DOMContentLoaded", initHome);