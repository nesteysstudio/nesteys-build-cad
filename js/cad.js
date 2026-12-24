/* ==========================================================================
   Nesteys Build CAD — Пошаговый 2D + 3D CAD-движок v3.3
   Режимы: «Чертёж», «Блоки», «Виды» (Сверху/Спереди/Сзади/Слева/Справа +
   контрастные продухи/плиты + разрез + Y=0). Вкладки Инспектора: Блоки,
   Дизайн, Срез/Вид, Инфо. Кнопка завершения шага внизу левой панели.
   ========================================================================== */

(function () {
  const THEMES = {
    light: {
      isLight: true, bg: "#FFFFFF", canvasBg: "#F8FAFC", panel: "#F3F5F9",
      gridMinor: "#E5E9F0", gridMajor: "#C7D0DE", gridOverBlocks: "rgba(20, 24, 32, 0.16)",
      bgGridLine: "rgba(199, 208, 222, 0.55)", border: "#141820", text: "#141820", muted: "#526074",
      yellow: "#D99A00", yellowFill: "#FFC400", crimson: "#D41C4E", dig: "#EA580C",
      digFill: "rgba(234, 88, 12, 0.14)", axisLine: "rgba(82, 96, 116, 0.42)", axisDim: "rgba(82, 96, 116, 0.68)",
      overlayBg: "rgba(255, 255, 255, 0.92)", wallBg: "#CBD5E1", wallHatch: "rgba(20, 24, 32, 0.24)",
      partitionBg: "#E2E8F0", floorBg: "#F1F5F9", doorBg: "#FFFFFF", glassBg: "rgba(14, 165, 233, 0.18)",
      shaftBg: "rgba(212, 28, 78, 0.14)", furnBg: "rgba(100, 116, 139, 0.12)", furnBorder: "rgba(71, 85, 105, 0.55)",
      hoverStroke: "#141820", groundLine: "#D41C4E", cellBorder: "rgba(0, 0, 0, 0.18)",
      columnFill: "#141820", columnX: "#FFFFFF", stepLine: "rgba(20, 24, 32, 0.36)", ventHole: "#1E293B"
    },
    dark: {
      isLight: false, bg: "#1A1D24", canvasBg: "#161920", panel: "#15181F",
      gridMinor: "#262B36", gridMajor: "#3A4252", gridOverBlocks: "rgba(255, 255, 255, 0.12)",
      bgGridLine: "rgba(38, 43, 54, 0.45)", border: "#FFFFFF", text: "#FFFFFF", muted: "#94A3B8",
      yellow: "#FFC400", yellowFill: "#FFC400", crimson: "#EE225A", dig: "#FB923C",
      digFill: "rgba(251, 146, 60, 0.16)", axisLine: "rgba(148, 163, 184, 0.32)", axisDim: "rgba(148, 163, 184, 0.55)",
      overlayBg: "rgba(21, 24, 31, 0.92)", wallBg: "#2b3342", wallHatch: "rgba(226, 232, 240, 0.24)",
      partitionBg: "#222834", floorBg: "#222733", doorBg: "#1d222d", glassBg: "rgba(56, 189, 248, 0.16)",
      shaftBg: "rgba(238, 34, 90, 0.22)", furnBg: "rgba(148, 163, 184, 0.16)", furnBorder: "rgba(226, 232, 240, 0.5)",
      hoverStroke: "rgba(255, 255, 255, 0.8)", groundLine: "#EE225A", cellBorder: "rgba(0, 0, 0, 0.24)",
      columnFill: "#FFFFFF", columnX: "#1A1D24", stepLine: "rgba(255, 255, 255, 0.42)", ventHole: "#090B10"
    }
  };

  function T() {
    return (window.NesteysTheme ? window.NesteysTheme.get() : "light") === "dark" ? THEMES.dark : THEMES.light;
  }

  const BLOCK_NAMES_RU = {
    "minecraft:air": "Воздух", "minecraft:grass_block": "Дёрн (газон)", "minecraft:moss_block": "Блок мха",
    "minecraft:dirt": "Земля", "minecraft:coarse_dirt": "Каменистая земля", "minecraft:podzol": "Подзол",
    "minecraft:dirt_path": "Тропинка", "minecraft:water": "Вода", "minecraft:sand": "Песок",
    "minecraft:sandstone": "Песчаник", "minecraft:smooth_sandstone": "Гладкий песчаник",
    "minecraft:sandstone_stairs": "Ступени из песчаника", "minecraft:sandstone_slab": "Плита из песчаника",
    "minecraft:oak_leaves": "Листва дуба", "minecraft:spruce_leaves": "Хвоя ели", "minecraft:birch_leaves": "Листва берёзы",
    "minecraft:white_wool": "Белая шерсть", "minecraft:red_wool": "Красная шерсть", "minecraft:yellow_wool": "Жёлтая шерсть",
    "minecraft:blue_wool": "Синяя шерсть", "minecraft:green_wool": "Зелёная шерсть", "minecraft:orange_wool": "Оранжевая шерсть",
    "minecraft:black_wool": "Чёрная шерсть", "minecraft:gray_wool": "Серая шерсть", "minecraft:light_gray_wool": "Светло-серая шерсть",
    "minecraft:light_gray_concrete": "Светло-серый бетон", "minecraft:gray_concrete": "Серый бетон",
    "minecraft:white_concrete": "Белый бетон", "minecraft:black_concrete": "Чёрный бетон",
    "minecraft:yellow_concrete": "Жёлтый бетон", "minecraft:red_concrete": "Красный бетон",
    "minecraft:blue_concrete": "Синий бетон", "minecraft:light_blue_concrete": "Голубой бетон",
    "minecraft:cyan_concrete": "Бирюзовый бетон", "minecraft:green_concrete": "Зелёный бетон",
    "minecraft:orange_concrete": "Оранжевый бетон", "minecraft:brown_concrete": "Коричневый бетон",
    "minecraft:smooth_stone": "Гладкий камень", "minecraft:smooth_stone_slab": "Плита из гладк. камня",
    "minecraft:stone": "Камень", "minecraft:stone_slab": "Каменная плита", "minecraft:stone_stairs": "Каменные ступени", "minecraft:iron_block": "Железный блок", "minecraft:gray_concrete_powder": "Серый сухой бетон", "minecraft:lightning_rod": "Громоотвод", "minecraft:waxed_oxidized_lightning_rod": "Вощёный окисл. громоотвод",
    "minecraft:cobblestone": "Булыжник", "minecraft:cobblestone_slab": "Булыжная плита", "minecraft:gravel": "Гравий",
    "minecraft:stone_bricks": "Каменный кирпич", "minecraft:stone_brick_stairs": "Ступени из кам. кирпича",
    "minecraft:stone_brick_slab": "Плита из кам. кирпича", "minecraft:stone_brick_wall": "Ограда из кам. кирпича",
    "minecraft:bricks": "Кирпич", "minecraft:brick_slab": "Кирпичная плита",
    "minecraft:andesite": "Андезит", "minecraft:andesite_slab": "Андезитовая плита",
    "minecraft:polished_andesite": "Полир. андезит", "minecraft:polished_andesite_slab": "Плита из полир. андезита",
    "minecraft:diorite": "Диорит", "minecraft:polished_diorite": "Полир. диорит",
    "minecraft:granite": "Гранит", "minecraft:polished_granite": "Полир. гранит",
    "minecraft:deepslate": "Глубинный сланец", "minecraft:polished_deepslate": "Полир. глубин. сланец",
    "minecraft:deepslate_bricks": "Глубин. кам. кирпич", "minecraft:deepslate_brick_slab": "Плита из глубин. кирпича",
    "minecraft:deepslate_tiles": "Глубин. плитка", "minecraft:blackstone": "Чернит", "minecraft:basalt": "Базальт",
    "minecraft:tuff": "Туф", "minecraft:calcite": "Кальцит",
    "minecraft:light_gray_stained_glass_pane": "Св.-серая стекл. панель", "minecraft:gray_stained_glass_pane": "Серая стекл. панель",
    "minecraft:glass_pane": "Стеклянная панель", "minecraft:glass": "Стекло", "minecraft:iron_bars": "Железные прутья",
    "minecraft:iron_door": "Железная дверь", "minecraft:oak_door": "Дубовая дверь",
    "minecraft:spruce_door": "Еловая дверь", "minecraft:dark_oak_door": "Дверь из тёмного дуба",
    "minecraft:oak_planks": "Дубовые доски", "minecraft:spruce_planks": "Еловые доски",
    "minecraft:birch_planks": "Берёзовые доски", "minecraft:dark_oak_planks": "Доски тёмного дуба",
    "minecraft:quartz_block": "Кварцевый блок", "minecraft:quartz_pillar": "Кварцевая колонна",
    "minecraft:quartz_stairs": "Кварцевые ступени", "minecraft:quartz_slab": "Кварцевая плита",
    "minecraft:smooth_quartz": "Гладкий кварц", "minecraft:terracotta": "Терракота",
    "minecraft:white_terracotta": "Белая терракота", "minecraft:light_gray_terracotta": "Св.-серая терракота",
    "minecraft:gray_terracotta": "Серая терракота", "minecraft:cyan_terracotta": "Бирюзовая терракота",
    "minecraft:red_terracotta": "Красная терракота", "minecraft:yellow_terracotta": "Жёлтая терракота",
    "minecraft:sea_lantern": "Морской фонарь", "minecraft:glowstone": "Светокамень", "minecraft:lantern": "Фонарь"
  };

  const ROLE_LABELS = {
    wall: "Несущая стена", partition: "Перегородка", column: "Колонна", glass: "Остекление",
    shaft: "Шахта", floor: "Пол / покрытие", roof: "Кровля", road: "Дорога", marking: "Разметка",
    markup: "Разметка", water: "Вода", park: "Парк / газон", tree: "Дерево",
    building: "Здание", furniture: "Мебель", air: "Пустота"
  };

  const STEP_CAT_LABELS = { markup: "Разметка", excavate: "Выемка / Подвал", dig: "Выемка", detail: "Детализация", general: "Стройка" };
  const texEngine = () => window.NesteysCAD?.textures || null;
  const unpackMeta = (byte) => {
    const fn = window.NesteysCAD?.VOXEL_META?.unpackVoxelMeta;
    return fn ? fn(byte) : { shape: "auto", facing: "auto", half: "bottom" };
  };

  const layerBitmapCache = new Map();
  const swatchDataUrlCache = new Map();
  let hatchPatternCache = { themeKey: "", pattern: null };
  let digPatternCache = { themeKey: "", pattern: null };
  let cachedBuf = null, cachedBufKey = "";
  let cachedTopGrid = null, cachedTopDigGrid = null, cachedTopKey = "";
  let cachedOrtho = null, cachedOrthoKey = "";

  const state = {
    model: null, activeStepIdx: 0, displayScope: "cumulative",
    sliceYAuto: true, sliceY: 0, viewMode: "blueprint",
    orthoDir: "top", orthoStyle: "blocks", orthoCutEnabled: false, orthoCutValue: 0,
    cut3dEnabled: false, cut3dValue: 0, showGround3d: true,
    showAxes: true, showGrid: true, showMajorGrid: true, showRulers: true,
    showShaftLabels: true, showFurniture: true,
    onionEnabled: true, onionOpacity: 0.3, onionRef: "auto",
    bomScope: "step", highlightKey: null,
    progress: { completedSteps: {}, checklist: {} }, materialChoices: {},
    rulerMode: false, rulerStart: null, rulerEnd: null, rulerLocked: false,
    hoverCell: null, camera: { x: 60, y: 60, cellPx: 24 },
    exportOpts: { transparent: false, showBadge: true, showFrame: true, showLegend: true, showOnion: true, preset: "auto-2x" }
  };

  const els = {};
  let ctx = null, viewer3d = null, rafPending = false, toastTimer = null;

  function fetchNoCache(url) {
    return fetch(`${url}${url.includes("?") ? "&" : "?"}_=${Date.now()}`, { cache: "no-store" });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function safeUrl(url, allowRelative = false) {
    if (!url || typeof url !== "string") return "";
    let trimmed = url.trim();
    if (!trimmed) return "";
    if (allowRelative && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !trimmed.startsWith("//")) {
      return trimmed.startsWith("/") ? trimmed.slice(1) : trimmed;
    }
    try {
      const p = new URL(trimmed);
      return p.protocol === "https:" || p.protocol === "http:" ? p.href : "";
    } catch (_) { return ""; }
  }

  function blockReadableName(blockId, entry) {
    if (entry?.label) return entry.label;
    if (BLOCK_NAMES_RU[blockId]) return BLOCK_NAMES_RU[blockId];
    return String(blockId || "air").replace(/^minecraft:/, "").replace(/_/g, " ");
  }

  function getBlockColorPair(blockId, role) {
    const te = texEngine();
    return te?.getBlockColorPair ? te.getBlockColorPair(blockId, role) : { base: "#8b929e", alt: "#6e7480" };
  }

  function getTileCanvas(blockId, role, face = "top") {
    const te = texEngine();
    return te?.getTileCanvas ? te.getTileCanvas(blockId, role, face) : null;
  }

  function isPipeEntry(entry) {
    if (!entry) return false;
    if (entry.shape === "rod") return true;
    const id = String(entry.block || "").toLowerCase();
    return id.includes("lightning_rod") || id.includes("end_rod") || id.includes("chain");
  }

  function getPipeSchemeColor(entry) {
    const id = String(entry?.block || "").toLowerCase();
    if (id.includes("oxidized") || id.includes("cyan") || id.includes("blue")) return "#06B6D4";
    if (id.includes("lightning_rod") || id.includes("copper") || id.includes("orange") || id.includes("terracotta")) return "#F97316";
    if (id.includes("purple") || id.includes("magenta")) return "#A855F7";
    if (id.includes("iron") || id.includes("white") || id.includes("quartz")) return "#94A3B8";
    return getBlockColorPair(entry?.block, entry?.role).base;
  }

  function isVerticalRiserAt(x, z, pKey) {
    const m = state.model;
    const buf = cachedBuf;
    if (!m || !buf || !pKey || pKey === ".") return false;
    const W = m.dimensions.x, D = m.dimensions.z, sliceLen = W * D;
    if (x < 0 || z < 0 || x >= W || z >= D) return false;
    const pk = m.paletteKeys;
    let count = 0;
    for (let by = 0; by < buf.totalH; by++) {
      const kIdx = buf.voxels[by * sliceLen + z * W + x];
      if (kIdx > 0 && pk[kIdx] === pKey) {
        count++;
        if (count >= 2) return true;
      }
    }
    return false;
  }

  function drawSchematicPipeCell(targetCtx, x, z, w, h, grid, palette, key, entry, px, py, cell, isTopView = true) {
    const th = T();
    const color = getPipeSchemeColor(entry);
    const sameOrAdj = (nx, nz) => {
      if (nx < 0 || nz < 0 || nx >= w || nz >= h) return false;
      const nk = grid[nz * w + nx];
      if (!nk || nk === ".") return false;
      if (nk === key) return true;
      // Визуальная стыковка к соседнему коллектору (PD / iron_block) того же инженерного контура
      const ne = palette[nk];
      return Boolean(ne && ne.role === "furniture" && !isPipeEntry(ne));
    };

    const nL = sameOrAdj(x - 1, z), nR = sameOrAdj(x + 1, z);
    const nU = sameOrAdj(x, z - 1), nD = sameOrAdj(x, z + 1);
    const cx = px + cell / 2, cy = py + cell / 2;
    const pipeW = Math.max(2.6, Math.min(8, cell * 0.24));

    targetCtx.save();
    targetCtx.lineCap = "round";
    targetCtx.lineJoin = "round";

    // Подложка-контур, чтобы труба читалась и на светлом, и на тёмном фоне
    const drawPipePath = () => {
      targetCtx.beginPath();
      if (!nL && !nR && !nU && !nD) {
        targetCtx.arc(cx, cy, Math.max(2.5, cell * 0.16), 0, Math.PI * 2);
      } else {
        if (nL) { targetCtx.moveTo(cx, cy); targetCtx.lineTo(px, cy); }
        if (nR) { targetCtx.moveTo(cx, cy); targetCtx.lineTo(px + cell, cy); }
        if (nU) { targetCtx.moveTo(cx, cy); targetCtx.lineTo(cx, py); }
        if (nD) { targetCtx.moveTo(cx, cy); targetCtx.lineTo(cx, py + cell); }
      }
    };

    drawPipePath();
    targetCtx.strokeStyle = th.isLight ? "rgba(15, 23, 42, 0.35)" : "rgba(0, 0, 0, 0.55)";
    targetCtx.lineWidth = pipeW + 2.2;
    targetCtx.stroke();

    drawPipePath();
    targetCtx.strokeStyle = color;
    targetCtx.lineWidth = pipeW;
    targetCtx.stroke();

    // Узел стояка (вертикальный спуск/подъём трубы на несколько Y) или одиночная точка
    const isRiser = isTopView ? isVerticalRiserAt(x, z, key) : (!nL && !nR && !nU && !nD);
    if (isRiser) {
      const rr = Math.max(3.2, Math.min(7.5, cell * 0.26));
      targetCtx.fillStyle = color;
      targetCtx.beginPath(); targetCtx.arc(cx, cy, rr, 0, Math.PI * 2); targetCtx.fill();
      targetCtx.strokeStyle = "#FFFFFF";
      targetCtx.lineWidth = Math.max(1.2, cell * 0.06);
      targetCtx.stroke();
      targetCtx.fillStyle = "#FFFFFF";
      targetCtx.beginPath(); targetCtx.arc(cx, cy, Math.max(1.3, rr * 0.36), 0, Math.PI * 2); targetCtx.fill();
    } else if ((nL || nR) && (nU || nD)) {
      // Аккуратный узел поворота / тройника
      targetCtx.fillStyle = color;
      targetCtx.beginPath(); targetCtx.arc(cx, cy, pipeW * 0.55, 0, Math.PI * 2); targetCtx.fill();
    }
    targetCtx.restore();
  }

  function getBlockSwatchStyle(blockId, role = "wall", useTexture = true) {
    if (isPipeEntry({ block: blockId, role })) {
      return `background:${getPipeSchemeColor({ block: blockId, role })};`;
    }
    const color = getBlockColorPair(blockId, role).base;
    if (!useTexture) return `background:${color};`;
    const te = texEngine();
    const key = `${blockId}|${role}|v${te ? te.getVersion() : 0}`;
    if (swatchDataUrlCache.has(key)) {
      const url = swatchDataUrlCache.get(key);
      return url ? `background-color:${color};background-image:url('${url}');` : `background:${color};`;
    }
    const tile = getTileCanvas(blockId, role, "side") || getTileCanvas(blockId, role, "top");
    if (tile) {
      try {
        const dataUrl = tile.toDataURL();
        if (swatchDataUrlCache.size > 160) swatchDataUrlCache.clear();
        swatchDataUrlCache.set(key, dataUrl);
        return `background-color:${color};background-image:url('${dataUrl}');`;
      } catch (_) {}
    }
    return `background:${color};`;
  }

  function formatStacks(qty) {
    if (qty < 64) return `${qty} шт.`;
    const st = Math.floor(qty / 64), rem = qty % 64;
    return rem === 0 ? `${st} ст.` : `${st} ст. + ${rem}`;
  }

  function formatElevation(yVal) {
    if (!Number.isFinite(yVal) || yVal === 0) return "±0";
    return yVal > 0 ? `+${yVal}` : `${yVal}`;
  }

  function showToast(msg, isError = false, ms = 4200) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.toggle("is-error", isError);
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    if (ms > 0) toastTimer = setTimeout(() => { els.toast.hidden = true; }, ms);
  }

  // Прогресс шагов и дизайн материалов (localStorage)
  const progressStorageKey = (id) => `nesteys-progress:${id}`;
  const designStorageKey = (id) => `nesteys-design:${id}`;

  function loadProgress(modelId) {
    try {
      const p = JSON.parse(window.localStorage.getItem(progressStorageKey(modelId)) || "null");
      return {
        completedSteps: p && typeof p.completedSteps === "object" ? p.completedSteps : {},
        checklist: p && typeof p.checklist === "object" ? p.checklist : {}
      };
    } catch (_) { return { completedSteps: {}, checklist: {} }; }
  }

  function saveProgress() {
    if (!state.model) return;
    try { window.localStorage.setItem(progressStorageKey(state.model.id), JSON.stringify(state.progress)); } catch (_) {}
  }

  function resetProgress() {
    if (!state.model) return;
    state.progress = { completedSteps: {}, checklist: {} };
    saveProgress();
    renderLayersPanel(); renderStepGuideCard();
    showToast("Прогресс по этому проекту сброшен.");
  }

  function loadDesignChoices(model) {
    const choices = {};
    (model.materials || []).forEach((g) => { choices[g.id] = g.default; });
    try {
      const saved = JSON.parse(window.localStorage.getItem(designStorageKey(model.id)) || "null");
      if (saved && typeof saved === "object") {
        (model.materials || []).forEach((g) => {
          if (saved[g.id] && g.options.some((o) => o.id === saved[g.id])) choices[g.id] = saved[g.id];
        });
      }
    } catch (_) {}
    return choices;
  }

  function saveDesignChoices() {
    if (!state.model) return;
    try { window.localStorage.setItem(designStorageKey(state.model.id), JSON.stringify(state.materialChoices)); } catch (_) {}
  }

  function setMaterialChoice(groupId, optionId) {
    if (!state.model?.applyMaterialChoices) return;
    state.materialChoices[groupId] = optionId;
    saveDesignChoices();
    state.model.applyMaterialChoices(state.materialChoices);
    clearRenderCaches(); cachedBufKey = "";
    const te = texEngine();
    if (te?.preloadPalette) te.preloadPalette(state.model.palette);
    renderDesignPanel(); renderBomPanel(); scheduleRender(); sync3dScene(true);
    if (els.exportModal && !els.exportModal.hidden) renderExportCanvas(els.exportPreviewCanvas, true);
  }

  function resetDesignChoices() {
    if (!state.model?.applyMaterialChoices) return;
    const defs = {};
    (state.model.materials || []).forEach((g) => { defs[g.id] = g.default; });
    state.materialChoices = defs;
    try { window.localStorage.removeItem(designStorageKey(state.model.id)); } catch (_) {}
    state.model.applyMaterialChoices(state.materialChoices);
    clearRenderCaches(); cachedBufKey = "";
    renderDesignPanel(); renderBomPanel(); scheduleRender(); sync3dScene(true);
    showToast("Дизайн материалов сброшен к оригиналу.");
  }

  const isStepDone = (stepId) => Boolean(state.progress.completedSteps[stepId]);
  function setStepDone(stepId, done) {
    if (done) state.progress.completedSteps[stepId] = true;
    else delete state.progress.completedSteps[stepId];
    saveProgress();
    renderLayersPanel(); renderStepGuideCard();
  }

  const isChecklistDone = (stepId, itemId) => Boolean(state.progress.checklist[`${stepId}:${itemId}`]);
  function setChecklistDone(stepId, itemId, done) {
    const k = `${stepId}:${itemId}`;
    if (done) state.progress.checklist[k] = true;
    else delete state.progress.checklist[k];
    saveProgress(); renderStepGuideCard();
  }

  // Цвета и паттерны
  function getBlueprintFillColor(entry) {
    const th = T(), id = String(entry.block || "").toLowerCase(), role = entry.role;
    if (role === "markup" || id.includes("_wool")) return getBlockColorPair(entry.block, role).base;
    if (role === "column") return th.columnFill;
    if (role === "wall") return th.wallBg;
    if (role === "partition") return th.partitionBg;
    if (role === "glass") return th.glassBg;
    if (role === "shaft") return th.shaftBg;
    if (isPipeEntry(entry)) return getPipeSchemeColor(entry);
    if (role === "furniture") return th.furnBg;
    if (id.includes("water") || role === "water") return "#295ec4";
    if (id.includes("leaves") || role === "tree") return th.isLight ? "#4d8c4a" : "#2c5f32";
    if (id.includes("grass") || id.includes("moss") || role === "park") return th.isLight ? "#7db36e" : "#3d6e3b";
    if (id.includes("yellow_")) return th.yellowFill;
    if (id.includes("red_")) return th.isLight ? "#dc2626" : "#9e2a3b";
    if (role === "floor" || role === "roof") return th.floorBg;
    return getBlockColorPair(entry.block, role).base;
  }

  function getSwatchColor(key) {
    const e = state.model?.palette[key];
    if (!e) return T().muted;
    return state.viewMode === "blueprint" ? getBlueprintFillColor(e) : getBlockColorPair(e.block, e.role).base;
  }

  function getWallHatchPattern(targetCtx) {
    const key = T().isLight ? "light" : "dark";
    if (hatchPatternCache.themeKey === key && hatchPatternCache.pattern) return hatchPatternCache.pattern;
    const th = T(), p = document.createElement("canvas");
    p.width = 8; p.height = 8;
    const g = p.getContext("2d");
    g.fillStyle = th.wallBg; g.fillRect(0, 0, 8, 8);
    g.strokeStyle = th.wallHatch; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-2, 8); g.lineTo(8, -2); g.moveTo(2, 10); g.lineTo(10, 2); g.stroke();
    hatchPatternCache = { themeKey: key, pattern: targetCtx.createPattern(p, "repeat") };
    return hatchPatternCache.pattern;
  }

  function getDigHatchPattern(targetCtx) {
    const key = T().isLight ? "light" : "dark";
    if (digPatternCache.themeKey === key && digPatternCache.pattern) return digPatternCache.pattern;
    const th = T(), p = document.createElement("canvas");
    p.width = 10; p.height = 10;
    const g = p.getContext("2d");
    g.fillStyle = th.digFill; g.fillRect(0, 0, 10, 10);
    g.strokeStyle = th.dig; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-2, 10); g.lineTo(10, -2); g.moveTo(2, 12); g.lineTo(12, 2); g.stroke();
    digPatternCache = { themeKey: key, pattern: targetCtx.createPattern(p, "repeat") };
    return digPatternCache.pattern;
  }

  function clearRenderCaches() {
    layerBitmapCache.clear();
    hatchPatternCache = { themeKey: "", pattern: null };
    digPatternCache = { themeKey: "", pattern: null };
    cachedTopKey = ""; cachedOrthoKey = "";
  }

  // Буфер вокселей и 2D-проекции
  const getActiveStep = () => state.model ? (state.model.steps[state.activeStepIdx] || state.model.steps[0]) : null;

  function getCompiledBuffer(mode = state.displayScope, stepIdx = state.activeStepIdx) {
    if (!state.model) return null;
    const key = `${state.model.id}|${mode}|${stepIdx}`;
    if (cachedBuf && cachedBufKey === key) return cachedBuf;
    cachedBuf = state.model.compileState(mode, stepIdx);
    cachedBufKey = key; cachedTopKey = ""; cachedOrthoKey = "";
    return cachedBuf;
  }

  function getPlanGrids(mode = state.displayScope, stepIdx = state.activeStepIdx) {
    const m = state.model, buf = getCompiledBuffer(mode, stepIdx);
    if (!m || !buf) return { grid: [], digGrid: null };
    const fullKey = `${cachedBufKey}|${state.sliceYAuto ? "auto" : `y${state.sliceY}`}`;
    if (cachedTopKey === fullKey && cachedTopGrid) return { grid: cachedTopGrid, digGrid: cachedTopDigGrid };

    const { x: w, z: h } = m.dimensions, sliceLen = w * h;
    const grid = new Array(sliceLen).fill("."), digGrid = new Uint8Array(sliceLen), pk = m.paletteKeys;

    if (!state.sliceYAuto) {
      const by = Math.max(0, Math.min(buf.totalH - 1, state.sliceY - m.minY));
      const off = by * sliceLen;
      for (let i = 0; i < sliceLen; i++) {
        if (buf.voxels[off + i] > 0) grid[i] = pk[buf.voxels[off + i]];
        if (buf.digFlags?.[off + i]) digGrid[i] = 1;
      }
    } else {
      for (let i = 0; i < sliceLen; i++) {
        let picked = 0, hasDig = 0;
        for (let by = buf.totalH - 1; by >= 0; by--) {
          const vIdx = by * sliceLen + i;
          if (buf.digFlags?.[vIdx]) hasDig = 1;
          if (picked === 0 && buf.voxels[vIdx] > 0) picked = buf.voxels[vIdx];
        }
        if (picked > 0) grid[i] = pk[picked];
        if (hasDig) digGrid[i] = picked === 0 ? 1 : 2;
      }
    }
    cachedTopKey = fullKey; cachedTopGrid = grid; cachedTopDigGrid = digGrid;
    return { grid, digGrid };
  }

  const getOrthoMinCut = (dir) => state.model ? (dir === "top" ? state.model.minY : 0) : 0;
  const getOrthoMaxCut = (dir) => {
    const m = state.model;
    if (!m) return 0;
    return dir === "top" ? m.maxY : (dir === "front" || dir === "back" ? m.dimensions.z - 1 : m.dimensions.x - 1);
  };

  function getOrthoProjection(dir, cutEnabled, cutValue) {
    const m = state.model, buf = getCompiledBuffer(state.displayScope, state.activeStepIdx);
    if (!m || !buf) return null;
    const key = `${cachedBufKey}|${dir}|${cutEnabled ? 1 : 0}|${cutValue}`;
    if (cachedOrthoKey === key && cachedOrtho) return cachedOrtho;

    const { x: W, z: D } = m.dimensions, H = buf.totalH, sliceLen = W * D, pk = m.paletteKeys;
    let projW, projH, depthLen, face;
    if (dir === "top") { projW = W; projH = D; depthLen = H; face = "top"; }
    else if (dir === "front" || dir === "back") { projW = W; projH = H; depthLen = D; face = "side"; }
    else { projW = D; projH = H; depthLen = W; face = "side"; }

    const total = projW * projH, keys = new Array(total).fill("."), metas = new Uint8Array(total);
    const depths = new Int16Array(total).fill(-1), digMask = new Uint8Array(total);
    const maxBy = cutEnabled && dir === "top" ? Math.max(0, Math.min(H - 1, cutValue - m.minY)) : H - 1;
    const maxCut = cutEnabled && dir !== "top" ? cutValue : null;

    for (let v = 0; v < projH; v++) {
      for (let u = 0; u < projW; u++) {
        let foundK = 0, foundMeta = 0, foundDepth = -1, foundDig = 0;
        if (dir === "top") {
          for (let by = maxBy; by >= 0; by--) {
            const idx = by * sliceLen + v * W + u;
            if (buf.digFlags?.[idx]) foundDig = 1;
            if (buf.voxels[idx] > 0) { foundK = buf.voxels[idx]; foundMeta = buf.meta[idx]; foundDepth = maxBy - by; break; }
          }
        } else if (dir === "front") {
          const by = H - 1 - v, zS = maxCut !== null ? Math.max(0, Math.min(D - 1, maxCut)) : D - 1;
          for (let z = zS; z >= 0; z--) {
            const idx = by * sliceLen + z * W + u;
            if (buf.digFlags?.[idx]) foundDig = 1;
            if (buf.voxels[idx] > 0) { foundK = buf.voxels[idx]; foundMeta = buf.meta[idx]; foundDepth = zS - z; break; }
          }
        } else if (dir === "back") {
          const x = W - 1 - u, by = H - 1 - v, zS = maxCut !== null ? Math.max(0, Math.min(D - 1, maxCut)) : 0;
          for (let z = zS; z < D; z++) {
            const idx = by * sliceLen + z * W + x;
            if (buf.digFlags?.[idx]) foundDig = 1;
            if (buf.voxels[idx] > 0) { foundK = buf.voxels[idx]; foundMeta = buf.meta[idx]; foundDepth = z - zS; break; }
          }
        } else if (dir === "left") {
          const by = H - 1 - v, xS = maxCut !== null ? Math.max(0, Math.min(W - 1, maxCut)) : 0;
          for (let x = xS; x < W; x++) {
            const idx = by * sliceLen + u * W + x;
            if (buf.digFlags?.[idx]) foundDig = 1;
            if (buf.voxels[idx] > 0) { foundK = buf.voxels[idx]; foundMeta = buf.meta[idx]; foundDepth = x - xS; break; }
          }
        } else {
          const z = D - 1 - u, by = H - 1 - v, xS = maxCut !== null ? Math.max(0, Math.min(W - 1, maxCut)) : W - 1;
          for (let x = xS; x >= 0; x--) {
            const idx = by * sliceLen + z * W + x;
            if (buf.digFlags?.[idx]) foundDig = 1;
            if (buf.voxels[idx] > 0) { foundK = buf.voxels[idx]; foundMeta = buf.meta[idx]; foundDepth = xS - x; break; }
          }
        }
        const out = v * projW + u;
        if (foundK > 0) { keys[out] = pk[foundK]; metas[out] = foundMeta; depths[out] = foundDepth; }
        if (foundDig && foundK === 0) digMask[out] = 1;
      }
    }
    cachedOrtho = { dir, projW, projH, depthLen, face, keys, metas, depths, digMask, minY: m.minY, maxY: m.maxY };
    cachedOrthoKey = key;
    return cachedOrtho;
  }

  function getOnionStep() {
    if (!state.model) return null;
    if (state.onionRef === "auto") return state.activeStepIdx > 0 ? state.model.steps[state.activeStepIdx - 1] : null;
    const idx = Number(state.onionRef);
    return Number.isInteger(idx) && idx >= 0 && idx < state.model.steps.length && idx !== state.activeStepIdx ? state.model.steps[idx] : null;
  }

  function getLayerBitmap(grid, digGrid, palette, dims, mode, isOnion, highlightKey, cacheTag) {
    const te = texEngine(), texVer = mode === "blocks" && te ? te.getVersion() : 0;
    const key = `${cacheTag}|${mode}|${isOnion ? 1 : 0}|${highlightKey || ""}|${T().isLight ? "L" : "D"}|v${texVer}`;
    if (layerBitmapCache.has(key)) return layerBitmapCache.get(key);
    const w = dims.x, h = dims.z;
    const scale = mode === "blocks" && !isOnion ? Math.max(1, Math.min(8, Math.floor(1024 / Math.max(w, h)))) : 1;
    const off = document.createElement("canvas");
    off.width = w * scale; off.height = h * scale;
    const g = off.getContext("2d"); g.imageSmoothingEnabled = false;
    const th = T();
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const ci = z * w + x, pKey = grid[ci];
        if (!isOnion && digGrid?.[ci] === 1) {
          g.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.25 : 0.72;
          g.fillStyle = th.dig; g.fillRect(x * scale, z * scale, scale, scale); continue;
        }
        if (!pKey || pKey === ".") continue;
        const entry = palette[pKey];
        if (!entry || entry.role === "air") continue;
        if (isOnion) {
          if (entry.role === "floor" || entry.role === "road" || entry.role === "park") continue;
          g.fillStyle = entry.role === "shaft" ? th.crimson : (entry.role === "column" ? th.border : th.muted);
          g.fillRect(x * scale, z * scale, scale, scale); continue;
        }
        g.globalAlpha = highlightKey && pKey !== highlightKey ? 0.16 : 1;
        if (highlightKey && pKey === highlightKey) { g.fillStyle = th.yellowFill; g.fillRect(x * scale, z * scale, scale, scale); }
        else if (mode === "blocks") {
          if (isPipeEntry(entry)) {
            g.fillStyle = th.canvasBg; g.fillRect(x * scale, z * scale, scale, scale);
            g.fillStyle = getPipeSchemeColor(entry);
            const pad = Math.max(0, Math.floor(scale * 0.2));
            g.fillRect(x * scale + pad, z * scale + pad, Math.max(1, scale - pad * 2), Math.max(1, scale - pad * 2));
          } else {
            const tile = scale >= 3 ? getTileCanvas(entry.block, entry.role, "top") : null;
            if (tile) g.drawImage(tile, x * scale, z * scale, scale, scale);
            else { g.fillStyle = getBlockColorPair(entry.block, entry.role).base; g.fillRect(x * scale, z * scale, scale, scale); }
          }
        } else { g.fillStyle = getBlueprintFillColor(entry); g.fillRect(x * scale, z * scale, scale, scale); }
      }
    }
    g.globalAlpha = 1;
    if (layerBitmapCache.size > 40) layerBitmapCache.clear();
    layerBitmapCache.set(key, off);
    return off;
  }

  function collectStepLabels(step) {
    const out = [], seen = new Set();
    if (!step) return out;
    (step.shafts || []).forEach((sh) => {
      if (sh.label) out.push({ x: (sh.x1 + sh.x2 + 1) / 2, z: (sh.z1 + sh.z2 + 1) / 2, text: String(sh.label), accent: "crimson" });
    });
    [step.labels, state.model?.rawJson?.labels, state.model?.rawJson?.zones].forEach((list) => {
      if (!Array.isArray(list)) return;
      list.forEach((it) => {
        if (!it || typeof it !== "object") return;
        const text = it.label || it.text || it.name || it.title;
        if (!text) return;
        let lx, lz;
        if (it.x1 !== undefined && it.x2 !== undefined && it.z1 !== undefined && it.z2 !== undefined) {
          lx = (Number(it.x1) + Number(it.x2) + 1) / 2; lz = (Number(it.z1) + Number(it.z2) + 1) / 2;
        } else if (it.x !== undefined && it.z !== undefined) {
          lx = Number(it.x) + 0.5; lz = Number(it.z) + 0.5;
        } else return;
        const sig = `${lx.toFixed(1)}|${lz.toFixed(1)}|${text}`;
        if (Number.isFinite(lx) && Number.isFinite(lz) && !seen.has(sig)) {
          seen.add(sig); out.push({ x: lx, z: lz, text: String(text), accent: it.accent || "default" });
        }
      });
    });
    return out;
  }

  const pickStep = (cell, minPx) => [1, 2, 5, 10, 20, 25, 50, 100].find((s) => s * cell >= minPx) || 100;

  // Отрисовка осей, плана и 2D-видов
  function drawBuildingAxes(targetCtx, axes, dims, ox, oy, cell, uiScale = 1) {
    if (!axes) return;
    const th = T(), totalW = dims.x * cell, totalH = dims.z * cell;
    const radius = 10 * uiScale, topOff = 24 * uiScale, leftOff = 26 * uiScale;
    const xAxes = Array.isArray(axes.x) ? axes.x : [], zAxes = Array.isArray(axes.z) ? axes.z : [];
    targetCtx.save();
    targetCtx.strokeStyle = th.axisLine; targetCtx.lineWidth = 1 * uiScale;
    targetCtx.setLineDash([10 * uiScale, 4 * uiScale, 2 * uiScale, 4 * uiScale]);
    targetCtx.beginPath();
    xAxes.forEach((ax) => { const px = ox + (ax.pos + 0.5) * cell; targetCtx.moveTo(px, oy - topOff); targetCtx.lineTo(px, oy + totalH + 6 * uiScale); });
    zAxes.forEach((ax) => { const py = oy + (ax.pos + 0.5) * cell; targetCtx.moveTo(ox - leftOff, py); targetCtx.lineTo(ox + totalW + 6 * uiScale, py); });
    targetCtx.stroke(); targetCtx.setLineDash([]);

    if (xAxes.length >= 2) {
      const dimY = oy - topOff + 11 * uiScale;
      targetCtx.strokeStyle = th.axisDim; targetCtx.fillStyle = th.muted;
      targetCtx.font = `500 ${Math.round(8.5 * uiScale)}px "JetBrains Mono", monospace`;
      targetCtx.textAlign = "center"; targetCtx.textBaseline = "bottom";
      for (let i = 0; i < xAxes.length - 1; i++) {
        const a1 = ox + (xAxes[i].pos + 0.5) * cell, a2 = ox + (xAxes[i + 1].pos + 0.5) * cell;
        if (a2 - a1 >= 22 * uiScale) {
          targetCtx.beginPath(); targetCtx.moveTo(a1, dimY); targetCtx.lineTo(a2, dimY);
          targetCtx.moveTo(a1 - 2.5 * uiScale, dimY + 2.5 * uiScale); targetCtx.lineTo(a1 + 2.5 * uiScale, dimY - 2.5 * uiScale);
          targetCtx.moveTo(a2 - 2.5 * uiScale, dimY + 2.5 * uiScale); targetCtx.lineTo(a2 + 2.5 * uiScale, dimY - 2.5 * uiScale);
          targetCtx.stroke(); targetCtx.fillText(String(xAxes[i + 1].pos - xAxes[i].pos), (a1 + a2) / 2, dimY - 1.5 * uiScale);
        }
      }
    }
    if (zAxes.length >= 2) {
      const dimX = ox - leftOff + 12 * uiScale;
      targetCtx.strokeStyle = th.axisDim; targetCtx.fillStyle = th.muted;
      targetCtx.font = `500 ${Math.round(8.5 * uiScale)}px "JetBrains Mono", monospace`;
      for (let i = 0; i < zAxes.length - 1; i++) {
        const a1 = oy + (zAxes[i].pos + 0.5) * cell, a2 = oy + (zAxes[i + 1].pos + 0.5) * cell;
        if (a2 - a1 >= 22 * uiScale) {
          targetCtx.beginPath(); targetCtx.moveTo(dimX, a1); targetCtx.lineTo(dimX, a2);
          targetCtx.moveTo(dimX - 2.5 * uiScale, a1 - 2.5 * uiScale); targetCtx.lineTo(dimX + 2.5 * uiScale, a1 + 2.5 * uiScale);
          targetCtx.moveTo(dimX - 2.5 * uiScale, a2 - 2.5 * uiScale); targetCtx.lineTo(dimX + 2.5 * uiScale, a2 + 2.5 * uiScale);
          targetCtx.stroke();
          targetCtx.save(); targetCtx.translate(dimX - 3 * uiScale, (a1 + a2) / 2); targetCtx.rotate(-Math.PI / 2);
          targetCtx.textAlign = "center"; targetCtx.textBaseline = "bottom";
          targetCtx.fillText(String(zAxes[i + 1].pos - zAxes[i].pos), 0, 0); targetCtx.restore();
        }
      }
    }
    targetCtx.font = `700 ${Math.round(9.5 * uiScale)}px "JetBrains Mono", monospace`;
    targetCtx.textAlign = "center"; targetCtx.textBaseline = "middle";
    let lx = -1e9, lz = -1e9;
    xAxes.forEach((ax) => {
      const px = ox + (ax.pos + 0.5) * cell;
      if (px - lx < radius * 2.1) return; lx = px;
      const cy = oy - topOff - radius;
      targetCtx.fillStyle = th.panel; targetCtx.beginPath(); targetCtx.arc(px, cy, radius, 0, Math.PI * 2); targetCtx.fill();
      targetCtx.strokeStyle = th.border; targetCtx.lineWidth = 1.2 * uiScale; targetCtx.stroke();
      targetCtx.fillStyle = th.text; targetCtx.fillText(ax.label, px, cy + 0.5 * uiScale);
    });
    zAxes.forEach((ax) => {
      const py = oy + (ax.pos + 0.5) * cell;
      if (py - lz < radius * 2.1) return; lz = py;
      const cx = ox - leftOff - radius;
      targetCtx.fillStyle = th.panel; targetCtx.beginPath(); targetCtx.arc(cx, py, radius, 0, Math.PI * 2); targetCtx.fill();
      targetCtx.strokeStyle = th.yellow; targetCtx.lineWidth = 1.2 * uiScale; targetCtx.stroke();
      targetCtx.fillStyle = th.yellow; targetCtx.fillText(ax.label, cx, py + 0.5 * uiScale);
    });
    targetCtx.restore();
  }

  function drawShaftSymbolBlueprint(targetCtx, sh, ox, oy, cell, isOnion, opacity, highlightKey) {
    const th = T(), sx = ox + sh.x1 * cell, sy = oy + sh.z1 * cell;
    const sw = (sh.x2 - sh.x1 + 1) * cell, shH = (sh.z2 - sh.z1 + 1) * cell;
    const dir = sh.dir || "south", type = sh.type || "stairs";
    targetCtx.save();
    targetCtx.globalAlpha = isOnion ? opacity : (highlightKey && sh.block !== highlightKey ? 0.25 : 0.95);
    targetCtx.fillStyle = th.shaftBg; targetCtx.fillRect(sx, sy, sw, shH);
    targetCtx.strokeStyle = th.crimson; targetCtx.lineWidth = isOnion ? 1.2 : Math.max(1.2, Math.min(2.2, cell * 0.08));
    if (isOnion) targetCtx.setLineDash([4, 3]);
    targetCtx.strokeRect(sx + 0.5, sy + 0.5, Math.max(1, sw - 1), Math.max(1, shH - 1));
    targetCtx.setLineDash([]);
    if (sw >= 10 && shH >= 10) {
      if (type === "elevator") {
        targetCtx.strokeStyle = th.crimson; targetCtx.lineWidth = 1;
        targetCtx.beginPath(); targetCtx.moveTo(sx + 2, sy + 2); targetCtx.lineTo(sx + sw - 2, sy + shH - 2);
        targetCtx.moveTo(sx + sw - 2, sy + 2); targetCtx.lineTo(sx + 2, sy + shH - 2); targetCtx.stroke();
      } else {
        const horiz = dir === "west" || dir === "east";
        const steps = Math.max(4, Math.min(12, Math.floor((horiz ? sw : shH) / Math.max(3, cell * 0.45))));
        targetCtx.strokeStyle = th.stepLine; targetCtx.lineWidth = 1;
        targetCtx.beginPath();
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          if (horiz) { targetCtx.moveTo(sx + t * sw, sy + 2); targetCtx.lineTo(sx + t * sw, sy + shH - 2); }
          else { targetCtx.moveTo(sx + 2, sy + t * shH); targetCtx.lineTo(sx + sw - 2, sy + t * shH); }
        }
        targetCtx.stroke();
      }
    }
    targetCtx.restore();
  }
