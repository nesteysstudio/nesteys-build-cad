/* ==========================================================================
   Nesteys Build CAD — 2D-движок v2.0
   Архитектурный чертёж (оси ГОСТ, штриховка стен, дуги дверей, стрелки лестниц,
   отметки Y, роза Севера), режим «Блоки» на текстурах Minecraft (+ ZIP-паки),
   повоксельный срез Y, Onion Skin, точная смета, экспорт PNG и связка с 3D
   ========================================================================== */

(function () {
  const THEME = {
    bg: "#1A1D24",
    panel: "#15181F",
    gridMinor: "#262B36",
    gridMajor: "#3A4252",
    white: "#FFFFFF",
    muted: "#94A3B8",
    yellow: "#FFC400",
    crimson: "#EE225A",
    axis: "#5B6B82",
    cyan: "#38BDF8"
  };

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
    "minecraft:cobblestone": "Булыжник",
    "minecraft:gravel": "Гравий",
    "minecraft:stone_bricks": "Каменный кирпич",
    "minecraft:stone_brick_stairs": "Ступени из кам. кирпича",
    "minecraft:stone_brick_slab": "Плита из кам. кирпича",
    "minecraft:stone_brick_wall": "Ограда из кам. кирпича",
    "minecraft:bricks": "Кирпич",
    "minecraft:andesite": "Андезит",
    "minecraft:polished_andesite": "Полир. андезит",
    "minecraft:diorite": "Диорит",
    "minecraft:polished_diorite": "Полир. диорит",
    "minecraft:granite": "Гранит",
    "minecraft:polished_granite": "Полир. гранит",
    "minecraft:deepslate": "Глубинный сланец",
    "minecraft:polished_deepslate": "Полир. глубин. сланец",
    "minecraft:deepslate_bricks": "Глубин. кам. кирпич",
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
    water: "Вода",
    park: "Парк / газон",
    tree: "Дерево",
    building: "Здание",
    furniture: "Мебель / обстановка",
    air: "Пустота"
  };

  const texEngine = () => window.NesteysCAD?.textures || null;

  const layerBitmapCache = new Map();
  let hatchPatternCache = null;

  const state = {
    model: null,
    activeLayerIdx: 0,
    sliceYAuto: true,
    sliceY: 1,
    viewMode: "blueprint", // "blueprint" | "blocks" | "3d"
    showAxes: true,
    showGrid: true,
    showMajorGrid: true,
    showRulers: true,
    showShaftLabels: true,
    onionEnabled: true,
    onionOpacity: 0.3,
    onionRef: "auto",
    bomScope: "floor",
    highlightKey: null,
    rulerMode: false,
    rulerStart: null,
    rulerEnd: null,
    rulerLocked: false,
    hoverCell: null,
    camera: {
      x: 60,
      y: 60,
      cellPx: 24
    },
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
  let cad3d = null;
  let cad3dInitPromise = null;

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
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
    } catch (_) {
      return "";
    }
    return "";
  }

  function blockReadableName(blockId) {
    if (BLOCK_NAMES_RU[blockId]) return BLOCK_NAMES_RU[blockId];
    return String(blockId || "air")
      .replace(/^minecraft:/, "")
      .replace(/_/g, " ");
  }

  function getBlockColorPair(blockId, role) {
    const te = texEngine();
    if (te && te.getBlockColorPair) return te.getBlockColorPair(blockId, role);
    return { base: "#8b929e", alt: "#6e7480" };
  }

  function getTileCanvas(blockId, role) {
    const te = texEngine();
    if (te && te.getTileCanvas) return te.getTileCanvas(blockId, role, "top");
    return null;
  }

  function getBlueprintFillColor(entry) {
    const id = String(entry.block || "").toLowerCase();
    const role = entry.role;

    if (role === "column") return THEME.white;
    if (role === "wall") return "#333c4d";
    if (role === "partition") return "#232936";
    if (role === "glass") return "rgba(255, 196, 0, 0.25)";
    if (role === "shaft") return "rgba(238, 34, 90, 0.26)";
    if (role === "furniture") return "rgba(148, 163, 184, 0.22)";

    if (id.includes("water") || role === "water") return "#295ec4";
    if (id.includes("leaves") || role === "tree") return "#2c5f32";
    if (id.includes("grass") || id.includes("moss") || role === "park") return "#3d6e3b";
    if (id.includes("yellow_")) return THEME.yellow;
    if (id.includes("red_")) return "#9e2a3b";
    if (id.includes("white_concrete") || id.includes("quartz")) return "#333a47";
    if (id.includes("sandstone")) return "#6e6552";
    if (id.includes("black_concrete") || id.includes("blackstone") || id.includes("deepslate")) return "#1e222b";
    if (id.includes("gray_concrete")) return "#2b313d";
    if (id.includes("light_gray_concrete") || id.includes("smooth_stone") || id.includes("andesite")) return "#353c4a";
    if (id.includes("copper")) return "#2d5c50";

    if (role === "floor" || role === "roof") return "#222733";
    return getBlockColorPair(entry.block, role).base;
  }

  function getWallHatchPattern(targetCtx) {
    if (hatchPatternCache) return hatchPatternCache;
    const p = document.createElement("canvas");
    p.width = 8;
    p.height = 8;
    const g = p.getContext("2d");
    g.fillStyle = "#2b3342";
    g.fillRect(0, 0, 8, 8);
    g.strokeStyle = "rgba(226, 232, 240, 0.24)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-2, 8);
    g.lineTo(8, -2);
    g.moveTo(2, 10);
    g.lineTo(10, 2);
    g.stroke();
    hatchPatternCache = targetCtx.createPattern(p, "repeat");
    return hatchPatternCache;
  }

  function getActiveLayer() {
    if (!state.model) return null;
    return state.model.layers[state.activeLayerIdx] || state.model.layers[0];
  }

  function getLayerGridForDisplay(layer, useSlice = false) {
    if (!layer) return [];
    if (useSlice && !state.sliceYAuto && typeof layer.getSliceGrid === "function") {
      return layer.getSliceGrid(state.sliceY);
    }
    return layer.grid;
  }

  function getOnionLayer() {
    if (!state.model) return null;
    if (state.onionRef === "auto") {
      return state.activeLayerIdx > 0 ? state.model.layers[state.activeLayerIdx - 1] : null;
    }
    const idx = Number(state.onionRef);
    if (Number.isInteger(idx) && idx >= 0 && idx < state.model.layers.length && idx !== state.activeLayerIdx) {
      return state.model.layers[idx];
    }
    return null;
  }

  function getLayerBitmap(layer, grid, palette, dims, mode, isOnion, highlightKey) {
    const te = texEngine();
    const texVer = mode === "blocks" && te ? te.getVersion() : 0;
    const sliceTag = state.sliceYAuto || isOnion ? "auto" : `y${state.sliceY}`;
    const cacheKey = `${layer.id}|${sliceTag}|${mode}|${isOnion ? 1 : 0}|${highlightKey || ""}|v${texVer}`;
    if (layerBitmapCache.has(cacheKey)) return layerBitmapCache.get(cacheKey);

    const w = dims.x;
    const h = dims.z;
    // В режиме «Блоки» рисуем кэш 4–8 px на блок (до ~1024 px), чтобы текстуры читались даже на общем плане
    const scale = mode === "blocks" && !isOnion
      ? Math.max(1, Math.min(8, Math.floor(1024 / Math.max(w, h))))
      : 1;

    const off = document.createElement("canvas");
    off.width = w * scale;
    off.height = h * scale;
    const g = off.getContext("2d");
    g.imageSmoothingEnabled = false;

    for (let z = 0; z < h; z++) {
      const row = z * w;
      for (let x = 0; x < w; x++) {
        const key = grid[row + x];
        if (!key || key === ".") continue;
        const entry = palette[key];
        if (!entry || entry.role === "air") continue;

        if (isOnion) {
          if (entry.role === "floor" || entry.role === "road" || entry.role === "park") continue;
          g.fillStyle = entry.role === "shaft" ? THEME.crimson : (entry.role === "column" ? THEME.white : THEME.muted);
          g.fillRect(x * scale, z * scale, scale, scale);
          continue;
        }

        const dimmed = highlightKey && key !== highlightKey;
        g.globalAlpha = dimmed ? 0.16 : 1;

        if (highlightKey && key === highlightKey) {
          g.fillStyle = THEME.yellow;
          g.fillRect(x * scale, z * scale, scale, scale);
        } else if (mode === "blocks") {
          const tile = scale >= 3 ? getTileCanvas(entry.block, entry.role) : null;
          if (tile) {
            g.drawImage(tile, x * scale, z * scale, scale, scale);
          } else {
            g.fillStyle = getBlockColorPair(entry.block, entry.role).base;
            g.fillRect(x * scale, z * scale, scale, scale);
          }
        } else {
          g.fillStyle = getBlueprintFillColor(entry);
          g.fillRect(x * scale, z * scale, scale, scale);
        }
      }
    }

    g.globalAlpha = 1;
    // Ограничиваем размер кэша, чтобы не копить старые версии при подгрузке текстур
    if (layerBitmapCache.size > 40) layerBitmapCache.clear();
    layerBitmapCache.set(cacheKey, off);
    return off;
  }

  function collectLayerLabels(layer) {
    const result = [];
    if (Array.isArray(layer.shafts)) {
      layer.shafts.forEach((sh) => {
        if (!sh.label) return;
        result.push({
          x: (sh.x1 + sh.x2 + 1) / 2,
          z: (sh.z1 + sh.z2 + 1) / 2,
          text: String(sh.label),
          accent: "crimson"
        });
      });
    }

    const raw = state.model?.rawJson;
    const rawLayer = raw?.layers?.[state.activeLayerIdx];
    const pools = [
      layer.labels,
      rawLayer?.labels,
      rawLayer?.zones,
      rawLayer?.annotations,
      raw?.labels,
      raw?.zones,
      raw?.annotations
    ];

    const seen = new Set();
    pools.forEach((list) => {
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
        } else {
          return;
        }
        if (Number.isFinite(lx) && Number.isFinite(lz)) {
          const sig = `${lx.toFixed(1)}|${lz.toFixed(1)}|${text}`;
          if (seen.has(sig)) return;
          seen.add(sig);
          result.push({
            x: lx,
            z: lz,
            text: String(text),
            accent: item.accent || "white"
          });
        }
      });
    });

    return result;
  }

  function pickStep(cell, minPx) {
    const steps = [1, 2, 5, 10, 20, 25, 50, 100];
    return steps.find((s) => s * cell >= minPx) || 100;
  }

  function formatStacks(qty) {
    if (qty < 64) return `${qty} шт.`;
    const st = Math.floor(qty / 64);
    const rem = qty % 64;
    return rem === 0 ? `${st} ст.` : `${st} ст. + ${rem}`;
  }

  function formatElevation(yVal) {
    if (!Number.isFinite(yVal)) return "±0.00";
    if (yVal === 0) return "±0.00";
    return yVal > 0 ? `+${yVal}.00` : `${yVal}.00`;
  }

  function showToast(msg, isError = false, ms = 4200) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.toggle("is-error", isError);
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    if (ms > 0) {
      toastTimer = setTimeout(() => {
        els.toast.hidden = true;
      }, ms);
    }
  }

  function getSwatchColor(key) {
    const entry = state.model?.palette[key];
    if (!entry) return THEME.muted;
    if (state.viewMode === "blueprint") {
      return getBlueprintFillColor(entry);
    }
    return getBlockColorPair(entry.block, entry.role).base;
  }

  function syncSliceControls() {
    const layer = getActiveLayer();
    if (!layer || !els.sliceYRange) return;
    const maxY = Math.max(0, (layer.voxelH || 1) - 1);
    els.sliceYRange.max = String(maxY);
    if (state.sliceY > maxY) state.sliceY = Math.min(1, maxY);
    els.sliceYRange.value = String(state.sliceY);
    els.sliceYRange.disabled = state.sliceYAuto || maxY === 0;
    if (els.sliceYAutoToggle) els.sliceYAutoToggle.checked = state.sliceYAuto;
    if (els.sliceYVal) {
      if (state.sliceYAuto) {
        els.sliceYVal.textContent = "План";
      } else {
        const absY = (layer.yStart || 0) + state.sliceY;
        els.sliceYVal.textContent = `y=+${state.sliceY} (Y:${absY})`;
      }
    }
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

  function selectLayer(idx) {
    if (!state.model) return;
    const clamped = Math.max(0, Math.min(state.model.layers.length - 1, idx));
    state.activeLayerIdx = clamped;
    state.highlightKey = null;
    syncSliceControls();
    renderLayersPanel();
    renderBomPanel();
    if (cad3d) {
      cad3d.setHighlightKey(null);
      cad3d.setActiveLayer(clamped);
    }
    scheduleRender();
  }

  async function ensure3DViewer() {
    if (cad3d) return cad3d;
    if (!cad3dInitPromise) {
      const modUrl = new URL("js/cad3d.js", window.location.href).href;
      cad3dInitPromise = import(modUrl)
        .then((mod) =>
          mod.createCad3DViewer(els.cad3dContainer, {
            getBlockColorPair,
            textures: texEngine(),
            onSelectLayer: (idx) => selectLayer(idx)
          })
        )
        .then((viewer) => {
          cad3d = viewer;
          if (state.model) {
            cad3d.setModel(state.model, state.activeLayerIdx, state.highlightKey);
          }
          return viewer;
        })
        .catch((err) => {
          cad3dInitPromise = null;
          showToast(`Ошибка 3D-вьювера: ${err.message}`, true, 6000);
          throw err;
        });
    }
    return cad3dInitPromise;
  }

  async function applyViewMode(mode) {
    state.viewMode = mode;
    document.querySelectorAll("[data-view-mode]").forEach((b) =>
      b.classList.toggle("is-active", b.dataset.viewMode === mode)
    );
    renderBomPanel();

    const is3d = mode === "3d";
    if (els.canvasTools) els.canvasTools.hidden = is3d;
    if (els.canvasHud) els.canvasHud.hidden = is3d;

    if (is3d) {
      els.cad3dContainer.hidden = false;
      try {
        const viewer = await ensure3DViewer();
        if (state.viewMode === "3d") {
          viewer.setHighlightKey(state.highlightKey);
          viewer.setActiveLayer(state.activeLayerIdx);
          viewer.show();
        }
      } catch (_) {}
    } else {
      if (cad3d) cad3d.hide();
      else if (els.cad3dContainer) els.cad3dContainer.hidden = true;
      scheduleRender();
    }
  }

  function scheduleRender() {
    if (state.viewMode === "3d") return;
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      renderCanvas();
    });
  }

  function fitToScreen() {
    if (!state.model || !els.canvas) return;
    const rect = els.canvas.getBoundingClientRect();
    const w = state.model.dimensions.x;
    const h = state.model.dimensions.z;
    const axesExtra = state.viewMode === "blueprint" && state.showAxes ? 36 : 0;
    const padLeft = (state.showRulers ? 42 : 16) + axesExtra;
    const padRight = state.showRulers ? 34 : 16;
    const padTop = (state.showRulers ? 72 : 52) + axesExtra;
    const padBottom = state.showRulers ? 62 : 42;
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
    if (els.hudZoom) els.hudZoom.textContent = `${pct}%`;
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
    const rect = els.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cx = Math.floor((sx - state.camera.x) / state.camera.cellPx);
    const cz = Math.floor((sy - state.camera.y) / state.camera.cellPx);
    if (!state.model || cx < 0 || cz < 0 || cx >= state.model.dimensions.x || cz >= state.model.dimensions.z) {
      return null;
    }
    return { x: cx, z: cz };
  }

  // --------------------------------------------------------------------------
  // Отрисовка строительных осей ГОСТ (1, 2, 3... / А, Б, В...) + цепочки пролётов
  // --------------------------------------------------------------------------
  function drawBuildingAxes(targetCtx, axes, dims, ox, oy, cell, uiScale = 1) {
    if (!axes) return;
    const w = dims.x;
    const h = dims.z;
    const totalW = w * cell;
    const totalH = h * cell;
    const radius = 10 * uiScale;
    const topOff = 24 * uiScale;
    const leftOff = 26 * uiScale;
    const fontSize = Math.round(9.5 * uiScale);

    targetCtx.save();

    // Тонкие штрих-пунктирные линии осей через чертёж
    targetCtx.strokeStyle = "rgba(148, 163, 184, 0.32)";
    targetCtx.lineWidth = 1 * uiScale;
    targetCtx.setLineDash([10 * uiScale, 4 * uiScale, 2 * uiScale, 4 * uiScale]);

    const xAxes = Array.isArray(axes.x) ? axes.x : [];
    const zAxes = Array.isArray(axes.z) ? axes.z : [];

    targetCtx.beginPath();
    xAxes.forEach((ax) => {
      const px = ox + (ax.pos + 0.5) * cell;
      targetCtx.moveTo(px, oy - topOff);
      targetCtx.lineTo(px, oy + totalH + 6 * uiScale);
    });
    zAxes.forEach((ax) => {
      const py = oy + (ax.pos + 0.5) * cell;
      targetCtx.moveTo(ox - leftOff, py);
      targetCtx.lineTo(ox + totalW + 6 * uiScale, py);
    });
    targetCtx.stroke();
    targetCtx.setLineDash([]);

    // Размерная цепочка между осями X (сверху)
    if (xAxes.length >= 2) {
      const dimY = oy - topOff + 11 * uiScale;
      targetCtx.strokeStyle = "rgba(148, 163, 184, 0.55)";
      targetCtx.fillStyle = THEME.muted;
      targetCtx.font = `500 ${Math.round(8.5 * uiScale)}px "JetBrains Mono", monospace`;
      targetCtx.textAlign = "center";
      targetCtx.textBaseline = "bottom";

      for (let i = 0; i < xAxes.length - 1; i++) {
        const ax1 = ox + (xAxes[i].pos + 0.5) * cell;
        const ax2 = ox + (xAxes[i + 1].pos + 0.5) * cell;
        const span = xAxes[i + 1].pos - xAxes[i].pos;
        if (ax2 - ax1 >= 22 * uiScale) {
          targetCtx.beginPath();
          targetCtx.moveTo(ax1, dimY);
          targetCtx.lineTo(ax2, dimY);
          targetCtx.moveTo(ax1 - 2.5 * uiScale, dimY + 2.5 * uiScale);
          targetCtx.lineTo(ax1 + 2.5 * uiScale, dimY - 2.5 * uiScale);
          targetCtx.moveTo(ax2 - 2.5 * uiScale, dimY + 2.5 * uiScale);
          targetCtx.lineTo(ax2 + 2.5 * uiScale, dimY - 2.5 * uiScale);
          targetCtx.stroke();
          targetCtx.fillText(String(span), (ax1 + ax2) / 2, dimY - 1.5 * uiScale);
        }
      }
    }

    // Размерная цепочка между осями Z (слева)
    if (zAxes.length >= 2) {
      const dimX = ox - leftOff + 12 * uiScale;
      targetCtx.strokeStyle = "rgba(148, 163, 184, 0.55)";
      targetCtx.fillStyle = THEME.muted;
      targetCtx.font = `500 ${Math.round(8.5 * uiScale)}px "JetBrains Mono", monospace`;

      for (let i = 0; i < zAxes.length - 1; i++) {
        const az1 = oy + (zAxes[i].pos + 0.5) * cell;
        const az2 = oy + (zAxes[i + 1].pos + 0.5) * cell;
        const span = zAxes[i + 1].pos - zAxes[i].pos;
        if (az2 - az1 >= 22 * uiScale) {
          targetCtx.beginPath();
          targetCtx.moveTo(dimX, az1);
          targetCtx.lineTo(dimX, az2);
          targetCtx.moveTo(dimX - 2.5 * uiScale, az1 - 2.5 * uiScale);
          targetCtx.lineTo(dimX + 2.5 * uiScale, az1 + 2.5 * uiScale);
          targetCtx.moveTo(dimX - 2.5 * uiScale, az2 - 2.5 * uiScale);
          targetCtx.lineTo(dimX + 2.5 * uiScale, az2 + 2.5 * uiScale);
          targetCtx.stroke();

          targetCtx.save();
          targetCtx.translate(dimX - 3 * uiScale, (az1 + az2) / 2);
          targetCtx.rotate(-Math.PI / 2);
          targetCtx.textAlign = "center";
          targetCtx.textBaseline = "bottom";
          targetCtx.fillText(String(span), 0, 0);
          targetCtx.restore();
        }
      }
    }

    // Маркеры-кружки осей
    targetCtx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";

    let lastBx = -1e9;
    xAxes.forEach((ax) => {
      const px = ox + (ax.pos + 0.5) * cell;
      if (px - lastBx < radius * 2.1) return;
      lastBx = px;
      const cy = oy - topOff - radius;

      targetCtx.fillStyle = THEME.panel;
      targetCtx.beginPath();
      targetCtx.arc(px, cy, radius, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = THEME.white;
      targetCtx.lineWidth = 1.2 * uiScale;
      targetCtx.stroke();
      targetCtx.fillStyle = THEME.white;
      targetCtx.fillText(ax.label, px, cy + 0.5 * uiScale);
    });

    let lastBz = -1e9;
    zAxes.forEach((ax) => {
      const py = oy + (ax.pos + 0.5) * cell;
      if (py - lastBz < radius * 2.1) return;
      lastBz = py;
      const cx = ox - leftOff - radius;

      targetCtx.fillStyle = THEME.panel;
      targetCtx.beginPath();
      targetCtx.arc(cx, py, radius, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = THEME.yellow;
      targetCtx.lineWidth = 1.2 * uiScale;
      targetCtx.stroke();
      targetCtx.fillStyle = THEME.yellow;
      targetCtx.fillText(ax.label, cx, py + 0.5 * uiScale);
    });

    targetCtx.restore();
  }

  // Архитектурные символы шахт (лестницы со стрелкой подъёма, лифт с дверьми, эскалатор, пандус)
  function drawShaftSymbolBlueprint(targetCtx, sh, ox, oy, cell, isOnion, opacity, highlightKey) {
    const sx = ox + sh.x1 * cell;
    const sy = oy + sh.z1 * cell;
    const sw = (sh.x2 - sh.x1 + 1) * cell;
    const shH = (sh.z2 - sh.z1 + 1) * cell;
    const dir = sh.dir || "south";
    const type = sh.type || "stairs";

    targetCtx.save();
    targetCtx.globalAlpha = isOnion ? opacity : (highlightKey && sh.block !== highlightKey ? 0.25 : 0.95);

    // Заливка проёма и рамка
    targetCtx.fillStyle = isOnion ? "rgba(238, 34, 90, 0.08)" : "rgba(238, 34, 90, 0.14)";
    targetCtx.fillRect(sx, sy, sw, shH);

    targetCtx.strokeStyle = THEME.crimson;
    targetCtx.lineWidth = isOnion ? 1.2 : Math.max(1.2, Math.min(2.2, cell * 0.08));
    if (isOnion) targetCtx.setLineDash([4, 3]);
    targetCtx.strokeRect(sx + 0.5, sy + 0.5, Math.max(1, sw - 1), Math.max(1, shH - 1));
    targetCtx.setLineDash([]);

    if (sw < 10 || shH < 10) {
      targetCtx.restore();
      return;
    }

    const drawArrow = (x1, y1, x2, y2, color) => {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = Math.max(4, Math.min(9, Math.min(sw, shH) * 0.2));
      targetCtx.strokeStyle = color;
      targetCtx.fillStyle = color;
      targetCtx.lineWidth = Math.max(1.2, Math.min(2, cell * 0.07));
      targetCtx.beginPath();
      targetCtx.moveTo(x1, y1);
      targetCtx.lineTo(x2, y2);
      targetCtx.stroke();

      // Кружок начала подъёма
      targetCtx.beginPath();
      targetCtx.arc(x1, y1, Math.max(2, head * 0.32), 0, Math.PI * 2);
      targetCtx.fill();

      // Наконечник стрелки
      targetCtx.beginPath();
      targetCtx.moveTo(x2, y2);
      targetCtx.lineTo(x2 - head * Math.cos(ang - 0.5), y2 - head * Math.sin(ang - 0.5));
      targetCtx.lineTo(x2 - head * Math.cos(ang + 0.5), y2 - head * Math.sin(ang + 0.5));
      targetCtx.closePath();
      targetCtx.fill();
    };

    if (type === "elevator") {
      // Крест лифтовой шахты + полоска дверей со стороны входа
      targetCtx.strokeStyle = "rgba(238, 34, 90, 0.65)";
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      targetCtx.moveTo(sx + 2, sy + 2);
      targetCtx.lineTo(sx + sw - 2, sy + shH - 2);
      targetCtx.moveTo(sx + sw - 2, sy + 2);
      targetCtx.lineTo(sx + 2, sy + shH - 2);
      targetCtx.stroke();

      targetCtx.strokeStyle = THEME.yellow;
      targetCtx.lineWidth = Math.max(2, cell * 0.14);
      targetCtx.beginPath();
      if (dir === "north") { targetCtx.moveTo(sx + sw * 0.2, sy + 1); targetCtx.lineTo(sx + sw * 0.8, sy + 1); }
      else if (dir === "south") { targetCtx.moveTo(sx + sw * 0.2, sy + shH - 1); targetCtx.lineTo(sx + sw * 0.8, sy + shH - 1); }
      else if (dir === "west") { targetCtx.moveTo(sx + 1, sy + shH * 0.2); targetCtx.lineTo(sx + 1, sy + shH * 0.8); }
      else { targetCtx.moveTo(sx + sw - 1, sy + shH * 0.2); targetCtx.lineTo(sx + sw - 1, sy + shH * 0.8); }
      targetCtx.stroke();
    } else if (type === "escalator" || type === "ramp") {
      const horiz = sw >= shH;
      const steps = type === "escalator" ? Math.max(5, Math.floor((horiz ? sw : shH) / Math.max(3, cell * 0.35))) : 3;
      targetCtx.strokeStyle = "rgba(255, 255, 255, 0.38)";
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (horiz) {
          const lx = sx + t * sw;
          targetCtx.moveTo(lx, sy + 2);
          targetCtx.lineTo(lx, sy + shH - 2);
        } else {
          const ly = sy + t * shH;
          targetCtx.moveTo(sx + 2, ly);
          targetCtx.lineTo(sx + sw - 2, ly);
        }
      }
      targetCtx.stroke();

      const pad = Math.min(sw, shH) * 0.2;
      if (horiz) {
        const rev = dir === "east";
        drawArrow(rev ? sx + sw - pad : sx + pad, sy + shH / 2, rev ? sx + pad : sx + sw - pad, sy + shH / 2, THEME.yellow);
      } else {
        const rev = dir === "south";
        drawArrow(sx + sw / 2, rev ? sy + shH - pad : sy + pad, sx + sw / 2, rev ? sy + pad : sy + shH - pad, THEME.yellow);
      }
    } else {
      // Лестница: параллельные ступени + стрелка подъёма от входа
      const horiz = dir === "west" || dir === "east";
      const steps = Math.max(4, Math.min(12, Math.floor((horiz ? sw : shH) / Math.max(3, cell * 0.45))));
      targetCtx.strokeStyle = "rgba(255, 255, 255, 0.42)";
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (horiz) {
          const lx = sx + t * sw;
          targetCtx.moveTo(lx, sy + 2);
          targetCtx.lineTo(lx, sy + shH - 2);
        } else {
          const ly = sy + t * shH;
          targetCtx.moveTo(sx + 2, ly);
          targetCtx.lineTo(sx + sw - 2, ly);
        }
      }
      targetCtx.stroke();

      const pad = Math.min(sw, shH) * 0.22;
      if (dir === "west") drawArrow(sx + pad, sy + shH / 2, sx + sw - pad, sy + shH / 2, THEME.white);
      else if (dir === "east") drawArrow(sx + sw - pad, sy + shH / 2, sx + pad, sy + shH / 2, THEME.white);
      else if (dir === "north") drawArrow(sx + sw / 2, sy + pad, sx + sw / 2, sy + shH - pad, THEME.white);
      else drawArrow(sx + sw / 2, sy + shH - pad, sx + sw / 2, sy + pad, THEME.white);
    }

    targetCtx.restore();
  }

  function drawLayerCells(targetCtx, layer, grid, palette, dims, ox, oy, cell, opts) {
    const {
      mode,
      isOnion = false,
      opacity = 1,
      highlightKey = null,
      showShaftLabels = true,
      viewBounds = null,
      uiScale = 1
    } = opts;

    const w = dims.x;
    const h = dims.z;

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
      const bmp = getLayerBitmap(layer, grid, palette, dims, mode, isOnion, highlightKey);
      targetCtx.globalAlpha = opacity;
      targetCtx.drawImage(bmp, ox, oy, w * cell, h * cell);
    } else {
      const startX = viewBounds ? Math.max(0, Math.floor((viewBounds.left - ox) / cell)) : 0;
      const endX = viewBounds ? Math.min(w - 1, Math.ceil((viewBounds.right - ox) / cell)) : w - 1;
      const startZ = viewBounds ? Math.max(0, Math.floor((viewBounds.top - oy) / cell)) : 0;
      const endZ = viewBounds ? Math.min(h - 1, Math.ceil((viewBounds.bottom - oy) / cell)) : h - 1;

      const hatch = mode === "blueprint" && !isOnion ? getWallHatchPattern(targetCtx) : null;

      for (let z = startZ; z <= endZ; z++) {
        const row = z * w;
        for (let x = startX; x <= endX; x++) {
          const key = grid[row + x];
          if (!key || key === ".") continue;
          const entry = palette[key];
          if (!entry || entry.role === "air") continue;

          const px = ox + x * cell;
          const py = oy + z * cell;

          if (isOnion) {
            targetCtx.globalAlpha = opacity;
            if (entry.role === "floor" || entry.role === "road" || entry.role === "park") continue;
            if (entry.role === "shaft") {
              targetCtx.fillStyle = "rgba(238, 34, 90, 0.22)";
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = THEME.crimson;
              targetCtx.lineWidth = Math.max(1, cell * 0.06);
              targetCtx.setLineDash([Math.max(2, cell * 0.16), Math.max(2, cell * 0.12)]);
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
              targetCtx.setLineDash([]);
            } else {
              targetCtx.fillStyle = entry.role === "column" ? "rgba(255,255,255,0.22)" : "rgba(148,163,184,0.24)";
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = entry.role === "column" ? THEME.white : THEME.muted;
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
            const tile = getTileCanvas(entry.block, entry.role);
            if (tile) {
              targetCtx.drawImage(tile, px, py, cell, cell);
            } else {
              targetCtx.fillStyle = getBlockColorPair(entry.block, entry.role).base;
              targetCtx.fillRect(px, py, cell, cell);
            }
            if (cell >= 14) {
              targetCtx.strokeStyle = "rgba(0,0,0,0.22)";
              targetCtx.lineWidth = 1;
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            }
          } else {
            const lw = Math.max(1, Math.min(2.2, cell * 0.08));
            const isDoor = entry.role === "door" || String(entry.block || "").includes("door");

            if (isDoor) {
              // Архитектурный символ двери: порог + полотно 90° + дуга открывания
              const horiz = (isSolidAt(x - 1, z) || isSolidAt(x + 1, z)) && !(isSolidAt(x, z - 1) && isSolidAt(x, z + 1));
              targetCtx.fillStyle = "#1d222d";
              targetCtx.fillRect(px, py, cell, cell);

              targetCtx.strokeStyle = THEME.yellow;
              targetCtx.lineWidth = Math.max(1.3, cell * 0.09);
              targetCtx.beginPath();
              if (horiz) {
                targetCtx.moveTo(px + 1, py + cell * 0.5);
                targetCtx.lineTo(px + 1, py + cell * 1.25);
                targetCtx.stroke();
                targetCtx.lineWidth = Math.max(0.9, cell * 0.045);
                targetCtx.beginPath();
                targetCtx.arc(px + 1, py + cell * 0.5, cell * 0.78, 0, Math.PI / 2);
                targetCtx.stroke();
              } else {
                targetCtx.moveTo(px + cell * 0.5, py + 1);
                targetCtx.lineTo(px + cell * 1.25, py + 1);
                targetCtx.stroke();
                targetCtx.lineWidth = Math.max(0.9, cell * 0.045);
                targetCtx.beginPath();
                targetCtx.arc(px + cell * 0.5, py + 1, cell * 0.78, 0, Math.PI / 2);
                targetCtx.stroke();
              }
            } else if (entry.role === "wall") {
              targetCtx.fillStyle = hatch || "#2c3340";
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = THEME.white;
              targetCtx.lineWidth = lw;
              // Контур рисуем только по внешним граням стены для чистого чертёжного вида
              targetCtx.beginPath();
              if (!isSolidAt(x, z - 1)) { targetCtx.moveTo(px, py + lw / 2); targetCtx.lineTo(px + cell, py + lw / 2); }
              if (!isSolidAt(x, z + 1)) { targetCtx.moveTo(px, py + cell - lw / 2); targetCtx.lineTo(px + cell, py + cell - lw / 2); }
              if (!isSolidAt(x - 1, z)) { targetCtx.moveTo(px + lw / 2, py); targetCtx.lineTo(px + lw / 2, py + cell); }
              if (!isSolidAt(x + 1, z)) { targetCtx.moveTo(px + cell - lw / 2, py); targetCtx.lineTo(px + cell - lw / 2, py + cell); }
              targetCtx.stroke();
            } else if (entry.role === "column") {
              targetCtx.fillStyle = THEME.white;
              targetCtx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
              targetCtx.strokeStyle = THEME.bg;
              targetCtx.lineWidth = Math.max(1, cell * 0.11);
              targetCtx.beginPath();
              targetCtx.moveTo(px + cell * 0.2, py + cell * 0.2);
              targetCtx.lineTo(px + cell * 0.8, py + cell * 0.8);
              targetCtx.moveTo(px + cell * 0.8, py + cell * 0.2);
              targetCtx.lineTo(px + cell * 0.2, py + cell * 0.8);
              targetCtx.stroke();
            } else if (entry.role === "partition") {
              targetCtx.fillStyle = "#222834";
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = THEME.muted;
              targetCtx.lineWidth = Math.max(1, lw * 0.72);
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            } else if (entry.role === "glass") {
              // Тройная линия окна по ГОСТ вдоль направления стены
              const horiz = isSolidAt(x - 1, z) || isSolidAt(x + 1, z);
              targetCtx.fillStyle = "rgba(56, 189, 248, 0.14)";
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = THEME.yellow;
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
              targetCtx.fillStyle = "rgba(238, 34, 90, 0.24)";
              targetCtx.fillRect(px, py, cell, cell);
              targetCtx.strokeStyle = THEME.crimson;
              targetCtx.lineWidth = Math.max(1, lw * 0.85);
              targetCtx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
            } else if (entry.role === "furniture") {
              targetCtx.fillStyle = "rgba(148, 163, 184, 0.16)";
              targetCtx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
              targetCtx.strokeStyle = "rgba(226, 232, 240, 0.5)";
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
            targetCtx.strokeStyle = THEME.yellow;
            targetCtx.lineWidth = Math.max(1.5, cell * 0.1);
            targetCtx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
          }
        }
      }
    }

    if ((mode === "blueprint" || isOnion) && Array.isArray(layer.shafts)) {
      layer.shafts.forEach((sh) => {
        drawShaftSymbolBlueprint(targetCtx, sh, ox, oy, cell, isOnion, opacity, highlightKey);
      });
    }

    if (!isOnion && showShaftLabels) {
      const labels = collectLayerLabels(layer);
      if (labels.length > 0) {
        const fs = Math.round(10 * uiScale);
        targetCtx.globalAlpha = 1;
        targetCtx.font = `700 ${fs}px "JetBrains Mono", monospace`;
        targetCtx.textAlign = "center";
        targetCtx.textBaseline = "middle";

        labels.forEach((lbl) => {
          const cx = ox + lbl.x * cell;
          const cy = oy + lbl.z * cell;
          const text = lbl.text.toUpperCase();
          const tw = targetCtx.measureText(text).width;
          const padX = 5 * uiScale;
          const boxH = fs + 6 * uiScale;

          targetCtx.fillStyle = "rgba(21, 24, 31, 0.92)";
          targetCtx.fillRect(cx - tw / 2 - padX, cy - boxH / 2, tw + padX * 2, boxH);
          targetCtx.strokeStyle = lbl.accent === "crimson" ? THEME.crimson : THEME.gridMajor;
          targetCtx.lineWidth = 1 * uiScale;
          targetCtx.strokeRect(cx - tw / 2 - padX, cy - boxH / 2, tw + padX * 2, boxH);
          targetCtx.fillStyle = lbl.accent === "crimson" ? THEME.crimson : THEME.white;
          targetCtx.fillText(text, cx, cy + 0.5);
        });
      }
    }

    targetCtx.restore();
  }

  function drawGrid(targetCtx, dims, ox, oy, cell, opts) {
    const w = dims.x;
    const h = dims.z;
    const totalW = w * cell;
    const totalH = h * cell;

    targetCtx.save();

    if (opts.showMinor && cell >= 6) {
      targetCtx.strokeStyle = THEME.gridMinor;
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      for (let x = 0; x <= w; x++) {
        const px = Math.round(ox + x * cell) + 0.5;
        targetCtx.moveTo(px, oy);
        targetCtx.lineTo(px, oy + totalH);
      }
      for (let z = 0; z <= h; z++) {
        const py = Math.round(oy + z * cell) + 0.5;
        targetCtx.moveTo(ox, py);
        targetCtx.lineTo(ox + totalW, py);
      }
      targetCtx.stroke();
    }

    if (opts.showMajor) {
      const majorStep = cell >= 4.5 ? 5 : pickStep(cell, 26);
      targetCtx.strokeStyle = opts.overBlocks ? "rgba(255, 255, 255, 0.12)" : THEME.gridMajor;
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      for (let x = majorStep; x < w; x += majorStep) {
        const px = Math.round(ox + x * cell) + 0.5;
        targetCtx.moveTo(px, oy);
        targetCtx.lineTo(px, oy + totalH);
      }
      for (let z = majorStep; z < h; z += majorStep) {
        const py = Math.round(oy + z * cell) + 0.5;
        targetCtx.moveTo(ox, py);
        targetCtx.lineTo(ox + totalW, py);
      }
      targetCtx.stroke();
    }

    targetCtx.strokeStyle = THEME.white;
    targetCtx.lineWidth = 1.5;
    targetCtx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, totalW, totalH);

    targetCtx.restore();
  }

  function drawRulers(targetCtx, dims, ox, oy, cell, uiScale = 1, skipTopLeft = false) {
    const w = dims.x;
    const h = dims.z;
    const step = pickStep(cell, 34 * uiScale);
    const fontSize = Math.round(10 * uiScale);

    targetCtx.save();
    targetCtx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
    targetCtx.fillStyle = THEME.muted;

    if (!skipTopLeft) {
      targetCtx.textAlign = "center";
      targetCtx.textBaseline = "bottom";
      for (let x = 0; x <= w; x += step) {
        if (x === w && w * cell - (x - step) * cell < 24 * uiScale) continue;
        const drawX = x === w ? ox + w * cell : ox + x * cell + (step === 1 ? cell / 2 : 0);
        targetCtx.fillText(String(x), drawX, oy - 6 * uiScale);
      }

      targetCtx.textAlign = "right";
      targetCtx.textBaseline = "middle";
      for (let z = 0; z <= h; z += step) {
        if (z === h && h * cell - (z - step) * cell < 18 * uiScale) continue;
        const drawY = z === h ? oy + h * cell : oy + z * cell + (step === 1 ? cell / 2 : 0);
        targetCtx.fillText(String(z), ox - 7 * uiScale, drawY);
      }
    }

    // Габаритные размерные линии X (снизу) и Z (справа)
    targetCtx.strokeStyle = THEME.yellow;
    targetCtx.fillStyle = THEME.yellow;
    targetCtx.lineWidth = 1 * uiScale;
    const dimY = oy + h * cell + 14 * uiScale;
    targetCtx.beginPath();
    targetCtx.moveTo(ox, dimY);
    targetCtx.lineTo(ox + w * cell, dimY);
    targetCtx.moveTo(ox, dimY - 4 * uiScale);
    targetCtx.lineTo(ox, dimY + 4 * uiScale);
    targetCtx.moveTo(ox + w * cell, dimY - 4 * uiScale);
    targetCtx.lineTo(ox + w * cell, dimY + 4 * uiScale);
    targetCtx.stroke();
    targetCtx.font = `700 ${Math.round(10 * uiScale)}px "JetBrains Mono", monospace`;
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "top";
    targetCtx.fillText(`X: ${w} бл.`, ox + (w * cell) / 2, dimY + 4 * uiScale);

    const dimX = ox + w * cell + 14 * uiScale;
    targetCtx.beginPath();
    targetCtx.moveTo(dimX, oy);
    targetCtx.lineTo(dimX, oy + h * cell);
    targetCtx.moveTo(dimX - 4 * uiScale, oy);
    targetCtx.lineTo(dimX + 4 * uiScale, oy);
    targetCtx.moveTo(dimX - 4 * uiScale, oy + h * cell);
    targetCtx.lineTo(dimX + 4 * uiScale, oy + h * cell);
    targetCtx.stroke();
    targetCtx.save();
    targetCtx.translate(dimX + 11 * uiScale, oy + (h * cell) / 2);
    targetCtx.rotate(-Math.PI / 2);
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";
    targetCtx.fillText(`Z: ${h} бл.`, 0, 0);
    targetCtx.restore();

    targetCtx.restore();
  }

  // Компактный чертёжный штамп-компас (Север + отметка уровня Y) в углу холста
  function drawBlueprintBadgeOverlay(targetCtx, rectW, rectH, layer) {
    if (!layer || rectW < 340) return;
    targetCtx.save();

    const bx = rectW - 14;
    const by = 54;
    const elev = formatElevation(layer.yStart || 0);
    const sliceStr = state.sliceYAuto
      ? `Y:${layer.yStart ?? 0}..${layer.yEnd ?? layer.height}`
      : `Срез Y:${(layer.yStart || 0) + state.sliceY}`;

    // Компас Севера (N / -Z)
    const cx = bx - 16;
    const cy = by + 16;
    targetCtx.fillStyle = "rgba(21, 24, 31, 0.88)";
    targetCtx.beginPath();
    targetCtx.arc(cx, cy, 15, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.strokeStyle = THEME.gridMajor;
    targetCtx.lineWidth = 1;
    targetCtx.stroke();

    targetCtx.fillStyle = THEME.yellow;
    targetCtx.beginPath();
    targetCtx.moveTo(cx, cy - 11);
    targetCtx.lineTo(cx - 5, cy + 4);
    targetCtx.lineTo(cx, cy + 1);
    targetCtx.lineTo(cx + 5, cy + 4);
    targetCtx.closePath();
    targetCtx.fill();

    targetCtx.font = '700 8px "JetBrains Mono", monospace';
    targetCtx.fillStyle = THEME.white;
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "top";
    targetCtx.fillText("N", cx, cy + 5);

    // Плашка отметки уровня
    targetCtx.font = '700 10px "JetBrains Mono", monospace';
    const text = `ОТМ. ${elev} · ${sliceStr}`;
    const tw = targetCtx.measureText(text).width + 14;
    const px = cx - 22 - tw;
    const py = by + 5;
    targetCtx.fillStyle = "rgba(21, 24, 31, 0.88)";
    targetCtx.fillRect(px, py, tw, 22);
    targetCtx.strokeStyle = THEME.gridMajor;
    targetCtx.strokeRect(px, py, tw, 22);
    targetCtx.fillStyle = THEME.yellow;
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";
    targetCtx.fillText(text, px + tw / 2, py + 11.5);

    targetCtx.restore();
  }

  function renderCanvas() {
    if (!els.canvas || !ctx || state.viewMode === "3d") return;
    const rect = els.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (els.canvas.width !== targetW || els.canvas.height !== targetH) {
      els.canvas.width = targetW;
      els.canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = THEME.bg;
    ctx.fillRect(0, 0, rect.width, rect.height);

    const { x: ox, y: oy, cellPx: cell } = state.camera;
    const viewBounds = { left: 0, top: 0, right: rect.width, bottom: rect.height };

    if (state.showGrid) {
      const bgStep = cell >= 10 ? cell : pickStep(cell, 24) * cell;
      if (bgStep >= 10) {
        ctx.save();
        ctx.strokeStyle = "rgba(38, 43, 54, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        const startX = ((ox % bgStep) + bgStep) % bgStep;
        const startY = ((oy % bgStep) + bgStep) % bgStep;
        for (let px = startX; px < rect.width; px += bgStep) {
          const x = Math.round(px) + 0.5;
          ctx.moveTo(x, 0);
          ctx.lineTo(x, rect.height);
        }
        for (let py = startY; py < rect.height; py += bgStep) {
          const y = Math.round(py) + 0.5;
          ctx.moveTo(0, y);
          ctx.lineTo(rect.width, y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    if (!state.model) return;
    const layer = getActiveLayer();
    const grid = getLayerGridForDisplay(layer, true);
    const dims = state.model.dimensions;

    ctx.fillStyle = "#161920";
    ctx.fillRect(ox, oy, dims.x * cell, dims.z * cell);

    drawGrid(ctx, dims, ox, oy, cell, {
      showMinor: state.showGrid,
      showMajor: state.showMajorGrid,
      overBlocks: false
    });

    if (state.onionEnabled) {
      const onionLayer = getOnionLayer();
      if (onionLayer) {
        drawLayerCells(ctx, onionLayer, onionLayer.grid, state.model.palette, dims, ox, oy, cell, {
          mode: "blueprint",
          isOnion: true,
          opacity: state.onionOpacity,
          showShaftLabels: false,
          viewBounds
        });
      }
    }

    drawLayerCells(ctx, layer, grid, state.model.palette, dims, ox, oy, cell, {
      mode: state.viewMode,
      isOnion: false,
      opacity: 1,
      highlightKey: state.highlightKey,
      showShaftLabels: state.showShaftLabels,
      viewBounds
    });

    if (state.showMajorGrid) {
      drawGrid(ctx, dims, ox, oy, cell, {
        showMinor: false,
        showMajor: true,
        overBlocks: true
      });
    } else {
      ctx.strokeStyle = THEME.white;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, dims.x * cell, dims.z * cell);
    }

    const showAxesHere = state.viewMode === "blueprint" && state.showAxes && state.model.axes;
    if (showAxesHere) {
      drawBuildingAxes(ctx, state.model.axes, dims, ox, oy, cell, 1);
    }

    if (state.showRulers) {
      drawRulers(ctx, dims, ox, oy, cell, 1, showAxesHere);
    }

    if (state.viewMode === "blueprint") {
      drawBlueprintBadgeOverlay(ctx, rect.width, rect.height, layer);
    }

    if (state.hoverCell && cell >= 3) {
      const hx = ox + state.hoverCell.x * cell;
      const hy = oy + state.hoverCell.z * cell;
      ctx.strokeStyle = state.rulerMode ? THEME.yellow : "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx + 0.5, hy + 0.5, Math.max(2, cell - 1), Math.max(2, cell - 1));
    }

    if (state.rulerStart && state.rulerEnd) {
      const ax = ox + (state.rulerStart.x + 0.5) * cell;
      const ay = oy + (state.rulerStart.z + 0.5) * cell;
      const bx = ox + (state.rulerEnd.x + 0.5) * cell;
      const by = oy + (state.rulerEnd.z + 0.5) * cell;

      ctx.save();
      ctx.strokeStyle = THEME.yellow;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);

      [[ax, ay], [bx, by]].forEach(([px, py]) => {
        ctx.fillStyle = THEME.yellow;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      const dx = Math.abs(state.rulerEnd.x - state.rulerStart.x);
      const dz = Math.abs(state.rulerEnd.z - state.rulerStart.z);
      const dist = Math.hypot(dx, dz);
      const label = `ΔX:${dx} ΔZ:${dz} · L=${dist.toFixed(1)} (${dx + 1}×${dz + 1} кл.)`;
      ctx.font = `700 11px "JetBrains Mono", monospace`;
      const tw = ctx.measureText(label).width;
      const lx = Math.max(tw / 2 + 10, Math.min(rect.width - tw / 2 - 10, (ax + bx) / 2));
      const ly = Math.max(54, (ay + by) / 2 - 16);

      ctx.fillStyle = "rgba(21, 24, 31, 0.94)";
      ctx.fillRect(lx - tw / 2 - 6, ly - 10, tw + 12, 20);
      ctx.strokeStyle = THEME.yellow;
      ctx.lineWidth = 1;
      ctx.strokeRect(lx - tw / 2 - 6, ly - 10, tw + 12, 20);
      ctx.fillStyle = THEME.yellow;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, lx, ly);
      ctx.restore();
    }
  }

  function computeBom(scope) {
    const model = state.model;
    if (!model) return { items: [], total: 0 };
    const counts = new Map();

    const addFromGrid = (grid, mult) => {
      for (let i = 0; i < grid.length; i++) {
        const key = grid[i];
        if (!key || key === ".") continue;
        const entry = model.palette[key];
        if (!entry || entry.role === "air") continue;
        counts.set(key, (counts.get(key) || 0) + mult);
      }
    };

    const addFromLayerExact = (layer, repeatMult) => {
      if (layer.counts instanceof Map) {
        layer.counts.forEach((qty, key) => {
          const entry = model.palette[key];
          if (!entry || entry.role === "air") return;
          counts.set(key, (counts.get(key) || 0) + qty * repeatMult);
        });
      } else {
        addFromGrid(layer.grid, layer.height * repeatMult);
      }
    };

    const active = getActiveLayer();
    if (scope === "slice") {
      addFromGrid(getLayerGridForDisplay(active, true), 1);
    } else if (scope === "floor") {
      addFromLayerExact(active, 1);
    } else {
      model.layers.forEach((layer) => addFromLayerExact(layer, layer.repeat || 1));
    }

    let total = 0;
    const items = [];
    counts.forEach((qty, key) => {
      total += qty;
      const entry = model.palette[key];
      items.push({
        key,
        block: entry.block,
        role: entry.role,
        name: blockReadableName(entry.block),
        qty
      });
    });

    items.sort((a, b) => b.qty - a.qty);
    return { items, total };
  }

  function renderTopBar() {
    if (!state.model) return;
    els.projectTitle.textContent = state.model.title;
    els.projectDims.textContent = `${state.model.dimensions.x}×${state.model.dimensions.z}`;
    document.title = `${state.model.title} — Nesteys Build CAD`;

    const backLink = document.getElementById("topbarBack");
    if (backLink) {
      const onlyChertoga = state.model.sections.length === 1 && state.model.sections[0] === "chertoga";
      backLink.href = onlyChertoga ? "chertoga.html" : "blueprints.html";
      backLink.textContent = onlyChertoga ? "← Чертога" : "← Чертежи";
    }
  }

  function renderLayersPanel() {
    if (!state.model) return;
    const indices = state.model.layers.map((_, i) => i).reverse();
    els.layerStack.innerHTML = indices.map((idx) => {
      const layer = state.model.layers[idx];
      const active = idx === state.activeLayerIdx;
      return `
        <button type="button" class="layer-btn ${active ? "is-active" : ""}" data-layer-idx="${idx}">
          <span>${escapeHtml(layer.name)}</span>
          <span class="layer-btn__meta">H:${layer.height}×${layer.repeat}</span>
        </button>
      `;
    }).join("");

    const prevVal = state.onionRef;
    els.onionRefSelect.innerHTML = [
      `<option value="auto">Слой ниже (авто)</option>`,
      ...indices.map((idx) => {
        const layer = state.model.layers[idx];
        return `<option value="${idx}">${escapeHtml(layer.name)}</option>`;
      })
    ].join("");
    if ([...els.onionRefSelect.options].some((o) => o.value === prevVal)) {
      els.onionRefSelect.value = prevVal;
    } else {
      state.onionRef = "auto";
      els.onionRefSelect.value = "auto";
    }

    const active = getActiveLayer();
    if (els.hudLayer && active) {
      const sliceNote = state.sliceYAuto ? "" : ` · y=+${state.sliceY}`;
      els.hudLayer.textContent = `${active.name} (H:${active.height}×${active.repeat}${sliceNote})`;
      els.hudLayer.title = els.hudLayer.textContent;
    }
  }

  function renderBomPanel() {
    const { items, total } = computeBom(state.bomScope);
    els.bomTotal.textContent = `${total} шт.`;
    els.bomStacks.textContent = formatStacks(total);
    els.clearHighlightBtn.hidden = !state.highlightKey;

    if (items.length === 0) {
      els.bomList.innerHTML = `<p class="panel-hint">На этом слое нет блоков.</p>`;
      return;
    }

    els.bomList.innerHTML = items.map((item) => {
      const selected = state.highlightKey === item.key;
      const swatch = getSwatchColor(item.key);
      return `
        <button type="button" class="bom-row ${selected ? "is-selected" : ""}" data-bom-key="${escapeHtml(item.key)}">
          <span class="bom-swatch" style="background:${escapeHtml(swatch)};"></span>
          <span class="bom-info">
            <span class="bom-name">${escapeHtml(item.name)}</span>
            <span class="bom-id">${escapeHtml(item.block)}</span>
          </span>
          <span class="bom-qty">
            ${item.qty}
            <span class="bom-stacks">${escapeHtml(formatStacks(item.qty))}</span>
          </span>
        </button>
      `;
    }).join("");
  }

  function renderInfoPanel() {
    const m = state.model;
    if (!m) return;

    const totalH = m.layers.reduce((sum, l) => sum + l.height * l.repeat, 0);
    const totalFloors = m.layers.reduce((sum, l) => sum + l.repeat, 0);
    const videoUrl = safeUrl(m.media?.videoUrl);
    const refs = Array.isArray(m.media?.references) ? m.media.references : [];

    const tagsHtml = m.tags.length
      ? `<div class="info-tags">${m.tags.map((t) => `<span>#${escapeHtml(t)}</span>`).join("")}</div>`
      : "";

    const videoBtn = videoUrl
      ? `<a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--small btn--crimson" style="width:100%;">Смотреть на YouTube</a>`
      : "";

    const refsHtml = refs.length
      ? `
        <div class="info-refs">
          ${refs.map((r, i) => {
            const imgUrl = safeUrl(r.image, true);
            const srcUrl = safeUrl(r.sourceUrl);
            const title = r.title || `Референс ${i + 1}`;
            return `
              <div class="info-ref-card">
                ${imgUrl ? `
                  <button type="button" class="info-ref-btn" data-lb-img="${escapeHtml(imgUrl)}" data-lb-title="${escapeHtml(title)}" data-lb-src="${escapeHtml(srcUrl)}">
                    <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(title)}" loading="lazy" />
                  </button>
                ` : ""}
                <div class="info-ref-meta">
                  <span>${escapeHtml(title)}</span>
                  ${srcUrl ? `<a href="${escapeHtml(srcUrl)}" target="_blank" rel="noopener noreferrer">Источник ↗</a>` : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `
      : `<p class="panel-hint">Референсы пока не добавлены. Укажите их в блоке <code>media.references</code> JSON-файла.</p>`;

    els.infoPane.innerHTML = `
      <h4 class="info-title">${escapeHtml(m.title)}</h4>
      ${m.description ? `<p class="info-desc">${escapeHtml(m.description)}</p>` : ""}
      <div class="info-specs">
        <div class="info-spec"><span>Габариты</span><strong>${m.dimensions.x}×${m.dimensions.z} бл.</strong></div>
        <div class="info-spec"><span>Высота всего</span><strong>${totalH} бл.</strong></div>
        <div class="info-spec"><span>Категория</span><strong>${escapeHtml(m.category)}</strong></div>
        <div class="info-spec"><span>Этажей (×)</span><strong>${totalFloors}</strong></div>
        ${m.district ? `<div class="info-spec" style="grid-column:1/-1;"><span>Район</span><strong>${escapeHtml(m.district)}</strong></div>` : ""}
      </div>
      ${tagsHtml}
      ${videoBtn}
      <button type="button" class="tb-btn" id="downloadCurrentJsonBtn" style="width:100%;">Скачать текущий JSON</button>
      <div class="panel-label" style="margin-top:4px;">// Референсы</div>
      ${refsHtml}
    `;

    document.getElementById("downloadCurrentJsonBtn")?.addEventListener("click", downloadCurrentJson);
  }

  function downloadCurrentJson() {
    if (!state.model) return;
    const content = JSON.stringify(state.model.rawJson || state.model, null, 2);
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.model.id || "blueprint"}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function applyModel(model, warnings = []) {
    layerBitmapCache.clear();
    state.model = model;
    // По умолчанию открываем первый наземный слой (или слой 1, если подвала нет)
    const firstGround = model.layers.findIndex((l) => !l.isUnderground);
    state.activeLayerIdx = firstGround >= 0 ? firstGround : Math.min(model.layers.length - 1, 0);
    state.sliceYAuto = true;
    state.sliceY = 1;
    state.highlightKey = null;
    state.rulerStart = null;
    state.rulerEnd = null;
    state.rulerLocked = false;
    state.onionRef = "auto";

    // Запускаем фоновую подгрузку текстур Minecraft для всей палитры
    const te = texEngine();
    if (te && te.preloadPalette) te.preloadPalette(model.palette);

    syncSliceControls();
    renderTopBar();
    renderLayersPanel();
    renderBomPanel();
    renderInfoPanel();
    fitToScreen();

    if (cad3d) {
      cad3d.setModel(model, state.activeLayerIdx, null);
    }

    if (warnings.length > 0) {
      showToast(`Загружено с предупреждениями (${warnings.length}): ${warnings[0]}`, false, 6000);
    }
  }

  function drawSkewedBadge(c, x, y, scale) {
    c.save();
    c.translate(x, y);
    c.rotate((-3.5 * Math.PI) / 180);
    c.transform(1, 0, Math.tan((-12 * Math.PI) / 180), 1, 0, 0);

    const fontSize = Math.round(20 * scale);
    c.font = `900 ${fontSize}px "Montserrat", system-ui, sans-serif`;
    const text = "NESTEYS BUILD";
    const textW = c.measureText(text).width;
    const padX = 18 * scale;
    const boxW = textW + padX * 2;
    const boxH = 38 * scale;

    c.fillStyle = THEME.panel;
    c.fillRect(0, 0, boxW, boxH);
    c.strokeStyle = THEME.white;
    c.lineWidth = Math.max(1.5, 2 * scale);
    c.strokeRect(0, 0, boxW, boxH);
    c.fillStyle = THEME.yellow;
    c.fillRect(0, 0, 6 * scale, boxH);

    c.save();
    c.transform(1, 0, Math.tan((12 * Math.PI) / 180), 1, 0, 0);
    c.strokeStyle = THEME.white;
    c.lineWidth = Math.max(1.1, 1.4 * scale);
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.strokeText(text, padX + 4 * scale, boxH / 2 + 1 * scale);
    c.restore();

    c.restore();
    return boxH;
  }

  function renderExportCanvas(targetCanvas, isPreview = false) {
    if (!state.model) return;
    const opts = state.exportOpts;
    const m = state.model;
    const layer = getActiveLayer();
    const grid = getLayerGridForDisplay(layer, true);
    const dims = m.dimensions;
    const { items } = computeBom("floor");
    const exportMode = state.viewMode === "3d" ? "blocks" : state.viewMode;

    let outW, outH;
    const topBand = opts.showFrame || opts.showBadge ? 96 : 24;
    const legendBand = opts.showLegend ? 96 : 24;
    const pad = 54;

    if (opts.preset === "1920x1080") {
      outW = 1920;
      outH = 1080;
    } else if (opts.preset === "3840x2160") {
      outW = 3840;
      outH = 2160;
    } else {
      const maxDim = Math.max(dims.x, dims.z);
      const baseCell = maxDim > 200 ? (opts.preset === "auto-4x" ? 8 : 5) : (opts.preset === "auto-4x" ? 48 : 30);
      outW = Math.min(4096, Math.max(960, Math.round(dims.x * baseCell + pad * 2 + 110)));
      outH = Math.min(4096, Math.max(600, Math.round(dims.z * baseCell + topBand + legendBand + pad * 2 + 70)));
    }

    const scale = isPreview ? Math.min(1, 860 / outW) : 1;
    const cw = Math.round(outW * scale);
    const ch = Math.round(outH * scale);
    targetCanvas.width = cw;
    targetCanvas.height = ch;

    const g = targetCanvas.getContext("2d");
    g.clearRect(0, 0, cw, ch);
    g.save();
    g.scale(scale, scale);

    const uiScale = outW >= 3000 ? 1.7 : outW >= 1800 ? 1.15 : 1;

    if (!opts.transparent) {
      g.fillStyle = THEME.bg;
      g.fillRect(0, 0, outW, outH);

      const bgStep = 24 * uiScale;
      g.strokeStyle = "rgba(38, 43, 54, 0.5)";
      g.lineWidth = 1;
      g.beginPath();
      for (let x = 0; x < outW; x += bgStep) {
        g.moveTo(x, 0);
        g.lineTo(x, outH);
      }
      for (let y = 0; y < outH; y += bgStep) {
        g.moveTo(0, y);
        g.lineTo(outW, y);
      }
      g.stroke();
    }

    const margin = 20 * uiScale;
    if (opts.showFrame) {
      g.strokeStyle = THEME.gridMajor;
      g.lineWidth = 2 * uiScale;
      g.strokeRect(margin, margin, outW - margin * 2, outH - margin * 2);

      const corner = 18 * uiScale;
      g.strokeStyle = THEME.white;
      g.lineWidth = 3 * uiScale;
      const fx = margin;
      const fy = margin;
      const fw = outW - margin * 2;
      const fh = outH - margin * 2;
      g.beginPath();
      g.moveTo(fx, fy + corner); g.lineTo(fx, fy); g.lineTo(fx + corner, fy);
      g.moveTo(fx + fw - corner, fy); g.lineTo(fx + fw, fy); g.lineTo(fx + fw, fy + corner);
      g.moveTo(fx, fy + fh - corner); g.lineTo(fx, fy + fh); g.lineTo(fx + corner, fy + fh);
      g.moveTo(fx + fw - corner, fy + fh); g.lineTo(fx + fw, fy + fh); g.lineTo(fx + fw, fy + fh - corner);
      g.stroke();
    }

    if (opts.showBadge) {
      drawSkewedBadge(g, margin + 22 * uiScale, margin + 28 * uiScale, 0.9 * uiScale);
    }

    if (opts.showFrame) {
      g.save();
      g.textAlign = "right";
      g.textBaseline = "top";
      g.fillStyle = THEME.white;
      g.font = `900 ${Math.round(22 * uiScale)}px "Montserrat", system-ui, sans-serif`;
      g.fillText(m.title.toUpperCase(), outW - margin - 22 * uiScale, margin + 18 * uiScale);
      g.fillStyle = THEME.yellow;
      g.font = `700 ${Math.round(13 * uiScale)}px "JetBrains Mono", monospace`;
      g.fillText(
        `${layer.name.toUpperCase().slice(0, 38)} · ОТМ. ${formatElevation(layer.yStart || 0)} · ${dims.x}×${dims.z} БЛ.`,
        outW - margin - 22 * uiScale,
        margin + 48 * uiScale
      );
      g.restore();
    }

    const showAxesExport = exportMode === "blueprint" && state.showAxes && m.axes;
    const axesPad = showAxesExport ? 44 * uiScale : 0;
    const topSpace = margin + (opts.showFrame || opts.showBadge ? 92 * uiScale : 24 * uiScale) + axesPad;
    const botSpace = margin + (opts.showLegend ? 102 * uiScale : 30 * uiScale);
    const sideSpace = margin + 52 * uiScale + axesPad;
    const availW = Math.max(100, outW - sideSpace * 2);
    const availH = Math.max(100, outH - topSpace - botSpace);
    let cell = Math.min(availW / dims.x, availH / dims.z);
    if (cell >= 4) cell = Math.floor(cell);
    const drawW = dims.x * cell;
    const drawH = dims.z * cell;
    const ox = Math.round((outW - drawW) / 2);
    const oy = Math.round(topSpace + (availH - drawH) / 2);

    if (!opts.transparent) {
      g.fillStyle = "#161920";
      g.fillRect(ox, oy, drawW, drawH);
    }

    drawGrid(g, dims, ox, oy, cell, { showMinor: true, showMajor: true, overBlocks: false });

    if (opts.showOnion) {
      const onion = getOnionLayer();
      if (onion) {
        drawLayerCells(g, onion, onion.grid, m.palette, dims, ox, oy, cell, {
          mode: "blueprint",
          isOnion: true,
          opacity: state.onionOpacity,
          showShaftLabels: false,
          uiScale
        });
      }
    }

    drawLayerCells(g, layer, grid, m.palette, dims, ox, oy, cell, {
      mode: exportMode,
      isOnion: false,
      opacity: 1,
      showShaftLabels: true,
      uiScale
    });

    drawGrid(g, dims, ox, oy, cell, { showMinor: false, showMajor: true, overBlocks: true });

    if (showAxesExport) {
      drawBuildingAxes(g, m.axes, dims, ox, oy, cell, uiScale);
    }
    if (opts.showFrame) {
      drawRulers(g, dims, ox, oy, cell, uiScale, showAxesExport);
    }

    if (opts.showLegend && items.length > 0) {
      const legX = margin + 22 * uiScale;
      const legY = outH - margin - 78 * uiScale;
      const legW = outW - (margin + 22 * uiScale) * 2;
      const legH = 58 * uiScale;

      g.fillStyle = opts.transparent ? "rgba(21, 24, 31, 0.88)" : THEME.panel;
      g.fillRect(legX, legY, legW, legH);
      g.strokeStyle = THEME.gridMajor;
      g.lineWidth = 1.5 * uiScale;
      g.strokeRect(legX, legY, legW, legH);

      let cursorX = legX + 16 * uiScale;
      const cy = legY + legH / 2;
      const swSize = 16 * uiScale;
      g.font = `700 ${Math.round(12 * uiScale)}px "JetBrains Mono", monospace`;
      g.textBaseline = "middle";
      g.textAlign = "left";

      for (const item of items.slice(0, 7)) {
        const text = `${item.name} (${item.qty})`;
        const tw = g.measureText(text).width;
        if (cursorX + swSize + 8 * uiScale + tw + 20 * uiScale > legX + legW) break;
        const tile = exportMode === "blocks" ? getTileCanvas(item.block, item.role) : null;
        if (tile) {
          g.imageSmoothingEnabled = false;
          g.drawImage(tile, cursorX, cy - swSize / 2, swSize, swSize);
        } else {
          g.fillStyle = getSwatchColor(item.key);
          g.fillRect(cursorX, cy - swSize / 2, swSize, swSize);
        }
        g.strokeStyle = THEME.white;
        g.lineWidth = 1;
        g.strokeRect(cursorX, cy - swSize / 2, swSize, swSize);
        g.fillStyle = THEME.white;
        g.fillText(text, cursorX + swSize + 8 * uiScale, cy + 1);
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
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const off = document.createElement("canvas");
    renderExportCanvas(off, false);
    off.toBlob((blob) => {
      if (!blob) {
        showToast("Не удалось сформировать PNG.", true);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const layer = getActiveLayer();
      a.href = url;
      a.download = `nesteys-${state.model.id}-${layer.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("PNG сохранён!");
    }, "image/png");
  }

  async function handleZipPackFile(file) {
    const te = texEngine();
    if (!te || !te.loadResourcePackZip) {
      showToast("Движок текстур (js/textures.js) не подключён.", true, 5000);
      return;
    }
    showToast(`Распаковка пака «${file.name}»…`, false, 0);
    try {
      const res = await te.loadResourcePackZip(file);
      updateTexPackUi();
      showToast(`Подключён ресурспак «${res.packName}» (${res.count} текстур блоков)!`, false, 5000);
    } catch (err) {
      showToast(err.message || "Не удалось прочитать ZIP ресурспак.", true, 6000);
    }
  }

  async function handleFile(file) {
    if (!file) return;
    if (String(file.name || "").toLowerCase().endsWith(".zip")) {
      await handleZipPackFile(file);
      return;
    }
    const importer = window.NesteysCAD.importers.findByFilename(file.name);
    if (!importer) {
      showToast(`Формат файла «${file.name}» не поддерживается. Нужен .json или .zip (текстуры).`, true, 6000);
      return;
    }
    try {
      const { model, warnings } = await importer.parseFile(file);
      applyModel(model, warnings);
      showToast(`Открыт чертёж: ${model.title}`);
    } catch (err) {
      showToast(err.message || "Ошибка чтения файла.", true, 6000);
    }
  }

  async function loadInitialBlueprint() {
    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("id");
    const jsonImporter = window.NesteysCAD.importers.findByFilename("file.json");

    try {
      const res = await fetch("data/index.json");
      if (!res.ok) throw new Error(`index HTTP ${res.status}`);
      const indexData = await res.json();
      const list = Array.isArray(indexData.blueprints) ? indexData.blueprints : [];
      const entry = requestedId
        ? list.find((bp) => bp.id === requestedId)
        : list[0];

      if (entry && entry.file) {
        const bpRes = await fetch(safeUrl(entry.file, true));
        if (!bpRes.ok) throw new Error(`blueprint HTTP ${bpRes.status}`);
        const raw = await bpRes.json();
        const { model, warnings } = await jsonImporter.parseObjectAsync(raw, safeUrl(entry.file, true));
        if (!model.media.videoUrl && entry.videoUrl) model.media.videoUrl = entry.videoUrl;
        applyModel(model, warnings);
        return;
      }
      throw new Error("missing-entry");
    } catch (_) {
      const { model } = jsonImporter.parseObject(window.NesteysCAD.FALLBACK_BLUEPRINT);
      applyModel(model);
      if (requestedId && requestedId !== model.id) {
        showToast(`Файл чертежа «${requestedId}» пока не загружен. Открыт демо-шаблон.`, false, 6000);
      } else {
        showToast(`Открыт встроенный шаблон «${model.title}». Можно перетащить свой .json или .zip.`, false, 5000);
      }
    }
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

  function toggleRulerMode(force) {
    state.rulerMode = force !== undefined ? force : !state.rulerMode;
    els.rulerBtn.classList.toggle("is-active", state.rulerMode);
    els.canvas.classList.toggle("is-ruler", state.rulerMode);
    if (!state.rulerMode) {
      state.rulerStart = null;
      state.rulerEnd = null;
      state.rulerLocked = false;
      scheduleRender();
    }
  }

  function updateHoverHud(clientX, clientY) {
    const cell = screenToCell(clientX, clientY);
    state.hoverCell = cell;
    if (cell && state.model) {
      const layer = getActiveLayer();
      const grid = getLayerGridForDisplay(layer, true);
      const key = grid[cell.z * state.model.dimensions.x + cell.x];
      const entry = state.model.palette[key];
      const yStr = state.sliceYAuto ? "" : ` Y:${(layer.yStart || 0) + state.sliceY}`;
      els.hudCoords.textContent = `X:${cell.x} Z:${cell.z}${yStr}`;
      if (entry && entry.role !== "air") {
        els.hudBlock.textContent = `${blockReadableName(entry.block)} (${ROLE_LABELS[entry.role] || entry.role})`;
      } else {
        els.hudBlock.textContent = "Пусто";
      }
      if (state.rulerMode && state.rulerStart && !state.rulerLocked) {
        state.rulerEnd = cell;
      }
    } else {
      els.hudCoords.textContent = "X:-- Z:--";
      els.hudBlock.textContent = "—";
    }
  }

  function bindCanvasInteractions() {
    let isPanning = false;
    let lastX = 0;
    let lastY = 0;
    let pinchDist = 0;

    els.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    els.canvas.addEventListener("mousedown", (e) => {
      if (state.rulerMode && e.button === 0) {
        const cell = screenToCell(e.clientX, e.clientY);
        if (!cell) return;
        if (!state.rulerStart || state.rulerLocked) {
          state.rulerStart = cell;
          state.rulerEnd = cell;
          state.rulerLocked = false;
        } else {
          state.rulerEnd = cell;
          state.rulerLocked = true;
        }
        scheduleRender();
        return;
      }

      if (e.button === 0 || e.button === 1 || e.button === 2) {
        isPanning = true;
        lastX = e.clientX;
        lastY = e.clientY;
        els.canvas.classList.add("is-panning");
      }
    });

    window.addEventListener("mousemove", (e) => {
      if (state.viewMode === "3d") return;
      if (isPanning) {
        state.camera.x += e.clientX - lastX;
        state.camera.y += e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        scheduleRender();
        return;
      }
      updateHoverHud(e.clientX, e.clientY);
      scheduleRender();
    });

    window.addEventListener("mouseup", () => {
      isPanning = false;
      els.canvas.classList.remove("is-panning");
    });

    els.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = els.canvas.getBoundingClientRect();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      zoomAt(factor, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    els.canvas.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        updateHoverHud(t.clientX, t.clientY);
        if (state.rulerMode) {
          const cell = screenToCell(t.clientX, t.clientY);
          if (cell) {
            if (!state.rulerStart || state.rulerLocked) {
              state.rulerStart = cell;
              state.rulerEnd = cell;
              state.rulerLocked = false;
            } else {
              state.rulerEnd = cell;
              state.rulerLocked = true;
            }
            scheduleRender();
          }
          return;
        }
        isPanning = true;
        lastX = t.clientX;
        lastY = t.clientY;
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
        state.camera.x += t.clientX - lastX;
        state.camera.y += t.clientY - lastY;
        lastX = t.clientX;
        lastY = t.clientY;
        scheduleRender();
      } else if (e.touches.length === 2 && pinchDist > 0) {
        const [t1, t2] = e.touches;
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const rect = els.canvas.getBoundingClientRect();
        const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
        const midY = (t1.clientY + t2.clientY) / 2 - rect.top;
        zoomAt(dist / pinchDist, midX, midY);
        pinchDist = dist;
      }
    }, { passive: false });

    els.canvas.addEventListener("touchend", () => {
      isPanning = false;
      pinchDist = 0;
    });

    let dragCounter = 0;
    window.addEventListener("dragenter", (e) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
        dragCounter++;
        els.dropOverlay.hidden = false;
      }
    });
    window.addEventListener("dragover", (e) => {
      if (e.dataTransfer?.types?.includes("Files")) e.preventDefault();
    });
    window.addEventListener("dragleave", () => {
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) els.dropOverlay.hidden = true;
    });
    window.addEventListener("drop", (e) => {
      e.preventDefault();
      dragCounter = 0;
      els.dropOverlay.hidden = true;
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    });
  }

  function bindUi() {
    document.querySelectorAll("[data-view-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyViewMode(btn.dataset.viewMode);
      });
    });

    document.getElementById("toggleLeftDesktop")?.addEventListener("click", (e) => {
      const collapsed = els.leftPanel.classList.toggle("is-collapsed");
      e.currentTarget.classList.toggle("is-active", !collapsed);
      setTimeout(scheduleRender, 20);
    });
    document.getElementById("toggleRightDesktop")?.addEventListener("click", (e) => {
      const collapsed = els.rightPanel.classList.toggle("is-collapsed");
      e.currentTarget.classList.toggle("is-active", !collapsed);
      setTimeout(scheduleRender, 20);
    });

    document.getElementById("toggleLeftMobile")?.addEventListener("click", () => {
      setMobileDrawer("left", !els.leftPanel.classList.contains("is-open"));
    });
    document.getElementById("toggleRightMobile")?.addEventListener("click", () => {
      setMobileDrawer("right", !els.rightPanel.classList.contains("is-open"));
    });
    els.drawerBackdrop.addEventListener("click", closeAllDrawers);
    document.querySelectorAll("[data-close-drawer]").forEach((b) =>
      b.addEventListener("click", closeAllDrawers)
    );

    document.getElementById("openFileBtn")?.addEventListener("click", () => els.fileInput.click());
    els.fileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
      e.target.value = "";
    });

    // Загрузка и сброс пользовательского .zip ресурспака
    els.loadTexPackBtn?.addEventListener("click", () => els.texPackInput?.click());
    els.texPackInput?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) handleZipPackFile(file);
      e.target.value = "";
    });
    els.resetTexPackBtn?.addEventListener("click", async () => {
      const te = texEngine();
      if (te && te.clearResourcePack) {
        await te.clearResourcePack();
        updateTexPackUi();
        showToast("Возвращены ванильные текстуры Minecraft.");
      }
    });

    els.layerStack.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-layer-idx]");
      if (!btn) return;
      selectLayer(Number(btn.dataset.layerIdx));
    });

    // Управление срезом по высоте Y внутри активного этажа
    els.sliceYAutoToggle?.addEventListener("change", (e) => {
      state.sliceYAuto = e.target.checked;
      syncSliceControls();
      renderLayersPanel();
      if (state.bomScope === "slice") renderBomPanel();
      scheduleRender();
    });
    els.sliceYRange?.addEventListener("input", (e) => {
      state.sliceY = Number(e.target.value);
      state.sliceYAuto = false;
      syncSliceControls();
      renderLayersPanel();
      if (state.bomScope === "slice") renderBomPanel();
      scheduleRender();
    });

    document.getElementById("onionToggle")?.addEventListener("change", (e) => {
      state.onionEnabled = e.target.checked;
      scheduleRender();
    });
    const onionSlider = document.getElementById("onionOpacity");
    const onionVal = document.getElementById("onionOpacityVal");
    onionSlider?.addEventListener("input", (e) => {
      const v = Number(e.target.value);
      state.onionOpacity = v / 100;
      onionVal.textContent = `${v}%`;
      scheduleRender();
    });
    els.onionRefSelect?.addEventListener("change", (e) => {
      state.onionRef = e.target.value;
      scheduleRender();
    });
    document.getElementById("showAxesToggle")?.addEventListener("change", (e) => {
      state.showAxes = e.target.checked;
      scheduleRender();
    });
    document.getElementById("showGridToggle")?.addEventListener("change", (e) => {
      state.showGrid = e.target.checked;
      scheduleRender();
    });
    document.getElementById("showMajorToggle")?.addEventListener("change", (e) => {
      state.showMajorGrid = e.target.checked;
      scheduleRender();
    });
    document.getElementById("showRulersToggle")?.addEventListener("change", (e) => {
      state.showRulers = e.target.checked;
      scheduleRender();
    });
    document.getElementById("showShaftLabelsToggle")?.addEventListener("change", (e) => {
      state.showShaftLabels = e.target.checked;
      scheduleRender();
    });

    document.getElementById("zoomInBtn").addEventListener("click", () => {
      const r = els.canvas.getBoundingClientRect();
      zoomAt(1.3, r.width / 2, r.height / 2);
    });
    document.getElementById("zoomOutBtn").addEventListener("click", () => {
      const r = els.canvas.getBoundingClientRect();
      zoomAt(1 / 1.3, r.width / 2, r.height / 2);
    });
    document.getElementById("fitBtn").addEventListener("click", fitToScreen);
    els.rulerBtn.addEventListener("click", () => toggleRulerMode());

    document.querySelectorAll("[data-itab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.itab;
        document.querySelectorAll("[data-itab]").forEach((b) =>
          b.classList.toggle("is-active", b === btn)
        );
        els.bomPane.hidden = target !== "bom";
        els.infoPane.hidden = target !== "info";
      });
    });

    document.querySelectorAll("[data-bom-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bomScope = btn.dataset.bomScope;
        document.querySelectorAll("[data-bom-scope]").forEach((b) =>
          b.classList.toggle("is-active", b === btn)
        );
        renderBomPanel();
      });
    });

    els.bomList.addEventListener("click", (e) => {
      const row = e.target.closest("[data-bom-key]");
      if (!row) return;
      const key = row.dataset.bomKey;
      state.highlightKey = state.highlightKey === key ? null : key;
      renderBomPanel();
      if (cad3d) cad3d.setHighlightKey(state.highlightKey);
      scheduleRender();
    });
    els.clearHighlightBtn.addEventListener("click", () => {
      state.highlightKey = null;
      renderBomPanel();
      if (cad3d) cad3d.setHighlightKey(null);
      scheduleRender();
    });

    document.getElementById("copyBomBtn").addEventListener("click", async () => {
      const { items, total } = computeBom(state.bomScope);
      const label = state.bomScope === "slice" ? "срез 1 бл." : state.bomScope === "floor" ? "этаж" : "всё здание";
      const lines = [
        `${state.model.title} — ${getActiveLayer().name} (${label})`,
        ...items.map((it) => `- ${it.name}: ${it.qty} шт. (${formatStacks(it.qty)})`),
        `Итого: ${total} шт. (${formatStacks(total)})`
      ];
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        showToast("Смета скопирована в буфер обмена!");
      } catch (_) {
        showToast("Браузер не разрешил копирование автоматически.", true);
      }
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
      if (!b) return;
      document.getElementById("refLightboxImg").src = b.dataset.lbImg;
      document.getElementById("refLightboxCaption").textContent = b.dataset.lbTitle || "Референс";
      const srcEl = document.getElementById("refLightboxSource");
      if (b.dataset.lbSrc) {
        srcEl.href = b.dataset.lbSrc;
        srcEl.hidden = false;
      } else {
        srcEl.hidden = true;
      }
      els.refLightbox.hidden = false;
    });
    document.getElementById("refLightboxClose").addEventListener("click", () => {
      els.refLightbox.hidden = true;
    });
    els.refLightbox.addEventListener("click", (e) => {
      if (e.target === els.refLightbox) els.refLightbox.hidden = true;
    });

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
      } else if (e.key === "ArrowUp" && state.model) {
        if (state.activeLayerIdx < state.model.layers.length - 1) {
          selectLayer(state.activeLayerIdx + 1);
        }
      } else if (e.key === "ArrowDown" && state.model) {
        if (state.activeLayerIdx > 0) {
          selectLayer(state.activeLayerIdx - 1);
        }
      }
    });

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => scheduleRender());
      ro.observe(document.getElementById("cadStage"));
    } else {
      window.addEventListener("resize", scheduleRender);
    }

    // Подписка на асинхронную подгрузку текстур (ваниль из сети или новый .zip пак)
    const te = texEngine();
    if (te && te.subscribe) {
      te.subscribe(() => {
        layerBitmapCache.clear();
        updateTexPackUi();
        if (state.viewMode === "blocks") scheduleRender();
        if (!els.exportModal.hidden) renderExportCanvas(els.exportPreviewCanvas, true);
        if (cad3d && typeof cad3d.onTexturesUpdated === "function") {
          cad3d.onTexturesUpdated();
        }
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
    els.sliceYAutoToggle = document.getElementById("sliceYAutoToggle");
    els.sliceYRange = document.getElementById("sliceYRange");
    els.sliceYVal = document.getElementById("sliceYVal");
    els.onionRefSelect = document.getElementById("onionRefSelect");
    els.texPackStatus = document.getElementById("texPackStatus");
    els.texPackInput = document.getElementById("texPackInput");
    els.loadTexPackBtn = document.getElementById("loadTexPackBtn");
    els.resetTexPackBtn = document.getElementById("resetTexPackBtn");
    els.zoomPct = document.getElementById("zoomPct");
    els.hudCoords = document.getElementById("hudCoords");
    els.hudBlock = document.getElementById("hudBlock");
    els.hudLayer = document.getElementById("hudLayer");
    els.hudZoom = document.getElementById("hudZoom");
    els.rulerBtn = document.getElementById("rulerBtn");
    els.toast = document.getElementById("cadToast");
    els.dropOverlay = document.getElementById("dropOverlay");
    els.fileInput = document.getElementById("fileInput");
    els.bomPane = document.getElementById("bomPane");
    els.infoPane = document.getElementById("infoPane");
    els.bomList = document.getElementById("bomList");
    els.bomTotal = document.getElementById("bomTotal");
    els.bomStacks = document.getElementById("bomStacks");
    els.clearHighlightBtn = document.getElementById("clearHighlightBtn");
    els.exportModal = document.getElementById("exportModal");
    els.exportPreviewCanvas = document.getElementById("exportPreviewCanvas");
    els.refLightbox = document.getElementById("refLightbox");
    els.canvasTools = document.querySelector(".canvas-tools");
    els.canvasHud = document.querySelector(".canvas-hud");
    els.cad3dContainer = document.getElementById("cad3dContainer");

    if (!els.cad3dContainer) {
      const stage = document.getElementById("cadStage");
      const c3d = document.createElement("div");
      c3d.id = "cad3dContainer";
      c3d.hidden = true;
      stage.appendChild(c3d);
      els.cad3dContainer = c3d;
    }

    if (els.hudLayer) {
      els.hudLayer.style.maxWidth = "34vw";
      els.hudLayer.style.whiteSpace = "nowrap";
      els.hudLayer.style.overflow = "hidden";
      els.hudLayer.style.textOverflow = "ellipsis";
    }
    if (els.canvasHud) {
      els.canvasHud.style.flexWrap = "nowrap";
      els.canvasHud.style.whiteSpace = "nowrap";
      els.canvasHud.style.overflow = "hidden";
    }

    updateTexPackUi();
    bindUi();
    bindCanvasInteractions();
    loadInitialBlueprint();
  }

  document.addEventListener("DOMContentLoaded", init);
})();