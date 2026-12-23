/* ==========================================================================
   Nesteys Build CAD — Пошаговый 2D CAD-движок v3.1
   Режимы: «Чертёж» (план + оси ГОСТ + мебель + разметка + выемка),
   «Блоки» (текстуры Minecraft + ZIP-паки), «Виды» (ортогональные 2D-проекции:
   Сверху / Спереди / Сзади / Слева / Справа + плиты/продухи + разрез + Y=0).
   Выбор дизайна материалов (вкладка «Дизайн») и прогресс в localStorage.
   ========================================================================== */

(function () {
  const THEMES = {
    light: {
      isLight: true,
      bg: "#FFFFFF",
      canvasBg: "#F8FAFC",
      panel: "#F3F5F9",
      gridMinor: "#E5E9F0",
      gridMajor: "#C7D0DE",
      gridOverBlocks: "rgba(20, 24, 32, 0.16)",
      bgGridLine: "rgba(199, 208, 222, 0.55)",
      border: "#141820",
      text: "#141820",
      muted: "#526074",
      yellow: "#D99A00",
      yellowFill: "#FFC400",
      crimson: "#D41C4E",
      dig: "#EA580C",
      digFill: "rgba(234, 88, 12, 0.14)",
      axisLine: "rgba(82, 96, 116, 0.42)",
      axisDim: "rgba(82, 96, 116, 0.68)",
      overlayBg: "rgba(255, 255, 255, 0.92)",
      wallBg: "#CBD5E1",
      wallHatch: "rgba(20, 24, 32, 0.24)",
      partitionBg: "#E2E8F0",
      floorBg: "#F1F5F9",
      doorBg: "#FFFFFF",
      glassBg: "rgba(14, 165, 233, 0.18)",
      shaftBg: "rgba(212, 28, 78, 0.14)",
      furnBg: "rgba(100, 116, 139, 0.12)",
      furnBorder: "rgba(71, 85, 105, 0.55)",
      hoverStroke: "#141820",
      groundLine: "#D41C4E",
      cellBorder: "rgba(0, 0, 0, 0.18)",
      columnFill: "#141820",
      columnX: "#FFFFFF",
      stepLine: "rgba(20, 24, 32, 0.36)",
      ventHole: "rgba(20, 24, 32, 0.35)"
    },
    dark: {
      isLight: false,
      bg: "#1A1D24",
      canvasBg: "#161920",
      panel: "#15181F",
      gridMinor: "#262B36",
      gridMajor: "#3A4252",
      gridOverBlocks: "rgba(255, 255, 255, 0.12)",
      bgGridLine: "rgba(38, 43, 54, 0.45)",
      border: "#FFFFFF",
      text: "#FFFFFF",
      muted: "#94A3B8",
      yellow: "#FFC400",
      yellowFill: "#FFC400",
      crimson: "#EE225A",
      dig: "#FB923C",
      digFill: "rgba(251, 146, 60, 0.16)",
      axisLine: "rgba(148, 163, 184, 0.32)",
      axisDim: "rgba(148, 163, 184, 0.55)",
      overlayBg: "rgba(21, 24, 31, 0.92)",
      wallBg: "#2b3342",
      wallHatch: "rgba(226, 232, 240, 0.24)",
      partitionBg: "#222834",
      floorBg: "#222733",
      doorBg: "#1d222d",
      glassBg: "rgba(56, 189, 248, 0.16)",
      shaftBg: "rgba(238, 34, 90, 0.22)",
      furnBg: "rgba(148, 163, 184, 0.16)",
      furnBorder: "rgba(226, 232, 240, 0.5)",
      hoverStroke: "rgba(255, 255, 255, 0.8)",
      groundLine: "#EE225A",
      cellBorder: "rgba(0, 0, 0, 0.24)",
      columnFill: "#FFFFFF",
      columnX: "#1A1D24",
      stepLine: "rgba(255, 255, 255, 0.42)",
      ventHole: "rgba(0, 0, 0, 0.55)"
    }
  };

  function T() {
    const mode = window.NesteysTheme ? window.NesteysTheme.get() : "light";
    return mode === "dark" ? THEMES.dark : THEMES.light;
  }

  const BLOCK_NAMES_RU = {
    "minecraft:air": "Воздух",
    "minecraft:grass_block": "Дёрн (газон)",
    "minecraft:moss_block": "Блок мха",
    "minecraft:dirt": "Земля",
    "minecraft:coarse_dirt": "Каменистая земля",
    "minecraft:podzol": "Подзол",
    "minecraft:dirt_path": "Тропинка",
    "minecraft:water": "Вода",
    "minecraft:sand": "Песок",
    "minecraft:sandstone": "Песчаник",
    "minecraft:smooth_sandstone": "Гладкий песчаник",
    "minecraft:cut_sandstone": "Резной песчаник",
    "minecraft:sandstone_stairs": "Ступени из песчаника",
    "minecraft:sandstone_slab": "Плита из песчаника",
    "minecraft:sandstone_wall": "Ограда из песчаника",
    "minecraft:oak_leaves": "Листва дуба",
    "minecraft:spruce_leaves": "Хвоя ели",
    "minecraft:birch_leaves": "Листва берёзы",
    "minecraft:dark_oak_leaves": "Листва тёмного дуба",
    "minecraft:azalea_leaves": "Листва азалии",
    "minecraft:white_wool": "Белая шерсть",
    "minecraft:red_wool": "Красная шерсть",
    "minecraft:yellow_wool": "Жёлтая шерсть",
    "minecraft:blue_wool": "Синяя шерсть",
    "minecraft:green_wool": "Зелёная шерсть",
    "minecraft:lime_wool": "Лаймовая шерсть",
    "minecraft:orange_wool": "Оранжевая шерсть",
    "minecraft:light_blue_wool": "Голубая шерсть",
    "minecraft:black_wool": "Чёрная шерсть",
    "minecraft:gray_wool": "Серая шерсть",
    "minecraft:light_gray_wool": "Светло-серая шерсть",
    "minecraft:light_gray_concrete": "Светло-серый бетон",
    "minecraft:gray_concrete": "Серый бетон",
    "minecraft:white_concrete": "Белый бетон",
    "minecraft:black_concrete": "Чёрный бетон",
    "minecraft:yellow_concrete": "Жёлтый бетон",
    "minecraft:red_concrete": "Красный бетон",
    "minecraft:blue_concrete": "Синий бетон",
    "minecraft:light_blue_concrete": "Голубой бетон",
    "minecraft:cyan_concrete": "Бирюзовый бетон",
    "minecraft:green_concrete": "Зелёный бетон",
    "minecraft:lime_concrete": "Лаймовый бетон",
    "minecraft:orange_concrete": "Оранжевый бетон",
    "minecraft:brown_concrete": "Коричневый бетон",
    "minecraft:smooth_stone": "Гладкий камень",
    "minecraft:smooth_stone_slab": "Плита из гладк. камня",
    "minecraft:stone": "Камень",
    "minecraft:stone_slab": "Каменная плита",
    "minecraft:cobblestone": "Булыжник",
    "minecraft:cobblestone_slab": "Булыжная плита",
    "minecraft:gravel": "Гравий",
    "minecraft:stone_bricks": "Каменный кирпич",
    "minecraft:stone_brick_stairs": "Ступени из кам. кирпича",
    "minecraft:stone_brick_slab": "Плита из кам. кирпича",
    "minecraft:stone_brick_wall": "Ограда из кам. кирпича",
    "minecraft:bricks": "Кирпич",
    "minecraft:brick_slab": "Кирпичная плита",
    "minecraft:andesite": "Андезит",
    "minecraft:andesite_slab": "Андезитовая плита",
    "minecraft:polished_andesite": "Полир. андезит",
    "minecraft:polished_andesite_slab": "Плита из полир. андезита",
    "minecraft:diorite": "Диорит",
    "minecraft:polished_diorite": "Полир. диорит",
    "minecraft:granite": "Гранит",
    "minecraft:polished_granite": "Полир. гранит",
    "minecraft:deepslate": "Глубинный сланец",
    "minecraft:polished_deepslate": "Полир. глубин. сланец",
    "minecraft:deepslate_bricks": "Глубин. кам. кирпич",
    "minecraft:deepslate_brick_slab": "Плита из глубин. кирпича",
    "minecraft:deepslate_tiles": "Глубин. плитка",
    "minecraft:blackstone": "Чернит",
    "minecraft:polished_blackstone": "Полир. чернит",
    "minecraft:basalt": "Базальт",
    "minecraft:tuff": "Туф",
    "minecraft:calcite": "Кальцит",
    "minecraft:light_gray_stained_glass_pane": "Св.-серая стекл. панель",
    "minecraft:gray_stained_glass_pane": "Серая стекл. панель",
    "minecraft:glass_pane": "Стеклянная панель",
    "minecraft:glass": "Стекло",
    "minecraft:iron_bars": "Железные прутья",
    "minecraft:iron_door": "Железная дверь",
    "minecraft:oak_door": "Дубовая дверь",
    "minecraft:spruce_door": "Еловая дверь",
    "minecraft:dark_oak_door": "Дверь из тёмного дуба",
    "minecraft:oak_planks": "Дубовые доски",
    "minecraft:spruce_planks": "Еловые доски",
    "minecraft:birch_planks": "Берёзовые доски",
    "minecraft:dark_oak_planks": "Доски тёмного дуба",
    "minecraft:dark_oak_stairs": "Ступени из тёмного дуба",
    "minecraft:quartz_block": "Кварцевый блок",
    "minecraft:quartz_pillar": "Кварцевая колонна",
    "minecraft:quartz_stairs": "Кварцевые ступени",
    "minecraft:quartz_slab": "Кварцевая плита",
    "minecraft:smooth_quartz": "Гладкий кварц",
    "minecraft:terracotta": "Терракота",
    "minecraft:white_terracotta": "Белая терракота",
    "minecraft:light_gray_terracotta": "Св.-серая терракота",
    "minecraft:gray_terracotta": "Серая терракота",
    "minecraft:cyan_terracotta": "Бирюзовая терракота",
    "minecraft:red_terracotta": "Красная терракота",
    "minecraft:yellow_terracotta": "Жёлтая терракота",
    "minecraft:gold_block": "Золотой блок",
    "minecraft:oxidized_copper": "Окисленная медь",
    "minecraft:oxidized_cut_copper_stairs": "Медные ступени (окисл.)",
    "minecraft:oxidized_cut_copper_slab": "Медная плита (окисл.)",
    "minecraft:ochre_froglight": "Охристый квампа",
    "minecraft:red_carpet": "Красный ковёр",
    "minecraft:sea_lantern": "Морской фонарь",
    "minecraft:glowstone": "Светокамень",
    "minecraft:lantern": "Фонарь",
    "minecraft:rail": "Рельсы",
    "minecraft:powered_rail": "Энергорельсы"
  };

  const ROLE_LABELS = {
    wall: "Несущая стена",
    partition: "Перегородка",
    column: "Колонна",
    glass: "Остекление",
    shaft: "Шахта",
    floor: "Пол / покрытие",
    roof: "Кровля",
    road: "Дорога",
    marking: "Разметка",
    markup: "Разметка",
    water: "Вода",
    park: "Парк / газон",
    tree: "Дерево",
    building: "Здание",
    furniture: "Мебель / обстановка",
    air: "Пустота"
  };

  const STEP_CAT_LABELS = {
    markup: "Разметка",
    excavate: "Выемка / Подвал",
    dig: "Выемка",
    general: "Стройка"
  };

  const texEngine = () => window.NesteysCAD?.textures || null;
  const unpackMeta = (byte) => {
    const fn = window.NesteysCAD?.VOXEL_META?.unpackVoxelMeta;
    return fn ? fn(byte) : { shape: "auto", facing: "auto", half: "bottom" };
  };

  const layerBitmapCache = new Map();
  const swatchDataUrlCache = new Map();
  let hatchPatternCache = { themeKey: "", pattern: null };
  let digPatternCache = { themeKey: "", pattern: null };
  let cachedBuf = null;
  let cachedBufKey = "";
  let cachedTopGrid = null;
  let cachedTopDigGrid = null;
  let cachedTopKey = "";
  let cachedOrtho = null;
  let cachedOrthoKey = "";

  const state = {
    model: null,
    activeStepIdx: 0,
    displayScope: "cumulative", // "step" | "cumulative" | "all"
    sliceYAuto: true,
    sliceY: 0,
    viewMode: "blueprint", // "blueprint" | "blocks" | "views"
    orthoDir: "top",       // "top" | "front" | "back" | "left" | "right"
    orthoStyle: "blocks",  // "blocks" | "blueprint"
    orthoCutEnabled: false,
    orthoCutValue: 0,
    showAxes: true,
    showGrid: true,
    showMajorGrid: true,
    showRulers: true,
    showShaftLabels: true,
    showFurniture: true,
    onionEnabled: true,
    onionOpacity: 0.3,
    onionRef: "auto",
    bomScope: "step", // "step" | "cumulative" | "all"
    highlightKey: null, // ключ палитры или "__DIG__"
    progress: { completedSteps: {}, checklist: {} },
    materialChoices: {},
    rulerMode: false,
    rulerStart: null,
    rulerEnd: null,
    rulerLocked: false,
    hoverCell: null,
    camera: { x: 60, y: 60, cellPx: 24 },
    exportOpts: {
      transparent: false,
      showBadge: true,
      showFrame: true,
      showLegend: true,
      showOnion: true,
      preset: "auto-2x"
    }
  };

  const els = {};
  let ctx = null;
  let rafPending = false;
  let toastTimer = null;

  function fetchNoCache(url) {
    const sep = url.includes("?") ? "&" : "?";
    return fetch(`${url}${sep}_=${Date.now()}`, { cache: "no-store" });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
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

  function blockReadableName(blockId, entry) {
    if (entry?.label) return entry.label;
    if (BLOCK_NAMES_RU[blockId]) return BLOCK_NAMES_RU[blockId];
    return String(blockId || "air").replace(/^minecraft:/, "").replace(/_/g, " ");
  }

  function getBlockColorPair(blockId, role) {
    const te = texEngine();
    if (te && te.getBlockColorPair) return te.getBlockColorPair(blockId, role);
    return { base: "#8b929e", alt: "#6e7480" };
  }

  function getTileCanvas(blockId, role, face = "top") {
    const te = texEngine();
    if (te && te.getTileCanvas) return te.getTileCanvas(blockId, role, face);
    return null;
  }

  function getBlockSwatchStyle(blockId, role = "wall", useTexture = true) {
    const color = getBlockColorPair(blockId, role).base;
    if (!useTexture) return `background:${color};`;
    const te = texEngine();
    const ver = te ? te.getVersion() : 0;
    const key = `${blockId}|${role}|v${ver}`;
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
    const st = Math.floor(qty / 64);
    const rem = qty % 64;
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

  // ------------------------------------------------------------------------
  // Прогресс шагов и выбор дизайна материалов в localStorage
  // ------------------------------------------------------------------------
  function progressStorageKey(modelId) { return `nesteys-progress:${modelId}`; }
  function designStorageKey(modelId) { return `nesteys-design:${modelId}`; }

  function loadProgress(modelId) {
    try {
      const raw = window.localStorage.getItem(progressStorageKey(modelId));
      if (!raw) return { completedSteps: {}, checklist: {} };
      const parsed = JSON.parse(raw);
      return {
        completedSteps: parsed && typeof parsed.completedSteps === "object" ? parsed.completedSteps : {},
        checklist: parsed && typeof parsed.checklist === "object" ? parsed.checklist : {}
      };
    } catch (_) {
      return { completedSteps: {}, checklist: {} };
    }
  }

  function saveProgress() {
    if (!state.model) return;
    try { window.localStorage.setItem(progressStorageKey(state.model.id), JSON.stringify(state.progress)); } catch (_) {}
  }

  function resetProgress() {
    if (!state.model) return;
    state.progress = { completedSteps: {}, checklist: {} };
    saveProgress();
    renderLayersPanel();
    renderStepGuideCard();
    showToast("Прогресс по этому проекту сброшен.");
  }

  function loadDesignChoices(model) {
    const choices = {};
    (model.materials || []).forEach((grp) => { choices[grp.id] = grp.default; });
    try {
      const raw = window.localStorage.getItem(designStorageKey(model.id));
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && typeof saved === "object") {
          (model.materials || []).forEach((grp) => {
            if (saved[grp.id] && grp.options.some((o) => o.id === saved[grp.id])) {
              choices[grp.id] = saved[grp.id];
            }
          });
        }
      }
    } catch (_) {}
    return choices;
  }

  function saveDesignChoices() {
    if (!state.model) return;
    try { window.localStorage.setItem(designStorageKey(state.model.id), JSON.stringify(state.materialChoices)); } catch (_) {}
  }

  function setMaterialChoice(groupId, optionId) {
    if (!state.model || !state.model.applyMaterialChoices) return;
    state.materialChoices[groupId] = optionId;
    saveDesignChoices();
    state.model.applyMaterialChoices(state.materialChoices);
    clearRenderCaches();
    cachedBufKey = "";
    const te = texEngine();
    if (te && te.preloadPalette) te.preloadPalette(state.model.palette);
    renderDesignPanel();
    renderBomPanel();
    scheduleRender();
    if (els.exportModal && !els.exportModal.hidden) renderExportCanvas(els.exportPreviewCanvas, true);
  }

  function resetDesignChoices() {
    if (!state.model || !state.model.applyMaterialChoices) return;
    const defaults = {};
    (state.model.materials || []).forEach((grp) => { defaults[grp.id] = grp.default; });
    state.materialChoices = defaults;
    try { window.localStorage.removeItem(designStorageKey(state.model.id)); } catch (_) {}
    state.model.applyMaterialChoices(state.materialChoices);
    clearRenderCaches();
    cachedBufKey = "";
    renderDesignPanel();
    renderBomPanel();
    scheduleRender();
    showToast("Дизайн материалов сброшен к оригиналу.");
  }

  function isStepDone(stepId) { return Boolean(state.progress.completedSteps[stepId]); }

  function setStepDone(stepId, done) {
    if (done) state.progress.completedSteps[stepId] = true;
    else delete state.progress.completedSteps[stepId];
    saveProgress();
    renderLayersPanel();
    renderStepGuideCard();
  }

  function isChecklistDone(stepId, itemId) { return Boolean(state.progress.checklist[`${stepId}:${itemId}`]); }

  function setChecklistDone(stepId, itemId, done) {
    const k = `${stepId}:${itemId}`;
    if (done) state.progress.checklist[k] = true;
    else delete state.progress.checklist[k];
    saveProgress();
    renderStepGuideCard();
  }

  // ------------------------------------------------------------------------
  // Цвета и паттерны штриховки
  // ------------------------------------------------------------------------
  function getBlueprintFillColor(entry) {
    const th = T();
    const id = String(entry.block || "").toLowerCase();
    const role = entry.role;
    if (role === "markup" || id.includes("_wool")) return getBlockColorPair(entry.block, role).base;
    if (role === "column") return th.columnFill;
    if (role === "wall") return th.wallBg;
    if (role === "partition") return th.partitionBg;
    if (role === "glass") return th.glassBg;
    if (role === "shaft") return th.shaftBg;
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
    const entry = state.model?.palette[key];
    if (!entry) return T().muted;
    return state.viewMode === "blueprint"
      ? getBlueprintFillColor(entry)
      : getBlockColorPair(entry.block, entry.role).base;
  }

  function getWallHatchPattern(targetCtx) {
    const key = T().isLight ? "light" : "dark";
    if (hatchPatternCache.themeKey === key && hatchPatternCache.pattern) return hatchPatternCache.pattern;
    const th = T();
    const p = document.createElement("canvas");
    p.width = 8; p.height = 8;
    const g = p.getContext("2d");
    g.fillStyle = th.wallBg; g.fillRect(0, 0, 8, 8);
    g.strokeStyle = th.wallHatch; g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-2, 8); g.lineTo(8, -2);
    g.moveTo(2, 10); g.lineTo(10, 2);
    g.stroke();
    hatchPatternCache = { themeKey: key, pattern: targetCtx.createPattern(p, "repeat") };
    return hatchPatternCache.pattern;
  }

  function getDigHatchPattern(targetCtx) {
    const key = T().isLight ? "light" : "dark";
    if (digPatternCache.themeKey === key && digPatternCache.pattern) return digPatternCache.pattern;
    const th = T();
    const p = document.createElement("canvas");
    p.width = 10; p.height = 10;
    const g = p.getContext("2d");
    g.fillStyle = th.digFill; g.fillRect(0, 0, 10, 10);
    g.strokeStyle = th.dig; g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-2, 10); g.lineTo(10, -2);
    g.moveTo(2, 12); g.lineTo(12, 2);
    g.stroke();
    digPatternCache = { themeKey: key, pattern: targetCtx.createPattern(p, "repeat") };
    return digPatternCache.pattern;
  }

  function clearRenderCaches() {
    layerBitmapCache.clear();
    hatchPatternCache = { themeKey: "", pattern: null };
    digPatternCache = { themeKey: "", pattern: null };
    cachedTopKey = "";
    cachedOrthoKey = "";
  }

  // ------------------------------------------------------------------------
  // Буфер вокселей и 2D-проекции (включая полублоки/плиты)
  // ------------------------------------------------------------------------
  function getActiveStep() {
    if (!state.model) return null;
    return state.model.steps[state.activeStepIdx] || state.model.steps[0];
  }

  function getCompiledBuffer(mode = state.displayScope, stepIdx = state.activeStepIdx) {
    if (!state.model) return null;
    const key = `${state.model.id}|${mode}|${stepIdx}`;
    if (cachedBuf && cachedBufKey === key) return cachedBuf;
    cachedBuf = state.model.compileState(mode, stepIdx);
    cachedBufKey = key;
    cachedTopKey = "";
    cachedOrthoKey = "";
    return cachedBuf;
  }

  function getPlanGrids(mode = state.displayScope, stepIdx = state.activeStepIdx) {
    const m = state.model;
    const buf = getCompiledBuffer(mode, stepIdx);
    if (!m || !buf) return { grid: [], digGrid: null };
    const sliceKey = state.sliceYAuto ? "auto" : `y${state.sliceY}`;
    const fullKey = `${cachedBufKey}|${sliceKey}`;
    if (cachedTopKey === fullKey && cachedTopGrid) return { grid: cachedTopGrid, digGrid: cachedTopDigGrid };

    const { x: w, z: h } = m.dimensions;
    const sliceLen = w * h;
    const grid = new Array(sliceLen).fill(".");
    const digGrid = new Uint8Array(sliceLen);
    const pk = m.paletteKeys;

    if (!state.sliceYAuto) {
      const by = Math.max(0, Math.min(buf.totalH - 1, state.sliceY - m.minY));
      const off = by * sliceLen;
      for (let i = 0; i < sliceLen; i++) {
        const kIdx = buf.voxels[off + i];
        if (kIdx > 0) grid[i] = pk[kIdx];
        if (buf.digFlags && buf.digFlags[off + i]) digGrid[i] = 1;
      }
    } else {
      for (let i = 0; i < sliceLen; i++) {
        let picked = 0, hasDig = 0;
        for (let by = buf.totalH - 1; by >= 0; by--) {
          const vIdx = by * sliceLen + i;
          if (buf.digFlags && buf.digFlags[vIdx]) hasDig = 1;
          if (picked === 0 && buf.voxels[vIdx] > 0) picked = buf.voxels[vIdx];
        }
        if (picked > 0) grid[i] = pk[picked];
        if (hasDig && picked === 0) digGrid[i] = 1;
        else if (hasDig && picked > 0) digGrid[i] = 2;
      }
    }

    cachedTopKey = fullKey;
    cachedTopGrid = grid;
    cachedTopDigGrid = digGrid;
    return { grid, digGrid };
  }

  function getOrthoMaxCut(dir) {
    const m = state.model;
    if (!m) return 0;
    if (dir === "top") return m.maxY;
    if (dir === "front" || dir === "back") return m.dimensions.z - 1;
    return m.dimensions.x - 1;
  }

  function getOrthoMinCut(dir) {
    const m = state.model;
    if (!m) return 0;
    return dir === "top" ? m.minY : 0;
  }

  function getOrthoProjection(dir, cutEnabled, cutValue) {
    const m = state.model;
    const buf = getCompiledBuffer(state.displayScope, state.activeStepIdx);
    if (!m || !buf) return null;
    const key = `${cachedBufKey}|${dir}|${cutEnabled ? 1 : 0}|${cutValue}`;
    if (cachedOrthoKey === key && cachedOrtho) return cachedOrtho;

    const { x: W, z: D } = m.dimensions;
    const H = buf.totalH;
    const sliceLen = W * D;
    const pk = m.paletteKeys;

    let projW, projH, depthLen, face;
    if (dir === "top") { projW = W; projH = D; depthLen = H; face = "top"; }
    else if (dir === "front" || dir === "back") { projW = W; projH = H; depthLen = D; face = "side"; }
    else { projW = D; projH = H; depthLen = W; face = "side"; }

    const total = projW * projH;
    const keys = new Array(total).fill(".");
    const metas = new Uint8Array(total);
    const depths = new Int16Array(total);
    depths.fill(-1);
    const digMask = new Uint8Array(total);

    const maxBy = cutEnabled && dir === "top" ? Math.max(0, Math.min(H - 1, cutValue - m.minY)) : H - 1;
    const maxCutCoord = cutEnabled && dir !== "top" ? cutValue : null;

    for (let v = 0; v < projH; v++) {
      for (let u = 0; u < projW; u++) {
        let foundK = 0, foundMeta = 0, foundDepth = -1, foundDig = 0;

        if (dir === "top") {
          const x = u, z = v;
          for (let by = maxBy; by >= 0; by--) {
            const idx = by * sliceLen + z * W + x;
            if (buf.digFlags && buf.digFlags[idx]) foundDig = 1;
            const kIdx = buf.voxels[idx];
            if (kIdx > 0) { foundK = kIdx; foundMeta = buf.meta[idx]; foundDepth = maxBy - by; break; }
          }
        } else if (dir === "front") {
          const x = u, by = H - 1 - v;
          const zStart = maxCutCoord !== null ? Math.max(0, Math.min(D - 1, maxCutCoord)) : D - 1;
          for (let z = zStart; z >= 0; z--) {
            const idx = by * sliceLen + z * W + x;
            if (buf.digFlags && buf.digFlags[idx]) foundDig = 1;
            const kIdx = buf.voxels[idx];
            if (kIdx > 0) { foundK = kIdx; foundMeta = buf.meta[idx]; foundDepth = zStart - z; break; }
          }
        } else if (dir === "back") {
          const x = W - 1 - u, by = H - 1 - v;
          const zStart = maxCutCoord !== null ? Math.max(0, Math.min(D - 1, maxCutCoord)) : 0;
          for (let z = zStart; z < D; z++) {
            const idx = by * sliceLen + z * W + x;
            if (buf.digFlags && buf.digFlags[idx]) foundDig = 1;
            const kIdx = buf.voxels[idx];
            if (kIdx > 0) { foundK = kIdx; foundMeta = buf.meta[idx]; foundDepth = z - zStart; break; }
          }
        } else if (dir === "left") {
          const z = u, by = H - 1 - v;
          const xStart = maxCutCoord !== null ? Math.max(0, Math.min(W - 1, maxCutCoord)) : 0;
          for (let x = xStart; x < W; x++) {
            const idx = by * sliceLen + z * W + x;
            if (buf.digFlags && buf.digFlags[idx]) foundDig = 1;
            const kIdx = buf.voxels[idx];
            if (kIdx > 0) { foundK = kIdx; foundMeta = buf.meta[idx]; foundDepth = x - xStart; break; }
          }
        } else {
          const z = D - 1 - u, by = H - 1 - v;
          const xStart = maxCutCoord !== null ? Math.max(0, Math.min(W - 1, maxCutCoord)) : W - 1;
          for (let x = xStart; x >= 0; x--) {
            const idx = by * sliceLen + z * W + x;
            if (buf.digFlags && buf.digFlags[idx]) foundDig = 1;
            const kIdx = buf.voxels[idx];
            if (kIdx > 0) { foundK = kIdx; foundMeta = buf.meta[idx]; foundDepth = xStart - x; break; }
          }
        }

        const outIdx = v * projW + u;
        if (foundK > 0) { keys[outIdx] = pk[foundK]; metas[outIdx] = foundMeta; depths[outIdx] = foundDepth; }
        if (foundDig && foundK === 0) digMask[outIdx] = 1;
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
    const te = texEngine();
    const texVer = mode === "blocks" && te ? te.getVersion() : 0;
    const themeTag = T().isLight ? "L" : "D";
    const key = `${cacheTag}|${mode}|${isOnion ? 1 : 0}|${highlightKey || ""}|${themeTag}|v${texVer}`;
    if (layerBitmapCache.has(key)) return layerBitmapCache.get(key);

    const w = dims.x, h = dims.z;
    const scale = mode === "blocks" && !isOnion ? Math.max(1, Math.min(8, Math.floor(1024 / Math.max(w, h)))) : 1;
    const off = document.createElement("canvas");
    off.width = w * scale; off.height = h * scale;
    const g = off.getContext("2d");
    g.imageSmoothingEnabled = false;
    const th = T();

    for (let z = 0; z < h; z++) {
      const row = z * w;
      for (let x = 0; x < w; x++) {
        const cellIdx = row + x;
        const pKey = grid[cellIdx];
        const isDig = digGrid && digGrid[cellIdx] === 1;
        if (!isOnion && isDig) {
          g.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.25 : 0.72;
          g.fillStyle = th.dig;
          g.fillRect(x * scale, z * scale, scale, scale);
          continue;
        }
        if (!pKey || pKey === ".") continue;
        const entry = palette[pKey];
        if (!entry || entry.role === "air") continue;

        if (isOnion) {
          if (entry.role === "floor" || entry.role === "road" || entry.role === "park") continue;
          g.fillStyle = entry.role === "shaft" ? th.crimson : (entry.role === "column" ? th.border : th.muted);
          g.fillRect(x * scale, z * scale, scale, scale);
          continue;
        }

        const dimmed = highlightKey && pKey !== highlightKey;
        g.globalAlpha = dimmed ? 0.16 : 1;
        if (highlightKey && pKey === highlightKey) {
          g.fillStyle = th.yellowFill;
          g.fillRect(x * scale, z * scale, scale, scale);
        } else if (mode === "blocks") {
          const tile = scale >= 3 ? getTileCanvas(entry.block, entry.role, "top") : null;
          if (tile) g.drawImage(tile, x * scale, z * scale, scale, scale);
          else { g.fillStyle = getBlockColorPair(entry.block, entry.role).base; g.fillRect(x * scale, z * scale, scale, scale); }
        } else {
          g.fillStyle = getBlueprintFillColor(entry);
          g.fillRect(x * scale, z * scale, scale, scale);
        }
      }
    }

    g.globalAlpha = 1;
    if (layerBitmapCache.size > 40) layerBitmapCache.clear();
    layerBitmapCache.set(key, off);
    return off;
  }

  function collectStepLabels(step) {
    const result = [];
    if (!step) return result;
    if (Array.isArray(step.shafts)) {
      step.shafts.forEach((sh) => {
        if (sh.label) result.push({ x: (sh.x1 + sh.x2 + 1) / 2, z: (sh.z1 + sh.z2 + 1) / 2, text: String(sh.label), accent: "crimson" });
      });
    }
    const seen = new Set();
    [step.labels, state.model?.rawJson?.labels, state.model?.rawJson?.zones].forEach((list) => {
      if (!Array.isArray(list)) return;
      list.forEach((item) => {
        if (!item || typeof item !== "object") return;
        const text = item.label || item.text || item.name || item.title;
        if (!text) return;
        let lx, lz;
        if (item.x1 !== undefined && item.x2 !== undefined && item.z1 !== undefined && item.z2 !== undefined) {
          lx = (Number(item.x1) + Number(item.x2) + 1) / 2;
          lz = (Number(item.z1) + Number(item.z2) + 1) / 2;
        } else if (item.x !== undefined && item.z !== undefined) {
          lx = Number(item.x) + 0.5;
          lz = Number(item.z) + 0.5;
        } else return;
        if (Number.isFinite(lx) && Number.isFinite(lz)) {
          const sig = `${lx.toFixed(1)}|${lz.toFixed(1)}|${text}`;
          if (seen.has(sig)) return;
          seen.add(sig);
          result.push({ x: lx, z: lz, text: String(text), accent: item.accent || "default" });
        }
      });
    });
    return result;
  }

  function pickStep(cell, minPx) {
    return [1, 2, 5, 10, 20, 25, 50, 100].find((s) => s * cell >= minPx) || 100;
  }

  // ------------------------------------------------------------------------
  // Отрисовка осей, плана, ортогональных 2D-видов и HUD
  // ------------------------------------------------------------------------
  function drawBuildingAxes(targetCtx, axes, dims, ox, oy, cell, uiScale = 1) {
    if (!axes) return;
    const th = T();
    const totalW = dims.x * cell, totalH = dims.z * cell;
    const radius = 10 * uiScale, topOff = 24 * uiScale, leftOff = 26 * uiScale;
    const xAxes = Array.isArray(axes.x) ? axes.x : [];
    const zAxes = Array.isArray(axes.z) ? axes.z : [];

    targetCtx.save();
    targetCtx.strokeStyle = th.axisLine;
    targetCtx.lineWidth = 1 * uiScale;
    targetCtx.setLineDash([10 * uiScale, 4 * uiScale, 2 * uiScale, 4 * uiScale]);
    targetCtx.beginPath();
    xAxes.forEach((ax) => {
      const px = ox + (ax.pos + 0.5) * cell;
      targetCtx.moveTo(px, oy - topOff); targetCtx.lineTo(px, oy + totalH + 6 * uiScale);
    });
    zAxes.forEach((ax) => {
      const py = oy + (ax.pos + 0.5) * cell;
      targetCtx.moveTo(ox - leftOff, py); targetCtx.lineTo(ox + totalW + 6 * uiScale, py);
    });
    targetCtx.stroke();
    targetCtx.setLineDash([]);

    if (xAxes.length >= 2) {
      const dimY = oy - topOff + 11 * uiScale;
      targetCtx.strokeStyle = th.axisDim; targetCtx.fillStyle = th.muted;
      targetCtx.font = `500 ${Math.round(8.5 * uiScale)}px "JetBrains Mono", monospace`;
      targetCtx.textAlign = "center"; targetCtx.textBaseline = "bottom";
      for (let i = 0; i < xAxes.length - 1; i++) {
        const ax1 = ox + (xAxes[i].pos + 0.5) * cell, ax2 = ox + (xAxes[i + 1].pos + 0.5) * cell;
        if (ax2 - ax1 >= 22 * uiScale) {
          targetCtx.beginPath();
          targetCtx.moveTo(ax1, dimY); targetCtx.lineTo(ax2, dimY);
          targetCtx.moveTo(ax1 - 2.5 * uiScale, dimY + 2.5 * uiScale); targetCtx.lineTo(ax1 + 2.5 * uiScale, dimY - 2.5 * uiScale);
          targetCtx.moveTo(ax2 - 2.5 * uiScale, dimY + 2.5 * uiScale); targetCtx.lineTo(ax2 + 2.5 * uiScale, dimY - 2.5 * uiScale);
          targetCtx.stroke();
          targetCtx.fillText(String(xAxes[i + 1].pos - xAxes[i].pos), (ax1 + ax2) / 2, dimY - 1.5 * uiScale);
        }
      }
    }

    if (zAxes.length >= 2) {
      const dimX = ox - leftOff + 12 * uiScale;
      targetCtx.strokeStyle = th.axisDim; targetCtx.fillStyle = th.muted;
      targetCtx.font = `500 ${Math.round(8.5 * uiScale)}px "JetBrains Mono", monospace`;
      for (let i = 0; i < zAxes.length - 1; i++) {
        const az1 = oy + (zAxes[i].pos + 0.5) * cell, az2 = oy + (zAxes[i + 1].pos + 0.5) * cell;
        if (az2 - az1 >= 22 * uiScale) {
          targetCtx.beginPath();
          targetCtx.moveTo(dimX, az1); targetCtx.lineTo(dimX, az2);
          targetCtx.moveTo(dimX - 2.5 * uiScale, az1 - 2.5 * uiScale); targetCtx.lineTo(dimX + 2.5 * uiScale, az1 + 2.5 * uiScale);
          targetCtx.moveTo(dimX - 2.5 * uiScale, az2 - 2.5 * uiScale); targetCtx.lineTo(dimX + 2.5 * uiScale, az2 + 2.5 * uiScale);
          targetCtx.stroke();
          targetCtx.save();
          targetCtx.translate(dimX - 3 * uiScale, (az1 + az2) / 2);
          targetCtx.rotate(-Math.PI / 2);
          targetCtx.textAlign = "center"; targetCtx.textBaseline = "bottom";
          targetCtx.fillText(String(zAxes[i + 1].pos - zAxes[i].pos), 0, 0);
          targetCtx.restore();
        }
      }
    }

    targetCtx.font = `700 ${Math.round(9.5 * uiScale)}px "JetBrains Mono", monospace`;
    targetCtx.textAlign = "center"; targetCtx.textBaseline = "middle";
    let lastBx = -1e9;
    xAxes.forEach((ax) => {
      const px = ox + (ax.pos + 0.5) * cell;
      if (px - lastBx < radius * 2.1) return;
      lastBx = px;
      const cy = oy - topOff - radius;
      targetCtx.fillStyle = th.panel;
      targetCtx.beginPath(); targetCtx.arc(px, cy, radius, 0, Math.PI * 2); targetCtx.fill();
      targetCtx.strokeStyle = th.border; targetCtx.lineWidth = 1.2 * uiScale; targetCtx.stroke();
      targetCtx.fillStyle = th.text;
      targetCtx.fillText(ax.label, px, cy + 0.5 * uiScale);
    });
    let lastBz = -1e9;
    zAxes.forEach((ax) => {
      const py = oy + (ax.pos + 0.5) * cell;
      if (py - lastBz < radius * 2.1) return;
      lastBz = py;
      const cx = ox - leftOff - radius;
      targetCtx.fillStyle = th.panel;
      targetCtx.beginPath(); targetCtx.arc(cx, py, radius, 0, Math.PI * 2); targetCtx.fill();
      targetCtx.strokeStyle = th.yellow; targetCtx.lineWidth = 1.2 * uiScale; targetCtx.stroke();
      targetCtx.fillStyle = th.yellow;
      targetCtx.fillText(ax.label, cx, py + 0.5 * uiScale);
    });
    targetCtx.restore();
  }

  function drawShaftSymbolBlueprint(targetCtx, sh, ox, oy, cell, isOnion, opacity, highlightKey) {
    const th = T();
    const sx = ox + sh.x1 * cell, sy = oy + sh.z1 * cell;
    const sw = (sh.x2 - sh.x1 + 1) * cell, shH = (sh.z2 - sh.z1 + 1) * cell;
    const dir = sh.dir || "south", type = sh.type || "stairs";

    targetCtx.save();
    targetCtx.globalAlpha = isOnion ? opacity : (highlightKey && sh.block !== highlightKey ? 0.25 : 0.95);
    targetCtx.fillStyle = th.shaftBg;
    targetCtx.fillRect(sx, sy, sw, shH);
    targetCtx.strokeStyle = th.crimson;
    targetCtx.lineWidth = isOnion ? 1.2 : Math.max(1.2, Math.min(2.2, cell * 0.08));
    if (isOnion) targetCtx.setLineDash([4, 3]);
    targetCtx.strokeRect(sx + 0.5, sy + 0.5, Math.max(1, sw - 1), Math.max(1, shH - 1));
    targetCtx.setLineDash([]);

    if (sw < 10 || shH < 10) { targetCtx.restore(); return; }
    const drawArrow = (x1, y1, x2, y2, color) => {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = Math.max(4, Math.min(9, Math.min(sw, shH) * 0.2));
      targetCtx.strokeStyle = color; targetCtx.fillStyle = color;
      targetCtx.lineWidth = Math.max(1.2, Math.min(2, cell * 0.07));
      targetCtx.beginPath(); targetCtx.moveTo(x1, y1); targetCtx.lineTo(x2, y2); targetCtx.stroke();
      targetCtx.beginPath(); targetCtx.arc(x1, y1, Math.max(2, head * 0.32), 0, Math.PI * 2); targetCtx.fill();
      targetCtx.beginPath();
      targetCtx.moveTo(x2, y2);
      targetCtx.lineTo(x2 - head * Math.cos(ang - 0.5), y2 - head * Math.sin(ang - 0.5));
      targetCtx.lineTo(x2 - head * Math.cos(ang + 0.5), y2 - head * Math.sin(ang + 0.5));
      targetCtx.closePath(); targetCtx.fill();
    };

    if (type === "elevator") {
      targetCtx.strokeStyle = th.crimson; targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      targetCtx.moveTo(sx + 2, sy + 2); targetCtx.lineTo(sx + sw - 2, sy + shH - 2);
      targetCtx.moveTo(sx + sw - 2, sy + 2); targetCtx.lineTo(sx + 2, sy + shH - 2);
      targetCtx.stroke();
      targetCtx.strokeStyle = th.yellow; targetCtx.lineWidth = Math.max(2, cell * 0.14);
      targetCtx.beginPath();
      if (dir === "north") { targetCtx.moveTo(sx + sw * 0.2, sy + 1); targetCtx.lineTo(sx + sw * 0.8, sy + 1); }
      else if (dir === "south") { targetCtx.moveTo(sx + sw * 0.2, sy + shH - 1); targetCtx.lineTo(sx + sw * 0.8, sy + shH - 1); }
      else if (dir === "west") { targetCtx.moveTo(sx + 1, sy + shH * 0.2); targetCtx.lineTo(sx + 1, sy + shH * 0.8); }
      else { targetCtx.moveTo(sx + sw - 1, sy + shH * 0.2); targetCtx.lineTo(sx + sw - 1, sy + shH * 0.8); }
      targetCtx.stroke();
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
      const pad = Math.min(sw, shH) * 0.22;
      if (dir === "west") drawArrow(sx + pad, sy + shH / 2, sx + sw - pad, sy + shH / 2, th.text);
      else if (dir === "east") drawArrow(sx + sw - pad, sy + shH / 2, sx + pad, sy + shH / 2, th.text);
      else if (dir === "north") drawArrow(sx + sw / 2, sy + pad, sx + sw / 2, sy + shH - pad, th.text);
      else drawArrow(sx + sw / 2, sy + shH - pad, sx + sw / 2, sy + pad, th.text);
    }
    targetCtx.restore();
  }

  function drawLayerCells(targetCtx, step, grid, digGrid, palette, dims, ox, oy, cell, opts) {
    const th = T();
    const {
      mode, isOnion = false, opacity = 1, highlightKey = null,
      showShaftLabels = true, showFurniture = false, viewBounds = null, uiScale = 1, cacheTag = ""
    } = opts;
    const w = dims.x, h = dims.z;

    const isSolidAt = (x, z) => {
      if (x < 0 || z < 0 || x >= w || z >= h) return false;
      const k = grid[z * w + x];
      if (!k || k === ".") return false;
      const r = palette[k]?.role;
      return r === "wall" || r === "partition" || r === "column" || r === "glass" || r === "shaft";
    };

    targetCtx.save();
    targetCtx.imageSmoothingEnabled = false;

    if (cell < 10) {
      const bmp = getLayerBitmap(grid, digGrid, palette, dims, mode, isOnion, highlightKey, cacheTag);
      targetCtx.globalAlpha = opacity;
      targetCtx.drawImage(bmp, ox, oy, w * cell, h * cell);
    } else {
      const startX = viewBounds ? Math.max(0, Math.floor((viewBounds.left - ox) / cell)) : 0;
      const endX = viewBounds ? Math.min(w - 1, Math.ceil((viewBounds.right - ox) / cell)) : w - 1;
      const startZ = viewBounds ? Math.max(0, Math.floor((viewBounds.top - oy) / cell)) : 0;
      const endZ = viewBounds ? Math.min(h - 1, Math.ceil((viewBounds.bottom - oy) / cell)) : h - 1;
      const hatch = mode === "blueprint" && !isOnion ? getWallHatchPattern(targetCtx) : null;
      const digPat = !isOnion ? getDigHatchPattern(targetCtx) : null;

      for (let z = startZ; z <= endZ; z++) {
        const row = z * w;
        for (let x = startX; x <= endX; x++) {
          const cellIdx = row + x;
          const key = grid[cellIdx];
          const digVal = digGrid ? digGrid[cellIdx] : 0;
          const px = ox + x * cell, py = oy + z * cell;

          if (!isOnion && digVal === 1 && (!key || key === ".")) {
            targetCtx.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.2 : 0.9;
            targetCtx.fillStyle = digPat || th.digFill;
            targetCtx.fillRect(px, py, cell, cell);
            targetCtx.strokeStyle = th.dig;
            targetCtx.lineWidth = highlightKey === "__DIG__" ? 2 : 1;
            targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            continue;
          }

          if (!key || key === ".") continue;
          const entry = palette[key];
          if (!entry || entry.role === "air") continue;

          if (isOnion) {
            targetCtx.globalAlpha = opacity;
            if (entry.role === "floor" || entry.role === "road" || entry.role === "park") continue;
            if (entry.role === "shaft") {
              targetCtx.fillStyle = th.shaftBg;
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.crimson;
              targetCtx.lineWidth = Math.max(1, cell * 0.06);
              targetCtx.setLineDash([Math.max(2, cell * 0.16), Math.max(2, cell * 0.12)]);
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
              targetCtx.setLineDash([]);
            } else {
              targetCtx.fillStyle = entry.role === "column" ? th.border : th.muted;
              targetCtx.globalAlpha = opacity * 0.55;
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.globalAlpha = opacity;
              targetCtx.strokeStyle = entry.role === "column" ? th.border : th.muted;
              targetCtx.lineWidth = 1;
              targetCtx.setLineDash([3, 2]);
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
              targetCtx.setLineDash([]);
            }
            continue;
          }

          const dimmed = highlightKey && key !== highlightKey;
          targetCtx.globalAlpha = dimmed ? 0.18 : opacity;

          if (mode === "blocks") {
            const tile = getTileCanvas(entry.block, entry.role, "top");
            if (tile) targetCtx.drawImage(tile, px, py, cell, cell);
            else { targetCtx.fillStyle = getBlockColorPair(entry.block, entry.role).base; targetCtx.fillRect(px, py, cell, cell); }
            if (cell >= 14) {
              targetCtx.strokeStyle = th.cellBorder;
              targetCtx.lineWidth = 1;
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            }
          } else {
            const lw = Math.max(1, Math.min(2.2, cell * 0.08));
            const isDoor = entry.role === "door" || String(entry.block || "").includes("door");

            if (entry.role === "markup" || String(entry.block || "").includes("_wool")) {
              targetCtx.fillStyle = getBlueprintFillColor(entry);
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.isLight ? "rgba(20,24,32,0.4)" : "rgba(255,255,255,0.35)";
              targetCtx.lineWidth = 1;
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            } else if (isDoor) {
              const horiz = (isSolidAt(x - 1, z) || isSolidAt(x + 1, z)) && !(isSolidAt(x, z - 1) && isSolidAt(x, z + 1));
              targetCtx.fillStyle = th.doorBg;
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.yellow;
              targetCtx.lineWidth = Math.max(1.3, cell * 0.09);
              targetCtx.beginPath();
              if (horiz) {
                targetCtx.moveTo(px + 1, py + cell * 0.5); targetCtx.lineTo(px + 1, py + cell * 1.25); targetCtx.stroke();
                targetCtx.lineWidth = Math.max(0.9, cell * 0.045);
                targetCtx.beginPath(); targetCtx.arc(px + 1, py + cell * 0.5, cell * 0.78, 0, Math.PI / 2); targetCtx.stroke();
              } else {
                targetCtx.moveTo(px + cell * 0.5, py + 1); targetCtx.lineTo(px + cell * 1.25, py + 1); targetCtx.stroke();
                targetCtx.lineWidth = Math.max(0.9, cell * 0.045);
                targetCtx.beginPath(); targetCtx.arc(px + cell * 0.5, py + 1, cell * 0.78, 0, Math.PI / 2); targetCtx.stroke();
              }
            } else if (entry.role === "wall") {
              targetCtx.fillStyle = hatch || th.wallBg;
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.border;
              targetCtx.lineWidth = lw;
              targetCtx.beginPath();
              if (!isSolidAt(x, z - 1)) { targetCtx.moveTo(px, py + lw / 2); targetCtx.lineTo(px + cell, py + lw / 2); }
              if (!isSolidAt(x, z + 1)) { targetCtx.moveTo(px, py + cell - lw / 2); targetCtx.lineTo(px + cell, py + cell - lw / 2); }
              if (!isSolidAt(x - 1, z)) { targetCtx.moveTo(px + lw / 2, py); targetCtx.lineTo(px + lw / 2, py + cell); }
              if (!isSolidAt(x + 1, z)) { targetCtx.moveTo(px + cell - lw / 2, py); targetCtx.lineTo(px + cell - lw / 2, py + cell); }
              targetCtx.stroke();
              if (entry.shape === "slab") {
                targetCtx.strokeStyle = th.yellow;
                targetCtx.lineWidth = Math.max(1, lw * 0.75);
                targetCtx.setLineDash([3, 2]);
                targetCtx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
                targetCtx.setLineDash([]);
              }
            } else if (entry.role === "column") {
              targetCtx.fillStyle = th.columnFill;
              targetCtx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
              targetCtx.strokeStyle = th.columnX;
              targetCtx.lineWidth = Math.max(1, cell * 0.11);
              targetCtx.beginPath();
              targetCtx.moveTo(px + cell * 0.2, py + cell * 0.2); targetCtx.lineTo(px + cell * 0.8, py + cell * 0.8);
              targetCtx.moveTo(px + cell * 0.8, py + cell * 0.2); targetCtx.lineTo(px + cell * 0.2, py + cell * 0.8);
              targetCtx.stroke();
            } else if (entry.role === "partition") {
              targetCtx.fillStyle = th.partitionBg;
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.muted;
              targetCtx.lineWidth = Math.max(1, lw * 0.72);
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            } else if (entry.role === "glass") {
              const horiz = isSolidAt(x - 1, z) || isSolidAt(x + 1, z);
              targetCtx.fillStyle = th.glassBg;
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.yellow;
              targetCtx.lineWidth = Math.max(1, lw * 0.75);
              targetCtx.beginPath();
              if (horiz) {
                targetCtx.moveTo(px, py + cell * 0.2); targetCtx.lineTo(px + cell, py + cell * 0.2);
                targetCtx.moveTo(px, py + cell * 0.5); targetCtx.lineTo(px + cell, py + cell * 0.5);
                targetCtx.moveTo(px, py + cell * 0.8); targetCtx.lineTo(px + cell, py + cell * 0.8);
              } else {
                targetCtx.moveTo(px + cell * 0.2, py); targetCtx.lineTo(px + cell * 0.2, py + cell);
                targetCtx.moveTo(px + cell * 0.5, py); targetCtx.lineTo(px + cell * 0.5, py + cell);
                targetCtx.moveTo(px + cell * 0.8, py); targetCtx.lineTo(px + cell * 0.8, py + cell);
              }
              targetCtx.stroke();
            } else if (entry.role === "shaft") {
              targetCtx.fillStyle = th.shaftBg;
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.crimson;
              targetCtx.lineWidth = Math.max(1, lw * 0.85);
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            } else if (entry.role === "furniture") {
              targetCtx.fillStyle = th.furnBg;
              targetCtx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
              targetCtx.strokeStyle = th.furnBorder;
              targetCtx.lineWidth = 1;
              targetCtx.setLineDash([3, 2]);
              targetCtx.strokeRect(px + 1.5, py + 1.5, cell - 3, cell - 3);
              targetCtx.setLineDash([]);
            } else {
              targetCtx.fillStyle = getBlueprintFillColor(entry);
              targetCtx.fillRect(px, py, cell, cell);
            }
          }

          if (!isOnion && highlightKey && key === highlightKey) {
            targetCtx.globalAlpha = 1;
            targetCtx.strokeStyle = th.yellow;
            targetCtx.lineWidth = Math.max(1.5, cell * 0.12);
            targetCtx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
          }
        }
      }
    }

    if ((mode === "blueprint" || isOnion) && step && Array.isArray(step.shafts)) {
      step.shafts.forEach((sh) => drawShaftSymbolBlueprint(targetCtx, sh, ox, oy, cell, isOnion, opacity, highlightKey));
    }
    if (!isOnion && mode === "blueprint" && showFurniture && step && window.NesteysCAD?.furniture2d) {
      targetCtx.globalAlpha = highlightKey ? 0.35 : 1;
      window.NesteysCAD.furniture2d.draw(targetCtx, step.furniture, ox, oy, cell, { viewBounds, uiScale, isLight: th.isLight });
    }
    if (!isOnion && showShaftLabels && step) {
      const labels = collectStepLabels(step);
      if (labels.length > 0) {
        const fs = Math.round(10 * uiScale);
        targetCtx.globalAlpha = 1;
        targetCtx.font = `700 ${fs}px "JetBrains Mono", monospace`;
        targetCtx.textAlign = "center"; targetCtx.textBaseline = "middle";
        labels.forEach((lbl) => {
          const cx = ox + lbl.x * cell, cy = oy + lbl.z * cell;
          const text = lbl.text.toUpperCase();
          const tw = targetCtx.measureText(text).width;
          const padX = 5 * uiScale, boxH = fs + 6 * uiScale;
          targetCtx.fillStyle = th.overlayBg;
          targetCtx.fillRect(cx - tw / 2 - padX, cy - boxH / 2, tw + padX * 2, boxH);
          targetCtx.strokeStyle = lbl.accent === "crimson" ? th.crimson : th.gridMajor;
          targetCtx.lineWidth = 1 * uiScale;
          targetCtx.strokeRect(cx - tw / 2 - padX, cy - boxH / 2, tw + padX * 2, boxH);
          targetCtx.fillStyle = lbl.accent === "crimson" ? th.crimson : th.text;
          targetCtx.fillText(text, cx, cy + 0.5);
        });
      }
    }
    targetCtx.restore();
  }

  function drawGrid(targetCtx, w, h, ox, oy, cell, opts) {
    const th = T();
    const totalW = w * cell, totalH = h * cell;
    targetCtx.save();
    if (opts.showMinor && cell >= 6) {
      targetCtx.strokeStyle = th.gridMinor;
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      for (let x = 0; x <= w; x++) {
        const px = Math.round(ox + x * cell) + 0.5;
        targetCtx.moveTo(px, oy); targetCtx.lineTo(px, oy + totalH);
      }
      for (let z = 0; z <= h; z++) {
        const py = Math.round(oy + z * cell) + 0.5;
        targetCtx.moveTo(ox, py); targetCtx.lineTo(ox + totalW, py);
      }
      targetCtx.stroke();
    }
    if (opts.showMajor) {
      const majorStep = cell >= 4.5 ? 5 : pickStep(cell, 26);
      targetCtx.strokeStyle = opts.overBlocks ? th.gridOverBlocks : th.gridMajor;
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      for (let x = majorStep; x < w; x += majorStep) {
        const px = Math.round(ox + x * cell) + 0.5;
        targetCtx.moveTo(px, oy); targetCtx.lineTo(px, oy + totalH);
      }
      for (let z = majorStep; z < h; z += majorStep) {
        const py = Math.round(oy + z * cell) + 0.5;
        targetCtx.moveTo(ox, py); targetCtx.lineTo(ox + totalW, py);
      }
      targetCtx.stroke();
    }
    targetCtx.strokeStyle = th.border;
    targetCtx.lineWidth = 1.5;
    targetCtx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, totalW, totalH);
    targetCtx.restore();
  }

  function drawRulers(targetCtx, w, h, ox, oy, cell, uiScale = 1, opts = {}) {
    const th = T();
    const { skipTopLeft = false, labelX = "X", labelY = "Z", yOrigin = null } = opts;
    const step = pickStep(cell, 34 * uiScale);
    targetCtx.save();
    targetCtx.font = `500 ${Math.round(10 * uiScale)}px "JetBrains Mono", monospace`;
    targetCtx.fillStyle = th.muted;

    if (!skipTopLeft) {
      targetCtx.textAlign = "center"; targetCtx.textBaseline = "bottom";
      for (let x = 0; x <= w; x += step) {
        if (x === w && w * cell - (x - step) * cell < 24 * uiScale) continue;
        targetCtx.fillText(String(x), x === w ? ox + w * cell : ox + x * cell + (step === 1 ? cell / 2 : 0), oy - 6 * uiScale);
      }
      targetCtx.textAlign = "right"; targetCtx.textBaseline = "middle";
      if (yOrigin !== null) {
        const yMin = yOrigin, yMax = yOrigin + h - 1;
        const yStep = pickStep(cell, 26 * uiScale);
        for (let wy = yMin; wy <= yMax; wy += yStep) {
          const row = yMax - wy;
          targetCtx.fillText(formatElevation(wy), ox - 7 * uiScale, oy + (row + 0.5) * cell);
        }
      } else {
        for (let z = 0; z <= h; z += step) {
          if (z === h && h * cell - (z - step) * cell < 18 * uiScale) continue;
          targetCtx.fillText(String(z), ox - 7 * uiScale, z === h ? oy + h * cell : oy + z * cell + (step === 1 ? cell / 2 : 0));
        }
      }
    }

    targetCtx.strokeStyle = th.yellow; targetCtx.fillStyle = th.yellow;
    targetCtx.lineWidth = 1 * uiScale;
    const dimY = oy + h * cell + 14 * uiScale;
    targetCtx.beginPath();
    targetCtx.moveTo(ox, dimY); targetCtx.lineTo(ox + w * cell, dimY);
    targetCtx.moveTo(ox, dimY - 4 * uiScale); targetCtx.lineTo(ox, dimY + 4 * uiScale);
    targetCtx.moveTo(ox + w * cell, dimY - 4 * uiScale); targetCtx.lineTo(ox + w * cell, dimY + 4 * uiScale);
    targetCtx.stroke();
    targetCtx.font = `700 ${Math.round(10 * uiScale)}px "JetBrains Mono", monospace`;
    targetCtx.textAlign = "center"; targetCtx.textBaseline = "top";
    targetCtx.fillText(`${labelX}: ${w} бл.`, ox + (w * cell) / 2, dimY + 4 * uiScale);

    const dimX = ox + w * cell + 14 * uiScale;
    targetCtx.beginPath();
    targetCtx.moveTo(dimX, oy); targetCtx.lineTo(dimX, oy + h * cell);
    targetCtx.moveTo(dimX - 4 * uiScale, oy); targetCtx.lineTo(dimX + 4 * uiScale, oy);
    targetCtx.moveTo(dimX - 4 * uiScale, oy + h * cell); targetCtx.lineTo(dimX + 4 * uiScale, oy + h * cell);
    targetCtx.stroke();
    targetCtx.save();
    targetCtx.translate(dimX + 11 * uiScale, oy + (h * cell) / 2);
    targetCtx.rotate(-Math.PI / 2);
    targetCtx.textAlign = "center"; targetCtx.textBaseline = "middle";
    targetCtx.fillText(`${labelY}: ${h} бл.`, 0, 0);
    targetCtx.restore();
    targetCtx.restore();
  }

  function drawOrthoView(targetCtx, proj, ox, oy, cell, opts = {}) {
    const th = T();
    const { style = "blocks", highlightKey = null, uiScale = 1 } = opts;
    const { projW, projH, depthLen, face, keys, metas, depths, digMask, minY, maxY, dir } = proj;
    const palette = state.model.palette;
    const hatch = style === "blueprint" ? getWallHatchPattern(targetCtx) : null;
    const digPat = getDigHatchPattern(targetCtx);

    targetCtx.save();
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.fillStyle = th.canvasBg;
    targetCtx.fillRect(ox, oy, projW * cell, projH * cell);

    if (state.showGrid) drawGrid(targetCtx, projW, projH, ox, oy, cell, { showMinor: true, showMajor: state.showMajorGrid, overBlocks: false });

    for (let v = 0; v < projH; v++) {
      for (let u = 0; u < projW; u++) {
        const i = v * projW + u;
        const pKey = keys[i];
        const px = ox + u * cell, py = oy + v * cell;

        if ((!pKey || pKey === ".") && digMask[i]) {
          targetCtx.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.25 : 0.85;
          targetCtx.fillStyle = digPat || th.digFill;
          targetCtx.fillRect(px, py, cell, cell);
          if (cell >= 6) {
            targetCtx.strokeStyle = th.dig; targetCtx.lineWidth = 1;
            targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
          }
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

        const dimmed = highlightKey && pKey !== highlightKey;
        targetCtx.globalAlpha = dimmed ? 0.16 : 1;

        if (isSideSlab) {
          // Тёмный проём под верхней плитой (продух) или пустота над нижней плитой
          const gapY = effHalf === "top" ? py + cell / 2 : py;
          targetCtx.fillStyle = th.ventHole;
          targetCtx.fillRect(px, gapY, cell, cell / 2);
        }

        if (highlightKey && pKey === highlightKey) {
          targetCtx.fillStyle = th.yellowFill;
          targetCtx.fillRect(px, drawY, cell, drawH);
        } else if (style === "blocks") {
          const tile = cell >= 4 ? getTileCanvas(entry.block, entry.role, face) : null;
          if (tile) {
            if (isSideSlab) {
              const sy = effHalf === "top" ? 0 : tile.height / 2;
              targetCtx.drawImage(tile, 0, sy, tile.width, tile.height / 2, px, drawY, cell, drawH);
            } else {
              targetCtx.drawImage(tile, px, py, cell, cell);
            }
          } else {
            targetCtx.fillStyle = getBlockColorPair(entry.block, entry.role).base;
            targetCtx.fillRect(px, drawY, cell, drawH);
          }
        } else {
          targetCtx.fillStyle = entry.role === "wall" && hatch ? hatch : getBlueprintFillColor(entry);
          targetCtx.fillRect(px, drawY, cell, drawH);
          if (cell >= 6 && (entry.role === "wall" || entry.role === "markup")) {
            targetCtx.strokeStyle = th.border;
            targetCtx.lineWidth = 0.8;
            targetCtx.strokeRect(px + 0.5, drawY + 0.5, cell - 1, Math.max(1, drawH - 1));
          }
        }

        const d = depths[i];
        if (d > 0 && depthLen > 1) {
          const shade = Math.min(0.45, (d / depthLen) * 0.55);
          targetCtx.fillStyle = `rgba(15, 23, 42, ${shade.toFixed(3)})`;
          targetCtx.fillRect(px, drawY, cell, drawH);
        }
        if (cell >= 14 && style === "blocks") {
          targetCtx.strokeStyle = th.cellBorder;
          targetCtx.lineWidth = 1;
          targetCtx.strokeRect(px + 0.5, drawY + 0.5, cell - 1, Math.max(1, drawH - 1));
        }
      }
    }

    targetCtx.globalAlpha = 1;
    if (state.showMajorGrid) drawGrid(targetCtx, projW, projH, ox, oy, cell, { showMinor: false, showMajor: true, overBlocks: true });
    else {
      targetCtx.strokeStyle = th.border; targetCtx.lineWidth = 1.5;
      targetCtx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, projW * cell, projH * cell);
    }

    if (dir !== "top" && minY <= 0 && maxY >= 0) {
      const groundRow = maxY - 0 + 1;
      const gy = Math.round(oy + groundRow * cell) + 0.5;
      targetCtx.strokeStyle = th.groundLine;
      targetCtx.lineWidth = 2 * uiScale;
      targetCtx.setLineDash([7 * uiScale, 4 * uiScale]);
      targetCtx.beginPath();
      targetCtx.moveTo(ox - 12 * uiScale, gy);
      targetCtx.lineTo(ox + projW * cell + 12 * uiScale, gy);
      targetCtx.stroke();
      targetCtx.setLineDash([]);
      targetCtx.fillStyle = th.groundLine;
      targetCtx.font = `700 ${Math.round(9.5 * uiScale)}px "JetBrains Mono", monospace`;
      targetCtx.textAlign = "left"; targetCtx.textBaseline = "bottom";
      targetCtx.fillText("ЗЕМЛЯ Y=0", ox + 4 * uiScale, gy - 3 * uiScale);
    }

    if (state.showRulers) {
      const labelX = (dir === "left" || dir === "right") ? "Z" : "X";
      const labelY = dir === "top" ? "Z" : "Y";
      drawRulers(targetCtx, projW, projH, ox, oy, cell, uiScale, { labelX, labelY, yOrigin: dir === "top" ? null : minY });
    }
    targetCtx.restore();
  }

  function drawBlueprintBadgeOverlay(targetCtx, rectW, step) {
    if (!step || rectW < 340) return;
    const th = T();
    targetCtx.save();
    const cx = rectW - 28, cy = 30;
    const elev = `Y:${formatElevation(step.yStart)}..${formatElevation(step.yEnd)}`;
    const sliceStr = state.sliceYAuto ? "Автоплан" : `Срез Y:${formatElevation(state.sliceY)}`;

    targetCtx.fillStyle = th.overlayBg;
    targetCtx.beginPath(); targetCtx.arc(cx, cy, 15, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.strokeStyle = th.gridMajor; targetCtx.lineWidth = 1; targetCtx.stroke();
    targetCtx.fillStyle = th.yellow;
    targetCtx.beginPath();
    targetCtx.moveTo(cx, cy - 11); targetCtx.lineTo(cx - 5, cy + 4); targetCtx.lineTo(cx, cy + 1); targetCtx.lineTo(cx + 5, cy + 4);
    targetCtx.closePath(); targetCtx.fill();
    targetCtx.font = '700 8px "JetBrains Mono", monospace';
    targetCtx.fillStyle = th.text; targetCtx.textAlign = "center"; targetCtx.textBaseline = "top";
    targetCtx.fillText("N", cx, cy + 5);

    targetCtx.font = '700 10px "JetBrains Mono", monospace';
    const text = `${elev} · ${sliceStr}`;
    const tw = targetCtx.measureText(text).width + 14;
    const px = cx - 22 - tw, py = cy - 11;
    targetCtx.fillStyle = th.overlayBg;
    targetCtx.fillRect(px, py, tw, 22);
    targetCtx.strokeStyle = th.gridMajor; targetCtx.strokeRect(px, py, tw, 22);
    targetCtx.fillStyle = th.yellow; targetCtx.textAlign = "center"; targetCtx.textBaseline = "middle";
    targetCtx.fillText(text, px + tw / 2, py + 11.5);
    targetCtx.restore();
  }

  function renderCanvas() {
    if (!els.canvas || !ctx) return;
    const th = T();
    const rect = els.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));
    if (els.canvas.width !== targetW || els.canvas.height !== targetH) {
      els.canvas.width = targetW;
      els.canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, rect.width, rect.height);

    const { x: ox, y: oy, cellPx: cell } = state.camera;
    const viewBounds = { left: 0, top: 0, right: rect.width, bottom: rect.height };

    if (state.showGrid) {
      const bgStep = cell >= 10 ? cell : pickStep(cell, 24) * cell;
      if (bgStep >= 10) {
        ctx.save();
        ctx.strokeStyle = th.bgGridLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const startX = ((ox % bgStep) + bgStep) % bgStep;
        const startY = ((oy % bgStep) + bgStep) % bgStep;
        for (let px = startX; px < rect.width; px += bgStep) { const x = Math.round(px) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, rect.height); }
        for (let py = startY; py < rect.height; py += bgStep) { const y = Math.round(py) + 0.5; ctx.moveTo(0, y); ctx.lineTo(rect.width, y); }
        ctx.stroke();
        ctx.restore();
      }
    }

    if (!state.model) return;
    const step = getActiveStep();

    if (state.viewMode === "views") {
      const proj = getOrthoProjection(state.orthoDir, state.orthoCutEnabled, state.orthoCutValue);
      if (proj) drawOrthoView(ctx, proj, ox, oy, cell, { style: state.orthoStyle, highlightKey: state.highlightKey, uiScale: 1 });
    } else {
      const dims = state.model.dimensions;
      const { grid, digGrid } = getPlanGrids(state.displayScope, state.activeStepIdx);

      ctx.fillStyle = th.canvasBg;
      ctx.fillRect(ox, oy, dims.x * cell, dims.z * cell);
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
      else {
        ctx.strokeStyle = th.border; ctx.lineWidth = 1.5;
        ctx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, dims.x * cell, dims.z * cell);
      }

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
      ctx.save();
      ctx.strokeStyle = th.yellow; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
      [[ax, ay], [bx, by]].forEach(([px, py]) => { ctx.fillStyle = th.yellow; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill(); });
      const du = Math.abs(state.rulerEnd.u - state.rulerStart.u), dv = Math.abs(state.rulerEnd.v - state.rulerStart.v);
      const label = `Δ1:${du} Δ2:${dv} · L=${Math.hypot(du, dv).toFixed(1)} (${du + 1}×${dv + 1} кл.)`;
      ctx.font = `700 11px "JetBrains Mono", monospace`;
      const tw = ctx.measureText(label).width;
      const lx = Math.max(tw / 2 + 10, Math.min(rect.width - tw / 2 - 10, (ax + bx) / 2));
      const ly = Math.max(54, (ay + by) / 2 - 16);
      ctx.fillStyle = th.overlayBg;
      ctx.fillRect(lx - tw / 2 - 6, ly - 10, tw + 12, 20);
      ctx.strokeStyle = th.yellow; ctx.lineWidth = 1;
      ctx.strokeRect(lx - tw / 2 - 6, ly - 10, tw + 12, 20);
      ctx.fillStyle = th.yellow; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, lx, ly);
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
    if (!state.model || !els.canvas) return;
    const rect = els.canvas.getBoundingClientRect();
    const { w, h } = getActiveDims2D();
    const axesExtra = state.viewMode === "blueprint" && state.showAxes ? 36 : 0;
    const viewsExtra = state.viewMode === "views" ? 46 : 0;
    const padLeft = (state.showRulers ? 48 : 20) + axesExtra;
    const padRight = state.showRulers ? 40 : 20;
    const padTop = (state.showRulers ? 48 : 28) + axesExtra + viewsExtra;
    const padBottom = (state.showRulers ? 92 : 76);
    const availW = Math.max(80, rect.width - padLeft - padRight);
    const availH = Math.max(80, rect.height - padTop - padBottom);

    let cellPx = Math.min(availW / w, availH / h);
    if (cellPx >= 4) cellPx = Math.floor(cellPx);
    cellPx = Math.max(0.2, Math.min(56, cellPx));
    state.camera.cellPx = cellPx;
    state.camera.x = Math.round(padLeft + (availW - w * cellPx) / 2);
    state.camera.y = Math.round(padTop + (availH - h * cellPx) / 2);
    updateZoomHud();
    scheduleRender();
  }

  function updateZoomHud() {
    const pct = Math.max(1, Math.round((state.camera.cellPx / 24) * 100));
    if (els.zoomPct) els.zoomPct.textContent = `${pct}%`;
  }

  function zoomAt(factor, screenX, screenY) {
    const prev = state.camera.cellPx;
    const next = Math.max(0.2, Math.min(96, prev * factor));
    if (next === prev) return;
    const worldX = (screenX - state.camera.x) / prev;
    const worldY = (screenY - state.camera.y) / prev;
    state.camera.cellPx = next;
    state.camera.x = screenX - worldX * next;
    state.camera.y = screenY - worldY * next;
    updateZoomHud();
    scheduleRender();
  }

  function screenToCell(clientX, clientY) {
    if (!state.model) return null;
    const rect = els.canvas.getBoundingClientRect();
    const u = Math.floor((clientX - rect.left - state.camera.x) / state.camera.cellPx);
    const v = Math.floor((clientY - rect.top - state.camera.y) / state.camera.cellPx);
    const { w, h } = getActiveDims2D();
    if (u < 0 || v < 0 || u >= w || v >= h) return null;
    return { u, v };
  }

  // ------------------------------------------------------------------------
  // Смета (поставить + выкопать)
  // ------------------------------------------------------------------------
  function computeBom(scope) {
    const m = state.model;
    if (!m) return { items: [], total: 0, digTotal: 0 };
    const step = getActiveStep();
    let countsMap = new Map(), digTotal = 0;

    if (scope === "step" && step) { countsMap = step.placedCounts || new Map(); digTotal = step.digCount || 0; }
    else if (scope === "cumulative" && step) { countsMap = step.cumulativeCounts || new Map(); digTotal = step.cumulativeDigCount || 0; }
    else { countsMap = m.totalCounts || new Map(); digTotal = m.totalDigCount || 0; }

    let total = 0;
    const items = [];
    countsMap.forEach((qty, key) => {
      const entry = m.palette[key];
      if (!entry || entry.role === "air" || qty <= 0) return;
      total += qty;
      items.push({ key, block: entry.block, role: entry.role, name: blockReadableName(entry.block, entry), qty });
    });
    items.sort((a, b) => b.qty - a.qty);
    return { items, total, digTotal };
  }

  // ------------------------------------------------------------------------
  // Синхронизация интерфейса
  // ------------------------------------------------------------------------
  function syncSliceControls() {
    const m = state.model;
    if (!m || !els.sliceYRange) return;
    els.sliceYRange.min = String(m.minY);
    els.sliceYRange.max = String(m.maxY);
    if (state.sliceY < m.minY || state.sliceY > m.maxY) state.sliceY = m.minY;
    els.sliceYRange.value = String(state.sliceY);
    els.sliceYRange.disabled = state.sliceYAuto || m.minY === m.maxY;
    if (els.sliceYAutoToggle) els.sliceYAutoToggle.checked = state.sliceYAuto;
    if (els.sliceYVal) els.sliceYVal.textContent = state.sliceYAuto ? "Автоплан" : `Y:${formatElevation(state.sliceY)}`;
  }

  function syncOrthoCutControls() {
    if (!state.model || !els.orthoCutRange) return;
    const mn = getOrthoMinCut(state.orthoDir), mx = getOrthoMaxCut(state.orthoDir);
    els.orthoCutRange.min = String(mn);
    els.orthoCutRange.max = String(mx);
    if (state.orthoCutValue < mn || state.orthoCutValue > mx) state.orthoCutValue = Math.round((mn + mx) / 2);
    els.orthoCutRange.value = String(state.orthoCutValue);
    els.orthoCutRange.disabled = !state.orthoCutEnabled || mn === mx;
    if (els.orthoCutToggle) els.orthoCutToggle.checked = state.orthoCutEnabled;
    if (els.orthoCutVal) els.orthoCutVal.textContent = state.orthoCutEnabled ? String(state.orthoCutValue) : "—";
  }

  function updateTexPackUi() {
    const te = texEngine();
    if (!te || !els.texPackStatus) return;
    const st = te.getStatus();
    if (st.mode === "custom") {
      els.texPackStatus.textContent = `Пак: ${st.packName} (${st.customCount} PNG)`;
      if (els.resetTexPackBtn) els.resetTexPackBtn.hidden = false;
    } else {
      els.texPackStatus.textContent = "Источник: Ваниль (онлайн)";
      if (els.resetTexPackBtn) els.resetTexPackBtn.hidden = true;
    }
  }

  function renderTopBar() {
    if (!state.model) {
      els.projectTitle.textContent = "Нет проекта";
      els.projectDims.textContent = "—";
      return;
    }
    els.projectTitle.textContent = state.model.title;
    els.projectDims.textContent = `${state.model.dimensions.x}×${state.model.dimensions.z} · Y:${formatElevation(state.model.minY)}..${formatElevation(state.model.maxY)}`;
    document.title = `${state.model.title} — Nesteys Build CAD`;
    const backLink = document.getElementById("topbarBack");
    if (backLink) {
      const onlyChertoga = state.model.sections.length === 1 && state.model.sections[0] === "chertoga";
      backLink.href = onlyChertoga ? "chertoga.html" : "blueprints.html";
      backLink.textContent = onlyChertoga ? "← Чертога" : "← Чертежи";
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

    const doneCount = m.steps.filter((s) => isStepDone(s.id)).length;
    const totalCount = m.steps.length;
    const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
    if (els.progressSummary) els.progressSummary.textContent = `${doneCount} / ${totalCount} (${pct}%)`;
    if (els.progressBarFill) els.progressBarFill.style.width = `${pct}%`;

    els.layerStack.innerHTML = m.steps.map((step, idx) => {
      const active = idx === state.activeStepIdx;
      const done = isStepDone(step.id);
      const yr = step.yStart === step.yEnd ? `Y:${formatElevation(step.yStart)}` : `Y:${formatElevation(step.yStart)}..${formatElevation(step.yEnd)}`;
      return `
        <div class="step-item ${active ? "is-active" : ""} ${done ? "is-done" : ""}">
          <label class="step-check-wrap" title="Отметить шаг выполненным">
            <input type="checkbox" data-step-check="${escapeHtml(step.id)}" ${done ? "checked" : ""} />
          </label>
          <button type="button" class="layer-btn" data-step-idx="${idx}">
            <span class="layer-btn__top">
              <span class="layer-btn__num">ШАГ ${idx + 1}</span>
              <span class="layer-btn__meta">${yr}${step.images.length ? ` · ${step.images.length}📷` : ""}</span>
            </span>
            <span class="layer-btn__name">${escapeHtml(step.title)}</span>
          </button>
        </div>
      `;
    }).join("");

    const prevVal = state.onionRef;
    els.onionRefSelect.innerHTML = [
      `<option value="auto">Предыдущий шаг (авто)</option>`,
      ...m.steps.map((s, i) => `<option value="${i}">${i + 1}. ${escapeHtml(s.title)}</option>`)
    ].join("");
    if ([...els.onionRefSelect.options].some((o) => o.value === prevVal)) els.onionRefSelect.value = prevVal;
    else { state.onionRef = "auto"; els.onionRefSelect.value = "auto"; }

    const active = getActiveStep();
    if (els.hudLayer && active) {
      els.hudLayer.textContent = `Шаг ${active.idx + 1}/${m.steps.length}`;
      els.hudLayer.title = `Шаг ${active.idx + 1}: ${active.title}`;
    }
  }

  function renderStepGuideCard() {
    const card = els.stepGuideCard;
    const m = state.model;
    const step = getActiveStep();
    if (!card || !m || !step) {
      if (card) card.hidden = true;
      return;
    }
    card.hidden = false;

    const done = isStepDone(step.id);
    const badge = els.stepCatBadge;
    badge.className = "step-cat-badge";
    if (done) {
      badge.classList.add("step-cat-badge--done");
      badge.textContent = `Шаг ${step.idx + 1} · Готово`;
    } else if (step.category === "markup") {
      badge.classList.add("step-cat-badge--markup");
      badge.textContent = `Шаг ${step.idx + 1} · ${STEP_CAT_LABELS.markup}`;
    } else if (step.category === "excavate" || step.category === "dig") {
      badge.classList.add("step-cat-badge--excavate");
      badge.textContent = `Шаг ${step.idx + 1} · ${STEP_CAT_LABELS.excavate}`;
    } else {
      badge.textContent = `Шаг ${step.idx + 1} из ${m.steps.length}`;
    }

    els.stepGuideTitle.textContent = step.title;
    els.stepGuideY.textContent = step.yStart === step.yEnd
      ? `Высота Y: ${formatElevation(step.yStart)}`
      : `Высота Y: ${formatElevation(step.yStart)} .. ${formatElevation(step.yEnd)}`;

    els.prevStepBtn.disabled = state.activeStepIdx <= 0;
    els.nextStepBtn.disabled = state.activeStepIdx >= m.steps.length - 1;
    els.toggleStepDoneBtn.textContent = done ? "↺" : "✓";
    els.toggleStepDoneBtn.classList.toggle("is-active", done);

    els.stepGuideDesc.textContent = step.description || "Описание для этого шага не заполнено.";
    if (step.checklist && step.checklist.length > 0) {
      els.stepChecklist.hidden = false;
      els.stepChecklist.innerHTML = step.checklist.map((item) => {
        const checked = isChecklistDone(step.id, item.id);
        return `
          <label class="step-cl-item ${checked ? "is-checked" : ""}">
            <input type="checkbox" data-cl-step="${escapeHtml(step.id)}" data-cl-item="${escapeHtml(item.id)}" ${checked ? "checked" : ""} />
            <span>${escapeHtml(item.text)}</span>
          </label>
        `;
      }).join("");
    } else {
      els.stepChecklist.hidden = true;
      els.stepChecklist.innerHTML = "";
    }

    const hasImages = Array.isArray(step.images) && step.images.length > 0;
    els.stepImagesStrip.hidden = !hasImages;
    if (hasImages) {
      els.stepImagesStrip.innerHTML = step.images.map((img, i) => {
        const src = safeUrl(img.src, true);
        const link = safeUrl(img.source);
        const cap = img.caption || `Фото ${i + 1}`;
        return `
          <button type="button" class="step-img-card" data-lb-img="${escapeHtml(src)}" data-lb-title="${escapeHtml(cap)}" data-lb-src="${escapeHtml(link)}">
            <img src="${escapeHtml(src)}" alt="${escapeHtml(cap)}" loading="lazy" />
            <span>${escapeHtml(cap)}</span>
          </button>
        `;
      }).join("");
    } else {
      els.stepImagesStrip.innerHTML = "";
    }

    document.querySelectorAll("[data-display-scope]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.displayScope === state.displayScope);
    });

    const parts = [];
    if (step.digCount > 0) parts.push(`Выкопать: ${step.digCount} бл.`);
    const placedSum = [...(step.placedCounts || new Map()).values()].reduce((a, b) => a + b, 0);
    if (placedSum > 0) parts.push(`Поставить: ${placedSum} бл.`);
    els.stepMetaHint.textContent = parts.join(" · ");
  }

  function renderBomPanel() {
    const { items, total, digTotal } = computeBom(state.bomScope);
    els.bomTotal.textContent = `${total} шт.`;
    els.bomStacks.textContent = formatStacks(total);
    if (els.bomDigSummaryRow) {
      els.bomDigSummaryRow.hidden = digTotal <= 0;
      if (els.bomDigTotalSummary) els.bomDigTotalSummary.textContent = `${digTotal} шт.`;
    }
    els.clearHighlightBtn.hidden = !state.highlightKey;

    if (els.bomDigSection) {
      els.bomDigSection.hidden = digTotal <= 0;
      if (digTotal > 0) {
        els.bomDigQty.textContent = String(digTotal);
        els.bomDigStacks.textContent = formatStacks(digTotal);
        els.bomDigRow.classList.toggle("is-selected", state.highlightKey === "__DIG__");
      }
    }

    if (items.length === 0) {
      els.bomList.innerHTML = `<p class="panel-hint">${digTotal > 0 ? "В этом объёме только выемка грунта." : "Нет блоков для установки."}</p>`;
      return;
    }

    els.bomList.innerHTML = items.map((item) => {
      const swStyle = getBlockSwatchStyle(item.block, item.role, true);
      return `
        <button type="button" class="bom-row ${state.highlightKey === item.key ? "is-selected" : ""}" data-bom-key="${escapeHtml(item.key)}">
          <span class="bom-swatch" style="${escapeHtml(swStyle)}"></span>
          <span class="bom-info">
            <span class="bom-name">${escapeHtml(item.name)}</span>
            <span class="bom-id">${escapeHtml(item.block)}</span>
          </span>
          <span class="bom-qty">${item.qty}<span class="bom-stacks">${escapeHtml(formatStacks(item.qty))}</span></span>
        </button>
      `;
    }).join("");
  }

  function renderDesignPanel() {
    if (!els.designGroupsList) return;
    const m = state.model;
    const groups = m && Array.isArray(m.materials) ? m.materials : [];
    if (groups.length === 0) {
      els.designGroupsList.innerHTML = `<p class="panel-hint">Для этого проекта пока не заданы сменные варианты блоков. Их можно добавить в секцию <code>materials</code> в JSON.</p>`;
      if (els.resetDesignBtn) els.resetDesignBtn.hidden = true;
      return;
    }

    let hasCustom = false;
    els.designGroupsList.innerHTML = groups.map((grp) => {
      const curId = state.materialChoices[grp.id] || grp.default;
      if (curId !== grp.default) hasCustom = true;
      const curOpt = grp.options.find((o) => o.id === curId) || grp.options[0];
      return `
        <div class="design-group">
          <div class="design-group__head">
            <span class="design-group__title">${escapeHtml(grp.label)}</span>
            <span class="design-group__active">${escapeHtml(curOpt.label)}</span>
          </div>
          <div class="design-options">
            ${grp.options.map((opt) => {
              const selected = opt.id === curId;
              const swStyle = getBlockSwatchStyle(opt.preview, "wall", true);
              return `
                <button type="button" class="design-opt ${selected ? "is-selected" : ""}" data-mat-group="${escapeHtml(grp.id)}" data-mat-opt="${escapeHtml(opt.id)}">
                  <span class="design-opt__swatch" style="${escapeHtml(swStyle)}"></span>
                  <span class="design-opt__label">${escapeHtml(opt.label)}</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }).join("");

    if (els.resetDesignBtn) els.resetDesignBtn.hidden = !hasCustom;
  }

  function renderInfoPanel() {
    const m = state.model;
    if (!m) {
      els.infoPane.innerHTML = `<p class="panel-hint">Откройте JSON-файл, чтобы увидеть параметры проекта.</p>`;
      return;
    }
    const videoUrl = safeUrl(m.media?.videoUrl);
    const refs = Array.isArray(m.media?.references) ? m.media.references : [];
    const tagsHtml = m.tags.length ? `<div class="info-tags">${m.tags.map((t) => `<span>#${escapeHtml(t)}</span>`).join("")}</div>` : "";
    const videoBtn = videoUrl ? `<a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--small btn--crimson" style="width:100%;">Смотреть на YouTube</a>` : "";
    const refsHtml = refs.length
      ? `<div class="info-refs">${refs.map((r, i) => {
          const imgUrl = safeUrl(r.image || r.src, true);
          const srcUrl = safeUrl(r.sourceUrl || r.source);
          const title = r.title || r.caption || `Референс ${i + 1}`;
          return `
            <div class="info-ref-card">
              ${imgUrl ? `<button type="button" class="info-ref-btn" data-lb-img="${escapeHtml(imgUrl)}" data-lb-title="${escapeHtml(title)}" data-lb-src="${escapeHtml(srcUrl)}"><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(title)}" loading="lazy" /></button>` : ""}
              <div class="info-ref-meta"><span>${escapeHtml(title)}</span>${srcUrl ? `<a href="${escapeHtml(srcUrl)}" target="_blank" rel="noopener noreferrer">Источник ↗</a>` : ""}</div>
            </div>`;
        }).join("")}</div>`
      : `<p class="panel-hint">Общие референсы не добавлены. Фото этапов можно задавать внутри каждого шага (<code>images</code>).</p>`;

    els.infoPane.innerHTML = `
      <h4 class="info-title">${escapeHtml(m.title)}</h4>
      ${m.description ? `<p class="info-desc">${escapeHtml(m.description)}</p>` : ""}
      <div class="info-specs">
        <div class="info-spec"><span>Габариты</span><strong>${m.dimensions.x}×${m.dimensions.z} бл.</strong></div>
        <div class="info-spec"><span>Высота (Y)</span><strong>${formatElevation(m.minY)}..${formatElevation(m.maxY)}</strong></div>
        <div class="info-spec"><span>Шагов</span><strong>${m.steps.length}</strong></div>
        <div class="info-spec"><span>Схема</span><strong>v${escapeHtml(m.schemaVersion)}</strong></div>
      </div>
      ${tagsHtml}${videoBtn}
      <button type="button" class="tb-btn" id="downloadCurrentJsonBtn" style="width:100%;">Скачать текущий JSON</button>
      <button type="button" class="danger-btn" id="resetProgressBtn">Сбросить прогресс гайда</button>
      <div class="panel-label" style="margin-top:4px;">// Общие референсы</div>
      ${refsHtml}
    `;
    document.getElementById("downloadCurrentJsonBtn")?.addEventListener("click", downloadCurrentJson);
    document.getElementById("resetProgressBtn")?.addEventListener("click", resetProgress);
  }

  function downloadCurrentJson() {
    if (!state.model) return;
    const blob = new Blob([JSON.stringify(state.model.rawJson || {}, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${state.model.id || "guide"}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  function selectStep(idx) {
    if (!state.model) return;
    state.activeStepIdx = Math.max(0, Math.min(state.model.steps.length - 1, idx));
    state.highlightKey = null;
    cachedBufKey = ""; cachedTopKey = ""; cachedOrthoKey = "";
    syncSliceControls();
    renderLayersPanel();
    renderStepGuideCard();
    renderBomPanel();
    scheduleRender();
  }

  function applyViewMode(mode) {
    state.viewMode = mode;
    document.querySelectorAll("[data-view-mode]").forEach((b) => b.classList.toggle("is-active", b.dataset.viewMode === mode));
    const isViews = mode === "views";
    if (els.viewsBar) els.viewsBar.hidden = !isViews;
    if (isViews) syncOrthoCutControls();
    state.rulerStart = null; state.rulerEnd = null; state.rulerLocked = false;
    renderBomPanel();
    fitToScreen();
  }

  function preloadAllModelTextures(model) {
    const te = texEngine();
    if (!te || !te.preloadPalette) return;
    const combined = { ...model.palette };
    let idx = 0;
    (model.materials || []).forEach((grp) => {
      grp.options.forEach((opt) => {
        if (opt.preview) combined[`__m${idx++}`] = { block: opt.preview, role: "wall" };
        Object.values(opt.palette || {}).forEach((patch) => {
          if (patch && patch.block) combined[`__m${idx++}`] = { block: patch.block, role: patch.role || "wall" };
        });
      });
    });
    te.preloadPalette(combined);
  }

  function applyModel(model, warnings = []) {
    clearRenderCaches();
    cachedBuf = null; cachedBufKey = "";
    state.model = model;
    state.activeStepIdx = 0;
    state.progress = loadProgress(model.id);
    state.materialChoices = loadDesignChoices(model);
    if (model.applyMaterialChoices) model.applyMaterialChoices(state.materialChoices);

    state.sliceYAuto = true;
    state.sliceY = model.minY;
    state.orthoCutEnabled = false;
    state.orthoCutValue = 0;
    state.highlightKey = null;
    state.rulerStart = null; state.rulerEnd = null; state.rulerLocked = false;
    state.onionRef = "auto";
    if (els.stageEmpty) els.stageEmpty.hidden = true;

    preloadAllModelTextures(model);
    syncSliceControls();
    syncOrthoCutControls();
    renderTopBar();
    renderLayersPanel();
    renderStepGuideCard();
    renderBomPanel();
    renderDesignPanel();
    renderInfoPanel();
    fitToScreen();
    if (warnings.length > 0) showToast(`Загружено с предупреждениями (${warnings.length}): ${warnings[0]}`, false, 6000);
  }

  // ------------------------------------------------------------------------
  // Экспорт PNG
  // ------------------------------------------------------------------------
  function drawSkewedBadge(c, x, y, scale) {
    const th = T();
    c.save();
    c.translate(x, y);
    c.rotate((-3.5 * Math.PI) / 180);
    c.transform(1, 0, Math.tan((-12 * Math.PI) / 180), 1, 0, 0);
    c.font = `900 ${Math.round(20 * scale)}px "Montserrat", system-ui, sans-serif`;
    const text = "NESTEYS BUILD";
    const padX = 18 * scale;
    const boxW = c.measureText(text).width + padX * 2;
    const boxH = 38 * scale;
    c.fillStyle = th.panel; c.fillRect(0, 0, boxW, boxH);
    c.strokeStyle = th.border; c.lineWidth = Math.max(1.5, 2 * scale); c.strokeRect(0, 0, boxW, boxH);
    c.fillStyle = th.yellowFill; c.fillRect(0, 0, 6 * scale, boxH);
    c.save();
    c.transform(1, 0, Math.tan((12 * Math.PI) / 180), 1, 0, 0);
    c.strokeStyle = th.border; c.lineWidth = Math.max(1.1, 1.4 * scale);
    c.textBaseline = "middle"; c.textAlign = "left";
    c.strokeText(text, padX + 4 * scale, boxH / 2 + 1 * scale);
    c.restore();
    c.restore();
    return boxH;
  }

  function renderExportCanvas(targetCanvas, isPreview = false) {
    if (!state.model) return;
    const th = T();
    const opts = state.exportOpts;
    const m = state.model;
    const step = getActiveStep();
    const isViews = state.viewMode === "views";
    const proj = isViews ? getOrthoProjection(state.orthoDir, state.orthoCutEnabled, state.orthoCutValue) : null;
    const drawDimsW = isViews && proj ? proj.projW : m.dimensions.x;
    const drawDimsH = isViews && proj ? proj.projH : m.dimensions.z;
    const { items, digTotal } = computeBom(state.bomScope);

    let outW, outH;
    const topBand = opts.showFrame || opts.showBadge ? 96 : 24;
    const legendBand = opts.showLegend ? 96 : 24;
    const pad = 54;
    if (opts.preset === "1920x1080") { outW = 1920; outH = 1080; }
    else if (opts.preset === "3840x2160") { outW = 3840; outH = 2160; }
    else {
      const maxDim = Math.max(drawDimsW, drawDimsH);
      const baseCell = maxDim > 200 ? (opts.preset === "auto-4x" ? 8 : 5) : (opts.preset === "auto-4x" ? 48 : 30);
      outW = Math.min(4096, Math.max(960, Math.round(drawDimsW * baseCell + pad * 2 + 110)));
      outH = Math.min(4096, Math.max(600, Math.round(drawDimsH * baseCell + topBand + legendBand + pad * 2 + 70)));
    }

    const scale = isPreview ? Math.min(1, 860 / outW) : 1;
    targetCanvas.width = Math.round(outW * scale);
    targetCanvas.height = Math.round(outH * scale);
    const g = targetCanvas.getContext("2d");
    g.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    g.save();
    g.scale(scale, scale);

    const uiScale = outW >= 3000 ? 1.7 : outW >= 1800 ? 1.15 : 1;
    if (!opts.transparent) {
      g.fillStyle = th.bg; g.fillRect(0, 0, outW, outH);
      const bgStep = 24 * uiScale;
      g.strokeStyle = th.bgGridLine; g.lineWidth = 1;
      g.beginPath();
      for (let x = 0; x < outW; x += bgStep) { g.moveTo(x, 0); g.lineTo(x, outH); }
      for (let y = 0; y < outH; y += bgStep) { g.moveTo(0, y); g.lineTo(outW, y); }
      g.stroke();
    }

    const margin = 20 * uiScale;
    if (opts.showFrame) {
      const fx = margin, fy = margin, fw = outW - margin * 2, fh = outH - margin * 2, corner = 18 * uiScale;
      g.strokeStyle = th.gridMajor; g.lineWidth = 2 * uiScale; g.strokeRect(fx, fy, fw, fh);
      g.strokeStyle = th.border; g.lineWidth = 3 * uiScale;
      g.beginPath();
      g.moveTo(fx, fy + corner); g.lineTo(fx, fy); g.lineTo(fx + corner, fy);
      g.moveTo(fx + fw - corner, fy); g.lineTo(fx + fw, fy); g.lineTo(fx + fw, fy + corner);
      g.moveTo(fx, fy + fh - corner); g.lineTo(fx, fy + fh); g.lineTo(fx + corner, fy + fh);
      g.moveTo(fx + fw - corner, fy + fh); g.lineTo(fx + fw, fy + fh); g.lineTo(fx + fw, fy + fh - corner);
      g.stroke();
    }

    if (opts.showBadge) drawSkewedBadge(g, margin + 22 * uiScale, margin + 28 * uiScale, 0.9 * uiScale);
    if (opts.showFrame) {
      const DIR_NAMES = { top: "ВИД СВЕРХУ", front: "ВИД СПЕРЕДИ", back: "ВИД СЗАДИ", left: "ВИД СЛЕВА", right: "ВИД СПРАВА" };
      const sub = isViews
        ? `${DIR_NAMES[state.orthoDir]} · ${m.dimensions.x}×${m.dimensions.z} БЛ.`
        : `ШАГ ${step.idx + 1}: ${step.title.toUpperCase().slice(0, 34)} · Y:${formatElevation(step.yStart)}..${formatElevation(step.yEnd)}`;
      g.save();
      g.textAlign = "right"; g.textBaseline = "top";
      g.fillStyle = th.text;
      g.font = `900 ${Math.round(22 * uiScale)}px "Montserrat", system-ui, sans-serif`;
      g.fillText(m.title.toUpperCase(), outW - margin - 22 * uiScale, margin + 18 * uiScale);
      g.fillStyle = th.yellow;
      g.font = `700 ${Math.round(13 * uiScale)}px "JetBrains Mono", monospace`;
      g.fillText(sub, outW - margin - 22 * uiScale, margin + 48 * uiScale);
      g.restore();
    }

    const showAxesExport = !isViews && state.viewMode === "blueprint" && state.showAxes && m.axes;
    const axesPad = showAxesExport ? 44 * uiScale : 0;
    const topSpace = margin + (opts.showFrame || opts.showBadge ? 92 * uiScale : 24 * uiScale) + axesPad;
    const botSpace = margin + (opts.showLegend ? 102 * uiScale : 30 * uiScale);
    const sideSpace = margin + 52 * uiScale + axesPad;
    let cell = Math.min(Math.max(100, outW - sideSpace * 2) / drawDimsW, Math.max(100, outH - topSpace - botSpace) / drawDimsH);
    if (cell >= 4) cell = Math.floor(cell);
    const drawW = drawDimsW * cell, drawH = drawDimsH * cell;
    const ox = Math.round((outW - drawW) / 2);
    const oy = Math.round(topSpace + (Math.max(100, outH - topSpace - botSpace) - drawH) / 2);

    if (isViews && proj) {
      drawOrthoView(g, proj, ox, oy, cell, { style: state.orthoStyle, uiScale });
    } else {
      const { grid, digGrid } = getPlanGrids(state.displayScope, state.activeStepIdx);
      if (!opts.transparent) { g.fillStyle = th.canvasBg; g.fillRect(ox, oy, drawW, drawH); }
      drawGrid(g, m.dimensions.x, m.dimensions.z, ox, oy, cell, { showMinor: true, showMajor: true, overBlocks: false });
      if (opts.showOnion && state.displayScope === "step") {
        const onion = getOnionStep();
        if (onion) {
          const og = getPlanGrids("step", onion.idx);
          drawLayerCells(g, onion, og.grid, null, m.palette, m.dimensions, ox, oy, cell, {
            mode: "blueprint", isOnion: true, opacity: state.onionOpacity, showShaftLabels: false, showFurniture: false, uiScale, cacheTag: `exp-o-${onion.idx}`
          });
        }
      }
      drawLayerCells(g, step, grid, digGrid, m.palette, m.dimensions, ox, oy, cell, {
        mode: state.viewMode, isOnion: false, opacity: 1, showShaftLabels: true, showFurniture: state.showFurniture, uiScale, cacheTag: `exp-${state.activeStepIdx}`
      });
      drawGrid(g, m.dimensions.x, m.dimensions.z, ox, oy, cell, { showMinor: false, showMajor: true, overBlocks: true });
      if (showAxesExport) drawBuildingAxes(g, m.axes, m.dimensions, ox, oy, cell, uiScale);
      if (opts.showFrame) drawRulers(g, m.dimensions.x, m.dimensions.z, ox, oy, cell, uiScale, { skipTopLeft: showAxesExport });
    }

    if (opts.showLegend && (items.length > 0 || digTotal > 0)) {
      const legX = margin + 22 * uiScale, legY = outH - margin - 78 * uiScale;
      const legW = outW - (margin + 22 * uiScale) * 2, legH = 58 * uiScale;
      g.fillStyle = opts.transparent ? th.overlayBg : th.panel;
      g.fillRect(legX, legY, legW, legH);
      g.strokeStyle = th.gridMajor; g.lineWidth = 1.5 * uiScale; g.strokeRect(legX, legY, legW, legH);
      let cursorX = legX + 16 * uiScale;
      const cy = legY + legH / 2, swSize = 16 * uiScale;
      g.font = `700 ${Math.round(12 * uiScale)}px "JetBrains Mono", monospace`;
      g.textBaseline = "middle"; g.textAlign = "left";

      if (digTotal > 0) {
        const txt = `Выемка (${digTotal})`;
        const tw = g.measureText(txt).width;
        g.fillStyle = th.dig; g.fillRect(cursorX, cy - swSize / 2, swSize, swSize);
        g.strokeStyle = th.border; g.lineWidth = 1; g.strokeRect(cursorX, cy - swSize / 2, swSize, swSize);
        g.fillStyle = th.text; g.fillText(txt, cursorX + swSize + 8 * uiScale, cy + 1);
        cursorX += swSize + tw + 26 * uiScale;
      }
      for (const item of items.slice(0, 7)) {
        const text = `${item.name} (${item.qty})`;
        const tw = g.measureText(text).width;
        if (cursorX + swSize + 8 * uiScale + tw + 20 * uiScale > legX + legW) break;
        const tile = getTileCanvas(item.block, item.role, "top");
        if (tile) { g.imageSmoothingEnabled = false; g.drawImage(tile, cursorX, cy - swSize / 2, swSize, swSize); }
        else { g.fillStyle = getSwatchColor(item.key); g.fillRect(cursorX, cy - swSize / 2, swSize, swSize); }
        g.strokeStyle = th.border; g.lineWidth = 1; g.strokeRect(cursorX, cy - swSize / 2, swSize, swSize);
        g.fillStyle = th.text; g.fillText(text, cursorX + swSize + 8 * uiScale, cy + 1);
        cursorX += swSize + tw + 26 * uiScale;
      }
    }
    g.restore();
  }

  function openExportModal() {
    if (!state.model) return;
    els.exportModal.hidden = false;
    document.body.classList.add("modal-open");
    renderExportCanvas(els.exportPreviewCanvas, true);
  }

  function closeExportModal() {
    els.exportModal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  async function doExportDownload() {
    if (!state.model) return;
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const off = document.createElement("canvas");
    renderExportCanvas(off, false);
    off.toBlob((blob) => {
      if (!blob) { showToast("Не удалось сформировать PNG.", true); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const suffix = state.viewMode === "views" ? `view-${state.orthoDir}` : getActiveStep().id;
      a.href = url; a.download = `nesteys-${state.model.id}-${suffix}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      showToast("PNG сохранён!");
    }, "image/png");
  }

  // ------------------------------------------------------------------------
  // Загрузка проектов и ресурспаков
  // ------------------------------------------------------------------------
  async function handleZipPackFile(file) {
    const te = texEngine();
    if (!te || !te.loadResourcePackZip) {
      showToast("Движок текстур (js/textures.js) не подключён.", true, 5000);
      return;
    }
    showToast(`Распаковка пака «${file.name}»…`, false, 0);
    try {
      const res = await te.loadResourcePackZip(file);
      swatchDataUrlCache.clear();
      updateTexPackUi();
      showToast(`Подключён ресурспак «${res.packName}» (${res.count} текстур)!`, false, 5000);
    } catch (err) {
      showToast(err.message || "Не удалось прочитать ZIP ресурспак.", true, 6000);
    }
  }

  async function handleFile(file) {
    if (!file) return;
    if (String(file.name || "").toLowerCase().endsWith(".zip")) { await handleZipPackFile(file); return; }
    const importer = window.NesteysCAD.importers.findByFilename(file.name);
    if (!importer) { showToast(`Формат «${file.name}» не поддерживается. Нужен .json или .zip.`, true, 6000); return; }
    try {
      const { model, warnings } = await importer.parseFile(file);
      applyModel(model, warnings);
      showToast(`Открыт гайд: ${model.title}`);
    } catch (err) {
      showToast(err.message || "Ошибка чтения файла.", true, 6000);
    }
  }

  function loadSampleGuide() {
    const importer = window.NesteysCAD.importers.findByFilename("file.json");
    const sample = window.NesteysCAD.SAMPLE_GUIDE;
    if (!importer || !sample) return;
    const { model, warnings } = importer.parseObject(sample);
    applyModel(model, warnings);
    showToast("Открыт пример формата v3.1 (разметка + подвал + выбор дизайна).");
  }

  async function loadInitialBlueprint() {
    const requestedId = new URLSearchParams(window.location.search).get("id");
    const jsonImporter = window.NesteysCAD.importers.findByFilename("file.json");
    try {
      const res = await fetchNoCache("data/index.json");
      if (!res.ok) throw new Error(`index HTTP ${res.status}`);
      const indexData = await res.json();
      const list = Array.isArray(indexData.blueprints) ? indexData.blueprints : [];
      const entry = requestedId ? list.find((bp) => bp.id === requestedId) : list[0];
      if (entry && entry.file) {
        const bpUrl = safeUrl(entry.file, true);
        const bpRes = await fetchNoCache(bpUrl);
        if (!bpRes.ok) throw new Error(`blueprint HTTP ${bpRes.status}`);
        const raw = await bpRes.json();
        const { model, warnings } = await jsonImporter.parseObjectAsync(raw, bpUrl);
        if (!model.media.videoUrl && entry.videoUrl) model.media.videoUrl = entry.videoUrl;
        applyModel(model, warnings);
        return;
      }
      if (els.stageEmpty) els.stageEmpty.hidden = false;
      renderTopBar(); renderLayersPanel(); renderStepGuideCard(); renderBomPanel(); renderDesignPanel(); renderInfoPanel();
      if (requestedId) showToast(`Гайд «${requestedId}» не найден в каталоге.`, true, 5000);
    } catch (_) {
      if (els.stageEmpty) els.stageEmpty.hidden = false;
      renderTopBar(); renderLayersPanel(); renderStepGuideCard(); renderBomPanel(); renderDesignPanel(); renderInfoPanel();
    }
  }

  function openLightbox(src, caption, sourceUrl) {
    if (!src) return;
    document.getElementById("refLightboxImg").src = src;
    document.getElementById("refLightboxCaption").textContent = caption || "Фото";
    const srcEl = document.getElementById("refLightboxSource");
    if (sourceUrl) { srcEl.href = sourceUrl; srcEl.hidden = false; }
    else srcEl.hidden = true;
    els.refLightbox.hidden = false;
  }

  function setMobileDrawer(side, open) {
    const panel = side === "left" ? els.leftPanel : els.rightPanel;
    const other = side === "left" ? els.rightPanel : els.leftPanel;
    if (!panel || !other) return;
    other.classList.remove("is-open");
    panel.classList.toggle("is-open", open);
    els.drawerBackdrop.classList.toggle("is-open", open);
  }

  function closeAllDrawers() {
    els.leftPanel.classList.remove("is-open");
    els.rightPanel.classList.remove("is-open");
    els.drawerBackdrop.classList.remove("is-open");
  }

  function toggleDesktopPanel(side) {
    const panel = side === "left" ? els.leftPanel : els.rightPanel;
    const btn = document.getElementById(side === "left" ? "toggleLeftDesktop" : "toggleRightDesktop");
    if (!panel) return;
    const collapsed = panel.classList.toggle("is-collapsed");
    if (btn) btn.classList.toggle("is-active", !collapsed);
    setTimeout(scheduleRender, 20);
  }

  function toggleRulerMode(force) {
    state.rulerMode = force !== undefined ? force : !state.rulerMode;
    els.rulerBtn.classList.toggle("is-active", state.rulerMode);
    els.canvas.classList.toggle("is-ruler", state.rulerMode);
    if (!state.rulerMode) {
      state.rulerStart = null; state.rulerEnd = null; state.rulerLocked = false;
      scheduleRender();
    }
  }

  function updateHoverHud(clientX, clientY) {
    const cell = screenToCell(clientX, clientY);
    state.hoverCell = cell;
    if (!cell || !state.model) {
      els.hudCoords.textContent = "X:--  Z:--";
      els.hudBlock.textContent = "Наведите на чертёж";
      return;
    }

    if (state.viewMode === "views") {
      const proj = getOrthoProjection(state.orthoDir, state.orthoCutEnabled, state.orthoCutValue);
      if (!proj) return;
      const idx = cell.v * proj.projW + cell.u;
      const key = proj.keys[idx];
      const entry = state.model.palette[key];
      const wy = proj.maxY - cell.v;
      els.hudCoords.textContent = state.orthoDir === "top"
        ? `X:${cell.u}  Z:${cell.v}`
        : `${state.orthoDir === "left" || state.orthoDir === "right" ? "Z" : "X"}:${cell.u}  Y:${formatElevation(wy)}`;
      els.hudBlock.textContent = entry && entry.role !== "air"
        ? `${blockReadableName(entry.block, entry)} (${entry.block})`
        : (proj.digMask[idx] ? "Выемка грунта" : "Пусто");
    } else {
      const { grid, digGrid } = getPlanGrids(state.displayScope, state.activeStepIdx);
      const idx = cell.v * state.model.dimensions.x + cell.u;
      const key = grid[idx];
      const entry = state.model.palette[key];
      const yStr = state.sliceYAuto ? "" : `  Y:${formatElevation(state.sliceY)}`;
      els.hudCoords.textContent = `X:${cell.u}  Z:${cell.v}${yStr}`;
      els.hudBlock.textContent = entry && entry.role !== "air"
        ? `${blockReadableName(entry.block, entry)} (${ROLE_LABELS[entry.role] || entry.role})`
        : (digGrid && digGrid[idx] === 1 ? "Выемка грунта (копать)" : "Пусто");
      const step = getActiveStep();
      if (state.viewMode === "blueprint" && state.showFurniture && step && window.NesteysCAD?.furniture2d) {
        const furn = window.NesteysCAD.furniture2d.findAt(step.furniture, cell.u, cell.v);
        if (furn) els.hudBlock.textContent += ` · План: ${window.NesteysCAD.furniture2d.getLabel(furn)}`;
      }
    }
    if (state.rulerMode && state.rulerStart && !state.rulerLocked) state.rulerEnd = cell;
  }

  function bindCanvasInteractions() {
    let isPanning = false, lastX = 0, lastY = 0, pinchDist = 0;
    els.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    els.canvas.addEventListener("mousedown", (e) => {
      if (state.rulerMode && e.button === 0) {
        const cell = screenToCell(e.clientX, e.clientY);
        if (!cell) return;
        if (!state.rulerStart || state.rulerLocked) { state.rulerStart = cell; state.rulerEnd = cell; state.rulerLocked = false; }
        else { state.rulerEnd = cell; state.rulerLocked = true; }
        scheduleRender(); return;
      }
      if (e.button === 0 || e.button === 1 || e.button === 2) {
        isPanning = true; lastX = e.clientX; lastY = e.clientY;
        els.canvas.classList.add("is-panning");
      }
    });
    window.addEventListener("mousemove", (e) => {
      if (isPanning) {
        state.camera.x += e.clientX - lastX; state.camera.y += e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        scheduleRender(); return;
      }
      updateHoverHud(e.clientX, e.clientY);
      scheduleRender();
    });
    window.addEventListener("mouseup", () => { isPanning = false; els.canvas.classList.remove("is-panning"); });
    els.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = els.canvas.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    els.canvas.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        updateHoverHud(t.clientX, t.clientY);
        if (state.rulerMode) {
          const cell = screenToCell(t.clientX, t.clientY);
          if (cell) {
            if (!state.rulerStart || state.rulerLocked) { state.rulerStart = cell; state.rulerEnd = cell; state.rulerLocked = false; }
            else { state.rulerEnd = cell; state.rulerLocked = true; }
            scheduleRender();
          }
          return;
        }
        isPanning = true; lastX = t.clientX; lastY = t.clientY;
      } else if (e.touches.length === 2) {
        isPanning = false;
        const [t1, t2] = e.touches;
        pinchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      }
    }, { passive: true });
    els.canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      if (e.touches.length === 1 && isPanning) {
        const t = e.touches[0];
        state.camera.x += t.clientX - lastX; state.camera.y += t.clientY - lastY;
        lastX = t.clientX; lastY = t.clientY;
        scheduleRender();
      } else if (e.touches.length === 2 && pinchDist > 0) {
        const [t1, t2] = e.touches;
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const rect = els.canvas.getBoundingClientRect();
        zoomAt(dist / pinchDist, (t1.clientX + t2.clientX) / 2 - rect.left, (t1.clientY + t2.clientY) / 2 - rect.top);
        pinchDist = dist;
      }
    }, { passive: false });
    els.canvas.addEventListener("touchend", () => { isPanning = false; pinchDist = 0; });

    let dragCounter = 0;
    window.addEventListener("dragenter", (e) => {
      if (e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); dragCounter++; els.dropOverlay.hidden = false; }
    });
    window.addEventListener("dragover", (e) => { if (e.dataTransfer?.types?.includes("Files")) e.preventDefault(); });
    window.addEventListener("dragleave", () => { dragCounter = Math.max(0, dragCounter - 1); if (dragCounter === 0) els.dropOverlay.hidden = true; });
    window.addEventListener("drop", (e) => {
      e.preventDefault(); dragCounter = 0; els.dropOverlay.hidden = true;
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    });
  }

  function bindUi() {
    document.querySelectorAll("[data-view-mode]").forEach((btn) => btn.addEventListener("click", () => applyViewMode(btn.dataset.viewMode)));
    document.querySelectorAll("[data-ortho-dir]").forEach((btn) => btn.addEventListener("click", () => {
      state.orthoDir = btn.dataset.orthoDir;
      document.querySelectorAll("[data-ortho-dir]").forEach((b) => b.classList.toggle("is-active", b === btn));
      syncOrthoCutControls();
      fitToScreen();
    }));
    document.querySelectorAll("[data-ortho-style]").forEach((btn) => btn.addEventListener("click", () => {
      state.orthoStyle = btn.dataset.orthoStyle;
      document.querySelectorAll("[data-ortho-style]").forEach((b) => b.classList.toggle("is-active", b === btn));
      scheduleRender();
    }));
    els.orthoCutToggle?.addEventListener("change", (e) => { state.orthoCutEnabled = e.target.checked; syncOrthoCutControls(); scheduleRender(); });
    els.orthoCutRange?.addEventListener("input", (e) => { state.orthoCutValue = Number(e.target.value); syncOrthoCutControls(); scheduleRender(); });

    document.querySelectorAll("[data-display-scope]").forEach((btn) => btn.addEventListener("click", () => {
      state.displayScope = btn.dataset.displayScope;
      cachedBufKey = ""; cachedTopKey = ""; cachedOrthoKey = "";
      renderStepGuideCard();
      scheduleRender();
    }));

    document.getElementById("toggleLeftDesktop")?.addEventListener("click", () => toggleDesktopPanel("left"));
    document.getElementById("toggleRightDesktop")?.addEventListener("click", () => toggleDesktopPanel("right"));
    document.getElementById("toggleLeftMobile")?.addEventListener("click", () => setMobileDrawer("left", !els.leftPanel.classList.contains("is-open")));
    document.getElementById("toggleRightMobile")?.addEventListener("click", () => setMobileDrawer("right", !els.rightPanel.classList.contains("is-open")));
    els.drawerBackdrop.addEventListener("click", closeAllDrawers);

    document.getElementById("closeLeftBtn")?.addEventListener("click", () => {
      if (window.innerWidth <= 980) closeAllDrawers();
      else toggleDesktopPanel("left");
    });
    document.getElementById("closeRightBtn")?.addEventListener("click", () => {
      if (window.innerWidth <= 980) closeAllDrawers();
      else toggleDesktopPanel("right");
    });

    document.getElementById("openFileBtn")?.addEventListener("click", () => els.fileInput.click());
    document.getElementById("emptyOpenJsonBtn")?.addEventListener("click", () => els.fileInput.click());
    document.getElementById("emptyLoadSampleBtn")?.addEventListener("click", loadSampleGuide);
    els.fileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
      e.target.value = "";
    });

    els.texPackInput?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) handleZipPackFile(file);
      e.target.value = "";
    });
    els.resetTexPackBtn?.addEventListener("click", async () => {
      const te = texEngine();
      if (te && te.clearResourcePack) {
        await te.clearResourcePack();
        swatchDataUrlCache.clear();
        updateTexPackUi();
        showToast("Возвращены ванильные текстуры Minecraft.");
      }
    });

    els.layerStack.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-step-idx]");
      if (btn) selectStep(Number(btn.dataset.stepIdx));
    });
    els.layerStack.addEventListener("change", (e) => {
      const cb = e.target.closest("[data-step-check]");
      if (cb) setStepDone(cb.dataset.stepCheck, cb.checked);
    });

    els.prevStepBtn?.addEventListener("click", () => selectStep(state.activeStepIdx - 1));
    els.nextStepBtn?.addEventListener("click", () => selectStep(state.activeStepIdx + 1));
    els.toggleStepDoneBtn?.addEventListener("click", () => {
      const st = getActiveStep();
      if (st) setStepDone(st.id, !isStepDone(st.id));
    });
    els.stepChecklist?.addEventListener("change", (e) => {
      const cb = e.target.closest("[data-cl-item]");
      if (cb) setChecklistDone(cb.dataset.clStep, cb.dataset.clItem, cb.checked);
    });
    els.stepImagesStrip?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lb-img]");
      if (b) openLightbox(b.dataset.lbImg, b.dataset.lbTitle, b.dataset.lbSrc);
    });

    els.sliceYAutoToggle?.addEventListener("change", (e) => {
      state.sliceYAuto = e.target.checked; cachedTopKey = ""; syncSliceControls(); scheduleRender();
    });
    els.sliceYRange?.addEventListener("input", (e) => {
      state.sliceY = Number(e.target.value); state.sliceYAuto = false; cachedTopKey = ""; syncSliceControls(); scheduleRender();
    });

    document.getElementById("onionToggle")?.addEventListener("change", (e) => { state.onionEnabled = e.target.checked; scheduleRender(); });
    const onionVal = document.getElementById("onionOpacityVal");
    document.getElementById("onionOpacity")?.addEventListener("input", (e) => {
      const v = Number(e.target.value); state.onionOpacity = v / 100;
      if (onionVal) onionVal.textContent = `${v}%`;
      scheduleRender();
    });
    els.onionRefSelect?.addEventListener("change", (e) => { state.onionRef = e.target.value; scheduleRender(); });
    document.getElementById("showAxesToggle")?.addEventListener("change", (e) => { state.showAxes = e.target.checked; scheduleRender(); });
    document.getElementById("showGridToggle")?.addEventListener("change", (e) => { state.showGrid = e.target.checked; scheduleRender(); });
    document.getElementById("showMajorToggle")?.addEventListener("change", (e) => { state.showMajorGrid = e.target.checked; scheduleRender(); });
    document.getElementById("showRulersToggle")?.addEventListener("change", (e) => { state.showRulers = e.target.checked; scheduleRender(); });
    document.getElementById("showShaftLabelsToggle")?.addEventListener("change", (e) => { state.showShaftLabels = e.target.checked; scheduleRender(); });
    document.getElementById("showFurnitureToggle")?.addEventListener("change", (e) => { state.showFurniture = e.target.checked; scheduleRender(); });

    document.getElementById("zoomInBtn").addEventListener("click", () => {
      const r = els.canvas.getBoundingClientRect(); zoomAt(1.3, r.width / 2, r.height / 2);
    });
    document.getElementById("zoomOutBtn").addEventListener("click", () => {
      const r = els.canvas.getBoundingClientRect(); zoomAt(1 / 1.3, r.width / 2, r.height / 2);
    });
    document.getElementById("fitBtn").addEventListener("click", fitToScreen);
    els.rulerBtn.addEventListener("click", () => toggleRulerMode());

    document.querySelectorAll("[data-itab]").forEach((btn) => btn.addEventListener("click", () => {
      const target = btn.dataset.itab;
      document.querySelectorAll("[data-itab]").forEach((b) => b.classList.toggle("is-active", b === btn));
      els.bomPane.hidden = target !== "bom";
      els.designPane.hidden = target !== "design";
      els.infoPane.hidden = target !== "info";
    }));

    document.querySelectorAll("[data-bom-scope]").forEach((btn) => btn.addEventListener("click", () => {
      state.bomScope = btn.dataset.bomScope;
      document.querySelectorAll("[data-bom-scope]").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderBomPanel();
    }));

    els.bomDigRow?.addEventListener("click", () => {
      state.highlightKey = state.highlightKey === "__DIG__" ? null : "__DIG__";
      renderBomPanel(); scheduleRender();
    });
    els.bomList.addEventListener("click", (e) => {
      const row = e.target.closest("[data-bom-key]");
      if (!row) return;
      const key = row.dataset.bomKey;
      state.highlightKey = state.highlightKey === key ? null : key;
      renderBomPanel(); scheduleRender();
    });
    els.clearHighlightBtn.addEventListener("click", () => {
      state.highlightKey = null; renderBomPanel(); scheduleRender();
    });

    els.designGroupsList?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mat-group]");
      if (!btn) return;
      setMaterialChoice(btn.dataset.matGroup, btn.dataset.matOpt);
    });
    els.resetDesignBtn?.addEventListener("click", resetDesignChoices);

    document.getElementById("copyBomBtn").addEventListener("click", async () => {
      if (!state.model) return;
      const { items, total, digTotal } = computeBom(state.bomScope);
      const label = state.bomScope === "step" ? "этот шаг" : state.bomScope === "cumulative" ? "до текущего шага" : "весь проект";
      const lines = [`${state.model.title} — ${getActiveStep().title} (${label})`];
      if (digTotal > 0) lines.push(`Выкопать / убрать: ${digTotal} шт. (${formatStacks(digTotal)})`);
      lines.push(...items.map((it) => `- ${it.name}: ${it.qty} шт. (${formatStacks(it.qty)})`));
      lines.push(`Итого поставить: ${total} шт. (${formatStacks(total)})`);
      try { await navigator.clipboard.writeText(lines.join("\n")); showToast("Смета скопирована в буфер обмена!"); }
      catch (_) { showToast("Браузер не разрешил копирование автоматически.", true); }
    });

    document.getElementById("exportPngBtn").addEventListener("click", openExportModal);
    document.getElementById("exportModalClose").addEventListener("click", closeExportModal);
    document.getElementById("exportModalBackdrop").addEventListener("click", closeExportModal);
    document.getElementById("exportDownloadBtn").addEventListener("click", doExportDownload);

    const bindExportOpt = (id, key, prop = "checked") => {
      document.getElementById(id)?.addEventListener("change", (e) => {
        state.exportOpts[key] = e.target[prop];
        renderExportCanvas(els.exportPreviewCanvas, true);
      });
    };
    bindExportOpt("expTransparent", "transparent");
    bindExportOpt("expBadge", "showBadge");
    bindExportOpt("expFrame", "showFrame");
    bindExportOpt("expLegend", "showLegend");
    bindExportOpt("expOnion", "showOnion");
    bindExportOpt("expPreset", "preset", "value");

    els.infoPane.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lb-img]");
      if (b) openLightbox(b.dataset.lbImg, b.dataset.lbTitle, b.dataset.lbSrc);
    });
    document.getElementById("refLightboxClose").addEventListener("click", () => { els.refLightbox.hidden = true; });
    els.refLightbox.addEventListener("click", (e) => { if (e.target === els.refLightbox) els.refLightbox.hidden = true; });

    window.addEventListener("keydown", (e) => {
      if (e.target.matches("input, select, textarea")) return;
      if (e.key === "Escape") {
        if (!els.refLightbox.hidden) els.refLightbox.hidden = true;
        else if (!els.exportModal.hidden) closeExportModal();
        else if (state.rulerMode) toggleRulerMode(false);
        else closeAllDrawers();
      } else if (e.key === "r" || e.key === "R" || e.key === "к" || e.key === "К") {
        toggleRulerMode();
      } else if (e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") {
        fitToScreen();
      } else if (e.key === "ArrowUp" && state.model && state.activeStepIdx < state.model.steps.length - 1) {
        selectStep(state.activeStepIdx + 1);
      } else if (e.key === "ArrowDown" && state.model && state.activeStepIdx > 0) {
        selectStep(state.activeStepIdx - 1);
      }
    });

    if ("ResizeObserver" in window) {
      new ResizeObserver(() => scheduleRender()).observe(document.getElementById("cadStage"));
    } else {
      window.addEventListener("resize", scheduleRender);
    }

    const te = texEngine();
    if (te && te.subscribe) {
      te.subscribe(() => {
        layerBitmapCache.clear();
        swatchDataUrlCache.clear();
        updateTexPackUi();
        renderBomPanel();
        renderDesignPanel();
        if (state.viewMode === "blocks" || (state.viewMode === "views" && state.orthoStyle === "blocks")) scheduleRender();
        if (!els.exportModal.hidden) renderExportCanvas(els.exportPreviewCanvas, true);
      });
    }

    if (window.NesteysTheme && window.NesteysTheme.subscribe) {
      window.NesteysTheme.subscribe(() => {
        clearRenderCaches();
        renderBomPanel();
        scheduleRender();
        if (!els.exportModal.hidden) renderExportCanvas(els.exportPreviewCanvas, true);
      });
    }
  }

  function init() {
    els.canvas = document.getElementById("cadCanvas");
    ctx = els.canvas.getContext("2d");
    els.projectTitle = document.getElementById("projectTitle");
    els.projectDims = document.getElementById("projectDims");
    els.leftPanel = document.getElementById("leftPanel");
    els.rightPanel = document.getElementById("rightPanel");
    els.drawerBackdrop = document.getElementById("drawerBackdrop");
    els.layerStack = document.getElementById("layerStack");
    els.progressSummary = document.getElementById("progressSummary");
    els.progressBarFill = document.getElementById("progressBarFill");
    els.sliceYAutoToggle = document.getElementById("sliceYAutoToggle");
    els.sliceYRange = document.getElementById("sliceYRange");
    els.sliceYVal = document.getElementById("sliceYVal");
    els.onionRefSelect = document.getElementById("onionRefSelect");
    els.texPackStatus = document.getElementById("texPackStatus");
    els.texPackInput = document.getElementById("texPackInput");
    els.resetTexPackBtn = document.getElementById("resetTexPackBtn");
    els.stepGuideCard = document.getElementById("stepGuideCard");
    els.stepCatBadge = document.getElementById("stepCatBadge");
    els.stepGuideTitle = document.getElementById("stepGuideTitle");
    els.stepGuideY = document.getElementById("stepGuideY");
    els.stepGuideDesc = document.getElementById("stepGuideDesc");
    els.stepChecklist = document.getElementById("stepChecklist");
    els.stepImagesStrip = document.getElementById("stepImagesStrip");
    els.stepMetaHint = document.getElementById("stepMetaHint");
    els.prevStepBtn = document.getElementById("prevStepBtn");
    els.nextStepBtn = document.getElementById("nextStepBtn");
    els.toggleStepDoneBtn = document.getElementById("toggleStepDoneBtn");
    els.viewsBar = document.getElementById("viewsBar");
    els.orthoCutToggle = document.getElementById("orthoCutToggle");
    els.orthoCutRange = document.getElementById("orthoCutRange");
    els.orthoCutVal = document.getElementById("orthoCutVal");
    els.stageEmpty = document.getElementById("stageEmpty");
    els.zoomPct = document.getElementById("zoomPct");
    els.hudCoords = document.getElementById("hudCoords");
    els.hudBlock = document.getElementById("hudBlock");
    els.hudLayer = document.getElementById("hudLayer");
    els.rulerBtn = document.getElementById("rulerBtn");
    els.toast = document.getElementById("cadToast");
    els.dropOverlay = document.getElementById("dropOverlay");
    els.fileInput = document.getElementById("fileInput");
    els.bomPane = document.getElementById("bomPane");
    els.designPane = document.getElementById("designPane");
    els.infoPane = document.getElementById("infoPane");
    els.bomList = document.getElementById("bomList");
    els.bomTotal = document.getElementById("bomTotal");
    els.bomStacks = document.getElementById("bomStacks");
    els.bomDigSummaryRow = document.getElementById("bomDigSummaryRow");
    els.bomDigTotalSummary = document.getElementById("bomDigTotalSummary");
    els.bomDigSection = document.getElementById("bomDigSection");
    els.bomDigRow = document.getElementById("bomDigRow");
    els.bomDigQty = document.getElementById("bomDigQty");
    els.bomDigStacks = document.getElementById("bomDigStacks");
    els.clearHighlightBtn = document.getElementById("clearHighlightBtn");
    els.designGroupsList = document.getElementById("designGroupsList");
    els.resetDesignBtn = document.getElementById("resetDesignBtn");
    els.exportModal = document.getElementById("exportModal");
    els.exportPreviewCanvas = document.getElementById("exportPreviewCanvas");
    els.refLightbox = document.getElementById("refLightbox");

    updateTexPackUi();
    bindUi();
    bindCanvasInteractions();
    loadInitialBlueprint();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
