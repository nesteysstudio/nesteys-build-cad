/* ==========================================================================
   Nesteys Build CAD — Пошаговый 2D + 3D CAD-движок v4.1
   Режимы: «Чертёж», «Блоки», «Виды» (Сверху/Спереди/Сзади/Слева/Справа +
   контрастные продухи/плиты + разрез + Y=0) и «3D». Фирменная красная
   палитра Nesteys Build (#0B0C10 + #E5192B / #FE0000).
   ========================================================================== */

(function () {
  const THEMES = {
    light: {
      isLight: true, bg: "#F5F6F8", canvasBg: "#FFFFFF", panel: "#FFFFFF",
      gridMinor: "#E5E8EF", gridMajor: "#CBD2DF", gridMinorOverBlocks: "rgba(17, 19, 24, 0.24)", gridOverBlocks: "rgba(17, 19, 24, 0.52)",
      bgGridLine: "rgba(203, 210, 223, 0.52)", border: "#111318", text: "#111318", muted: "#5F697A",
      yellow: "#D91627", yellowFill: "#E5192B", crimson: "#FE0000", dig: "#EA580C",
      digFill: "rgba(234, 88, 12, 0.14)", axisLine: "rgba(95, 105, 122, 0.42)", axisDim: "rgba(95, 105, 122, 0.7)",
      overlayBg: "rgba(255, 255, 255, 0.94)", wallBg: "#CBD5E1", wallHatch: "rgba(17, 19, 24, 0.24)",
      partitionBg: "#E2E8F0", floorBg: "#F1F5F9", doorBg: "#FFFFFF", glassBg: "rgba(14, 165, 233, 0.18)",
      shaftBg: "rgba(229, 25, 43, 0.15)", furnBg: "rgba(100, 116, 139, 0.12)", furnBorder: "rgba(71, 85, 105, 0.55)",
      hoverStroke: "#E5192B", groundLine: "#E5192B", cellBorder: "rgba(0, 0, 0, 0.18)",
      columnFill: "#111318", columnX: "#FFFFFF", stepLine: "rgba(17, 19, 24, 0.36)", ventHole: "#1E293B"
    },
    dark: {
      isLight: false, bg: "#0B0C10", canvasBg: "#12141A", panel: "#14161C",
      gridMinor: "#1D202A", gridMajor: "#2D3342", gridMinorOverBlocks: "rgba(11, 12, 16, 0.34)", gridOverBlocks: "rgba(255, 255, 255, 0.42)",
      bgGridLine: "rgba(45, 51, 66, 0.36)", border: "#FFFFFF", text: "#FFFFFF", muted: "#8A92A3",
      yellow: "#FF3347", yellowFill: "#E5192B", crimson: "#FE0000", dig: "#FB923C",
      digFill: "rgba(251, 146, 60, 0.16)", axisLine: "rgba(138, 146, 163, 0.32)", axisDim: "rgba(138, 146, 163, 0.56)",
      overlayBg: "rgba(14, 16, 22, 0.92)", wallBg: "#252A36", wallHatch: "rgba(226, 232, 240, 0.22)",
      partitionBg: "#1C202B", floorBg: "#171A22", doorBg: "#161922", glassBg: "rgba(56, 189, 248, 0.16)",
      shaftBg: "rgba(229, 25, 43, 0.24)", furnBg: "rgba(148, 163, 184, 0.16)", furnBorder: "rgba(226, 232, 240, 0.48)",
      hoverStroke: "#FF3347", groundLine: "#FE0000", cellBorder: "rgba(0, 0, 0, 0.26)",
      columnFill: "#FFFFFF", columnX: "#0B0C10", stepLine: "rgba(255, 255, 255, 0.42)", ventHole: "#06070A"
    }
  };

  function T() {
    return (window.NesteysTheme ? window.NesteysTheme.get() : "dark") === "dark" ? THEMES.dark : THEMES.light;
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
  const groundTileCache = new Map();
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
    bomScope: "step", bomMode: "blocks", highlightKey: null,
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

  function terrainPixelHash(x, y, seed) {
    let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) % 100;
  }

  function makeProceduralGroundTile(kind) {
    const c = document.createElement("canvas");
    c.width = 16; c.height = 16;
    const g = c.getContext("2d");
    const pal = kind === "dirt"
      ? ["#866043", "#79553A", "#966C4A", "#6D4B32", "#5D3E29", "#8E6648"]
      : ["#6EAE45", "#79BC4D", "#639F3C", "#83C556", "#5B9436", "#74B549"];
    const seed = kind === "dirt" ? 11 : 29;
    for (let py = 0; py < 16; py++) {
      for (let px = 0; px < 16; px++) {
        const h = terrainPixelHash(px, py, seed);
        g.fillStyle = (kind === "dirt" && (h === 0 || h === 1)) ? "#8A8A8A" : pal[h % pal.length];
        g.fillRect(px, py, 1, 1);
      }
    }
    return c;
  }

  function getGroundTileCanvas(kind = "grass") {
    const te = texEngine();
    const ver = te ? te.getVersion() : 0;
    const cacheKey = `${kind}|v${ver}`;
    if (groundTileCache.has(cacheKey)) return groundTileCache.get(cacheKey);
    const blockId = kind === "dirt" ? "minecraft:dirt" : "minecraft:grass_block";
    const role = kind === "dirt" ? "floor" : "park";
    const rawTile = getTileCanvas(blockId, role, "top");
    let out = null;
    if (rawTile) {
      if (kind === "grass") {
        // Если ванильный grass_block_top серый (до биомной покраски), красим в зелёный дёрн
        const c = document.createElement("canvas");
        c.width = rawTile.width || 16; c.height = rawTile.height || 16;
        const g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.drawImage(rawTile, 0, 0, c.width, c.height);
        try {
          const img = g.getImageData(0, 0, c.width, c.height);
          const d = img.data;
          let diffSum = 0, samples = 0;
          for (let i = 0; i < d.length; i += 16) {
            if (d[i + 3] < 200) continue;
            diffSum += Math.abs(d[i] - d[i + 1]) + Math.abs(d[i + 1] - d[i + 2]);
            samples++;
          }
          if (samples > 0 && diffSum / samples < 10) {
            for (let i = 0; i < d.length; i += 4) {
              d[i]     = Math.min(255, Math.round(d[i]     * 0.55));
              d[i + 1] = Math.min(255, Math.round(d[i + 1] * 0.84));
              d[i + 2] = Math.min(255, Math.round(d[i + 2] * 0.36));
            }
            g.putImageData(img, 0, 0);
          }
        } catch (_) {}
        out = c;
      } else {
        out = rawTile;
      }
    } else {
      out = makeProceduralGroundTile(kind);
    }
    if (groundTileCache.size > 16) groundTileCache.clear();
    groundTileCache.set(cacheKey, out);
    return out;
  }

  function drawDugPitCell2D(targetCtx, x, z, w, h, digGrid, grid, px, py, cell, highlightKey) {
    const th = T();
    const dirtTile = getGroundTileCanvas("dirt");
    targetCtx.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.35 : 1;
    if (dirtTile) targetCtx.drawImage(dirtTile, px, py, cell, cell);
    else { targetCtx.fillStyle = "#79553A"; targetCtx.fillRect(px, py, cell, cell); }
    // Затемнение глубины котлована, чтобы яма визуально уходила вниз под уровень дёрна
    targetCtx.fillStyle = "rgba(10, 12, 18, 0.36)";
    targetCtx.fillRect(px, py, cell, cell);

    // Внутренняя тень по краям ямы от соседней травы или стен
    const isPit = (nx, nz) => {
      if (nx < 0 || nz < 0 || nx >= w || nz >= h) return false;
      const ni = nz * w + nx;
      return digGrid[ni] === 1 && (!grid || !grid[ni] || grid[ni] === ".");
    };
    const sh = Math.max(2, Math.min(6, cell * 0.2));
    if (!isPit(x, z - 1)) { targetCtx.fillStyle = "rgba(0, 0, 0, 0.42)"; targetCtx.fillRect(px, py, cell, sh); }
    if (!isPit(x - 1, z)) { targetCtx.fillStyle = "rgba(0, 0, 0, 0.34)"; targetCtx.fillRect(px, py, sh, cell); }
    if (!isPit(x, z + 1)) { targetCtx.fillStyle = "rgba(0, 0, 0, 0.18)"; targetCtx.fillRect(px, py + cell - sh * 0.65, cell, sh * 0.65); }
    if (!isPit(x + 1, z)) { targetCtx.fillStyle = "rgba(0, 0, 0, 0.18)"; targetCtx.fillRect(px + cell - sh * 0.65, py, sh * 0.65, cell); }

    if (highlightKey === "__DIG__") {
      targetCtx.fillStyle = "rgba(249, 115, 22, 0.34)";
      targetCtx.fillRect(px, py, cell, cell);
      targetCtx.strokeStyle = th.dig; targetCtx.lineWidth = 2;
      targetCtx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
    }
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
    groundTileCache.clear();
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
    const groundKind = (!state.sliceYAuto && state.sliceY <= -2) ? "dirt" : "grass";
    const bmpGround = mode === "blocks" && !isOnion ? getGroundTileCanvas(groundKind) : null;
    const bmpDirt = mode === "blocks" && !isOnion ? getGroundTileCanvas("dirt") : null;
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const ci = z * w + x, pKey = grid[ci];
        if (!isOnion && digGrid?.[ci] === 1 && (!pKey || pKey === ".")) {
          if (mode === "blocks") {
            g.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.35 : 1;
            if (bmpDirt && scale >= 3) g.drawImage(bmpDirt, x * scale, z * scale, scale, scale);
            else { g.fillStyle = "#5b402c"; g.fillRect(x * scale, z * scale, scale, scale); }
            g.fillStyle = highlightKey === "__DIG__" ? "rgba(249, 115, 22, 0.5)" : "rgba(10, 12, 18, 0.38)";
            g.fillRect(x * scale, z * scale, scale, scale);
          } else {
            g.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.25 : 0.72;
            g.fillStyle = th.dig; g.fillRect(x * scale, z * scale, scale, scale);
          }
          continue;
        }
        if (!pKey || pKey === ".") {
          if (mode === "blocks" && !isOnion) {
            g.globalAlpha = highlightKey ? 0.35 : 1;
            if (bmpGround && scale >= 3) g.drawImage(bmpGround, x * scale, z * scale, scale, scale);
            else { g.fillStyle = groundKind === "dirt" ? "#79553A" : "#6EAE45"; g.fillRect(x * scale, z * scale, scale, scale); }
          }
          continue;
        }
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

      const groundKind = (!state.sliceYAuto && state.sliceY <= -2) ? "dirt" : "grass";
      const groundTile = mode === "blocks" && !isOnion ? getGroundTileCanvas(groundKind) : null;

      for (let z = sz; z <= ez; z++) {
        for (let x = sx; x <= ex; x++) {
          const ci = z * w + x, key = grid[ci], px = ox + x * cell, py = oy + z * cell;
          if (!isOnion && digGrid?.[ci] === 1 && (!key || key === ".")) {
            if (mode === "blocks") {
              drawDugPitCell2D(targetCtx, x, z, w, h, digGrid, grid, px, py, cell, highlightKey);
            } else {
              targetCtx.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.2 : 0.9;
              targetCtx.fillStyle = digPat || th.digFill; targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = th.dig; targetCtx.lineWidth = highlightKey === "__DIG__" ? 2 : 1;
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            }
            continue;
          }
          if (!key || key === ".") {
            if (mode === "blocks" && !isOnion) {
              targetCtx.globalAlpha = highlightKey ? 0.35 : opacity;
              if (groundTile) targetCtx.drawImage(groundTile, px, py, cell, cell);
              else { targetCtx.fillStyle = groundKind === "dirt" ? "#79553A" : "#6EAE45"; targetCtx.fillRect(px, py, cell, cell); }
            }
            continue;
          }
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
            if (!state.showGrid && cell >= 14) { targetCtx.strokeStyle = th.cellBorder; targetCtx.lineWidth = 1; targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1); }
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
      targetCtx.strokeStyle = opts.overBlocks ? (th.gridMinorOverBlocks || th.gridMinor) : th.gridMinor; targetCtx.lineWidth = 1; targetCtx.beginPath();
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

    const orthoTopBlocks = dir === "top" && style === "blocks";
    const orthoGroundKind = (state.orthoCutEnabled && state.orthoCutValue <= -2) ? "dirt" : "grass";
    const orthoGroundTile = orthoTopBlocks ? getGroundTileCanvas(orthoGroundKind) : null;

    for (let v = 0; v < projH; v++) {
      for (let u = 0; u < projW; u++) {
        const i = v * projW + u, pKey = keys[i], px = ox + u * cell, py = oy + v * cell;
        if ((!pKey || pKey === ".") && digMask[i]) {
          if (orthoTopBlocks) {
            drawDugPitCell2D(targetCtx, u, v, projW, projH, digMask, keys, px, py, cell, highlightKey);
          } else {
            targetCtx.globalAlpha = highlightKey && highlightKey !== "__DIG__" ? 0.25 : 0.85;
            targetCtx.fillStyle = digPat || th.digFill; targetCtx.fillRect(px, py, cell, cell);
            if (cell >= 6) { targetCtx.strokeStyle = th.dig; targetCtx.lineWidth = 1; targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1); }
          }
          continue;
        }
        if (!pKey || pKey === ".") {
          if (orthoTopBlocks) {
            targetCtx.globalAlpha = highlightKey ? 0.35 : 1;
            if (orthoGroundTile) targetCtx.drawImage(orthoGroundTile, px, py, cell, cell);
            else { targetCtx.fillStyle = orthoGroundKind === "dirt" ? "#79553A" : "#6EAE45"; targetCtx.fillRect(px, py, cell, cell); }
          }
          continue;
        }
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
    const drawMinorOverOrtho = style === "blocks" && state.showGrid;
    if (drawMinorOverOrtho || state.showMajorGrid) {
      drawGrid(targetCtx, projW, projH, ox, oy, cell, { showMinor: drawMinorOverOrtho, showMajor: state.showMajorGrid, overBlocks: true });
    } else {
      targetCtx.strokeStyle = th.border; targetCtx.lineWidth = 1.5; targetCtx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, projW * cell, projH * cell);
    }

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
      const drawMinorOver = state.viewMode === "blocks" && state.showGrid;
      if (drawMinorOver || state.showMajorGrid) {
        drawGrid(ctx, dims.x, dims.z, ox, oy, cell, { showMinor: drawMinorOver, showMajor: state.showMajorGrid, overBlocks: true });
      } else {
        ctx.strokeStyle = th.border; ctx.lineWidth = 1.5; ctx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, dims.x * cell, dims.z * cell);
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

  // ---- Пересчёт сметы в исходное сырьё для выживания ----
  const RAW_WOOD_TYPES = {
    oak:      { log: "minecraft:oak_log",      logName: "Дубовое бревно" },
    spruce:   { log: "minecraft:spruce_log",   logName: "Еловое бревно" },
    birch:    { log: "minecraft:birch_log",    logName: "Берёзовое бревно" },
    jungle:   { log: "minecraft:jungle_log",   logName: "Бревно тропич. дерева" },
    acacia:   { log: "minecraft:acacia_log",   logName: "Бревно акации" },
    dark_oak: { log: "minecraft:dark_oak_log", logName: "Бревно тёмного дуба" },
    mangrove: { log: "minecraft:mangrove_log", logName: "Мангровое бревно" },
    cherry:   { log: "minecraft:cherry_log",   logName: "Вишнёвое бревно" },
    pale_oak: { log: "minecraft:pale_oak_log", logName: "Бревно бледного дуба" },
    crimson:  { log: "minecraft:crimson_stem", logName: "Багровый стебель" },
    warped:   { log: "minecraft:warped_stem",  logName: "Искажённый стебель" },
    bamboo:   { log: "minecraft:bamboo_block", logName: "Блок бамбука (9 бамбука)" }
  };

  const RAW_DYE_NAMES = {
    white: "Белый краситель", light_gray: "Светло-серый краситель", gray: "Серый краситель",
    black: "Чёрный краситель", brown: "Коричневый краситель", red: "Красный краситель",
    orange: "Оранжевый краситель", yellow: "Жёлтый краситель", lime: "Лаймовый краситель",
    green: "Зелёный краситель", cyan: "Бирюзовый краситель", light_blue: "Голубой краситель",
    blue: "Синий краситель", purple: "Фиолетовый краситель", magenta: "Пурпурный краситель",
    pink: "Розовый краситель"
  };

  const RAW_ITEM_META = {
    "minecraft:cobblestone":         { name: "Булыжник",              swatch: "minecraft:cobblestone" },
    "minecraft:cobbled_deepslate":   { name: "Колотый глубин. сланец", swatch: "minecraft:cobbled_deepslate" },
    "minecraft:sand":                { name: "Песок",                 swatch: "minecraft:sand" },
    "minecraft:red_sand":            { name: "Красный песок",         swatch: "minecraft:red_sand" },
    "minecraft:gravel":              { name: "Гравий",                swatch: "minecraft:gravel" },
    "minecraft:clay_ball":           { name: "Глина (комки)",         swatch: "minecraft:clay" },
    "minecraft:quartz":              { name: "Незер-кварц",           swatch: "minecraft:quartz_block" },
    "minecraft:netherrack":          { name: "Незерак",               swatch: "minecraft:netherrack" },
    "minecraft:nether_wart":         { name: "Незерский нарост",      swatch: "minecraft:nether_wart_block" },
    "minecraft:blackstone":          { name: "Чернит",                swatch: "minecraft:blackstone" },
    "minecraft:andesite":            { name: "Андезит",               swatch: "minecraft:andesite" },
    "minecraft:diorite":             { name: "Диорит",                swatch: "minecraft:diorite" },
    "minecraft:granite":             { name: "Гранит",                swatch: "minecraft:granite" },
    "minecraft:tuff":                { name: "Туф",                   swatch: "minecraft:tuff" },
    "minecraft:calcite":             { name: "Кальцит",               swatch: "minecraft:calcite" },
    "minecraft:basalt":              { name: "Базальт",               swatch: "minecraft:basalt" },
    "minecraft:iron_ingot":          { name: "Железный слиток",       swatch: "minecraft:iron_block" },
    "minecraft:gold_ingot":          { name: "Золотой слиток",        swatch: "minecraft:gold_block" },
    "minecraft:copper_ingot":        { name: "Медный слиток",         swatch: "minecraft:copper_block" },
    "minecraft:honeycomb":           { name: "Пчелиные соты",         swatch: "minecraft:honeycomb_block" },
    "minecraft:stick":               { name: "Палки (или доски)",     swatch: "minecraft:oak_planks" },
    "minecraft:ice":                 { name: "Лёд",                   swatch: "minecraft:ice" },
    "minecraft:prismarine_shard":    { name: "Осколок призмарина",    swatch: "minecraft:prismarine" },
    "minecraft:prismarine_crystals": { name: "Кристалл призмарина",   swatch: "minecraft:sea_lantern" },
    "minecraft:glowstone_dust":      { name: "Светокаменная пыль",    swatch: "minecraft:glowstone" },
    "minecraft:book":                { name: "Книга",                 swatch: "minecraft:bookshelf" },
    "minecraft:torch":               { name: "Факел",                 swatch: "minecraft:lantern" }
  };

  function computeRawMaterials(bomItems) {
    const rawMap = new Map();
    const planksAcc = new Map();     // woodType -> { qty, sources: Set }
    const concreteAcc = new Map();   // color -> { qty, sources: Set }
    const glassAcc = new Map();      // color or "__clear__" -> { qty, sources: Set }
    const woolAcc = new Map();       // color -> { qty, sources: Set }
    let totalSmelts = 0;

    function addRaw(id, qty, srcName, customName, swatchBlock) {
      if (!qty || qty <= 0) return;
      const meta = RAW_ITEM_META[id];
      const existing = rawMap.get(id);
      if (existing) {
        existing.qty += qty;
        if (srcName) existing.sources.add(srcName);
        return;
      }
      let name = customName || meta?.name || BLOCK_NAMES_RU[id];
      let swatch = swatchBlock || meta?.swatch || id;
      const dyeMatch = id.match(/^minecraft:(.+)_dye$/);
      if (dyeMatch) {
        name = RAW_DYE_NAMES[dyeMatch[1]] || name || id.replace(/^minecraft:/, "").replace(/_/g, " ");
        swatch = `minecraft:${dyeMatch[1]}_wool`;
      }
      if (!name) name = id.replace(/^minecraft:/, "").replace(/_/g, " ");
      rawMap.set(id, {
        id,
        name,
        swatch,
        qty,
        sources: new Set(srcName ? [srcName] : [])
      });
    }

    function addAcc(acc, key, qty, srcName) {
      if (!qty || qty <= 0) return;
      let rec = acc.get(key);
      if (!rec) { rec = { qty: 0, sources: new Set() }; acc.set(key, rec); }
      rec.qty += qty;
      if (srcName) rec.sources.add(srcName);
    }

    function parseWoodItem(shortId) {
      const prefixes = Object.keys(RAW_WOOD_TYPES).sort((a, b) => b.length - a.length);
      for (const w of prefixes) {
        if (shortId === `${w}_planks`) return { wood: w, kind: "planks" };
        if (shortId === `${w}_stairs`) return { wood: w, kind: "stairs" };
        if (shortId === `${w}_slab`) return { wood: w, kind: "slab" };
        if (shortId === `${w}_door`) return { wood: w, kind: "door" };
        if (shortId === `${w}_trapdoor`) return { wood: w, kind: "trapdoor" };
        if (shortId === `${w}_fence`) return { wood: w, kind: "fence" };
        if (shortId === `${w}_fence_gate`) return { wood: w, kind: "fence_gate" };
        if (shortId === `${w}_button`) return { wood: w, kind: "button" };
        if (shortId === `${w}_pressure_plate`) return { wood: w, kind: "pressure_plate" };
        if (shortId === `${w}_sign` || shortId === `${w}_hanging_sign`) return { wood: w, kind: "sign" };
        if (shortId === `${w}_shelf`) return { wood: w, kind: "shelf" };
        if (shortId === `stripped_${w}_log` || shortId === `stripped_${w}_stem` || shortId === `${w}_log` || shortId === `${w}_stem`) {
          return { wood: w, kind: "log" };
        }
        if (shortId === `${w}_wood` || shortId === `stripped_${w}_wood` || shortId === `${w}_hyphae` || shortId === `stripped_${w}_hyphae`) {
          return { wood: w, kind: "wood_block" };
        }
      }
      return null;
    }

    function resolveStoneBase(shortId, qty, srcName) {
      // Сначала снимаем форму (камнерез: ступени/ограды 1:1, плиты 2:1)
      let base = shortId;
      let count = qty;
      if (base.endsWith("_slab")) {
        base = base.slice(0, -5);
        count = Math.ceil(qty / 2);
      } else if (base.endsWith("_stairs")) {
        base = base.slice(0, -7);
      } else if (base.endsWith("_wall")) {
        base = base.slice(0, -5);
      } else if (base.endsWith("_button")) {
        base = base.slice(0, -7);
      } else if (base.endsWith("_pressure_plate")) {
        base = base.slice(0, -15);
        count = qty * 2;
      }

      // Нормализация множественного числа в именах ступеней/плит
      const singularToFull = {
        stone_brick: "stone_bricks",
        mossy_stone_brick: "mossy_stone_bricks",
        brick: "bricks",
        mud_brick: "mud_bricks",
        nether_brick: "nether_bricks",
        red_nether_brick: "red_nether_bricks",
        deepslate_brick: "deepslate_bricks",
        deepslate_tile: "deepslate_tiles",
        polished_blackstone_brick: "polished_blackstone_bricks",
        end_stone_brick: "end_stone_bricks",
        prismarine_brick: "prismarine_bricks",
        quartz: "quartz_block",
        tuff_brick: "tuff_bricks"
      };
      if (singularToFull[base]) base = singularToFull[base];

      if (base === "cobblestone") { addRaw("minecraft:cobblestone", count, srcName); return true; }
      if (base === "stone" || base === "stone_bricks" || base === "chiseled_stone_bricks") {
        addRaw("minecraft:cobblestone", count, srcName);
        totalSmelts += count;
        return true;
      }
      if (base === "cracked_stone_bricks" || base === "smooth_stone") {
        addRaw("minecraft:cobblestone", count, srcName);
        totalSmelts += count * 2;
        return true;
      }
      if (base === "cobbled_deepslate" || base === "polished_deepslate" || base === "deepslate_bricks" || base === "deepslate_tiles" || base === "chiseled_deepslate") {
        addRaw("minecraft:cobbled_deepslate", count, srcName);
        return true;
      }
      if (base === "deepslate") {
        addRaw("minecraft:cobbled_deepslate", count, srcName);
        totalSmelts += count;
        return true;
      }
      if (base === "andesite" || base === "polished_andesite") { addRaw("minecraft:andesite", count, srcName); return true; }
      if (base === "diorite" || base === "polished_diorite") { addRaw("minecraft:diorite", count, srcName); return true; }
      if (base === "granite" || base === "polished_granite") { addRaw("minecraft:granite", count, srcName); return true; }
      if (base === "tuff" || base === "polished_tuff" || base === "tuff_bricks" || base === "chiseled_tuff") { addRaw("minecraft:tuff", count, srcName); return true; }
      if (base === "blackstone" || base === "polished_blackstone" || base === "polished_blackstone_bricks" || base === "chiseled_polished_blackstone") {
        addRaw("minecraft:blackstone", count, srcName);
        return true;
      }
      if (base === "bricks") {
        addRaw("minecraft:clay_ball", count * 4, srcName);
        totalSmelts += count * 4;
        return true;
      }
      if (base === "nether_bricks") {
        addRaw("minecraft:netherrack", count * 4, srcName);
        totalSmelts += count * 4;
        return true;
      }
      if (base === "red_nether_bricks") {
        addRaw("minecraft:netherrack", count * 2, srcName);
        addRaw("minecraft:nether_wart", count * 2, srcName);
        totalSmelts += count * 2;
        return true;
      }
      if (base === "sandstone" || base === "cut_sandstone" || base === "chiseled_sandstone") {
        addRaw("minecraft:sand", count * 4, srcName);
        return true;
      }
      if (base === "smooth_sandstone") {
        addRaw("minecraft:sand", count * 4, srcName);
        totalSmelts += count;
        return true;
      }
      if (base === "red_sandstone" || base === "cut_red_sandstone" || base === "chiseled_red_sandstone") {
        addRaw("minecraft:red_sand", count * 4, srcName);
        return true;
      }
      if (base === "smooth_red_sandstone") {
        addRaw("minecraft:red_sand", count * 4, srcName);
        totalSmelts += count;
        return true;
      }
      if (base === "quartz_block" || base === "quartz_pillar" || base === "chiseled_quartz_block" || base === "quartz_bricks") {
        addRaw("minecraft:quartz", count * 4, srcName);
        return true;
      }
      if (base === "smooth_quartz") {
        addRaw("minecraft:quartz", count * 4, srcName);
        totalSmelts += count;
        return true;
      }
      return false;
    }

    bomItems.forEach((item) => {
      const fullId = String(item.block || "").toLowerCase();
      const shortId = fullId.replace(/^minecraft:/, "");
      const qty = Number(item.qty) || 0;
      const srcName = item.name;
      if (qty <= 0 || shortId === "air") return;

      // 1. Бетон (включая ступени и плиты 26.3+)
      const concMatch = shortId.match(/^(.+)_concrete(?:_powder|_(stairs|slab))?$/);
      if (concMatch) {
        const color = concMatch[1];
        const form = concMatch[2];
        const needed = form === "slab" ? Math.ceil(qty / 2) : qty;
        addAcc(concreteAcc, color, needed, srcName);
        return;
      }

      // 2. Стекло и стеклянные панели
      if (shortId === "glass") { addAcc(glassAcc, "__clear__", qty, srcName); return; }
      if (shortId === "glass_pane") { addAcc(glassAcc, "__clear__", Math.ceil(qty / 16) * 6, srcName); return; }
      const glassMatch = shortId.match(/^(.+)_stained_glass(_pane)?$/);
      if (glassMatch) {
        const needed = glassMatch[2] ? Math.ceil(qty / 16) * 6 : qty;
        addAcc(glassAcc, glassMatch[1], needed, srcName);
        return;
      }

      // 3. Терракота (глина + обжиг + краситель)
      if (shortId === "terracotta") {
        addRaw("minecraft:clay_ball", qty * 4, srcName);
        totalSmelts += qty;
        return;
      }
      const terraMatch = shortId.match(/^(.+)_terracotta$/);
      if (terraMatch) {
        addRaw("minecraft:clay_ball", qty * 4, srcName);
        addRaw(`minecraft:${terraMatch[1]}_dye`, Math.ceil(qty / 8), srcName);
        totalSmelts += qty;
        return;
      }

      // 4. Шерсть, ковры, флаги, шерстяные ступени/плиты 26.3+
      const woolMatch = shortId.match(/^(.+)_(wool(?:_(stairs|slab))?|carpet|banner)$/);
      if (woolMatch && RAW_DYE_NAMES[woolMatch[1]]) {
        const color = woolMatch[1];
        const kind = woolMatch[2];
        if (kind === "carpet") {
          addAcc(woolAcc, color, Math.ceil(qty / 3) * 2, srcName);
        } else if (kind === "banner") {
          addAcc(woolAcc, color, qty * 6, srcName);
          addRaw("minecraft:stick", qty, srcName);
        } else if (woolMatch[3] === "slab") {
          addAcc(woolAcc, color, Math.ceil(qty / 2), srcName);
        } else {
          addAcc(woolAcc, color, qty, srcName);
        }
        return;
      }

      // 5. Дерево (бревна, доски, ступени, плиты, двери, люки, заборы, полки, кнопки)
      const wood = parseWoodItem(shortId);
      if (wood) {
        const wInfo = RAW_WOOD_TYPES[wood.wood];
        if (wood.kind === "log") {
          addRaw(wInfo.log, qty, srcName, wInfo.logName, wInfo.log);
        } else if (wood.kind === "wood_block") {
          addRaw(wInfo.log, Math.ceil(qty / 3) * 4, srcName, wInfo.logName, wInfo.log);
        } else if (wood.kind === "shelf") {
          // 6 обтёсанных брёвен -> 6 полок
          addRaw(wInfo.log, Math.ceil(qty / 6) * 6, srcName, wInfo.logName, wInfo.log);
        } else if (wood.kind === "planks") {
          addAcc(planksAcc, wood.wood, qty, srcName);
        } else if (wood.kind === "stairs") {
          addAcc(planksAcc, wood.wood, Math.ceil(qty / 4) * 6, srcName);
        } else if (wood.kind === "slab") {
          addAcc(planksAcc, wood.wood, Math.ceil(qty / 6) * 3, srcName);
        } else if (wood.kind === "door") {
          // В 3D-вокселях дверь занимает 2 клетки по высоте = 1 предмет двери (6 досок -> 3 двери)
          const doorItems = Math.ceil(qty / 2);
          addAcc(planksAcc, wood.wood, Math.ceil(doorItems / 3) * 6, srcName);
        } else if (wood.kind === "trapdoor") {
          addAcc(planksAcc, wood.wood, Math.ceil(qty / 2) * 6, srcName);
        } else if (wood.kind === "fence") {
          const batches = Math.ceil(qty / 3);
          addAcc(planksAcc, wood.wood, batches * 4, srcName);
          addRaw("minecraft:stick", batches * 2, srcName);
        } else if (wood.kind === "fence_gate") {
          addAcc(planksAcc, wood.wood, qty * 2, srcName);
          addRaw("minecraft:stick", qty * 4, srcName);
        } else if (wood.kind === "button") {
          addAcc(planksAcc, wood.wood, qty, srcName);
        } else if (wood.kind === "pressure_plate") {
          addAcc(planksAcc, wood.wood, qty * 2, srcName);
        } else if (wood.kind === "sign") {
          const batches = Math.ceil(qty / 3);
          addAcc(planksAcc, wood.wood, batches * 6, srcName);
          addRaw("minecraft:stick", batches, srcName);
        }
        return;
      }

      // 6. Металлы, медь, свет и спецблоки
      if (shortId === "iron_block") { addRaw("minecraft:iron_ingot", qty * 9, srcName); return; }
      if (shortId === "iron_bars") { addRaw("minecraft:iron_ingot", Math.ceil(qty / 16) * 6, srcName); return; }
      if (shortId === "iron_door") { addRaw("minecraft:iron_ingot", Math.ceil(Math.ceil(qty / 2) / 3) * 6, srcName); return; }
      if (shortId === "iron_trapdoor") { addRaw("minecraft:iron_ingot", qty * 4, srcName); return; }
      if (shortId === "chain") { addRaw("minecraft:iron_ingot", Math.ceil((qty * 11) / 9), srcName); return; }
      if (shortId === "gold_block") { addRaw("minecraft:gold_ingot", qty * 9, srcName); return; }
      if (shortId.includes("lightning_rod")) {
        addRaw("minecraft:copper_ingot", qty * 3, srcName);
        if (shortId.startsWith("waxed_")) addRaw("minecraft:honeycomb", qty, srcName);
        return;
      }
      if (shortId.includes("copper")) {
        const isWaxed = shortId.startsWith("waxed_");
        const isCut = shortId.includes("cut_copper");
        const isSlab = shortId.endsWith("_slab");
        const blocksNeeded = isSlab ? Math.ceil(qty / 2) : qty;
        const copperBlocks = isCut ? Math.ceil(blocksNeeded / 4) : blocksNeeded;
        addRaw("minecraft:copper_ingot", copperBlocks * 9, srcName);
        if (isWaxed) addRaw("minecraft:honeycomb", qty, srcName);
        return;
      }
      if (shortId === "sea_lantern") {
        addRaw("minecraft:prismarine_shard", qty * 4, srcName);
        addRaw("minecraft:prismarine_crystals", qty * 5, srcName);
        return;
      }
      if (shortId === "glowstone") { addRaw("minecraft:glowstone_dust", qty * 4, srcName); return; }
      if (shortId === "lantern" || shortId === "soul_lantern") {
        addRaw("minecraft:iron_ingot", Math.ceil((qty * 8) / 9), srcName);
        addRaw("minecraft:torch", qty, srcName);
        return;
      }
      if (shortId === "packed_ice") { addRaw("minecraft:ice", qty * 9, srcName); return; }
      if (shortId === "blue_ice") { addRaw("minecraft:ice", qty * 81, srcName); return; }
      if (shortId === "bookshelf") {
        addAcc(planksAcc, "oak", qty * 6, srcName);
        addRaw("minecraft:book", qty * 3, srcName);
        return;
      }
      if (shortId === "ladder") { addRaw("minecraft:stick", Math.ceil(qty / 3) * 7, srcName); return; }

      // 7. Камень, сланец, кирпич, песчаник, кварц, чернит и их ступени/плиты/ограды
      if (resolveStoneBase(shortId, qty, srcName)) return;

      // 8. Всё остальное оставляем как есть (листва, земля, гравий, маяк, квампа и т.д.)
      addRaw(fullId, qty, "", item.name, fullId);
    });

    // Сворачиваем накопленные доски в брёвна (1 бревно = 4 доски; бамбук 1 блок = 2 доски)
    planksAcc.forEach((rec, wood) => {
      const wInfo = RAW_WOOD_TYPES[wood];
      const perLog = wood === "bamboo" ? 2 : 4;
      const logs = Math.ceil(rec.qty / perLog);
      addRaw(wInfo.log, logs, [...rec.sources][0] || "", wInfo.logName, wInfo.log);
      const entry = rawMap.get(wInfo.log);
      if (entry) rec.sources.forEach((s) => entry.sources.add(s));
    });

    // Сворачиваем накопленный бетон (8 блоков = 4 песка + 4 гравия + 1 краситель)
    concreteAcc.forEach((rec, color) => {
      const batches = Math.ceil(rec.qty / 8);
      const srcArr = [...rec.sources];
      addRaw("minecraft:sand", batches * 4, srcArr[0] || "");
      addRaw("minecraft:gravel", batches * 4, srcArr[0] || "");
      addRaw(`minecraft:${color}_dye`, batches, srcArr[0] || "");
      [rawMap.get("minecraft:sand"), rawMap.get("minecraft:gravel"), rawMap.get(`minecraft:${color}_dye`)].forEach((e) => {
        if (e) srcArr.forEach((s) => e.sources.add(s));
      });
    });

    // Сворачиваем накопленное стекло (1 стекло = 1 песок + 1 переплавка; окрашенное + 1 краситель на 8 шт.)
    glassAcc.forEach((rec, color) => {
      const srcArr = [...rec.sources];
      addRaw("minecraft:sand", rec.qty, srcArr[0] || "");
      const sandEntry = rawMap.get("minecraft:sand");
      if (sandEntry) srcArr.forEach((s) => sandEntry.sources.add(s));
      totalSmelts += rec.qty;
      if (color !== "__clear__") {
        addRaw(`minecraft:${color}_dye`, Math.ceil(rec.qty / 8), srcArr[0] || "");
        const dyeEntry = rawMap.get(`minecraft:${color}_dye`);
        if (dyeEntry) srcArr.forEach((s) => dyeEntry.sources.add(s));
      }
    });

    // Сворачиваем шерсть (стрижка цветных овец — напрямую в шерсть)
    woolAcc.forEach((rec, color) => {
      const woolId = `minecraft:${color}_wool`;
      const srcArr = [...rec.sources];
      addRaw(woolId, rec.qty, srcArr[0] || "", BLOCK_NAMES_RU[woolId] || null, woolId);
      const entry = rawMap.get(woolId);
      if (entry) srcArr.forEach((s) => entry.sources.add(s));
    });

    const items = [];
    let total = 0;
    rawMap.forEach((entry) => {
      if (entry.qty <= 0) return;
      total += entry.qty;
      const srcList = [...entry.sources].filter((s) => s && s !== entry.name);
      items.push({
        id: entry.id,
        name: entry.name,
        swatch: entry.swatch,
        qty: entry.qty,
        sourcesText: srcList.length ? `для: ${srcList.slice(0, 3).join(", ")}${srcList.length > 3 ? ` +${srcList.length - 3}` : ""}` : entry.id
      });
    });
    items.sort((a, b) => b.qty - a.qty);
    const smeltCoal = totalSmelts > 0 ? Math.ceil(totalSmelts / 8) : 0;
    return { items, total, totalSmelts, smeltCoal };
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

  function renderBomPanel() {
    const { items, total, digTotal } = computeBom(state.bomScope);
    const isRaw = state.bomMode === "raw";

    if (els.bomDigSummaryRow) { els.bomDigSummaryRow.hidden = digTotal <= 0; if (els.bomDigTotalSummary) els.bomDigTotalSummary.textContent = `${digTotal} шт.`; }
    els.clearHighlightBtn.hidden = !state.highlightKey;
    if (els.bomDigSection) {
      els.bomDigSection.hidden = digTotal <= 0;
      if (digTotal > 0) {
        els.bomDigQty.textContent = String(digTotal);
        els.bomDigStacks.textContent = formatStacks(digTotal);
        els.bomDigRow.classList.toggle("is-selected", state.highlightKey === "__DIG__");
      }
    }

    if (isRaw) {
      const raw = computeRawMaterials(items);
      if (els.bomTotalLabel) els.bomTotalLabel.textContent = "Добыть сырья:";
      els.bomTotal.textContent = `${raw.total} шт.`;
      els.bomStacks.textContent = formatStacks(raw.total);
      if (els.bomSmeltSummaryRow) {
        els.bomSmeltSummaryRow.hidden = raw.smeltCoal <= 0;
        if (els.bomSmeltCoal) els.bomSmeltCoal.textContent = `${raw.smeltCoal} шт. (${formatStacks(raw.smeltCoal)})`;
      }
      if (els.bomHint) {
        els.bomHint.textContent = "Исходное сырьё для выживания (камнерез 1:1 / 2:1, крафт дерева округлён вверх, 1 уголь = 8 переплавок).";
      }
      if (raw.items.length === 0) {
        els.bomList.innerHTML = `<p class="panel-hint">${digTotal > 0 ? "В этом объёме только выемка грунта." : "Нет ресурсов для расчёта."}</p>`;
        return;
      }
      els.bomList.innerHTML = raw.items.map((item) => `
        <div class="bom-row bom-row--raw" title="${escapeHtml(item.sourcesText)}">
          <span class="bom-swatch" style="${escapeHtml(getBlockSwatchStyle(item.swatch, "wall", true))}"></span>
          <span class="bom-info"><span class="bom-name">${escapeHtml(item.name)}</span><span class="bom-id">${escapeHtml(item.sourcesText)}</span></span>
          <span class="bom-qty">${item.qty}<span class="bom-stacks">${escapeHtml(formatStacks(item.qty))}</span></span>
        </div>`).join("");
      return;
    }

    if (els.bomTotalLabel) els.bomTotalLabel.textContent = "Поставить:";
    els.bomTotal.textContent = `${total} шт.`;
    els.bomStacks.textContent = formatStacks(total);
    if (els.bomSmeltSummaryRow) els.bomSmeltSummaryRow.hidden = true;
    if (els.bomHint) {
      els.bomHint.textContent = "Нажмите на материал, чтобы подсветить его на чертеже и в 3D.";
    }
    if (items.length === 0) {
      els.bomList.innerHTML = `<p class="panel-hint">${digTotal > 0 ? "В этом объёме только выемка грунта." : "Нет блоков для установки."}</p>`;
      return;
    }
    els.bomList.innerHTML = items.map((item) => `
      <button type="button" class="bom-row ${state.highlightKey === item.key ? "is-selected" : ""}" data-bom-key="${escapeHtml(item.key)}">
        <span class="bom-swatch" style="${escapeHtml(getBlockSwatchStyle(item.block, item.role, true))}"></span>
        <span class="bom-info"><span class="bom-name">${escapeHtml(item.name)}</span><span class="bom-id">${escapeHtml(item.block)}</span></span>
        <span class="bom-qty">${item.qty}<span class="bom-stacks">${escapeHtml(formatStacks(item.qty))}</span></span>
      </button>`).join("");
  }

  function renderDesignPanel() {
    if (!els.designGroupsList) return;
    const groups = state.model?.materials || [];
    if (groups.length === 0) {
      els.designGroupsList.innerHTML = `<p class="panel-hint">Для этого проекта пока не заданы сменные варианты блоков (секция <code>materials</code> в JSON).</p>`;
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
            ${grp.options.map((opt) => `
              <button type="button" class="design-opt ${opt.id === curId ? "is-selected" : ""}" data-mat-group="${escapeHtml(grp.id)}" data-mat-opt="${escapeHtml(opt.id)}">
                <span class="design-opt__swatch" style="${escapeHtml(getBlockSwatchStyle(opt.preview, "wall", true))}"></span>
                <span class="design-opt__label">${escapeHtml(opt.label)}</span>
              </button>`).join("")}
          </div>
        </div>`;
    }).join("");
    if (els.resetDesignBtn) els.resetDesignBtn.hidden = !hasCustom;
  }

  function renderInfoPanel() {
    const m = state.model;
    if (!m) { els.infoPane.innerHTML = `<p class="panel-hint">Откройте JSON-файл, чтобы увидеть параметры проекта.</p>`; return; }
    const videoUrl = safeUrl(m.media?.videoUrl), refs = Array.isArray(m.media?.references) ? m.media.references : [];
    const tagsHtml = m.tags.length ? `<div class="info-tags">${m.tags.map((t) => `<span>#${escapeHtml(t)}</span>`).join("")}</div>` : "";
    const videoBtn = videoUrl ? `<a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--small btn--crimson" style="width:100%;">Смотреть на YouTube</a>` : "";
    const refsHtml = refs.length ? `<div class="info-refs">${refs.map((r, i) => {
      const img = safeUrl(r.image || r.src, true), src = safeUrl(r.sourceUrl || r.source), title = r.title || r.caption || `Референс ${i + 1}`;
      return `<div class="info-ref-card">${img ? `<button type="button" class="info-ref-btn" data-lb-img="${escapeHtml(img)}" data-lb-title="${escapeHtml(title)}" data-lb-src="${escapeHtml(src)}"><img src="${escapeHtml(img)}" alt="${escapeHtml(title)}" loading="lazy" /></button>` : ""}<div class="info-ref-meta"><span>${escapeHtml(title)}</span>${src ? `<a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer">Источник ↗</a>` : ""}</div></div>`;
    }).join("")}</div>` : `<p class="panel-hint">Общие референсы не добавлены.</p>`;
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
      ${refsHtml}`;
    document.getElementById("downloadCurrentJsonBtn")?.addEventListener("click", downloadCurrentJson);
    document.getElementById("resetProgressBtn")?.addEventListener("click", resetProgress);
  }

  function downloadCurrentJson() {
    if (!state.model) return;
    const blob = new Blob([JSON.stringify(state.model.rawJson || {}, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = `${state.model.id || "guide"}.json`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  function selectStep(idx) {
    if (!state.model) return;
    state.activeStepIdx = Math.max(0, Math.min(state.model.steps.length - 1, idx));
    state.highlightKey = null; cachedBufKey = ""; cachedTopKey = ""; cachedOrthoKey = "";
    syncSliceControls(); renderLayersPanel(); renderStepGuideCard(); renderBomPanel(); scheduleRender(); sync3dScene(false);
  }

  function applyViewMode(mode) {
    const is3d = mode === "3d";
    if (is3d && !ensureViewer3D()) return;
    state.viewMode = mode;
    document.querySelectorAll("[data-view-mode]").forEach((b) => b.classList.toggle("is-active", b.dataset.viewMode === mode));
    if (els.viewsBar) els.viewsBar.hidden = mode !== "views";
    if (els.toolbar3d) els.toolbar3d.hidden = !is3d;
    if (els.hint3d) els.hint3d.hidden = !is3d;
    if (els.canvas) els.canvas.hidden = is3d;
    if (els.cad3dCanvas) els.cad3dCanvas.hidden = !is3d;
    if (els.rulerBtn) {
      els.rulerBtn.disabled = is3d;
      if (is3d && state.rulerMode) toggleRulerMode(false);
    }
    if (mode === "views") syncOrthoCutControls();
    if (is3d) {
      sync3dControls();
      sync3dScene(true);
      viewer3d.resize();
      viewer3d.render();
      if (els.zoomPct) els.zoomPct.textContent = `${viewer3d.getZoomPct()}%`;
      if (els.hudBlock) els.hudBlock.textContent = "Наведите на 3D-модель";
    }
    state.rulerStart = null; state.rulerEnd = null; state.rulerLocked = false;
    renderBomPanel();
    if (!is3d) fitToScreen();
  }

  function preloadAllModelTextures(model) {
    const te = texEngine();
    if (!te?.preloadPalette) return;
    const combined = { ...model.palette, __gGrass: { block: "minecraft:grass_block", role: "park" }, __gDirt: { block: "minecraft:dirt", role: "floor" } }; let idx = 0;
    (model.materials || []).forEach((g) => g.options.forEach((opt) => {
      if (opt.preview) combined[`__m${idx++}`] = { block: opt.preview, role: "wall" };
      Object.values(opt.palette || {}).forEach((p) => { if (p?.block) combined[`__m${idx++}`] = { block: p.block, role: p.role || "wall" }; });
    }));
    te.preloadPalette(combined);
  }

  function applyModel(model, warnings = []) {
    clearRenderCaches(); cachedBuf = null; cachedBufKey = "";
    state.model = model; state.activeStepIdx = 0;
    state.progress = loadProgress(model.id);
    state.materialChoices = loadDesignChoices(model);
    if (model.applyMaterialChoices) model.applyMaterialChoices(state.materialChoices);
    state.sliceYAuto = true; state.sliceY = model.minY;
    state.orthoCutEnabled = false; state.orthoCutValue = 0; state.cut3dEnabled = false; state.cut3dValue = model.maxY;
    state.highlightKey = null; state.rulerStart = null; state.rulerEnd = null; state.rulerLocked = false; state.onionRef = "auto";
    if (els.stageEmpty) els.stageEmpty.hidden = true;
    preloadAllModelTextures(model);
    syncSliceControls(); syncOrthoCutControls(); sync3dControls(); renderTopBar(); renderLayersPanel();
    renderStepGuideCard(); renderBomPanel(); renderDesignPanel(); renderInfoPanel(); if (state.viewMode === "3d") { sync3dScene(true); viewer3d?.fit(false); } else fitToScreen();
    if (warnings.length) showToast(`Загружено с предупреждениями (${warnings.length}): ${warnings[0]}`, false, 6000);
  }

  // Экспорт PNG
  function drawSkewedBadge(c, x, y, scale) {
    const th = T(); c.save(); c.translate(x, y); c.rotate((-3.5 * Math.PI) / 180);
    c.transform(1, 0, Math.tan((-12 * Math.PI) / 180), 1, 0, 0);
    c.font = `900 ${Math.round(20 * scale)}px "Montserrat", system-ui, sans-serif`;
    const text = "NESTEYS BUILD", padX = 18 * scale, boxW = c.measureText(text).width + padX * 2, boxH = 38 * scale;
    c.fillStyle = th.panel; c.fillRect(0, 0, boxW, boxH);
    c.strokeStyle = th.border; c.lineWidth = Math.max(1.5, 2 * scale); c.strokeRect(0, 0, boxW, boxH);
    c.fillStyle = th.yellowFill; c.fillRect(0, 0, 6 * scale, boxH);
    c.save(); c.transform(1, 0, Math.tan((12 * Math.PI) / 180), 1, 0, 0);
    c.strokeStyle = th.border; c.lineWidth = Math.max(1.1, 1.4 * scale);
    c.textBaseline = "middle"; c.textAlign = "left"; c.strokeText(text, padX + 4 * scale, boxH / 2 + 1 * scale);
    c.restore(); c.restore();
  }

  function renderExportCanvas(targetCanvas, isPreview = false) {
    if (!state.model) return;
    const th = T(), opts = state.exportOpts, m = state.model, step = getActiveStep(), isViews = state.viewMode === "views";
    const proj = isViews ? getOrthoProjection(state.orthoDir, state.orthoCutEnabled, state.orthoCutValue) : null;
    const drawW0 = isViews && proj ? proj.projW : m.dimensions.x, drawH0 = isViews && proj ? proj.projH : m.dimensions.z;
    const { items, digTotal } = computeBom(state.bomScope);
    let outW, outH;
    if (opts.preset === "1920x1080") { outW = 1920; outH = 1080; }
    else if (opts.preset === "3840x2160") { outW = 3840; outH = 2160; }
    else {
      const bc = Math.max(drawW0, drawH0) > 200 ? (opts.preset === "auto-4x" ? 8 : 5) : (opts.preset === "auto-4x" ? 48 : 30);
      outW = Math.min(4096, Math.max(960, Math.round(drawW0 * bc + 218)));
      outH = Math.min(4096, Math.max(600, Math.round(drawH0 * bc + 370)));
    }
    const scale = isPreview ? Math.min(1, 860 / outW) : 1;
    targetCanvas.width = Math.round(outW * scale); targetCanvas.height = Math.round(outH * scale);
    const g = targetCanvas.getContext("2d"); g.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    g.save(); g.scale(scale, scale);
    const uiScale = outW >= 3000 ? 1.7 : outW >= 1800 ? 1.15 : 1;
    if (!opts.transparent) {
      g.fillStyle = th.bg; g.fillRect(0, 0, outW, outH);
      const bs = 24 * uiScale; g.strokeStyle = th.bgGridLine; g.lineWidth = 1; g.beginPath();
      for (let x = 0; x < outW; x += bs) { g.moveTo(x, 0); g.lineTo(x, outH); }
      for (let y = 0; y < outH; y += bs) { g.moveTo(0, y); g.lineTo(outW, y); }
      g.stroke();
    }
    const margin = 20 * uiScale;
    if (opts.showFrame) {
      const fx = margin, fy = margin, fw = outW - margin * 2, fh = outH - margin * 2, c = 18 * uiScale;
      g.strokeStyle = th.gridMajor; g.lineWidth = 2 * uiScale; g.strokeRect(fx, fy, fw, fh);
      g.strokeStyle = th.border; g.lineWidth = 3 * uiScale; g.beginPath();
      g.moveTo(fx, fy + c); g.lineTo(fx, fy); g.lineTo(fx + c, fy);
      g.moveTo(fx + fw - c, fy); g.lineTo(fx + fw, fy); g.lineTo(fx + fw, fy + c);
      g.moveTo(fx, fy + fh - c); g.lineTo(fx, fy + fh); g.lineTo(fx + c, fy + fh);
      g.moveTo(fx + fw - c, fy + fh); g.lineTo(fx + fw, fy + fh); g.lineTo(fx + fw, fy + fh - c); g.stroke();
    }
    if (opts.showBadge) drawSkewedBadge(g, margin + 22 * uiScale, margin + 28 * uiScale, 0.9 * uiScale);
    if (opts.showFrame) {
      const DN = { top: "ВИД СВЕРХУ", front: "ВИД СПЕРЕДИ", back: "ВИД СЗАДИ", left: "ВИД СЛЕВА", right: "ВИД СПРАВА" };
      const sub = state.viewMode === "3d" ? `3D-МОДЕЛЬ · ШАГ ${step.idx + 1}: ${step.title.toUpperCase().slice(0, 28)}` : isViews ? `${DN[state.orthoDir]} · ${m.dimensions.x}×${m.dimensions.z} БЛ.` : `ШАГ ${step.idx + 1}: ${step.title.toUpperCase().slice(0, 34)} · Y:${formatElevation(step.yStart)}..${formatElevation(step.yEnd)}`;
      g.save(); g.textAlign = "right"; g.textBaseline = "top"; g.fillStyle = th.text;
      g.font = `900 ${Math.round(22 * uiScale)}px "Montserrat", system-ui, sans-serif`; g.fillText(m.title.toUpperCase(), outW - margin - 22 * uiScale, margin + 18 * uiScale);
      g.fillStyle = th.yellow; g.font = `700 ${Math.round(13 * uiScale)}px "JetBrains Mono", monospace`; g.fillText(sub, outW - margin - 22 * uiScale, margin + 48 * uiScale);
      g.restore();
    }
    const showAxes = !isViews && state.viewMode === "blueprint" && state.showAxes && m.axes;
    const ap = showAxes ? 44 * uiScale : 0;
    const tSp = margin + (opts.showFrame || opts.showBadge ? 92 * uiScale : 24 * uiScale) + ap;
    const bSp = margin + (opts.showLegend ? 102 * uiScale : 30 * uiScale);
    const sSp = margin + 52 * uiScale + ap;
    let cell = Math.min(Math.max(100, outW - sSp * 2) / drawW0, Math.max(100, outH - tSp - bSp) / drawH0);
    if (cell >= 4) cell = Math.floor(cell);
    const ox = Math.round((outW - drawW0 * cell) / 2), oy = Math.round(tSp + (Math.max(100, outH - tSp - bSp) - drawH0 * cell) / 2);

    if (state.viewMode === "3d" && viewer3d) {
      const snap = viewer3d.captureCanvas();
      if (snap && snap.width > 0 && snap.height > 0) {
        const boxW = Math.max(100, outW - sSp * 2), boxH = Math.max(100, outH - tSp - bSp);
        const k = Math.min(boxW / snap.width, boxH / snap.height);
        const dw = Math.round(snap.width * k), dh = Math.round(snap.height * k);
        const dx = Math.round((outW - dw) / 2), dy = Math.round(tSp + (boxH - dh) / 2);
        g.drawImage(snap, dx, dy, dw, dh);
        g.strokeStyle = th.border; g.lineWidth = 1.5 * uiScale; g.strokeRect(dx, dy, dw, dh);
      }
    } else if (isViews && proj) drawOrthoView(g, proj, ox, oy, cell, { style: state.orthoStyle, uiScale });
    else {
      const { grid, digGrid } = getPlanGrids(state.displayScope, state.activeStepIdx);
      if (!opts.transparent) { g.fillStyle = th.canvasBg; g.fillRect(ox, oy, m.dimensions.x * cell, m.dimensions.z * cell); }
      drawGrid(g, m.dimensions.x, m.dimensions.z, ox, oy, cell, { showMinor: true, showMajor: true, overBlocks: false });
      if (opts.showOnion && state.displayScope === "step") {
        const onion = getOnionStep();
        if (onion) { const og = getPlanGrids("step", onion.idx); drawLayerCells(g, onion, og.grid, null, m.palette, m.dimensions, ox, oy, cell, { mode: "blueprint", isOnion: true, opacity: state.onionOpacity, showShaftLabels: false, showFurniture: false, uiScale, cacheTag: `eo-${onion.idx}` }); }
      }
      drawLayerCells(g, step, grid, digGrid, m.palette, m.dimensions, ox, oy, cell, { mode: state.viewMode, isOnion: false, opacity: 1, showShaftLabels: true, showFurniture: state.showFurniture, uiScale, cacheTag: `ex-${state.activeStepIdx}` });
      drawGrid(g, m.dimensions.x, m.dimensions.z, ox, oy, cell, { showMinor: state.viewMode === "blocks" && state.showGrid, showMajor: state.showMajorGrid, overBlocks: true });
      if (showAxes) drawBuildingAxes(g, m.axes, m.dimensions, ox, oy, cell, uiScale);
      if (opts.showFrame) drawRulers(g, m.dimensions.x, m.dimensions.z, ox, oy, cell, uiScale, { skipTopLeft: showAxes });
    }

    if (opts.showLegend && (items.length > 0 || digTotal > 0)) {
      const lx = margin + 22 * uiScale, ly = outH - margin - 78 * uiScale, lw = outW - (margin + 22 * uiScale) * 2, lh = 58 * uiScale;
      g.fillStyle = opts.transparent ? th.overlayBg : th.panel; g.fillRect(lx, ly, lw, lh);
      g.strokeStyle = th.gridMajor; g.lineWidth = 1.5 * uiScale; g.strokeRect(lx, ly, lw, lh);
      let cx = lx + 16 * uiScale; const cy = ly + lh / 2, sw = 16 * uiScale;
      g.font = `700 ${Math.round(12 * uiScale)}px "JetBrains Mono", monospace`; g.textBaseline = "middle"; g.textAlign = "left";
      if (digTotal > 0) {
        const txt = `Выемка (${digTotal})`;
        g.fillStyle = th.dig; g.fillRect(cx, cy - sw / 2, sw, sw); g.strokeStyle = th.border; g.lineWidth = 1; g.strokeRect(cx, cy - sw / 2, sw, sw);
        g.fillStyle = th.text; g.fillText(txt, cx + sw + 8 * uiScale, cy + 1); cx += sw + g.measureText(txt).width + 26 * uiScale;
      }
      for (const item of items.slice(0, 7)) {
        const txt = `${item.name} (${item.qty})`, tw = g.measureText(txt).width;
        if (cx + sw + 8 * uiScale + tw + 20 * uiScale > lx + lw) break;
        const tile = isPipeEntry(item) ? null : getTileCanvas(item.block, item.role, "top");
        if (tile) { g.imageSmoothingEnabled = false; g.drawImage(tile, cx, cy - sw / 2, sw, sw); }
        else { g.fillStyle = getSwatchColor(item.key); g.fillRect(cx, cy - sw / 2, sw, sw); }
        g.strokeStyle = th.border; g.lineWidth = 1; g.strokeRect(cx, cy - sw / 2, sw, sw);
        g.fillStyle = th.text; g.fillText(txt, cx + sw + 8 * uiScale, cy + 1); cx += sw + tw + 26 * uiScale;
      }
    }
    g.restore();
  }

  function openExportModal() { if (!state.model) return; els.exportModal.hidden = false; document.body.classList.add("modal-open"); renderExportCanvas(els.exportPreviewCanvas, true); }
  function closeExportModal() { els.exportModal.hidden = true; document.body.classList.remove("modal-open"); }

  async function doExportDownload() {
    if (!state.model) return;
    if (document.fonts?.ready) await document.fonts.ready;
    const off = document.createElement("canvas"); renderExportCanvas(off, false);
    off.toBlob((blob) => {
      if (!blob) { showToast("Не удалось сформировать PNG.", true); return; }
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = `nesteys-${state.model.id}-${state.viewMode === "3d" ? `3d-${getActiveStep().id}` : state.viewMode === "views" ? `view-${state.orthoDir}` : getActiveStep().id}.png`;
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); showToast("PNG сохранён!");
    }, "image/png");
  }

  // Загрузка файлов и проектов
  async function handleZipPackFile(file) {
    const te = texEngine();
    if (!te?.loadResourcePackZip) { showToast("Движок текстур (js/textures.js) не подключён.", true, 5000); return; }
    showToast(`Распаковка пака «${file.name}»…`, false, 0);
    try {
      const res = await te.loadResourcePackZip(file);
      swatchDataUrlCache.clear(); updateTexPackUi();
      showToast(`Подключён ресурспак «${res.packName}» (${res.count} текстур)!`, false, 5000);
    } catch (err) { showToast(err.message || "Не удалось прочитать ZIP ресурспак.", true, 6000); }
  }

  async function handleFile(file) {
    if (!file) return;
    if (String(file.name || "").toLowerCase().endsWith(".zip")) { await handleZipPackFile(file); return; }
    const imp = window.NesteysCAD.importers.findByFilename(file.name);
    if (!imp) { showToast(`Формат «${file.name}» не поддерживается. Нужен .json или .zip.`, true, 6000); return; }
    try { const { model, warnings } = await imp.parseFile(file); applyModel(model, warnings); showToast(`Открыт гайд: ${model.title}`); }
    catch (err) { showToast(err.message || "Ошибка чтения файла.", true, 6000); }
  }

  function loadSampleGuide() {
    const imp = window.NesteysCAD.importers.findByFilename("file.json"), sample = window.NesteysCAD.SAMPLE_GUIDE;
    if (!imp || !sample) return;
    const { model, warnings } = imp.parseObject(sample);
    applyModel(model, warnings); showToast("Открыт пример формата v3.2.");
  }

  async function loadInitialBlueprint() {
    const reqId = new URLSearchParams(window.location.search).get("id");
    const imp = window.NesteysCAD.importers.findByFilename("file.json");
    try {
      const res = await fetchNoCache("data/index.json");
      if (!res.ok) throw new Error();
      const list = (await res.json()).blueprints || [];
      const entry = reqId ? list.find((bp) => bp.id === reqId) : list[0];
      if (entry?.file) {
        const url = safeUrl(entry.file, true), bpRes = await fetchNoCache(url);
        if (!bpRes.ok) throw new Error();
        const { model, warnings } = await imp.parseObjectAsync(await bpRes.json(), url);
        if (!model.media.videoUrl && entry.videoUrl) model.media.videoUrl = entry.videoUrl;
        applyModel(model, warnings); return;
      }
      if (els.stageEmpty) els.stageEmpty.hidden = false;
      renderTopBar(); renderLayersPanel(); renderStepGuideCard(); renderBomPanel(); renderDesignPanel(); renderInfoPanel();
      if (reqId) showToast(`Гайд «${reqId}» не найден в каталоге.`, true, 5000);
    } catch (_) {
      if (els.stageEmpty) els.stageEmpty.hidden = false;
      renderTopBar(); renderLayersPanel(); renderStepGuideCard(); renderBomPanel(); renderDesignPanel(); renderInfoPanel();
    }
  }

  function openLightbox(src, caption, sourceUrl) {
    if (!src) return;
    document.getElementById("refLightboxImg").src = src;
    document.getElementById("refLightboxCaption").textContent = caption || "Фото";
    const s = document.getElementById("refLightboxSource");
    if (sourceUrl) { s.href = sourceUrl; s.hidden = false; } else s.hidden = true;
    els.refLightbox.hidden = false;
  }

  function setMobileDrawer(side, open) {
    const p = side === "left" ? els.leftPanel : els.rightPanel, o = side === "left" ? els.rightPanel : els.leftPanel;
    if (!p || !o) return;
    o.classList.remove("is-open"); p.classList.toggle("is-open", open); els.drawerBackdrop.classList.toggle("is-open", open);
  }

  function closeAllDrawers() { els.leftPanel.classList.remove("is-open"); els.rightPanel.classList.remove("is-open"); els.drawerBackdrop.classList.remove("is-open"); }

  function toggleDesktopPanel(side) {
    const p = side === "left" ? els.leftPanel : els.rightPanel;
    const b = document.getElementById(side === "left" ? "toggleLeftDesktop" : "toggleRightDesktop");
    if (!p) return;
    const c = p.classList.toggle("is-collapsed");
    if (b) b.classList.toggle("is-active", !c);
    setTimeout(scheduleRender, 20);
  }

  function toggleRulerMode(force) {
    state.rulerMode = force !== undefined ? force : !state.rulerMode;
    els.rulerBtn.classList.toggle("is-active", state.rulerMode);
    els.canvas.classList.toggle("is-ruler", state.rulerMode);
    if (!state.rulerMode) { state.rulerStart = null; state.rulerEnd = null; state.rulerLocked = false; scheduleRender(); }
  }

  function updateHoverHud(cx, cy) {
    const cell = screenToCell(cx, cy);
    state.hoverCell = cell;
    if (!cell || !state.model) { els.hudCoords.textContent = "X:--  Z:--"; els.hudBlock.textContent = "Наведите на чертёж"; return; }
    if (state.viewMode === "views") {
      const proj = getOrthoProjection(state.orthoDir, state.orthoCutEnabled, state.orthoCutValue);
      if (!proj) return;
      const i = cell.v * proj.projW + cell.u, e = state.model.palette[proj.keys[i]];
      els.hudCoords.textContent = state.orthoDir === "top" ? `X:${cell.u}  Z:${cell.v}` : `${state.orthoDir === "left" || state.orthoDir === "right" ? "Z" : "X"}:${cell.u}  Y:${formatElevation(proj.maxY - cell.v)}`;
      els.hudBlock.textContent = e && e.role !== "air" ? `${blockReadableName(e.block, e)} (${e.block})` : (proj.digMask[i] ? "Выемка грунта" : "Пусто");
    } else {
      const { grid, digGrid } = getPlanGrids(state.displayScope, state.activeStepIdx);
      const i = cell.v * state.model.dimensions.x + cell.u, e = state.model.palette[grid[i]];
      els.hudCoords.textContent = `X:${cell.u}  Z:${cell.v}${state.sliceYAuto ? "" : `  Y:${formatElevation(state.sliceY)}`}`;
      els.hudBlock.textContent = e && e.role !== "air" ? `${blockReadableName(e.block, e)} (${ROLE_LABELS[e.role] || e.role})` : (digGrid?.[i] === 1 ? "Выемка грунта" : "Пусто");
      const step = getActiveStep();
      if (state.viewMode === "blueprint" && state.showFurniture && step && window.NesteysCAD?.furniture2d) {
        const f = window.NesteysCAD.furniture2d.findAt(step.furniture, cell.u, cell.v);
        if (f) els.hudBlock.textContent += ` · План: ${window.NesteysCAD.furniture2d.getLabel(f)}`;
      }
    }
    if (state.rulerMode && state.rulerStart && !state.rulerLocked) state.rulerEnd = cell;
  }

  function bindCanvasInteractions() {
    let isPanning = false, lastX = 0, lastY = 0, pinchDist = 0;
    els.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    els.canvas.addEventListener("mousedown", (e) => {
      if (state.rulerMode && e.button === 0) {
        const c = screenToCell(e.clientX, e.clientY); if (!c) return;
        if (!state.rulerStart || state.rulerLocked) { state.rulerStart = c; state.rulerEnd = c; state.rulerLocked = false; }
        else { state.rulerEnd = c; state.rulerLocked = true; }
        scheduleRender(); return;
      }
      if (e.button === 0 || e.button === 1 || e.button === 2) { isPanning = true; lastX = e.clientX; lastY = e.clientY; els.canvas.classList.add("is-panning"); }
    });
    window.addEventListener("mousemove", (e) => {
      if (isPanning) { state.camera.x += e.clientX - lastX; state.camera.y += e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; scheduleRender(); return; }
      updateHoverHud(e.clientX, e.clientY); scheduleRender();
    });
    window.addEventListener("mouseup", () => { isPanning = false; els.canvas.classList.remove("is-panning"); });
    els.canvas.addEventListener("wheel", (e) => {
      e.preventDefault(); const r = els.canvas.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });

    els.canvas.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        const t = e.touches[0]; updateHoverHud(t.clientX, t.clientY);
        if (state.rulerMode) {
          const c = screenToCell(t.clientX, t.clientY);
          if (c) { if (!state.rulerStart || state.rulerLocked) { state.rulerStart = c; state.rulerEnd = c; state.rulerLocked = false; } else { state.rulerEnd = c; state.rulerLocked = true; } scheduleRender(); }
          return;
        }
        isPanning = true; lastX = t.clientX; lastY = t.clientY;
      } else if (e.touches.length === 2) { isPanning = false; pinchDist = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY); }
    }, { passive: true });
    els.canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      if (e.touches.length === 1 && isPanning) { state.camera.x += e.touches[0].clientX - lastX; state.camera.y += e.touches[0].clientY - lastY; lastX = e.touches[0].clientX; lastY = e.touches[0].clientY; scheduleRender(); }
      else if (e.touches.length === 2 && pinchDist > 0) {
        const [t1, t2] = e.touches, dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY), r = els.canvas.getBoundingClientRect();
        zoomAt(dist / pinchDist, (t1.clientX + t2.clientX) / 2 - r.left, (t1.clientY + t2.clientY) / 2 - r.top); pinchDist = dist;
      }
    }, { passive: false });
    els.canvas.addEventListener("touchend", () => { isPanning = false; pinchDist = 0; });

    let dc = 0;
    window.addEventListener("dragenter", (e) => { if (e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); dc++; els.dropOverlay.hidden = false; } });
    window.addEventListener("dragover", (e) => { if (e.dataTransfer?.types?.includes("Files")) e.preventDefault(); });
    window.addEventListener("dragleave", () => { dc = Math.max(0, dc - 1); if (dc === 0) els.dropOverlay.hidden = true; });
    window.addEventListener("drop", (e) => { e.preventDefault(); dc = 0; els.dropOverlay.hidden = true; if (e.dataTransfer?.files?.[0]) handleFile(e.dataTransfer.files[0]); });
  }

  function bindUi() {
    document.querySelectorAll("[data-view-mode]").forEach((b) => b.addEventListener("click", () => applyViewMode(b.dataset.viewMode)));
    document.querySelectorAll("[data-ortho-dir]").forEach((b) => b.addEventListener("click", () => {
      state.orthoDir = b.dataset.orthoDir;
      document.querySelectorAll("[data-ortho-dir]").forEach((x) => x.classList.toggle("is-active", x === b));
      syncOrthoCutControls(); fitToScreen();
    }));
    document.querySelectorAll("[data-ortho-style]").forEach((b) => b.addEventListener("click", () => {
      state.orthoStyle = b.dataset.orthoStyle;
      document.querySelectorAll("[data-ortho-style]").forEach((x) => x.classList.toggle("is-active", x === b));
      scheduleRender();
    }));
    els.orthoCutToggle?.addEventListener("change", (e) => { state.orthoCutEnabled = e.target.checked; syncOrthoCutControls(); scheduleRender(); });
    els.orthoCutRange?.addEventListener("input", (e) => { state.orthoCutValue = Number(e.target.value); syncOrthoCutControls(); scheduleRender(); });

    document.querySelectorAll("[data-3d-preset]").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll("[data-3d-preset]").forEach((x) => x.classList.toggle("is-active", x === b));
      viewer3d?.setPreset(b.dataset["3dPreset"]);
    }));
    els.cut3dToggle?.addEventListener("change", (e) => { state.cut3dEnabled = e.target.checked; sync3dControls(); sync3dScene(false); });
    els.cut3dRange?.addEventListener("input", (e) => { state.cut3dValue = Number(e.target.value); sync3dControls(); sync3dScene(false); });
    els.ground3dToggle?.addEventListener("change", (e) => { state.showGround3d = e.target.checked; sync3dScene(false); });

    document.querySelectorAll("[data-display-scope]").forEach((b) => b.addEventListener("click", () => {
      state.displayScope = b.dataset.displayScope; cachedBufKey = ""; cachedTopKey = ""; cachedOrthoKey = "";
      renderStepGuideCard(); scheduleRender(); sync3dScene(false);
    }));

    document.getElementById("toggleLeftDesktop")?.addEventListener("click", () => toggleDesktopPanel("left"));
    document.getElementById("toggleRightDesktop")?.addEventListener("click", () => toggleDesktopPanel("right"));
    document.getElementById("toggleLeftMobile")?.addEventListener("click", () => setMobileDrawer("left", !els.leftPanel.classList.contains("is-open")));
    document.getElementById("toggleRightMobile")?.addEventListener("click", () => setMobileDrawer("right", !els.rightPanel.classList.contains("is-open")));
    els.drawerBackdrop.addEventListener("click", closeAllDrawers);
    document.getElementById("closeLeftBtn")?.addEventListener("click", () => { if (window.innerWidth <= 980) closeAllDrawers(); else toggleDesktopPanel("left"); });
    document.getElementById("closeRightBtn")?.addEventListener("click", () => { if (window.innerWidth <= 980) closeAllDrawers(); else toggleDesktopPanel("right"); });

    document.getElementById("openFileBtn")?.addEventListener("click", () => els.fileInput.click());
    document.getElementById("emptyOpenJsonBtn")?.addEventListener("click", () => els.fileInput.click());
    document.getElementById("emptyLoadSampleBtn")?.addEventListener("click", loadSampleGuide);
    els.fileInput.addEventListener("change", (e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); e.target.value = ""; });
    els.texPackInput?.addEventListener("change", (e) => { if (e.target.files?.[0]) handleZipPackFile(e.target.files[0]); e.target.value = ""; });
    els.resetTexPackBtn?.addEventListener("click", async () => {
      const te = texEngine();
      if (te?.clearResourcePack) { await te.clearResourcePack(); swatchDataUrlCache.clear(); updateTexPackUi(); showToast("Возвращены ванильные текстуры."); }
    });

    els.layerStack.addEventListener("click", (e) => { const b = e.target.closest("[data-step-idx]"); if (b) selectStep(Number(b.dataset.stepIdx)); });
    els.layerStack.addEventListener("change", (e) => { const cb = e.target.closest("[data-step-check]"); if (cb) setStepDone(cb.dataset.stepCheck, cb.checked); });
    els.prevStepBtn?.addEventListener("click", () => selectStep(state.activeStepIdx - 1));
    els.nextStepBtn?.addEventListener("click", () => selectStep(state.activeStepIdx + 1));
    els.toggleStepDoneBtn?.addEventListener("click", () => { const st = getActiveStep(); if (st) setStepDone(st.id, !isStepDone(st.id)); });

    // Закреплённая нижняя кнопка завершения шага
    els.completeStepFooterBtn?.addEventListener("click", () => {
      const m = state.model, st = getActiveStep();
      if (!m || !st) return;
      const done = isStepDone(st.id), hasNext = state.activeStepIdx < m.steps.length - 1;
      if (!done) {
        setStepDone(st.id, true);
        if (hasNext) { selectStep(state.activeStepIdx + 1); showToast(`Шаг ${st.idx + 1} завершён! Переход к следующему.`); }
        else showToast("Все шаги гайда завершены!");
      } else if (hasNext) {
        selectStep(state.activeStepIdx + 1);
      } else {
        setStepDone(st.id, false);
      }
    });

    els.stepChecklist?.addEventListener("change", (e) => { const cb = e.target.closest("[data-cl-item]"); if (cb) setChecklistDone(cb.dataset.clStep, cb.dataset.clItem, cb.checked); });
    els.stepImagesStrip?.addEventListener("click", (e) => { const b = e.target.closest("[data-lb-img]"); if (b) openLightbox(b.dataset.lbImg, b.dataset.lbTitle, b.dataset.lbSrc); });

    els.sliceYAutoToggle?.addEventListener("change", (e) => { state.sliceYAuto = e.target.checked; cachedTopKey = ""; syncSliceControls(); scheduleRender(); });
    els.sliceYRange?.addEventListener("input", (e) => { state.sliceY = Number(e.target.value); state.sliceYAuto = false; cachedTopKey = ""; syncSliceControls(); scheduleRender(); });
    document.getElementById("onionToggle")?.addEventListener("change", (e) => { state.onionEnabled = e.target.checked; scheduleRender(); });
    const ov = document.getElementById("onionOpacityVal");
    document.getElementById("onionOpacity")?.addEventListener("input", (e) => { const v = Number(e.target.value); state.onionOpacity = v / 100; if (ov) ov.textContent = `${v}%`; scheduleRender(); });
    els.onionRefSelect?.addEventListener("change", (e) => { state.onionRef = e.target.value; scheduleRender(); });
    document.getElementById("showAxesToggle")?.addEventListener("change", (e) => { state.showAxes = e.target.checked; scheduleRender(); });
    document.getElementById("showGridToggle")?.addEventListener("change", (e) => { state.showGrid = e.target.checked; scheduleRender(); });
    document.getElementById("showMajorToggle")?.addEventListener("change", (e) => { state.showMajorGrid = e.target.checked; scheduleRender(); });
    document.getElementById("showRulersToggle")?.addEventListener("change", (e) => { state.showRulers = e.target.checked; scheduleRender(); });
    document.getElementById("showShaftLabelsToggle")?.addEventListener("change", (e) => { state.showShaftLabels = e.target.checked; scheduleRender(); });
    document.getElementById("showFurnitureToggle")?.addEventListener("change", (e) => { state.showFurniture = e.target.checked; scheduleRender(); });

    document.getElementById("zoomInBtn").addEventListener("click", () => { if (state.viewMode === "3d") { viewer3d?.zoomBy(1.25); return; } const r = els.canvas.getBoundingClientRect(); zoomAt(1.3, r.width / 2, r.height / 2); });
    document.getElementById("zoomOutBtn").addEventListener("click", () => { if (state.viewMode === "3d") { viewer3d?.zoomBy(1 / 1.25); return; } const r = els.canvas.getBoundingClientRect(); zoomAt(1 / 1.3, r.width / 2, r.height / 2); });
    document.getElementById("fitBtn").addEventListener("click", fitToScreen);
    els.rulerBtn.addEventListener("click", () => toggleRulerMode());

    document.querySelectorAll("[data-itab]").forEach((btn) => btn.addEventListener("click", () => {
      const t = btn.dataset.itab;
      document.querySelectorAll("[data-itab]").forEach((b) => b.classList.toggle("is-active", b === btn));
      els.bomPane.hidden = t !== "bom";
      els.designPane.hidden = t !== "design";
      if (els.viewPane) els.viewPane.hidden = t !== "view";
      els.infoPane.hidden = t !== "info";
    }));

    document.querySelectorAll("[data-bom-scope]").forEach((b) => b.addEventListener("click", () => {
      state.bomScope = b.dataset.bomScope;
      document.querySelectorAll("[data-bom-scope]").forEach((x) => x.classList.toggle("is-active", x === b));
      renderBomPanel();
    }));

    document.querySelectorAll("[data-bom-mode]").forEach((b) => b.addEventListener("click", () => {
      state.bomMode = b.dataset.bomMode === "raw" ? "raw" : "blocks";
      document.querySelectorAll("[data-bom-mode]").forEach((x) => x.classList.toggle("is-active", x === b));
      renderBomPanel();
    }));

    els.bomDigRow?.addEventListener("click", () => { state.highlightKey = state.highlightKey === "__DIG__" ? null : "__DIG__"; renderBomPanel(); scheduleRender(); sync3dScene(false); });
    els.bomList.addEventListener("click", (e) => { const r = e.target.closest("[data-bom-key]"); if (r) { state.highlightKey = state.highlightKey === r.dataset.bomKey ? null : r.dataset.bomKey; renderBomPanel(); scheduleRender(); sync3dScene(false); } });
    els.clearHighlightBtn.addEventListener("click", () => { state.highlightKey = null; renderBomPanel(); scheduleRender(); sync3dScene(false); });
    els.designGroupsList?.addEventListener("click", (e) => { const b = e.target.closest("[data-mat-group]"); if (b) setMaterialChoice(b.dataset.matGroup, b.dataset.matOpt); });
    els.resetDesignBtn?.addEventListener("click", resetDesignChoices);

    document.getElementById("copyBomBtn").addEventListener("click", async () => {
      if (!state.model) return;
      const { items, total, digTotal } = computeBom(state.bomScope);
      const lbl = state.bomScope === "step" ? "этот шаг" : state.bomScope === "cumulative" ? "до шага" : "весь проект";
      if (state.bomMode === "raw") {
        const raw = computeRawMaterials(items);
        const lines = [`${state.model.title} — ${getActiveStep().title} (${lbl}, сырьё для выживания)`];
        if (digTotal > 0) lines.push(`Выкопать: ${digTotal} шт. (${formatStacks(digTotal)})`);
        lines.push(...raw.items.map((it) => `- ${it.name}: ${it.qty} шт. (${formatStacks(it.qty)})`));
        if (raw.smeltCoal > 0) lines.push(`Уголь для переплавки (≈): ${raw.smeltCoal} шт. (${formatStacks(raw.smeltCoal)})`);
        lines.push(`Итого сырья: ${raw.total} шт. (${formatStacks(raw.total)})`);
        try { await navigator.clipboard.writeText(lines.join("\n")); showToast("Список сырья скопирован!"); }
        catch (_) { showToast("Не удалось скопировать.", true); }
        return;
      }
      const lines = [`${state.model.title} — ${getActiveStep().title} (${lbl})`];
      if (digTotal > 0) lines.push(`Выкопать: ${digTotal} шт. (${formatStacks(digTotal)})`);
      lines.push(...items.map((it) => `- ${it.name}: ${it.qty} шт. (${formatStacks(it.qty)})`), `Итого поставить: ${total} шт. (${formatStacks(total)})`);
      try { await navigator.clipboard.writeText(lines.join("\n")); showToast("Смета скопирована!"); }
      catch (_) { showToast("Не удалось скопировать.", true); }
    });

    document.getElementById("exportPngBtn").addEventListener("click", openExportModal);
    document.getElementById("exportModalClose").addEventListener("click", closeExportModal);
    document.getElementById("exportModalBackdrop").addEventListener("click", closeExportModal);
    document.getElementById("exportDownloadBtn").addEventListener("click", doExportDownload);
    [["expTransparent", "transparent"], ["expBadge", "showBadge"], ["expFrame", "showFrame"], ["expLegend", "showLegend"], ["expOnion", "showOnion"]].forEach(([id, k]) => {
      document.getElementById(id)?.addEventListener("change", (e) => { state.exportOpts[k] = e.target.checked; renderExportCanvas(els.exportPreviewCanvas, true); });
    });
    document.getElementById("expPreset")?.addEventListener("change", (e) => { state.exportOpts.preset = e.target.value; renderExportCanvas(els.exportPreviewCanvas, true); });

    els.infoPane.addEventListener("click", (e) => { const b = e.target.closest("[data-lb-img]"); if (b) openLightbox(b.dataset.lbImg, b.dataset.lbTitle, b.dataset.lbSrc); });
    document.getElementById("refLightboxClose").addEventListener("click", () => { els.refLightbox.hidden = true; });
    els.refLightbox.addEventListener("click", (e) => { if (e.target === els.refLightbox) els.refLightbox.hidden = true; });

    window.addEventListener("keydown", (e) => {
      if (e.target.matches("input, select, textarea")) return;
      if (e.key === "Escape") { if (!els.refLightbox.hidden) els.refLightbox.hidden = true; else if (!els.exportModal.hidden) closeExportModal(); else if (state.rulerMode) toggleRulerMode(false); else closeAllDrawers(); }
      else if (e.key === "r" || e.key === "R" || e.key === "к" || e.key === "К") toggleRulerMode();
      else if (e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") fitToScreen();
      else if (e.key === "ArrowUp" && state.model && state.activeStepIdx < state.model.steps.length - 1) selectStep(state.activeStepIdx + 1);
      else if (e.key === "ArrowDown" && state.model && state.activeStepIdx > 0) selectStep(state.activeStepIdx - 1);
    });

    const onStageResize = () => { scheduleRender(); if (state.viewMode === "3d") { viewer3d?.resize(); viewer3d?.schedule(); } };
    if ("ResizeObserver" in window) new ResizeObserver(onStageResize).observe(document.getElementById("cadStage"));
    else window.addEventListener("resize", onStageResize);

    const te = texEngine();
    if (te?.subscribe) te.subscribe(() => {
      layerBitmapCache.clear(); swatchDataUrlCache.clear(); groundTileCache.clear(); updateTexPackUi(); renderBomPanel(); renderDesignPanel();
      if (state.viewMode === "blocks" || (state.viewMode === "views" && state.orthoStyle === "blocks")) scheduleRender();
      if (state.viewMode === "3d") viewer3d?.refreshTextures();
      if (!els.exportModal.hidden) renderExportCanvas(els.exportPreviewCanvas, true);
    });
    if (window.NesteysTheme?.subscribe) window.NesteysTheme.subscribe(() => {
      clearRenderCaches(); renderBomPanel(); scheduleRender(); viewer3d?.setTheme(!T().isLight);
      if (!els.exportModal.hidden) renderExportCanvas(els.exportPreviewCanvas, true);
    });
  }

  function init() {
    els.canvas = document.getElementById("cadCanvas"); ctx = els.canvas.getContext("2d");
    ["projectTitle", "projectDims", "leftPanel", "rightPanel", "drawerBackdrop", "layerStack", "progressSummary",
      "progressBarFill", "sliceYAutoToggle", "sliceYRange", "sliceYVal", "onionRefSelect", "texPackStatus", "texPackInput",
      "resetTexPackBtn", "stepGuideCard", "stepCatBadge", "stepGuideTitle", "stepGuideY", "stepGuideDesc", "stepChecklist",
      "stepImagesStrip", "stepMetaHint", "prevStepBtn", "nextStepBtn", "toggleStepDoneBtn", "stepFooterWrap",
      "completeStepFooterBtn", "viewsBar", "toolbar3d", "cad3dCanvas", "hint3d", "cut3dToggle", "cut3dRange", "cut3dVal", "ground3dToggle", "orthoCutToggle", "orthoCutRange", "orthoCutVal", "stageEmpty", "zoomPct",
      "hudCoords", "hudBlock", "hudLayer", "rulerBtn", "dropOverlay", "fileInput", "bomPane", "designPane", "viewPane",
      "infoPane", "bomList", "bomTotalLabel", "bomTotal", "bomStacks", "bomSmeltSummaryRow", "bomSmeltCoal", "bomHint", "bomDigSummaryRow", "bomDigTotalSummary", "bomDigSection",
      "bomDigRow", "bomDigQty", "bomDigStacks", "clearHighlightBtn", "designGroupsList", "resetDesignBtn",
      "exportModal", "exportPreviewCanvas", "refLightbox"
    ].forEach((id) => { els[id] = document.getElementById(id); });
    els.toast = document.getElementById("cadToast");

    updateTexPackUi(); bindUi(); bindCanvasInteractions(); loadInitialBlueprint();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