function drawLayerCells(targetCtx, step, grid, digGrid, palette, dims, ox, oy, cell, opts) {
    const th = T(), { mode, isOnion = false, opacity = 1, highlightKey = null, showShaftLabels = true, showFurniture = false, viewBounds = null, uiScale = 1, cacheTag = "" } = opts;
    const w = dims.x, h = dims.z;
    const isSolidAt = (x, z) => {
      if (x < 0 || z < 0 || x >= w || z >= h) return false;
      const r = palette[grid[z * w + x]]?.role;
      return r === "wall" || r === "partition" || r === "column" || r === "glass" || r === "shaft";
    };
    targetCtx.save(); targetCtx.imageSmoothingEnabled = false;
    if (cell < 10) {
      const bmp = getLayerBitmap(grid, digGrid, palette, dims, mode, isOnion, highlightKey, cacheTag);
      targetCtx.globalAlpha = opacity; targetCtx.drawImage(bmp, ox, oy, w * cell, h * cell);
    } else {
      const sx = viewBounds ? Math.max(0, Math.floor((viewBounds.left - ox) / cell)) : 0;
      const ex = viewBounds ? Math.min(w - 1, Math.ceil((viewBounds.right - ox) / cell)) : w - 1;
      const sz = viewBounds ? Math.max(0, Math.floor((viewBounds.top - oy) / cell)) : 0;
      const ez = viewBounds ? Math.min(h - 1, Math.ceil((viewBounds.bottom - oy) / cell)) : h - 1;
      const hatch = mode === "blueprint" && !isOnion ? getWallHatchPattern(targetCtx) : null;
      const digPat = !isOnion ? getDigHatchPattern(targetCtx) : null;

      for (let z = sz; z <= ez; z++) {
        for (let x = sx; x <= ex; x++) {
          const ci = z * w + x, key = grid[ci], px = ox + x * cell, py = oy + z * cell;
          if (!isOnion && digGrid?.[ci] === 1 && (!key || key === ".")) {
            targetCtx.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.2 : 0.9;
            targetCtx.fillStyle = digPat || th.digFill; targetCtx.fillRect(px, py, cell, cell);
            targetCtx.strokeStyle = th.dig; targetCtx.lineWidth = highlightKey === "__DIG__" ? 2 : 1;
            targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1); continue;
          }
          if (!key || key === ".") continue;
          const entry = palette[key];
          if (!entry || entry.role === "air") continue;
          if (isOnion) {
            targetCtx.globalAlpha = opacity;
            if (entry.role === "floor" || entry.role === "road" || entry.role === "park") continue;
            targetCtx.fillStyle = entry.role === "shaft" ? th.shaftBg : (entry.role === "column" ? th.border : th.muted);
            targetCtx.globalAlpha = entry.role === "shaft" ? opacity : opacity * 0.55;
            targetCtx.fillRect(px, py, cell, cell);
            targetCtx.globalAlpha = opacity; targetCtx.strokeStyle = entry.role === "shaft" ? th.crimson : th.muted;
            targetCtx.lineWidth = 1; targetCtx.setLineDash([3, 2]); targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1); targetCtx.setLineDash([]);
            continue;
          }
          targetCtx.globalAlpha = highlightKey && key !== highlightKey ? 0.18 : opacity;
          if (isPipeEntry(entry)) {
            if (mode === "blocks") {
              const floorTile = palette["BF"] ? getTileCanvas(palette["BF"].block, "floor", "top") : null;
              if (floorTile) {
                targetCtx.drawImage(floorTile, px, py, cell, cell);
                targetCtx.fillStyle = "rgba(15, 23, 42, 0.36)";
                targetCtx.fillRect(px, py, cell, cell);
              } else {
                targetCtx.fillStyle = th.canvasBg;
                targetCtx.fillRect(px, py, cell, cell);
              }
            } else {
              targetCtx.fillStyle = th.floorBg;
              targetCtx.fillRect(px, py, cell, cell);
            }
            drawSchematicPipeCell(targetCtx, x, z, w, h, grid, palette, key, entry, px, py, cell, true);
          } else if (mode === "blocks") {
            const tile = getTileCanvas(entry.block, entry.role, "top");
            if (tile) targetCtx.drawImage(tile, px, py, cell, cell);
            else { targetCtx.fillStyle = getBlockColorPair(entry.block, entry.role).base; targetCtx.fillRect(px, py, cell, cell); }
            if (cell >= 14) { targetCtx.strokeStyle = th.cellBorder; targetCtx.lineWidth = 1; targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1); }
          } else {
            const lw = Math.max(1, Math.min(2.2, cell * 0.08));
            const isDoor = entry.role === "door" || String(entry.block || "").includes("door");
            if (entry.role === "markup" || String(entry.block || "").includes("_wool")) {
              targetCtx.fillStyle = getBlueprintFillColor(entry); targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.isLight ? "rgba(20,24,32,0.4)" : "rgba(255,255,255,0.35)";
              targetCtx.lineWidth = 1; targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            } else if (isDoor) {
              const horiz = (isSolidAt(x - 1, z) || isSolidAt(x + 1, z)) && !(isSolidAt(x, z - 1) && isSolidAt(x, z + 1));
              targetCtx.fillStyle = th.doorBg; targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.yellow; targetCtx.lineWidth = Math.max(1.3, cell * 0.09);
              targetCtx.beginPath();
              if (horiz) { targetCtx.moveTo(px + 1, py + cell * 0.5); targetCtx.lineTo(px + 1, py + cell * 1.25); targetCtx.stroke(); targetCtx.beginPath(); targetCtx.arc(px + 1, py + cell * 0.5, cell * 0.78, 0, Math.PI / 2); targetCtx.stroke(); }
              else { targetCtx.moveTo(px + cell * 0.5, py + 1); targetCtx.lineTo(px + cell * 1.25, py + 1); targetCtx.stroke(); targetCtx.beginPath(); targetCtx.arc(px + cell * 0.5, py + 1, cell * 0.78, 0, Math.PI / 2); targetCtx.stroke(); }
            } else if (entry.role === "wall") {
              targetCtx.fillStyle = hatch || th.wallBg; targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.border; targetCtx.lineWidth = lw; targetCtx.beginPath();
              if (!isSolidAt(x, z - 1)) { targetCtx.moveTo(px, py + lw / 2); targetCtx.lineTo(px + cell, py + lw / 2); }
              if (!isSolidAt(x, z + 1)) { targetCtx.moveTo(px, py + cell - lw / 2); targetCtx.lineTo(px + cell, py + cell - lw / 2); }
              if (!isSolidAt(x - 1, z)) { targetCtx.moveTo(px + lw / 2, py); targetCtx.lineTo(px + lw / 2, py + cell); }
              if (!isSolidAt(x + 1, z)) { targetCtx.moveTo(px + cell - lw / 2, py); targetCtx.lineTo(px + cell - lw / 2, py + cell); }
              targetCtx.stroke();
              if (entry.shape === "slab") {
                targetCtx.strokeStyle = th.yellow; targetCtx.lineWidth = Math.max(1, lw * 0.75);
                targetCtx.setLineDash([3, 2]); targetCtx.strokeRect(px + 2, py + 2, cell - 4, cell - 4); targetCtx.setLineDash([]);
              }
            } else if (entry.role === "column") {
              targetCtx.fillStyle = th.columnFill; targetCtx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
              targetCtx.strokeStyle = th.columnX; targetCtx.lineWidth = Math.max(1, cell * 0.11);
              targetCtx.beginPath(); targetCtx.moveTo(px + cell * 0.2, py + cell * 0.2); targetCtx.lineTo(px + cell * 0.8, py + cell * 0.8);
              targetCtx.moveTo(px + cell * 0.8, py + cell * 0.2); targetCtx.lineTo(px + cell * 0.2, py + cell * 0.8); targetCtx.stroke();
            } else if (entry.role === "partition") {
              targetCtx.fillStyle = th.partitionBg; targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.muted; targetCtx.lineWidth = Math.max(1, lw * 0.72); targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            } else if (entry.role === "glass") {
              const horiz = isSolidAt(x - 1, z) || isSolidAt(x + 1, z);
              targetCtx.fillStyle = th.glassBg; targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.yellow; targetCtx.lineWidth = Math.max(1, lw * 0.75); targetCtx.beginPath();
              [0.2, 0.5, 0.8].forEach((f) => { if (horiz) { targetCtx.moveTo(px, py + cell * f); targetCtx.lineTo(px + cell, py + cell * f); } else { targetCtx.moveTo(px + cell * f, py); targetCtx.lineTo(px + cell * f, py + cell); } });
              targetCtx.stroke();
            } else if (entry.role === "shaft") {
              targetCtx.fillStyle = th.shaftBg; targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.crimson; targetCtx.lineWidth = Math.max(1, lw * 0.85); targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            } else {
              targetCtx.fillStyle = getBlueprintFillColor(entry); targetCtx.fillRect(px, py, cell, cell);
            }
          }
          if (!isOnion && highlightKey && key === highlightKey) {
            targetCtx.globalAlpha = 1; targetCtx.strokeStyle = th.yellow;
            targetCtx.lineWidth = Math.max(1.5, cell * 0.12); targetCtx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
          }
        }
      }
    }
    if ((mode === "blueprint" || isOnion) && step?.shafts) step.shafts.forEach((sh) => drawShaftSymbolBlueprint(targetCtx, sh, ox, oy, cell, isOnion, opacity, highlightKey));
    if (!isOnion && mode === "blueprint" && showFurniture && step && window.NesteysCAD?.furniture2d) {
      targetCtx.globalAlpha = highlightKey ? 0.35 : 1;
      window.NesteysCAD.furniture2d.draw(targetCtx, step.furniture, ox, oy, cell, { viewBounds, uiScale, isLight: th.isLight });
    }
    if (!isOnion && showShaftLabels && step) {
      const labels = collectStepLabels(step);
      if (labels.length > 0) {
        const fs = Math.round(10 * uiScale);
        targetCtx.globalAlpha = 1; targetCtx.font = `700 ${fs}px "JetBrains Mono", monospace`;
        targetCtx.textAlign = "center"; targetCtx.textBaseline = "middle";
        labels.forEach((lbl) => {
          const cx = ox + lbl.x * cell, cy = oy + lbl.z * cell, text = lbl.text.toUpperCase();
          const tw = targetCtx.measureText(text).width, padX = 5 * uiScale, boxH = fs + 6 * uiScale;
          targetCtx.fillStyle = th.overlayBg; targetCtx.fillRect(cx - tw / 2 - padX, cy - boxH / 2, tw + padX * 2, boxH);
          targetCtx.strokeStyle = lbl.accent === "crimson" ? th.crimson : th.gridMajor; targetCtx.lineWidth = 1 * uiScale;
          targetCtx.strokeRect(cx - tw / 2 - padX, cy - boxH / 2, tw + padX * 2, boxH);
          targetCtx.fillStyle = lbl.accent === "crimson" ? th.crimson : th.text; targetCtx.fillText(text, cx, cy + 0.5);
        });
      }
    }
    targetCtx.restore();
  }

  function drawGrid(targetCtx, w, h, ox, oy, cell, opts) {
    const th = T(), totalW = w * cell, totalH = h * cell;
    targetCtx.save();
    if (opts.showMinor && cell >= 6) {
      targetCtx.strokeStyle = th.gridMinor; targetCtx.lineWidth = 1; targetCtx.beginPath();
      for (let x = 0; x <= w; x++) { const px = Math.round(ox + x * cell) + 0.5; targetCtx.moveTo(px, oy); targetCtx.lineTo(px, oy + totalH); }
      for (let z = 0; z <= h; z++) { const py = Math.round(oy + z * cell) + 0.5; targetCtx.moveTo(ox, py); targetCtx.lineTo(ox + totalW, py); }
      targetCtx.stroke();
    }
    if (opts.showMajor) {
      const st = cell >= 4.5 ? 5 : pickStep(cell, 26);
      targetCtx.strokeStyle = opts.overBlocks ? th.gridOverBlocks : th.gridMajor; targetCtx.lineWidth = 1; targetCtx.beginPath();
      for (let x = st; x < w; x += st) { const px = Math.round(ox + x * cell) + 0.5; targetCtx.moveTo(px, oy); targetCtx.lineTo(px, oy + totalH); }
      for (let z = st; z < h; z += st) { const py = Math.round(oy + z * cell) + 0.5; targetCtx.moveTo(ox, py); targetCtx.lineTo(ox + totalW, py); }
      targetCtx.stroke();
    }
    targetCtx.strokeStyle = th.border; targetCtx.lineWidth = 1.5;
    targetCtx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, totalW, totalH);
    targetCtx.restore();
  }

  function drawRulers(targetCtx, w, h, ox, oy, cell, uiScale = 1, opts = {}) {
    const th = T(), { skipTopLeft = false, labelX = "X", labelY = "Z", yOrigin = null } = opts;
    const step = pickStep(cell, 34 * uiScale);
    targetCtx.save();
    targetCtx.font = `500 ${Math.round(10 * uiScale)}px "JetBrains Mono", monospace`; targetCtx.fillStyle = th.muted;
    if (!skipTopLeft) {
      targetCtx.textAlign = "center"; targetCtx.textBaseline = "bottom";
      for (let x = 0; x <= w; x += step) {
        if (x === w && w * cell - (x - step) * cell < 24 * uiScale) continue;
        targetCtx.fillText(String(x), x === w ? ox + w * cell : ox + x * cell + (step === 1 ? cell / 2 : 0), oy - 6 * uiScale);
      }
      targetCtx.textAlign = "right"; targetCtx.textBaseline = "middle";
      if (yOrigin !== null) {
        const yMax = yOrigin + h - 1, yStep = pickStep(cell, 26 * uiScale);
        for (let wy = yOrigin; wy <= yMax; wy += yStep) targetCtx.fillText(formatElevation(wy), ox - 7 * uiScale, oy + (yMax - wy + 0.5) * cell);
      } else {
        for (let z = 0; z <= h; z += step) {
          if (z === h && h * cell - (z - step) * cell < 18 * uiScale) continue;
          targetCtx.fillText(String(z), ox - 7 * uiScale, z === h ? oy + h * cell : oy + z * cell + (step === 1 ? cell / 2 : 0));
        }
      }
    }
    targetCtx.strokeStyle = th.yellow; targetCtx.fillStyle = th.yellow; targetCtx.lineWidth = 1 * uiScale;
    const dimY = oy + h * cell + 14 * uiScale;
    targetCtx.beginPath(); targetCtx.moveTo(ox, dimY); targetCtx.lineTo(ox + w * cell, dimY);
    targetCtx.moveTo(ox, dimY - 4 * uiScale); targetCtx.lineTo(ox, dimY + 4 * uiScale);
    targetCtx.moveTo(ox + w * cell, dimY - 4 * uiScale); targetCtx.lineTo(ox + w * cell, dimY + 4 * uiScale); targetCtx.stroke();
    targetCtx.font = `700 ${Math.round(10 * uiScale)}px "JetBrains Mono", monospace`;
    targetCtx.textAlign = "center"; targetCtx.textBaseline = "top";
    targetCtx.fillText(`${labelX}: ${w} бл.`, ox + (w * cell) / 2, dimY + 4 * uiScale);

    const dimX = ox + w * cell + 14 * uiScale;
    targetCtx.beginPath(); targetCtx.moveTo(dimX, oy); targetCtx.lineTo(dimX, oy + h * cell);
    targetCtx.moveTo(dimX - 4 * uiScale, oy); targetCtx.lineTo(dimX + 4 * uiScale, oy);
    targetCtx.moveTo(dimX - 4 * uiScale, oy + h * cell); targetCtx.lineTo(dimX + 4 * uiScale, oy + h * cell); targetCtx.stroke();
    targetCtx.save(); targetCtx.translate(dimX + 11 * uiScale, oy + (h * cell) / 2); targetCtx.rotate(-Math.PI / 2);
    targetCtx.textAlign = "center"; targetCtx.textBaseline = "middle"; targetCtx.fillText(`${labelY}: ${h} бл.`, 0, 0); targetCtx.restore();
    targetCtx.restore();
  }

  function drawOrthoView(targetCtx, proj, ox, oy, cell, opts = {}) {
    const th = T(), { style = "blocks", highlightKey = null, uiScale = 1 } = opts;
    const { projW, projH, depthLen, face, keys, metas, depths, digMask, minY, maxY, dir } = proj;
    const palette = state.model.palette;
    const hatch = style === "blueprint" ? getWallHatchPattern(targetCtx) : null;
    const digPat = getDigHatchPattern(targetCtx);

    targetCtx.save(); targetCtx.imageSmoothingEnabled = false;
    targetCtx.fillStyle = th.canvasBg; targetCtx.fillRect(ox, oy, projW * cell, projH * cell);
    if (state.showGrid) drawGrid(targetCtx, projW, projH, ox, oy, cell, { showMinor: true, showMajor: state.showMajorGrid, overBlocks: false });

    for (let v = 0; v < projH; v++) {
      for (let u = 0; u < projW; u++) {
        const i = v * projW + u, pKey = keys[i], px = ox + u * cell, py = oy + v * cell;
        if ((!pKey || pKey === ".") && digMask[i]) {
          targetCtx.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.25 : 0.85;
          targetCtx.fillStyle = digPat || th.digFill; targetCtx.fillRect(px, py, cell, cell);
          if (cell >= 6) { targetCtx.strokeStyle = th.dig; targetCtx.lineWidth = 1; targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1); }
          continue;
        }
        if (!pKey || pKey === ".") continue;
        const entry = palette[pKey];
        if (!entry || entry.role === "air") continue;

        const mInfo = unpackMeta(metas ? metas[i] : 0);
        const effShape = mInfo.shape !== "auto" ? mInfo.shape : (entry.shape || "cube");
        const effHalf = mInfo.shape !== "auto" ? mInfo.half : (entry.half || "bottom");
        const isSideSlab = dir !== "top" && effShape === "slab";
        const drawY = isSideSlab && effHalf === "bottom" ? py + cell / 2 : py;
        const drawH = isSideSlab ? cell / 2 : cell;

        targetCtx.globalAlpha = highlightKey && pKey !== highlightKey ? 0.16 : 1;

        if (isSideSlab) {
          const gapY = effHalf === "top" ? py + cell / 2 : py;
          targetCtx.fillStyle = th.ventHole;
          targetCtx.fillRect(px, gapY, cell, cell / 2);
          targetCtx.strokeStyle = th.border; targetCtx.lineWidth = 1;
          targetCtx.strokeRect(px + 0.5, gapY + 0.5, Math.max(1, cell - 1), Math.max(1, cell / 2 - 1));
        }

        if (isPipeEntry(entry)) {
          if (dir === "top" && style === "blocks") {
            const ft = palette["BF"] ? getTileCanvas(palette["BF"].block, "floor", "top") : null;
            if (ft) {
              targetCtx.drawImage(ft, px, py, cell, cell);
              targetCtx.fillStyle = "rgba(15, 23, 42, 0.36)";
              targetCtx.fillRect(px, py, cell, cell);
            }
          }
          drawSchematicPipeCell(targetCtx, u, v, projW, projH, keys, palette, pKey, entry, px, py, cell, dir === "top");
        } else if (highlightKey && pKey === highlightKey) {
          targetCtx.fillStyle = th.yellowFill; targetCtx.fillRect(px, drawY, cell, drawH);
        } else if (style === "blocks") {
          const tile = cell >= 4 ? getTileCanvas(entry.block, entry.role, face) : null;
          if (tile) {
            if (isSideSlab) targetCtx.drawImage(tile, 0, effHalf === "top" ? 0 : tile.height / 2, tile.width, tile.height / 2, px, drawY, cell, drawH);
            else targetCtx.drawImage(tile, px, py, cell, cell);
          } else { targetCtx.fillStyle = getBlockColorPair(entry.block, entry.role).base; targetCtx.fillRect(px, drawY, cell, drawH); }
        } else {
          targetCtx.fillStyle = entry.role === "wall" && hatch ? hatch : getBlueprintFillColor(entry);
          targetCtx.fillRect(px, drawY, cell, drawH);
          if (cell >= 6 && (entry.role === "wall" || entry.role === "markup")) {
            targetCtx.strokeStyle = th.border; targetCtx.lineWidth = 0.8;
            targetCtx.strokeRect(px + 0.5, drawY + 0.5, cell - 1, Math.max(1, drawH - 1));
          }
        }

        const d = depths[i];
        if (d > 0 && depthLen > 1 && !isPipeEntry(entry)) {
          targetCtx.fillStyle = `rgba(15, 23, 42, ${Math.min(0.45, (d / depthLen) * 0.55).toFixed(3)})`;
          targetCtx.fillRect(px, drawY, cell, drawH);
        }
        if (cell >= 12 && style === "blocks") {
          targetCtx.strokeStyle = isSideSlab ? th.border : th.cellBorder;
          targetCtx.lineWidth = 1;
          targetCtx.strokeRect(px + 0.5, drawY + 0.5, cell - 1, Math.max(1, drawH - 1));
        }
      }
    }

    targetCtx.globalAlpha = 1;
    if (state.showMajorGrid) drawGrid(targetCtx, projW, projH, ox, oy, cell, { showMinor: false, showMajor: true, overBlocks: true });
    else { targetCtx.strokeStyle = th.border; targetCtx.lineWidth = 1.5; targetCtx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, projW * cell, projH * cell); }

    if (dir !== "top" && minY <= 0 && maxY >= 0) {
      const gy = Math.round(oy + (maxY + 1) * cell) + 0.5;
      targetCtx.strokeStyle = th.groundLine; targetCtx.lineWidth = 2 * uiScale;
      targetCtx.setLineDash([7 * uiScale, 4 * uiScale]);
      targetCtx.beginPath(); targetCtx.moveTo(ox - 12 * uiScale, gy); targetCtx.lineTo(ox + projW * cell + 12 * uiScale, gy); targetCtx.stroke();
      targetCtx.setLineDash([]);
      targetCtx.fillStyle = th.groundLine; targetCtx.font = `700 ${Math.round(9.5 * uiScale)}px "JetBrains Mono", monospace`;
      targetCtx.textAlign = "left"; targetCtx.textBaseline = "bottom";
      targetCtx.fillText("ЗЕМЛЯ Y=0", ox + 4 * uiScale, gy - 3 * uiScale);
    }

    if (state.showRulers) {
      drawRulers(targetCtx, projW, projH, ox, oy, cell, uiScale, {
        labelX: (dir === "left" || dir === "right") ? "Z" : "X",
        labelY: dir === "top" ? "Z" : "Y",
        yOrigin: dir === "top" ? null : minY
      });
    }
    targetCtx.restore();
  }

  function drawBlueprintBadgeOverlay(targetCtx, rectW, step) {
    if (!step || rectW < 340) return;
    const th = T(), cx = rectW - 28, cy = 30;
    const text = `Y:${formatElevation(step.yStart)}..${formatElevation(step.yEnd)} · ${state.sliceYAuto ? "Автоплан" : `Срез Y:${formatElevation(state.sliceY)}`}`;
    targetCtx.save();
    targetCtx.fillStyle = th.overlayBg; targetCtx.beginPath(); targetCtx.arc(cx, cy, 15, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.strokeStyle = th.gridMajor; targetCtx.lineWidth = 1; targetCtx.stroke();
    targetCtx.fillStyle = th.yellow; targetCtx.beginPath();
    targetCtx.moveTo(cx, cy - 11); targetCtx.lineTo(cx - 5, cy + 4); targetCtx.lineTo(cx, cy + 1); targetCtx.lineTo(cx + 5, cy + 4); targetCtx.closePath(); targetCtx.fill();
    targetCtx.font = '700 8px "JetBrains Mono", monospace'; targetCtx.fillStyle = th.text; targetCtx.textAlign = "center"; targetCtx.textBaseline = "top";
    targetCtx.fillText("N", cx, cy + 5);
    targetCtx.font = '700 10px "JetBrains Mono", monospace';
    const tw = targetCtx.measureText(text).width + 14, px = cx - 22 - tw, py = cy - 11;
    targetCtx.fillStyle = th.overlayBg; targetCtx.fillRect(px, py, tw, 22);
    targetCtx.strokeStyle = th.gridMajor; targetCtx.strokeRect(px, py, tw, 22);
    targetCtx.fillStyle = th.yellow; targetCtx.textAlign = "center"; targetCtx.textBaseline = "middle";
    targetCtx.fillText(text, px + tw / 2, py + 11.5);
    targetCtx.restore();
  }

  function renderCanvas() {
    if (!els.canvas || !ctx) return;
    const th = T(), rect = els.canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const tW = Math.max(1, Math.round(rect.width * dpr)), tH = Math.max(1, Math.round(rect.height * dpr));
    if (els.canvas.width !== tW || els.canvas.height !== tH) { els.canvas.width = tW; els.canvas.height = tH; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, rect.width, rect.height);

    const { x: ox, y: oy, cellPx: cell } = state.camera;
    const viewBounds = { left: 0, top: 0, right: rect.width, bottom: rect.height };
    if (state.showGrid) {
      const bgStep = cell >= 10 ? cell : pickStep(cell, 24) * cell;
      if (bgStep >= 10) {
        ctx.save(); ctx.strokeStyle = th.bgGridLine; ctx.lineWidth = 1; ctx.beginPath();
        for (let px = ((ox % bgStep) + bgStep) % bgStep; px < rect.width; px += bgStep) { const x = Math.round(px) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, rect.height); }
        for (let py = ((oy % bgStep) + bgStep) % bgStep; py < rect.height; py += bgStep) { const y = Math.round(py) + 0.5; ctx.moveTo(0, y); ctx.lineTo(rect.width, y); }
        ctx.stroke(); ctx.restore();
      }
    }
    if (!state.model) return;
    const step = getActiveStep();

    if (state.viewMode === "views") {
      const proj = getOrthoProjection(state.orthoDir, state.orthoCutEnabled, state.orthoCutValue);
      if (proj) drawOrthoView(ctx, proj, ox, oy, cell, { style: state.orthoStyle, highlightKey: state.highlightKey, uiScale: 1 });
    } else {
      const dims = state.model.dimensions, { grid, digGrid } = getPlanGrids(state.displayScope, state.activeStepIdx);
      ctx.fillStyle = th.canvasBg; ctx.fillRect(ox, oy, dims.x * cell, dims.z * cell);
      drawGrid(ctx, dims.x, dims.z, ox, oy, cell, { showMinor: state.showGrid, showMajor: state.showMajorGrid, overBlocks: false });
      if (state.onionEnabled && state.displayScope === "step") {
        const onion = getOnionStep();
        if (onion) {
          const og = getPlanGrids("step", onion.idx);
          drawLayerCells(ctx, onion, og.grid, null, state.model.palette, dims, ox, oy, cell, {
            mode: "blueprint", isOnion: true, opacity: state.onionOpacity, showShaftLabels: false, showFurniture: false, viewBounds, cacheTag: `onion-${onion.idx}`
          });
        }
      }
      drawLayerCells(ctx, step, grid, digGrid, state.model.palette, dims, ox, oy, cell, {
        mode: state.viewMode, isOnion: false, opacity: 1, highlightKey: state.highlightKey,
        showShaftLabels: state.showShaftLabels, showFurniture: state.showFurniture, viewBounds,
        cacheTag: `main-${state.displayScope}-${state.activeStepIdx}-${state.sliceYAuto ? "auto" : state.sliceY}`
      });
      if (state.showMajorGrid) drawGrid(ctx, dims.x, dims.z, ox, oy, cell, { showMinor: false, showMajor: true, overBlocks: true });
      else { ctx.strokeStyle = th.border; ctx.lineWidth = 1.5; ctx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, dims.x * cell, dims.z * cell); }

      const showAxesHere = state.viewMode === "blueprint" && state.showAxes && state.model.axes;
      if (showAxesHere) drawBuildingAxes(ctx, state.model.axes, dims, ox, oy, cell, 1);
      if (state.showRulers) drawRulers(ctx, dims.x, dims.z, ox, oy, cell, 1, { skipTopLeft: showAxesHere });
      if (state.viewMode === "blueprint") drawBlueprintBadgeOverlay(ctx, rect.width, step);
    }

    if (state.hoverCell && cell >= 3) {
      const hx = ox + state.hoverCell.u * cell, hy = oy + state.hoverCell.v * cell;
      ctx.strokeStyle = state.rulerMode ? th.yellow : th.hoverStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx + 0.5, hy + 0.5, Math.max(2, cell - 1), Math.max(2, cell - 1));
    }

    if (state.rulerStart && state.rulerEnd) {
      const ax = ox + (state.rulerStart.u + 0.5) * cell, ay = oy + (state.rulerStart.v + 0.5) * cell;
      const bx = ox + (state.rulerEnd.u + 0.5) * cell, by = oy + (state.rulerEnd.v + 0.5) * cell;
      ctx.save(); ctx.strokeStyle = th.yellow; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      [[ax, ay], [bx, by]].forEach(([px, py]) => { ctx.fillStyle = th.yellow; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill(); });
      const du = Math.abs(state.rulerEnd.u - state.rulerStart.u), dv = Math.abs(state.rulerEnd.v - state.rulerStart.v);
      const label = `Δ1:${du} Δ2:${dv} · L=${Math.hypot(du, dv).toFixed(1)} (${du + 1}×${dv + 1} кл.)`;
      ctx.font = `700 11px "JetBrains Mono", monospace`;
      const tw = ctx.measureText(label).width;
      const lx = Math.max(tw / 2 + 10, Math.min(rect.width - tw / 2 - 10, (ax + bx) / 2)), ly = Math.max(54, (ay + by) / 2 - 16);
      ctx.fillStyle = th.overlayBg; ctx.fillRect(lx - tw / 2 - 6, ly - 10, tw + 12, 20);
      ctx.strokeStyle = th.yellow; ctx.lineWidth = 1; ctx.strokeRect(lx - tw / 2 - 6, ly - 10, tw + 12, 20);
      ctx.fillStyle = th.yellow; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, lx, ly);
      ctx.restore();
    }
  }

  function scheduleRender() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => { rafPending = false; renderCanvas(); });
  }

  function getActiveDims2D() {
    if (!state.model) return { w: 1, h: 1 };
    if (state.viewMode === "views") {
      const p = getOrthoProjection(state.orthoDir, state.orthoCutEnabled, state.orthoCutValue);
      return p ? { w: p.projW, h: p.projH } : { w: 1, h: 1 };
    }
    return { w: state.model.dimensions.x, h: state.model.dimensions.z };
  }

  function fitToScreen() {
    if (!state.model) return;
    if (state.viewMode === "3d") { viewer3d?.fit(true); return; }
    if (!els.canvas) return;
    const rect = els.canvas.getBoundingClientRect(), { w, h } = getActiveDims2D();
    const axesExtra = state.viewMode === "blueprint" && state.showAxes ? 36 : 0;
    const viewsExtra = state.viewMode === "views" ? 46 : 0;
    const padL = (state.showRulers ? 48 : 20) + axesExtra, padR = state.showRulers ? 40 : 20;
    const padT = (state.showRulers ? 48 : 28) + axesExtra + viewsExtra, padB = state.showRulers ? 92 : 76;
    const availW = Math.max(80, rect.width - padL - padR), availH = Math.max(80, rect.height - padT - padB);
    let cellPx = Math.min(availW / w, availH / h);
    if (cellPx >= 4) cellPx = Math.floor(cellPx);
    state.camera.cellPx = Math.max(0.2, Math.min(56, cellPx));
    state.camera.x = Math.round(padL + (availW - w * state.camera.cellPx) / 2);
    state.camera.y = Math.round(padT + (availH - h * state.camera.cellPx) / 2);
    updateZoomHud(); scheduleRender();
  }

  function updateZoomHud() {
    if (els.zoomPct) els.zoomPct.textContent = `${Math.max(1, Math.round((state.camera.cellPx / 24) * 100))}%`;
  }

  function zoomAt(factor, sx, sy) {
    const prev = state.camera.cellPx, next = Math.max(0.2, Math.min(96, prev * factor));
    if (next === prev) return;
    state.camera.x = sx - ((sx - state.camera.x) / prev) * next;
    state.camera.y = sy - ((sy - state.camera.y) / prev) * next;
    state.camera.cellPx = next;
    updateZoomHud(); scheduleRender();
  }

  function screenToCell(cx, cy) {
    if (!state.model) return null;
    const r = els.canvas.getBoundingClientRect();
    const u = Math.floor((cx - r.left - state.camera.x) / state.camera.cellPx);
    const v = Math.floor((cy - r.top - state.camera.y) / state.camera.cellPx);
    const { w, h } = getActiveDims2D();
    return u >= 0 && v >= 0 && u < w && v < h ? { u, v } : null;
  }

  // Смета и интерфейс
  function computeBom(scope) {
    const m = state.model;
    if (!m) return { items: [], total: 0, digTotal: 0 };
    const step = getActiveStep();
    let map = m.totalCounts || new Map(), digTotal = m.totalDigCount || 0;
    if (scope === "step" && step) { map = step.placedCounts || new Map(); digTotal = step.digCount || 0; }
    else if (scope === "cumulative" && step) { map = step.cumulativeCounts || new Map(); digTotal = step.cumulativeDigCount || 0; }
    let total = 0; const items = [];
    map.forEach((qty, key) => {
      const e = m.palette[key];
      if (!e || e.role === "air" || qty <= 0) return;
      total += qty;
      items.push({ key, block: e.block, role: e.role, name: blockReadableName(e.block, e), qty });
    });
    items.sort((a, b) => b.qty - a.qty);
    return { items, total, digTotal };
  }

  function syncSliceControls() {
    const m = state.model;
    if (!m || !els.sliceYRange) return;
    els.sliceYRange.min = String(m.minY); els.sliceYRange.max = String(m.maxY);
    if (state.sliceY < m.minY || state.sliceY > m.maxY) state.sliceY = m.minY;
    els.sliceYRange.value = String(state.sliceY);
    els.sliceYRange.disabled = state.sliceYAuto || m.minY === m.maxY;
    if (els.sliceYAutoToggle) els.sliceYAutoToggle.checked = state.sliceYAuto;
    if (els.sliceYVal) els.sliceYVal.textContent = state.sliceYAuto ? "Автоплан" : `Y:${formatElevation(state.sliceY)}`;
  }

  function syncOrthoCutControls() {
    if (!state.model || !els.orthoCutRange) return;
    const mn = getOrthoMinCut(state.orthoDir), mx = getOrthoMaxCut(state.orthoDir);
    els.orthoCutRange.min = String(mn); els.orthoCutRange.max = String(mx);
    if (state.orthoCutValue < mn || state.orthoCutValue > mx) state.orthoCutValue = Math.round((mn + mx) / 2);
    els.orthoCutRange.value = String(state.orthoCutValue);
    els.orthoCutRange.disabled = !state.orthoCutEnabled || mn === mx;
    if (els.orthoCutToggle) els.orthoCutToggle.checked = state.orthoCutEnabled;
    if (els.orthoCutVal) els.orthoCutVal.textContent = state.orthoCutEnabled ? String(state.orthoCutValue) : "—";
  }

  function sync3dControls() {
    const m = state.model;
    if (!m || !els.cut3dRange) return;
    els.cut3dRange.min = String(m.minY);
    els.cut3dRange.max = String(m.maxY);
    if (state.cut3dValue < m.minY || state.cut3dValue > m.maxY) state.cut3dValue = m.maxY;
    els.cut3dRange.value = String(state.cut3dValue);
    els.cut3dRange.disabled = !state.cut3dEnabled || m.minY === m.maxY;
    if (els.cut3dToggle) els.cut3dToggle.checked = state.cut3dEnabled;
    if (els.cut3dVal) els.cut3dVal.textContent = state.cut3dEnabled ? `Y:${formatElevation(state.cut3dValue)}` : "Всё";
    if (els.ground3dToggle) els.ground3dToggle.checked = state.showGround3d;
  }

  function ensureViewer3D() {
    if (viewer3d) return viewer3d;
    if (!els.cad3dCanvas || !window.NesteysCAD?.createViewer3D) return null;
    const inst = window.NesteysCAD.createViewer3D();
    const ok = inst.init(els.cad3dCanvas, {
      onZoom(pct) {
        if (state.viewMode === "3d" && els.zoomPct) els.zoomPct.textContent = `${pct}%`;
      },
      onHover(hit) {
        if (state.viewMode !== "3d") return;
        if (!hit || !state.model) {
          els.hudCoords.textContent = "X:--  Z:--";
          els.hudBlock.textContent = "Наведите на 3D-модель";
          return;
        }
        els.hudCoords.textContent = `X:${hit.x}  Z:${hit.z}  Y:${formatElevation(hit.y)}`;
        if (hit.isDig) {
          els.hudBlock.textContent = "Выемка грунта (копать)";
        } else {
          const e = state.model.palette[hit.key];
          els.hudBlock.textContent = e && e.role !== "air" ? `${blockReadableName(e.block, e)} (${e.block})` : "Пусто";
        }
      }
    });
    if (!ok) {
      showToast("Браузер не поддерживает WebGL для 3D-режима.", true, 6000);
      return null;
    }
    viewer3d = inst;
    return viewer3d;
  }

  function sync3dScene(rebuildAtlas = false) {
    if (state.viewMode !== "3d" || !state.model) return;
    const v3 = ensureViewer3D();
    if (!v3) return;
    const buf = getCompiledBuffer(state.displayScope, state.activeStepIdx);
    v3.setScene(state.model, buf, {
      maxYCut: state.cut3dEnabled ? state.cut3dValue : state.model.maxY,
      showGround: state.showGround3d,
      showDig: true,
      highlightKey: state.highlightKey,
      isDark: !T().isLight
    }, rebuildAtlas);
    if (els.zoomPct) els.zoomPct.textContent = `${v3.getZoomPct()}%`;
  }

  function updateTexPackUi() {
    const te = texEngine();
    if (!te || !els.texPackStatus) return;
    const st = te.getStatus();
    els.texPackStatus.textContent = st.mode === "custom" ? `Пак: ${st.packName} (${st.customCount} PNG)` : "Источник: Ваниль (онлайн)";
    if (els.resetTexPackBtn) els.resetTexPackBtn.hidden = st.mode !== "custom";
  }

  function renderTopBar() {
    if (!state.model) { els.projectTitle.textContent = "Нет проекта"; els.projectDims.textContent = "—"; return; }
    els.projectTitle.textContent = state.model.title;
    els.projectDims.textContent = `${state.model.dimensions.x}×${state.model.dimensions.z} · Y:${formatElevation(state.model.minY)}..${formatElevation(state.model.maxY)}`;
    document.title = `${state.model.title} — Nesteys Build CAD`;
    const backLink = document.getElementById("topbarBack");
    if (backLink) {
      const ch = state.model.sections.length === 1 && state.model.sections[0] === "chertoga";
      backLink.href = ch ? "chertoga.html" : "blueprints.html";
      backLink.textContent = ch ? "← Чертога" : "← Чертежи";
    }
  }

  function renderLayersPanel() {
    const m = state.model;
    if (!m) {
      els.layerStack.innerHTML = `<p class="panel-hint">Откройте JSON-файл гайда, чтобы увидеть шаги.</p>`;
      if (els.progressSummary) els.progressSummary.textContent = "0 / 0";
      if (els.progressBarFill) els.progressBarFill.style.width = "0%";
      return;
    }
    const doneCount = m.steps.filter((s) => isStepDone(s.id)).length, total = m.steps.length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    if (els.progressSummary) els.progressSummary.textContent = `${doneCount} / ${total} (${pct}%)`;
    if (els.progressBarFill) els.progressBarFill.style.width = `${pct}%`;

    els.layerStack.innerHTML = m.steps.map((step, idx) => {
      const yr = step.yStart === step.yEnd ? `Y:${formatElevation(step.yStart)}` : `Y:${formatElevation(step.yStart)}..${formatElevation(step.yEnd)}`;
      return `
        <div class="step-item ${idx === state.activeStepIdx ? "is-active" : ""} ${isStepDone(step.id) ? "is-done" : ""}">
          <label class="step-check-wrap" title="Отметить шаг выполненным">
            <input type="checkbox" data-step-check="${escapeHtml(step.id)}" ${isStepDone(step.id) ? "checked" : ""} />
          </label>
          <button type="button" class="layer-btn" data-step-idx="${idx}">
            <span class="layer-btn__top">
              <span class="layer-btn__num">ШАГ ${idx + 1}</span>
              <span class="layer-btn__meta">${yr}${step.images.length ? ` · ${step.images.length}📷` : ""}</span>
            </span>
            <span class="layer-btn__name">${escapeHtml(step.title)}</span>
          </button>
        </div>`;
    }).join("");

    const prev = state.onionRef;
    els.onionRefSelect.innerHTML = [`<option value="auto">Предыдущий шаг (авто)</option>`, ...m.steps.map((s, i) => `<option value="${i}">${i + 1}. ${escapeHtml(s.title)}</option>`)].join("");
    if ([...els.onionRefSelect.options].some((o) => o.value === prev)) els.onionRefSelect.value = prev;
    else { state.onionRef = "auto"; els.onionRefSelect.value = "auto"; }

    const active = getActiveStep();
    if (els.hudLayer && active) { els.hudLayer.textContent = `Шаг ${active.idx + 1}/${m.steps.length}`; els.hudLayer.title = active.title; }
  }

  function renderStepGuideCard() {
    const card = els.stepGuideCard, m = state.model, step = getActiveStep();
    if (!card || !m || !step) {
      if (card) card.hidden = true;
      if (els.stepFooterWrap) els.stepFooterWrap.hidden = true;
      return;
    }
    card.hidden = false;
    const done = isStepDone(step.id), hasNext = state.activeStepIdx < m.steps.length - 1;
    const badge = els.stepCatBadge;
    badge.className = "step-cat-badge";
    if (done) { badge.classList.add("step-cat-badge--done"); badge.textContent = `Шаг ${step.idx + 1} · Готово`; }
    else if (step.category === "markup") { badge.classList.add("step-cat-badge--markup"); badge.textContent = `Шаг ${step.idx + 1} · ${STEP_CAT_LABELS.markup}`; }
    else if (step.category === "excavate" || step.category === "dig") { badge.classList.add("step-cat-badge--excavate"); badge.textContent = `Шаг ${step.idx + 1} · ${STEP_CAT_LABELS.excavate}`; }
    else badge.textContent = `Шаг ${step.idx + 1} из ${m.steps.length}`;

    els.stepGuideTitle.textContent = step.title;
    els.stepGuideY.textContent = step.yStart === step.yEnd ? `Высота Y: ${formatElevation(step.yStart)}` : `Высота Y: ${formatElevation(step.yStart)} .. ${formatElevation(step.yEnd)}`;
    els.prevStepBtn.disabled = state.activeStepIdx <= 0;
    els.nextStepBtn.disabled = !hasNext;
    els.toggleStepDoneBtn.textContent = done ? "↺" : "✓";
    els.toggleStepDoneBtn.classList.toggle("is-active", done);
    els.stepGuideDesc.textContent = step.description || "Описание для этого шага не заполнено.";

    if (step.checklist?.length) {
      els.stepChecklist.hidden = false;
      els.stepChecklist.innerHTML = step.checklist.map((item) => {
        const ck = isChecklistDone(step.id, item.id);
        return `<label class="step-cl-item ${ck ? "is-checked" : ""}"><input type="checkbox" data-cl-step="${escapeHtml(step.id)}" data-cl-item="${escapeHtml(item.id)}" ${ck ? "checked" : ""} /><span>${escapeHtml(item.text)}</span></label>`;
      }).join("");
    } else { els.stepChecklist.hidden = true; els.stepChecklist.innerHTML = ""; }

    const hasImgs = Array.isArray(step.images) && step.images.length > 0;
    els.stepImagesStrip.hidden = !hasImgs;
    els.stepImagesStrip.innerHTML = hasImgs ? step.images.map((img, i) => {
      const src = safeUrl(img.src, true), link = safeUrl(img.source), cap = img.caption || `Фото ${i + 1}`;
      return `<button type="button" class="step-img-card" data-lb-img="${escapeHtml(src)}" data-lb-title="${escapeHtml(cap)}" data-lb-src="${escapeHtml(link)}"><img src="${escapeHtml(src)}" alt="${escapeHtml(cap)}" loading="lazy" /><span>${escapeHtml(cap)}</span></button>`;
    }).join("") : "";

    document.querySelectorAll("[data-display-scope]").forEach((b) => b.classList.toggle("is-active", b.dataset.displayScope === state.displayScope));
    const parts = [];
    if (step.digCount > 0) parts.push(`Выкопать: ${step.digCount} бл.`);
    const placedSum = [...(step.placedCounts || new Map()).values()].reduce((a, b) => a + b, 0);
    if (placedSum > 0) parts.push(`Поставить: ${placedSum} бл.`);
    els.stepMetaHint.textContent = parts.join(" · ");

    if (els.stepFooterWrap && els.completeStepFooterBtn) {
      els.stepFooterWrap.hidden = false;
      els.completeStepFooterBtn.classList.toggle("is-done", done);
      if (!done) els.completeStepFooterBtn.textContent = hasNext ? "✓ Завершить шаг и дальше →" : "✓ Завершить гайд";
      else els.completeStepFooterBtn.textContent = hasNext ? "Шаг выполнен · Дальше →" : "↺ Снять отметку выполнения";
    }
  }
