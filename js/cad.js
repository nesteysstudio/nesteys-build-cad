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
