/* ==========================================================================
   Nesteys Build CAD — Пошаговый 2D CAD-движок v3.2
   Режимы: «Чертёж» (план + оси ГОСТ + мебель + разметка + выемка),
   «Блоки» (текстуры Minecraft + ZIP-паки), «Виды» (ортогональные 2D-проекции:
   Сверху / Спереди / Сзади / Слева / Справа + плиты/продухи + разрез + Y=0).
   Выбор дизайна материалов («Дизайн»), настройки среза («Срез / Вид»),
   прогресс и нижняя кнопка завершения шага в localStorage.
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
      ventHole: "#1E2430",
      slabEdge: "rgba(20, 24, 32, 0.75)"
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
      ventHole: "#06080C",
      slabEdge: "rgba(255, 255, 255, 0.5)"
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
  // Буфер вокселей и 2D-проекции (включая плиты и продухи)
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
                targetCtx.lineWidth = Math.max(1.2, lw * 0.85);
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
    const dimY = oy + h * cell + (yOrigin !== null ? 24 : 14) * uiScale;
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
          // Контрастный тёмный проём под верхней плитой (продух) или пустота над нижней плитой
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

        if (isSideSlab && cell >= 5) {
          // Чёткая кромка плиты и рамка продуха
          targetCtx.strokeStyle = th.slabEdge;
          targetCtx.lineWidth = Math.max(1, Math.min(1.8, cell * 0.06));
          targetCtx.strokeRect(px + 0.5, drawY + 0.5, cell - 1, Math.max(1, drawH - 1));
        } else if (cell >= 14 && style === "blocks") {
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
      targetCtx.textAlign = "left"; targetCtx.textBaseline = "top";
      targetCtx.fillText("ЗЕМЛЯ Y=0", ox + 2 * uiScale, gy + 4 * uiScale);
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
      ctx.strokeRect(hx + 0.5, hy + 0.5, Math.max(2, cell -
