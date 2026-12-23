/* ==========================================================================
   Nesteys Build CAD — Главная страница (без демо-заглушек)
   ========================================================================== */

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

function renderStats(list) {
  const totalEl = document.getElementById("statTotal");
  const chertogaEl = document.getElementById("statChertoga");
  if (!totalEl || !chertogaEl) return;

  totalEl.textContent = list.length;
  chertogaEl.textContent = list.filter((bp) => Array.isArray(bp.sections) && bp.sections.includes("chertoga")).length;
}

function renderCards(list) {
  const container = document.getElementById("featuredCards");
  const emptyBox = document.getElementById("homeEmpty");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = "";
    if (emptyBox) emptyBox.hidden = false;
    return;
  }

  if (emptyBox) emptyBox.hidden = true;

  container.innerHTML = list.slice(0, 3).map((bp) => {
    const sections = Array.isArray(bp.sections) ? bp.sections : [];
    const stepsTotal = Number(bp.stepsCount || bp.layersCount || 0);
    const doneCount = readSavedDoneCount(bp.id);

    const badges = [
      ...sections.map((sec) => sec === "chertoga"
        ? `<span class="badge badge--chertoga">Чертога</span>`
        : `<span class="badge badge--general">Гайд</span>`),
      doneCount > 0 && stepsTotal > 0
        ? `<span class="badge badge--progress">${Math.min(doneCount, stepsTotal)}/${stepsTotal}</span>`
        : ""
    ].join("");

    const previewUrl = safeUrl(bp.preview, true);
    const mediaHtml = previewUrl
      ? `<img src="${escapeHtml(previewUrl)}" alt="${escapeHtml(bp.title)}" loading="lazy" />`
      : `<div class="bp-card__placeholder">${Number(bp.dimensions?.x) || 0}×${Number(bp.dimensions?.z) || 0} · 2D</div>`;

    const tags = (bp.tags || []).map((t) => `<span>#${escapeHtml(t)}</span>`).join("");
    const videoUrl = safeUrl(bp.videoUrl);
    const videoBtn = videoUrl
      ? `<a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--small btn--crimson">YouTube</a>`
      : "";

    return `
      <article class="bp-card">
        <div class="bp-card__media">
          ${mediaHtml}
          <div class="bp-card__badges">${badges}</div>
        </div>
        <div class="bp-card__body">
          <div class="bp-card__meta">
            <span>${escapeHtml(bp.category || "Гайд")}</span>
            <span>${Number(bp.dimensions?.x) || 0}×${Number(bp.dimensions?.z) || 0} · ${stepsTotal} шаг.</span>
          </div>
          <h3 class="bp-card__title">${escapeHtml(bp.title)}</h3>
          <div class="bp-card__tags">${tags}</div>
          <div class="bp-card__actions">
            <a href="cad.html?id=${encodeURIComponent(bp.id)}" class="btn btn--small btn--primary">Открыть гайд</a>
            ${videoBtn}
          </div>
        </div>
      </article>
    `;
  }).join("");
}

async function initHome() {
  const burgerBtn = document.getElementById("burgerBtn");
  const mainNav = document.getElementById("mainNav");
  if (burgerBtn && mainNav) {
    burgerBtn.addEventListener("click", () => {
      const open = mainNav.classList.toggle("is-open");
      burgerBtn.setAttribute("aria-expanded", String(open));
    });
  }

  try {
    const res = await fetch(`data/index.json?_=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const blueprints = Array.isArray(data.blueprints) ? data.blueprints : [];
    renderStats(blueprints);
    renderCards(blueprints);
  } catch (_) {
    const notice = document.getElementById("demoNotice");
    if (notice) notice.hidden = false;
    renderStats([]);
    renderCards([]);
  }
}

document.addEventListener("DOMContentLoaded", initHome);