/* ==========================================================================
   Nesteys Build CAD — Воксельный парсер v3.1 (Пошаговые 2D-гайды + Дизайн)
   Поддержка схемы steps (реальный Y, выемка action:"dig", checklist, images,
   alt_rect/alt_line для разметки шерстью, секция materials для выбора блоков
   дизайна) + обратная совместимость со старыми JSON со схемой layers (v1/v2).
   ========================================================================== */

(function () {
  window.NesteysCAD = window.NesteysCAD || {};

  const FACING_TO_CODE = {
    "": 0, auto: 0, none: 0,
    north: 1, n: 1, "-z": 1,
    south: 2, s: 2, "+z": 2,
    west: 3, w: 3, "-x": 3,
    east: 4, e: 4, "+x": 4,
    x: 5, z: 6, y: 7
  };
  const CODE_TO_FACING = ["auto", "north", "south", "west", "east", "x", "z", "y"];

  const SHAPE_TO_CODE = {
    "": 0, auto: 0,
    cube: 1, block: 1, full: 1,
    stairs: 2, stair: 2,
    slab: 3,
    wall: 4, balustrade: 4,
    fence: 5,
    pane: 6, bars: 6,
    pillar: 7, log: 7,
    door: 8,
    carpet: 9,
    rod: 10, needle: 10, finial: 10
  };
  const CODE_TO_SHAPE = ["auto", "cube", "stairs", "slab", "wall", "fence", "pane", "pillar", "door", "carpet", "rod"];

  function packVoxelMeta(shape, facing, half) {
    const s = SHAPE_TO_CODE[String(shape || "").toLowerCase()] || 0;
    const f = FACING_TO_CODE[String(facing || "").toLowerCase()] || 0;
    const h = String(half || "").toLowerCase() === "top" || half === 1 ? 1 : 0;
    return ((s & 0x0f) << 4) | ((h & 0x01) << 3) | (f & 0x07);
  }

  function unpackVoxelMeta(byte) {
    return {
      facing: CODE_TO_FACING[byte & 0x07] || "auto",
      half: (byte & 0x08) ? "top" : "bottom",
      shape: CODE_TO_SHAPE[(byte >> 4) & 0x0f] || "auto"
    };
  }

  function inferShapeFromBlock(blockId, role) {
    const id = String(blockId || "").toLowerCase();
    const r = String(role || "").toLowerCase();
    if (r === "air" || id === "minecraft:air") return "cube";
    if (id.endsWith("_door") || r === "door") return "door";
    if (id.endsWith("_stairs")) return "stairs";
    if (id.endsWith("_slab")) return "slab";
    if (id.endsWith("_carpet") || id.includes("rail")) return "carpet";
    if (id.endsWith("_pane") || id.includes("iron_bars") || id.endsWith("_bars") || r === "glass") return "pane";
    if (id.endsWith("_wall")) return "wall";
    if (id.endsWith("_fence") || id.endsWith("_fence_gate")) return "fence";
    if (id.includes("end_rod") || id.includes("lightning_rod") || id.includes("chain")) return "rod";
    if (id.includes("pillar") || id.endsWith("_log")) return "pillar";
    return "cube";
  }

  window.NesteysCAD.VOXEL_META = {
    FACING_TO_CODE, CODE_TO_FACING, SHAPE_TO_CODE, CODE_TO_SHAPE,
    packVoxelMeta, unpackVoxelMeta, inferShapeFromBlock
  };

  const importers = [];
  window.NesteysCAD.importers = {
    register(importer) { importers.push(importer); },
    getAll() { return importers; },
    findByFilename(filename) {
      const lower = String(filename || "").toLowerCase();
      return importers.find((imp) => imp.extensions.some((ext) => lower.endsWith(ext))) || null;
    }
  };

  // Тестовый шаблон v3.1 — вызывается только по кнопке в пустом состоянии
  window.NesteysCAD.SAMPLE_GUIDE = {
    schemaVersion: "3.0",
    id: "format-sample-v3",
    title: "Пример формата (2 шага)",
    sections: ["general"],
    category: "Шаблон",
    description: "Демонстрация формата v3.1: разметка шерстью, выемка котлована под подвал и переключение материала стен во вкладке «Дизайн».",
    tags: ["шаблон", "2d-гайд", "v3"],
    dimensions: { x: 21, z: 15 },
    media: { videoUrl: "", references: [] },
    materials: [
      {
        id: "walls",
        label: "Стены цоколя",
        default: "stone_bricks",
        options: [
          {
            id: "stone_bricks",
            label: "Каменный кирпич",
            preview: "minecraft:stone_bricks",
            palette: { B: { block: "minecraft:stone_bricks", label: "Каменные кирпичи" } }
          },
          {
            id: "stone",
            label: "Камень",
            preview: "minecraft:stone",
            palette: { B: { block: "minecraft:stone", label: "Камень" } }
          },
          {
            id: "deepslate_bricks",
            label: "Глубинный кирпич",
            preview: "minecraft:deepslate_bricks",
            palette: { B: { block: "minecraft:deepslate_bricks", label: "Глубинный кирпич" } }
          },
          {
            id: "gray_concrete",
            label: "Серый бетон",
            preview: "minecraft:gray_concrete",
            palette: { B: { block: "minecraft:gray_concrete", label: "Серый бетон" } }
          }
        ]
      }
    ],
    palette: {
      R: { block: "minecraft:red_wool", role: "markup", label: "Красная шерсть" },
      W: { block: "minecraft:white_wool", role: "markup", label: "Белая шерсть" },
      Y: { block: "minecraft:yellow_wool", role: "markup", label: "Жёлтая шерсть (углы)" },
      C: { block: "minecraft:cobblestone", role: "floor", label: "Булыжник" },
      B: { block: "minecraft:stone_bricks", role: "wall", label: "Каменные кирпичи" },
      ".": { block: "minecraft:air", role: "air", label: "Воздух" }
    },
    steps: [
      {
        id: "step-01-markup",
        title: "Разметка территории",
        category: "markup",
        yRange: [0, 0],
        description: "Выложите внешний контур 21×15 на уровне земли (Y=0). Углы отмечены жёлтой шерстью, стороны чередуются отрезками по 5 блоков красной и белой шерсти.",
        checklist: [
          "Подготовьте ровную площадку минимум 21×15 блоков.",
          "Отметьте 4 угла жёлтой шерстью.",
          "Соедините углы чередующимися отрезками по 5 блоков красной и белой шерсти."
        ],
        images: [],
        commands: [
          { note: "Чередующийся контур 21×15", op: "alt_rect", x1: 0, z1: 0, x2: 20, z2: 14, blocks: ["R", "W"], step: 5, corner: "Y", y: 0 }
        ]
      },
      {
        id: "step-02-basement",
        title: "Котлован, подвал и цоколь +1",
        category: "excavate",
        yRange: [-4, 1],
        description: "Выкопайте землю внутри разметки на глубину 4 блока (Y: -4..-1), залейте пол булыжником на отметке Y=-4 и поднимите стены до Y=+1.",
        checklist: [
          "Уберите землю внутри контура (19×13) на глубину 4 блока.",
          "Застелите дно (Y=-4) булыжником.",
          "Возведите стены цоколя от Y=-3 до Y=+1."
        ],
        images: [],
        commands: [
          { note: "Выемка земли внутри разметки", op: "dig", x1: 1, z1: 1, x2: 19, z2: 13, y1: -4, y2: -1, fill: true },
          { note: "Пол подвала (Y=-4)", op: "rect", x1: 0, z1: 0, x2: 20, z2: 14, y1: -4, y2: -4, block: "C", fill: true },
          { note: "Стены подвала и цоколь (Y=-3..+1)", op: "rect", x1: 0, z1: 0, x2: 20, z2: 14, y1: -3, y2: 1, block: "B", fill: false }
        ]
      }
    ]
  };

  const FLOOR_ROLES = new Set(["floor", "road", "marking", "park", "water", "roof", "paving", "markup"]);
  const PROTECTED_ROLES = new Set(["wall", "column", "glass", "shaft"]);
  const CORE_PROTECTED_ROLES = new Set(["column", "shaft"]);
  const FURNITURE_RE = /(furniture|decor|prop|equip|interior|counter|table|desk|seat|bench|turnstile|barrier|train|metro|object|detail|podium)/;
  const GOST_LETTERS = ["А", "Б", "В", "Г", "Д", "Е", "Ж", "И", "К", "Л", "М", "Н", "П", "Р", "С", "Т", "У", "Ф", "Ш", "Э", "Ю", "Я"];
  const FURNITURE_DEFAULTS = {
    chair: [1, 1], toilet: [1, 1], sink: [1, 1], plant: [1, 1], podium: [1, 1], server: [1, 1],
    desk: [2, 1], bench: [2, 1], shelf: [2, 1],
    sofa: [3, 1], counter: [3, 1], kitchen: [3, 1],
    bed: [1, 2], table: [3, 2], car: [2, 4]
  };
  const MAX_VOXELS = 16000000;

  function toInt(val, fallback = 0) {
    const n = Math.round(Number(val));
    return Number.isFinite(n) ? n : fallback;
  }

  function inBounds(x, z, w, h) {
    return x >= 0 && z >= 0 && x < w && z < h;
  }

  function isDoorEntry(entry) {
    if (!entry) return false;
    return String(entry.role || "").toLowerCase() === "door" || String(entry.block || "").toLowerCase().endsWith("_door");
  }

  function isFurnitureEntry(entry) {
    if (!entry) return false;
    const role = String(entry.role || "").toLowerCase();
    const id = String(entry.block || "").toLowerCase();
    if (FURNITURE_RE.test(role)) return true;
    if (!["wall", "column", "floor", "road", "shaft", "markup"].includes(role)) {
      if (/(iron_bars|_bars|fence|chest|barrel|bookshelf|lectern|crafting_table|furnace|anvil|lantern|torch|bed|banner|note_block|flower|pot)/.test(id)) {
        return true;
      }
    }
    return false;
  }

  function isUndergroundLayer(layer) {
    const name = String(layer?.name || layer?.title || "").toLowerCase();
    const id = String(layer?.id || "").toLowerCase();
    if (/(?:^|[\s(])[-−]\d+/.test(name)) return true;
    if (/(подзем|подвал|basement|underground)/.test(name)) return true;
    if (/(basement|underground|podval|podzem|minus|sublevel|^b\d+$|^m\d+$)/.test(id)) return true;
    return false;
  }

  function detectShaftType(label, explicitType) {
    const t = String(explicitType || "").toLowerCase();
    if (["stairs", "elevator", "escalator", "ramp"].includes(t)) return t;
    const lbl = String(label || "").toLowerCase();
    if (/(эскалатор|escalator)/.test(lbl)) return "escalator";
    if (/(рамп|пандус|въезд|выезд|ramp)/.test(lbl)) return "ramp";
    if (/(лифт|lift|elev)/.test(lbl)) return "elevator";
    return "stairs";
  }

  function hasExplicitY(cmd) {
    return Boolean(cmd && (cmd.y !== undefined || cmd.y1 !== undefined || cmd.y2 !== undefined));
  }

  function shiftCommand(cmd, offX, offZ, offY = 0) {
    if (!cmd || typeof cmd !== "object" || (offX === 0 && offZ === 0 && offY === 0)) return cmd;
    const copy = { ...cmd };
    if (copy.x !== undefined) copy.x = toInt(copy.x) + offX;
    if (copy.z !== undefined) copy.z = toInt(copy.z) + offZ;
    if (copy.x1 !== undefined) copy.x1 = toInt(copy.x1) + offX;
    if (copy.z1 !== undefined) copy.z1 = toInt(copy.z1) + offZ;
    if (copy.x2 !== undefined) copy.x2 = toInt(copy.x2) + offX;
    if (copy.z2 !== undefined) copy.z2 = toInt(copy.z2) + offZ;
    if (offY !== 0) {
      if (copy.y !== undefined) copy.y = toInt(copy.y) + offY;
      if (copy.y1 !== undefined) copy.y1 = toInt(copy.y1) + offY;
      if (copy.y2 !== undefined) copy.y2 = toInt(copy.y2) + offY;
    }
    if (Array.isArray(copy.points)) {
      copy.points = copy.points.map((pt) => {
        if (Array.isArray(pt) && pt.length >= 2) {
          return pt.length >= 3
            ? [toInt(pt[0]) + offX, toInt(pt[1]) + offZ, toInt(pt[2]) + offY]
            : [toInt(pt[0]) + offX, toInt(pt[1]) + offZ];
        }
        if (pt && typeof pt === "object") {
          const next = { ...pt, x: toInt(pt.x) + offX, z: toInt(pt.z) + offZ };
          if (offY !== 0 && next.y !== undefined) next.y = toInt(next.y) + offY;
          return next;
        }
        return pt;
      });
    }
    if (copy.cmd && typeof copy.cmd === "object") copy.cmd = shiftCommand(copy.cmd, offX, offZ, offY);
    if (Array.isArray(copy.commands)) copy.commands = copy.commands.map((sub) => shiftCommand(sub, offX, offZ, offY));
    return copy;
  }

  function normalizePalette(rawPalette) {
    const palette = {};
    if (rawPalette && typeof rawPalette === "object") {
      Object.keys(rawPalette).forEach((key) => {
        const entry = rawPalette[key];
        if (entry && typeof entry === "object") {
          const block = String(entry.block || "minecraft:stone");
          const role = String(entry.role || (block === "minecraft:air" ? "air" : "wall"));
          const norm = {
            block, role,
            shape: entry.shape ? String(entry.shape).toLowerCase() : inferShapeFromBlock(block, role)
          };
          if (entry.height !== undefined && Number.isFinite(Number(entry.height))) norm.height = Number(entry.height);
          if (entry.facing) norm.facing = String(entry.facing).toLowerCase();
          if (entry.half) norm.half = String(entry.half).toLowerCase();
          if (entry.label || entry.name) norm.label = String(entry.label || entry.name);
          palette[key] = norm;
        } else if (typeof entry === "string") {
          const role = entry === "minecraft:air" ? "air" : "wall";
          palette[key] = { block: entry, role, shape: inferShapeFromBlock(entry, role) };
        }
      });
    }
    if (!palette["."]) {
      palette["."] = { block: "minecraft:air", role: "air", shape: "cube", label: "Воздух" };
    }
    return palette;
  }

  function clonePalette(palette) {
    const out = {};
    Object.keys(palette).forEach((k) => { out[k] = { ...palette[k] }; });
    return out;
  }

  function normalizeMaterials(rawMaterials) {
    if (!Array.isArray(rawMaterials)) return [];
    return rawMaterials.map((grp, gIdx) => {
      if (!grp || typeof grp !== "object") return null;
      const options = (Array.isArray(grp.options) ? grp.options : []).map((opt, oIdx) => {
        if (!opt || typeof opt !== "object") return null;
        const pal = {};
        if (opt.palette && typeof opt.palette === "object") {
          Object.keys(opt.palette).forEach((k) => {
            const val = opt.palette[k];
            if (typeof val === "string") {
              pal[k] = { block: val };
            } else if (val && typeof val === "object") {
              const patch = {};
              if (val.block) patch.block = String(val.block);
              if (val.label || val.name) patch.label = String(val.label || val.name);
              if (val.role) patch.role = String(val.role);
              if (val.shape) patch.shape = String(val.shape).toLowerCase();
              if (val.facing) patch.facing = String(val.facing).toLowerCase();
              if (val.half) patch.half = String(val.half).toLowerCase();
              pal[k] = patch;
            }
          });
        }
        const firstBlock = Object.values(pal).find((p) => p && p.block)?.block || "minecraft:stone";
        return {
          id: String(opt.id || `opt-${oIdx + 1}`),
          label: String(opt.label || opt.name || `Вариант ${oIdx + 1}`),
          preview: opt.preview ? String(opt.preview) : firstBlock,
          palette: pal
        };
      }).filter(Boolean);

      if (options.length === 0) return null;
      const defId = String(grp.default || options[0].id);
      return {
        id: String(grp.id || `mat-${gIdx + 1}`),
        label: String(grp.label || grp.title || `Материал ${gIdx + 1}`),
        default: options.some((o) => o.id === defId) ? defId : options[0].id,
        options
      };
    }).filter(Boolean);
  }

  function buildKeyTables(palette) {
    const paletteKeys = ["."];
    const keyToIdx = new Map([[".", 0]]);
    Object.keys(palette).forEach((k) => {
      if (k === ".") return;
      keyToIdx.set(k, paletteKeys.length);
      paletteKeys.push(k);
    });
    return { paletteKeys, keyToIdx };
  }

  function compileFurniture(rawList, dims) {
    if (!Array.isArray(rawList) || rawList.length === 0) return [];
    const out = [];
    const pushItem = (raw, offX = 0, offZ = 0, depth = 0) => {
      if (!raw || typeof raw !== "object") return;
      if (String(raw.op || "").toLowerCase() === "repeat") {
        if (depth >= 3) return;
        const count = Math.max(0, Math.min(256, toInt(raw.count, 0)));
        const dx = toInt(raw.dx, 0), dz = toInt(raw.dz, 0);
        const subs = Array.isArray(raw.items) ? raw.items
          : Array.isArray(raw.commands) ? raw.commands
          : (raw.item && typeof raw.item === "object") ? [raw.item]
          : (raw.cmd && typeof raw.cmd === "object") ? [raw.cmd] : [];
        for (let i = 0; i < count; i++) subs.forEach((s) => pushItem(s, offX + dx * i, offZ + dz * i, depth + 1));
        return;
      }
      const type = String(raw.type || raw.kind || "table").toLowerCase();
      const dirRaw = String(raw.dir || raw.facing || "north").toLowerCase();
      const dir = ["north", "south", "west", "east"].includes(dirRaw) ? dirRaw : "north";
      let x, z, w, d;
      if (raw.x1 !== undefined && raw.x2 !== undefined && raw.z1 !== undefined && raw.z2 !== undefined) {
        x = Math.min(toInt(raw.x1), toInt(raw.x2)) + offX;
        z = Math.min(toInt(raw.z1), toInt(raw.z2)) + offZ;
        w = Math.abs(toInt(raw.x2) - toInt(raw.x1)) + 1;
        d = Math.abs(toInt(raw.z2) - toInt(raw.z1)) + 1;
      } else {
        x = toInt(raw.x, 0) + offX;
        z = toInt(raw.z, 0) + offZ;
        const def = FURNITURE_DEFAULTS[type] || [1, 1];
        const swap = (dir === "west" || dir === "east") && raw.w === undefined && raw.d === undefined;
        w = Math.max(1, toInt(raw.w, swap ? def[1] : def[0]));
        d = Math.max(1, toInt(raw.d, swap ? def[0] : def[1]));
      }
      if (x + w <= 0 || z + d <= 0 || x >= dims.x || z >= dims.z) return;
      out.push({ type, x, z, w, d, dir, label: raw.label ? String(raw.label) : "" });
    };
    rawList.forEach((item) => pushItem(item, 0, 0, 0));
    return out;
  }

  function normalizeChecklist(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList.map((item, idx) => {
      if (typeof item === "string") return { id: `c${idx}`, text: item };
      if (item && typeof item === "object" && (item.text || item.label)) {
        return { id: String(item.id || `c${idx}`), text: String(item.text || item.label) };
      }
      return null;
    }).filter(Boolean);
  }

  function normalizeStepImages(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList.map((item, idx) => {
      if (typeof item === "string") return { src: item, caption: `Фото ${idx + 1}`, source: "" };
      if (item && typeof item === "object") {
        const src = String(item.src || item.image || item.url || "").trim();
        if (!src) return null;
        return {
          src,
          caption: String(item.caption || item.title || item.label || `Фото ${idx + 1}`),
          source: String(item.source || item.sourceUrl || "").trim()
        };
      }
      return null;
    }).filter(Boolean);
  }

  function scanCmdYBounds(cmds, curMin, curMax, depth = 0) {
    let mn = curMin, mx = curMax;
    if (!Array.isArray(cmds) || depth > 4) return [mn, mx];
    for (const c of cmds) {
      if (!c || typeof c !== "object") continue;
      for (const k of ["y", "y1", "y2"]) {
        if (c[k] !== undefined && Number.isFinite(Number(c[k]))) {
          const v = toInt(c[k]);
          if (v < mn) mn = v;
          if (v > mx) mx = v;
        }
      }
      if (String(c.op || "").toLowerCase() === "repeat") {
        const count = Math.max(0, Math.min(256, toInt(c.count, 0)));
        const dy = toInt(c.dy, 0);
        const subs = Array.isArray(c.commands) ? c.commands : (c.cmd ? [c.cmd] : []);
        const [smn, smx] = scanCmdYBounds(subs, 1e9, -1e9, depth + 1);
        if (smn <= smx && count > 0) {
          const dEnd = dy * (count - 1);
          mn = Math.min(mn, smn, smn + dEnd);
          mx = Math.max(mx, smx, smx + dEnd);
        }
      }
    }
    return [mn, mx];
  }

  function drawLine2D(x1, z1, x2, z2, cb) {
    let cx = x1, cz = z1;
    const dx = Math.abs(x2 - x1), dz = Math.abs(z2 - z1);
    const sx = x1 < x2 ? 1 : -1, sz = z1 < z2 ? 1 : -1;
    let err = dx - dz, idx = 0;
    while (true) {
      cb(cx, cz, idx++);
      if (cx === x2 && cz === z2) break;
      const e2 = err * 2;
      if (e2 > -dz) { err -= dz; cx += sx; }
      if (e2 < dx) { err += dx; cz += sz; }
    }
  }

  function executeStepIntoBuffer(step, buf, dims, palette, keyTables, warnings, trackOpts = {}) {
    const w = dims.x, h = dims.z, sliceLen = w * h;
    const { voxels, meta, owner, digFlags, totalH, minY } = buf;
    const { paletteKeys, keyToIdx } = keyTables;
    const stepNum = step.idx + 1;
    const isWorldY = !step.isLegacyLayer;
    const repeatCount = isWorldY ? 1 : Math.max(1, toInt(step.repeat, 1));
    const floorH = isWorldY ? Math.max(1, step.yEnd - step.yStart + 1) : Math.max(1, toInt(step.height, 1));
    const placedCounts = trackOpts.placedCounts || null;
    const digTracker = trackOpts.digTracker || null;
    const markDig = Boolean(trackOpts.markDig);
    const stepCat = String(step.category || "").toLowerCase();
    const stepIsExcavate = stepCat === "excavate" || stepCat === "dig";

    const warnOnce = (msg) => { if (warnings && warnings.length < 40) warnings.push(msg); };
    const resolveKey = (k) => {
      if (k === undefined || k === null || k === "") return ".";
      const str = String(k);
      if (!palette[str]) { warnOnce(`Шаг «${step.title}»: неизвестный ключ палитры "${str}"`); return "."; }
      return str;
    };
    const decPlaced = (key) => {
      if (!placedCounts || !key || key === ".") return;
      const next = (placedCounts.get(key) || 0) - 1;
      if (next <= 0) placedCounts.delete(key);
      else placedCounts.set(key, next);
    };
    const incPlaced = (key) => {
      if (!placedCounts || !key || key === ".") return;
      placedCounts.set(key, (placedCounts.get(key) || 0) + 1);
    };
    const toBufY = (worldY) => Math.max(0, Math.min(totalH - 1, worldY - minY));
    const defaultMetaFor = (key, cmd) => {
      const e = palette[key];
      return packVoxelMeta(cmd?.shape || e?.shape || "auto", cmd?.facing || e?.facing || "auto", cmd?.half || e?.half || "bottom");
    };
    const isDigCommand = (cmd, op, key) => {
      const action = String(cmd.action || "").toLowerCase();
      return op === "dig" || op === "excavate" || action === "dig" || action === "excavate" || (stepIsExcavate && key === ".");
    };

    let repBaseY = step.yStart;
    let repTopY = isWorldY ? step.yEnd : (step.yStart + floorH - 1);
    let shaftMask = new Uint8Array(sliceLen);
    const capturedShafts = [];

    const resolveCmdYRange = (cmd, fbWorld1, fbWorld2) => {
      if (isWorldY) {
        if (cmd.y !== undefined && cmd.y1 === undefined && cmd.y2 === undefined) {
          const yy = toInt(cmd.y, fbWorld1);
          return [toBufY(yy), toBufY(yy)];
        }
        const a = cmd.y1 !== undefined ? toInt(cmd.y1, fbWorld1) : fbWorld1;
        const b = cmd.y2 !== undefined ? toInt(cmd.y2, fbWorld2) : fbWorld2;
        return a <= b ? [toBufY(a), toBufY(b)] : [toBufY(b), toBufY(a)];
      }
      const rel = (v, fb) => {
        if (v === undefined || v === null) return fb;
        const n = toInt(v, fb);
        return n < 0 ? Math.max(0, floorH + n) : Math.max(0, Math.min(floorH - 1, n));
      };
      const rf1 = Math.max(0, Math.min(floorH - 1, fbWorld1 - repBaseY));
      const rf2 = Math.max(0, Math.min(floorH - 1, fbWorld2 - repBaseY));
      if (cmd.y !== undefined && cmd.y1 === undefined && cmd.y2 === undefined) {
        const wy = toBufY(repBaseY + rel(cmd.y, rf1));
        return [wy, wy];
      }
      const r1 = rel(cmd.y1, rf1), r2 = rel(cmd.y2, rf2);
      return [toBufY(repBaseY + Math.min(r1, r2)), toBufY(repBaseY + Math.max(r1, r2))];
    };

    const setVoxel = (x, by, z, key, metaByte = 0, protectMode = "none", isDig = false) => {
      if (!inBounds(x, z, w, h)) { warnOnce(`Шаг «${step.title}»: координаты (${x}, ${z}) вне поля ${w}×${h}`); return; }
      if (by < 0 || by >= totalH) return;
      const cellIdx = z * w + x, vIdx = by * sliceLen + cellIdx;
      if (protectMode !== "none") {
        if (shaftMask[cellIdx]) return;
        const curRole = palette[paletteKeys[voxels[vIdx]]]?.role;
        if (protectMode === "structural" && PROTECTED_ROLES.has(curRole)) return;
        if (protectMode === "core" && CORE_PROTECTED_ROLES.has(curRole)) return;
      }
      const prevOwner = owner[vIdx], prevKIdx = voxels[vIdx];
      if (isDig) {
        if (prevOwner === stepNum && prevKIdx > 0) decPlaced(paletteKeys[prevKIdx]);
        voxels[vIdx] = 0; meta[vIdx] = 0; owner[vIdx] = stepNum;
        if (digFlags && markDig) digFlags[vIdx] = 1;
        if (digTracker) digTracker.add(vIdx);
        return;
      }
      const kIdx = keyToIdx.get(key) || 0;
      if (prevOwner === stepNum && prevKIdx > 0) decPlaced(paletteKeys[prevKIdx]);
      if (kIdx > 0) incPlaced(key);
      voxels[vIdx] = kIdx; meta[vIdx] = kIdx === 0 ? 0 : metaByte; owner[vIdx] = stepNum;
      if (digFlags && kIdx > 0 && markDig) digFlags[vIdx] = 0;
    };

    const getRoleAtBuf = (x, by, z) => {
      if (!inBounds(x, z, w, h) || by < 0 || by >= totalH) return "air";
      return palette[paletteKeys[voxels[by * sliceLen + z * w + x]]]?.role || "air";
    };

    const replaceWallBaseWithFloor = (x, z, byFloor) => {
      const curY0 = getRoleAtBuf(x, byFloor, z);
      if (!PROTECTED_ROLES.has(curY0) && curY0 !== "partition") return;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!inBounds(nx, nz, w, h)) continue;
        const kIdx = voxels[byFloor * sliceLen + nz * w + nx];
        if (kIdx > 0 && FLOOR_ROLES.has(palette[paletteKeys[kIdx]]?.role)) {
          const vIdx0 = byFloor * sliceLen + z * w + x;
          if (owner[vIdx0] === stepNum && voxels[vIdx0] > 0) decPlaced(paletteKeys[voxels[vIdx0]]);
          incPlaced(paletteKeys[kIdx]);
          voxels[vIdx0] = kIdx; meta[vIdx0] = 0; owner[vIdx0] = stepNum;
          break;
        }
      }
    };

    const writeColumn = (x, z, key, cmd, protectMode = "none", isDoorwayCutout = false, isDig = false) => {
      if (!inBounds(x, z, w, h)) { warnOnce(`Шаг «${step.title}»: координаты (${x}, ${z}) вне поля ${w}×${h}`); return; }
      const entry = palette[key], role = entry?.role || "air", mByte = defaultMetaFor(key, cmd);

      if (isDig) {
        const [by1, by2] = resolveCmdYRange(cmd, repBaseY, repTopY);
        for (let by = by1; by <= by2; by++) setVoxel(x, by, z, ".", 0, "none", true);
        return;
      }
      if (hasExplicitY(cmd) || isWorldY) {
        const [by1, by2] = resolveCmdYRange(cmd, repBaseY, repTopY);
        if (isWorldY && !hasExplicitY(cmd) && floorH >= 3 && !FLOOR_ROLES.has(role) && role !== "air") {
          if (isDoorEntry(entry)) {
            const dEnd = Math.min(by2, by1 + 1);
            for (let by = by1; by <= dEnd; by++) {
              setVoxel(x, by, z, key, packVoxelMeta("door", cmd?.facing || entry.facing || "auto", by === dEnd && dEnd > by1 ? "top" : "bottom"), protectMode);
            }
            return;
          }
          if (role === "glass" && floorH >= 4) {
            for (let by = by1 + 1; by <= by2 - 1; by++) setVoxel(x, by, z, key, mByte, protectMode);
            return;
          }
        }
        for (let by = by1; by <= by2; by++) setVoxel(x, by, z, key, mByte, protectMode);
        return;
      }

      // Legacy-режим для старых файлов layers
      const by0 = toBufY(repBaseY), byTop = toBufY(repTopY);
      if (floorH <= 1 || FLOOR_ROLES.has(role)) { setVoxel(x, by0, z, key, mByte, protectMode); return; }
      if (role === "air") {
        if (isDoorwayCutout && floorH >= 4) {
          replaceWallBaseWithFloor(x, z, by0);
          const clearTop = floorH >= 5 ? Math.min(byTop - 1, by0 + 3) : Math.min(byTop - 1, by0 + 2);
          for (let by = by0 + 1; by <= clearTop; by++) setVoxel(x, by, z, ".", 0, protectMode);
          return;
        }
        for (let by = by0; by <= byTop; by++) setVoxel(x, by, z, ".", 0, protectMode);
        return;
      }
      if (isDoorEntry(entry)) {
        replaceWallBaseWithFloor(x, z, by0);
        const yS = floorH >= 3 ? by0 + 1 : by0, yE = floorH >= 3 ? Math.min(byTop, by0 + 2) : byTop;
        for (let by = yS; by <= yE; by++) {
          setVoxel(x, by, z, key, packVoxelMeta("door", cmd?.facing || entry.facing || "auto", by === yE && yE > yS ? "top" : "bottom"), protectMode);
        }
        return;
      }
      if (role === "glass") {
        const yS = floorH >= 3 ? by0 + 1 : by0;
        const yE = floorH >= 4 ? byTop - 1 : (floorH === 3 ? by0 + 1 : byTop);
        for (let by = yS; by <= yE; by++) setVoxel(x, by, z, key, mByte, protectMode);
        return;
      }
      if (isFurnitureEntry(entry) || (entry?.height !== undefined && role !== "wall" && role !== "column")) {
        const hb = entry?.height !== undefined ? Math.max(1, Math.min(floorH - 1, Math.round(entry.height))) : 1;
        const yS = floorH >= 2 ? by0 + 1 : by0;
        for (let by = yS; by <= Math.min(byTop, yS + hb - 1); by++) setVoxel(x, by, z, key, mByte, protectMode);
        return;
      }
      if (role === "tree") {
        for (let by = by0; by <= Math.min(byTop, by0 + 3); by++) setVoxel(x, by, z, key, mByte, protectMode);
        return;
      }
      for (let by = by0; by <= byTop; by++) setVoxel(x, by, z, key, mByte, protectMode);
    };

    const runRep = (repIdx) => {
      const applyCommand = (cmd, depth = 0) => {
        if (!cmd || typeof cmd !== "object") return;
        const op = String(cmd.op || "").toLowerCase();
        const force = Boolean(cmd.force);

        if (op === "repeat") {
          if (depth >= 4) { warnOnce(`Шаг «${step.title}»: превышена глубина repeat`); return; }
          const count = Math.max(0, Math.min(256, toInt(cmd.count, 0)));
          const dx = toInt(cmd.dx, 0), dz = toInt(cmd.dz, 0), dy = toInt(cmd.dy, 0);
          const subs = Array.isArray(cmd.commands) ? cmd.commands : (cmd.cmd ? [cmd.cmd] : []);
          for (let i = 0; i < count; i++) subs.forEach((s) => applyCommand(shiftCommand(s, dx * i, dz * i, dy * i), depth + 1));
          return;
        }

        if (op === "alt_line" || op === "markup_line") {
          const x1 = toInt(cmd.x1), z1 = toInt(cmd.z1), x2 = toInt(cmd.x2), z2 = toInt(cmd.z2);
          const rawBlocks = Array.isArray(cmd.blocks) && cmd.blocks.length ? cmd.blocks : [cmd.block || "R", cmd.altBlock || "W"];
          const keys = rawBlocks.map(resolveKey);
          const runLen = Math.max(1, toInt(cmd.step ?? cmd.run, 5));
          const cornerKey = cmd.corner ? resolveKey(cmd.corner) : null;
          drawLine2D(x1, z1, x2, z2, (cx, cz, i) => {
            const isEnd = (cx === x1 && cz === z1) || (cx === x2 && cz === z2);
            const runIdx = cornerKey ? Math.max(0, i - 1) : i;
            writeColumn(cx, cz, (cornerKey && isEnd) ? cornerKey : keys[Math.floor(runIdx / runLen) % keys.length], cmd, "none", false, false);
          });
          return;
        }

        if (op === "alt_rect" || op === "markup_rect") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const rawBlocks = Array.isArray(cmd.blocks) && cmd.blocks.length ? cmd.blocks : [cmd.block || "R", cmd.altBlock || "W"];
          const keys = rawBlocks.map(resolveKey);
          const runLen = Math.max(1, toInt(cmd.step ?? cmd.run, 5));
          const cornerKey = cmd.corner ? resolveKey(cmd.corner) : null;
          const fillKey = cmd.fillBlock ? resolveKey(cmd.fillBlock) : null;
          if (fillKey) {
            for (let z = z1 + 1; z < z2; z++) for (let x = x1 + 1; x < x2; x++) writeColumn(x, z, fillKey, cmd, "none", false, false);
          }
          const putEdge = (x, z, idxAlong) => {
            const isCorner = (x === x1 || x === x2) && (z === z1 || z === z2);
            if (cornerKey && isCorner) {
              writeColumn(x, z, cornerKey, cmd, "none", false, false);
              return;
            }
            if (!cornerKey && runLen === 1) {
              writeColumn(x, z, keys[((x - x1) + (z - z1)) % keys.length], cmd, "none", false, false);
              return;
            }
            const runIdx = cornerKey ? Math.max(0, idxAlong - 1) : idxAlong;
            writeColumn(x, z, keys[Math.floor(runIdx / runLen) % keys.length], cmd, "none", false, false);
          };
          for (let x = x1; x <= x2; x++) { putEdge(x, z1, x - x1); if (z2 > z1) putEdge(x, z2, x - x1); }
          for (let z = z1 + 1; z < z2; z++) { putEdge(x1, z, z - z1); if (x2 > x1) putEdge(x2, z, z - z1); }
          return;
        }

        if (op === "rooms_row") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const stepSz = Math.max(3, toInt(cmd.step, 6));
          const axis = String(cmd.axis || (x2 - x1 >= z2 - z1 ? "x" : "z")).toLowerCase();
          const wallKey = resolveKey(cmd.wallBlock || cmd.block || "P");
          const doorKey = resolveKey(cmd.doorBlock !== undefined ? cmd.doorBlock : ".");
          const doorSide = String(cmd.doorSide || "").toLowerCase();
          const winKey = cmd.windowBlock ? resolveKey(cmd.windowBlock) : null;
          const winSide = String(cmd.windowSide || "").toLowerCase();
          const wProt = force || PROTECTED_ROLES.has(palette[wallKey]?.role) ? "none" : "structural";
          const oProt = force ? "none" : "core";
          for (let x = x1; x <= x2; x++) { writeColumn(x, z1, wallKey, cmd, wProt); if (z2 > z1) writeColumn(x, z2, wallKey, cmd, wProt); }
          for (let z = z1 + 1; z < z2; z++) { writeColumn(x1, z, wallKey, cmd, wProt); if (x2 > x1) writeColumn(x2, z, wallKey, cmd, wProt); }
          if (axis === "x") {
            for (let rx = x1; rx < x2; rx += stepSz) {
              const nx = Math.min(x2, rx + stepSz);
              if (nx < x2) for (let z = z1; z <= z2; z++) writeColumn(nx, z, wallKey, cmd, wProt);
              const mx = Math.floor((rx + nx) / 2);
              if (doorSide === "north") writeColumn(mx, z1, doorKey, { facing: "north" }, oProt, true);
              else if (doorSide === "south") writeColumn(mx, z2, doorKey, { facing: "south" }, oProt, true);
              if (winKey && (winSide === "north" || winSide === "south")) {
                const wz = winSide === "north" ? z1 : z2;
                writeColumn(mx, wz, winKey, {}, oProt);
                if (nx - rx >= 5) writeColumn(mx + 1, wz, winKey, {}, oProt);
              }
            }
          } else {
            for (let rz = z1; rz < z2; rz += stepSz) {
              const nz = Math.min(z2, rz + stepSz);
              if (nz < z2) for (let x = x1; x <= x2; x++) writeColumn(x, nz, wallKey, cmd, wProt);
              const mz = Math.floor((rz + nz) / 2);
              if (doorSide === "west") writeColumn(x1, mz, doorKey, { facing: "west" }, oProt, true);
              else if (doorSide === "east") writeColumn(x2, mz, doorKey, { facing: "east" }, oProt, true);
              if (winKey && (winSide === "west" || winSide === "east")) {
                const wx = winSide === "west" ? x1 : x2;
                writeColumn(wx, mz, winKey, {}, oProt);
                if (nz - rz >= 5) writeColumn(wx, mz + 1, winKey, {}, oProt);
              }
            }
          }
          return;
        }

        if (op === "parking_row") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const stepSz = Math.max(2, toInt(cmd.step, 4));
          const axis = String(cmd.axis || (x2 - x1 >= z2 - z1 ? "x" : "z")).toLowerCase();
          const lineKey = resolveKey(cmd.lineBlock || cmd.block || "M");
          const fillKey = cmd.fillBlock ? resolveKey(cmd.fillBlock) : null;
          if (fillKey) for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) writeColumn(x, z, fillKey, cmd, "none");
          if (axis === "x") {
            for (let x = x1; x <= x2; x += stepSz) for (let z = z1; z <= z2; z++) writeColumn(x, z, lineKey, cmd, "none");
            for (let z = z1; z <= z2; z++) writeColumn(x2, z, lineKey, cmd, "none");
          } else {
            for (let z = z1; z <= z2; z += stepSz) for (let x = x1; x <= x2; x++) writeColumn(x, z, lineKey, cmd, "none");
            for (let x = x1; x <= x2; x++) writeColumn(x, z2, lineKey, cmd, "none");
          }
          return;
        }

        if (op === "zebra") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const axis = String(cmd.axis || (x2 - x1 >= z2 - z1 ? "x" : "z")).toLowerCase();
          const key = resolveKey(cmd.block || "M");
          for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) {
            if (axis === "x" ? ((z - z1) % 2 === 0) : ((x - x1) % 2 === 0)) writeColumn(x, z, key, cmd, "none");
          }
          return;
        }

        if (op === "roof") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const style = String(cmd.style || "parapet").toLowerCase();
          const overhang = Math.max(0, Math.min(2, toInt(cmd.overhang, 0)));
          const [yBase] = resolveCmdYRange({ y: cmd.y ?? cmd.y1 ?? (isWorldY ? repBaseY : 0) }, repBaseY, repBaseY);
          const yLimit = isWorldY ? totalH - 1 : toBufY(repTopY);
          const maxRise = Math.max(1, Math.min(yLimit - yBase + 1, toInt(cmd.rise ?? cmd.height, yLimit - yBase + 1)));
          const roofKey = resolveKey(cmd.block || "O");
          const stairKey = cmd.stairBlock ? resolveKey(cmd.stairBlock) : roofKey;
          const trimKey = cmd.trimBlock ? resolveKey(cmd.trimBlock) : roofKey;
          const balKey = cmd.balustradeBlock ? resolveKey(cmd.balustradeBlock) : null;
          const gableKey = cmd.gableBlock ? resolveKey(cmd.gableBlock) : trimKey;
          const finialKey = cmd.finialBlock ? resolveKey(cmd.finialBlock) : null;
          const rx1 = Math.max(0, x1 - overhang), rx2 = Math.min(w - 1, x2 + overhang);
          const rz1 = Math.max(0, z1 - overhang), rz2 = Math.min(h - 1, z2 + overhang);
          const putV = (x, by, z, k, shape = "cube", facing = "auto", half = "bottom") => {
            if (by >= 0 && by < totalH && inBounds(x, z, w, h)) setVoxel(x, by, z, k, packVoxelMeta(shape, facing, half), "none");
          };
          if (style === "parapet") {
            for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) putV(x, yBase, z, roofKey);
            if (overhang > 0) {
              for (let x = rx1; x <= rx2; x++) { putV(x, yBase, rz1, trimKey, "stairs", "south", "top"); putV(x, yBase, rz2, trimKey, "stairs", "north", "top"); }
              for (let z = rz1; z <= rz2; z++) { putV(rx1, yBase, z, trimKey, "stairs", "east", "top"); putV(rx2, yBase, z, trimKey, "stairs", "west", "top"); }
            }
            if (yBase + 1 <= yLimit) {
              const pKey = balKey || trimKey, pShape = balKey ? "wall" : "slab";
              for (let x = x1; x <= x2; x++) { putV(x, yBase + 1, z1, pKey, pShape); putV(x, yBase + 1, z2, pKey, pShape); }
              for (let z = z1 + 1; z < z2; z++) { putV(x1, yBase + 1, z, pKey, pShape); putV(x2, yBase + 1, z, pKey, pShape); }
              [[x1, z1], [x2, z1], [x1, z2], [x2, z2]].forEach(([cx, cz]) => {
                putV(cx, yBase + 1, cz, trimKey, "cube");
                if (finialKey && yBase + 2 <= yLimit) {
                  putV(cx, yBase + 2, cz, finialKey, "wall");
                  if (yBase + 3 <= yLimit) putV(cx, yBase + 3, cz, finialKey, "rod");
                }
              });
            }
            return;
          }
          if (style === "gable") {
            const axis = String(cmd.axis || (rx2 - rx1 >= rz2 - rz1 ? "x" : "z")).toLowerCase();
            const span = axis === "x" ? (rz2 - rz1 + 1) : (rx2 - rx1 + 1);
            const stepsCount = Math.min(maxRise, Math.ceil(span / 2));
            for (let s = 0; s < stepsCount; s++) {
              const by = yBase + s;
              if (by > yLimit) break;
              if (axis === "x") {
                const za = rz1 + s, zb = rz2 - s;
                if (za > zb) break;
                for (let z = za + 1; z < zb; z++) { putV(x1, by, z, gableKey); putV(x2, by, z, gableKey); }
                for (let x = rx1; x <= rx2; x++) {
                  if (za === zb) putV(x, by, za, trimKey, "slab");
                  else { putV(x, by, za, stairKey, "stairs", "south"); putV(x, by, zb, stairKey, "stairs", "north"); }
                }
              } else {
                const xa = rx1 + s, xb = rx2 - s;
                if (xa > xb) break;
                for (let x = xa + 1; x < xb; x++) { putV(x, by, z1, gableKey); putV(x, by, z2, gableKey); }
                for (let z = rz1; z <= rz2; z++) {
                  if (xa === xb) putV(xa, by, z, trimKey, "slab");
                  else { putV(xa, by, z, stairKey, "stairs", "east"); putV(xb, by, z, stairKey, "stairs", "west"); }
                }
              }
            }
            return;
          }
          const isMansard = style === "mansard";
          const stepsCount = isMansard ? Math.min(maxRise, 3) : maxRise;
          let lx1 = rx1, lx2 = rx2, lz1 = rz1, lz2 = rz2, ly = yBase;
          for (let s = 0; s < stepsCount; s++) {
            const by = yBase + s;
            if (by > yLimit) break;
            const ax1 = rx1 + s, ax2 = rx2 - s, az1 = rz1 + s, az2 = rz2 - s;
            if (ax1 > ax2 || az1 > az2) break;
            lx1 = ax1; lx2 = ax2; lz1 = az1; lz2 = az2; ly = by;
            if (ax1 === ax2 && az1 === az2) { putV(ax1, by, az1, finialKey || trimKey, finialKey ? "rod" : "cube"); continue; }
            for (let x = ax1; x <= ax2; x++) { putV(x, by, az1, stairKey, "stairs", "south"); putV(x, by, az2, stairKey, "stairs", "north"); }
            for (let z = az1 + 1; z < az2; z++) { putV(ax1, by, z, stairKey, "stairs", "east"); putV(ax2, by, z, stairKey, "stairs", "west"); }
            putV(ax1, by, az1, roofKey); putV(ax2, by, az1, roofKey); putV(ax1, by, az2, roofKey); putV(ax2, by, az2, roofKey);
          }
          if (lx2 - lx1 >= 2 && lz2 - lz1 >= 2) {
            for (let z = lz1 + 1; z < lz2; z++) for (let x = lx1 + 1; x < lx2; x++) putV(x, ly, z, roofKey, isMansard ? "cube" : "slab");
            if (isMansard && balKey && ly + 1 <= yLimit) {
              for (let x = lx1; x <= lx2; x++) { putV(x, ly + 1, lz1, balKey, "wall"); putV(x, ly + 1, lz2, balKey, "wall"); }
              for (let z = lz1 + 1; z < lz2; z++) { putV(lx1, ly + 1, z, balKey, "wall"); putV(lx2, ly + 1, z, balKey, "wall"); }
            }
          }
          if (style === "pyramid" && finialKey && ly + 1 <= yLimit) {
            const mx = Math.floor((rx1 + rx2) / 2), mz = Math.floor((rz1 + rz2) / 2);
            for (let fy = ly + 1; fy <= yLimit; fy++) putV(mx, fy, mz, finialKey, "rod");
          }
          return;
        }

        if (op === "cornice") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const outset = Math.max(0, Math.min(2, toInt(cmd.outset, 1)));
          const [byTop] = resolveCmdYRange(cmd, repTopY, repTopY);
          const topKey = resolveKey(cmd.block || "W"), underKey = cmd.underBlock ? resolveKey(cmd.underBlock) : null;
          const ox1 = Math.max(0, x1 - outset), ox2 = Math.min(w - 1, x2 + outset);
          const oz1 = Math.max(0, z1 - outset), oz2 = Math.min(h - 1, z2 + outset);
          const putSide = (x, by, z, k, shape, facing, half) => {
            if (by >= 0 && by < totalH && inBounds(x, z, w, h)) setVoxel(x, by, z, k, packVoxelMeta(shape, facing, half), "none");
          };
          for (let x = ox1; x <= ox2; x++) {
            putSide(x, byTop, oz1, topKey, cmd.shape || "slab", "south", cmd.half || "top");
            putSide(x, byTop, oz2, topKey, cmd.shape || "slab", "north", cmd.half || "top");
            if (underKey && byTop - 1 >= 0) { putSide(x, byTop - 1, oz1, underKey, "stairs", "south", "top"); putSide(x, byTop - 1, oz2, underKey, "stairs", "north", "top"); }
          }
          for (let z = oz1 + 1; z < oz2; z++) {
            putSide(ox1, byTop, z, topKey, cmd.shape || "slab", "east", cmd.half || "top");
            putSide(ox2, byTop, z, topKey, cmd.shape || "slab", "west", cmd.half || "top");
            if (underKey && byTop - 1 >= 0) { putSide(ox1, byTop - 1, z, underKey, "stairs", "east", "top"); putSide(ox2, byTop - 1, z, underKey, "stairs", "west", "top"); }
          }
          return;
        }

        if (op === "pilasters") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const stepSz = Math.max(2, toInt(cmd.step, 6)), outset = Math.max(0, Math.min(2, toInt(cmd.outset, 1)));
          const [by1, by2] = resolveCmdYRange(cmd, repBaseY, repTopY);
          const shaftKey = resolveKey(cmd.block || "C");
          const baseKey = cmd.baseBlock ? resolveKey(cmd.baseBlock) : shaftKey;
          const capKey = cmd.capBlock ? resolveKey(cmd.capBlock) : shaftKey;
          const drawP = (px, pz, facing) => {
            if (!inBounds(px, pz, w, h)) return;
            for (let by = by1; by <= by2; by++) {
              const k = by === by1 ? baseKey : by === by2 ? capKey : shaftKey;
              const shp = by === by2 && cmd.capShape ? cmd.capShape : (palette[k]?.shape || "pillar");
              setVoxel(px, by, pz, k, packVoxelMeta(shp, facing, by === by2 && shp === "stairs" ? "top" : "bottom"), "none");
            }
          };
          const sides = Array.isArray(cmd.sides) ? cmd.sides.map((s) => String(s).toLowerCase())
            : cmd.side ? [String(cmd.side).toLowerCase()]
            : (x1 === x2 ? ["west"] : z1 === z2 ? ["north"] : ["north", "south", "west", "east"]);
          sides.forEach((side) => {
            if (side === "north") for (let x = x1; x <= x2; x += stepSz) drawP(x, z1 - outset, "south");
            else if (side === "south") for (let x = x1; x <= x2; x += stepSz) drawP(x, z2 + outset, "north");
            else if (side === "west") for (let z = z1; z <= z2; z += stepSz) drawP(x1 - outset, z, "east");
            else if (side === "east") for (let z = z1; z <= z2; z += stepSz) drawP(x2 + outset, z, "west");
          });
          return;
        }

        if (op === "facade_windows") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const stepSz = Math.max(3, toInt(cmd.step, 6));
          const winW = Math.max(1, Math.min(stepSz - 1, toInt(cmd.width, 3)));
          const side = String(cmd.side || (z1 === z2 ? "north" : "west")).toLowerCase();
          const [by1, by2] = resolveCmdYRange(cmd, repBaseY + (floorH >= 3 ? 1 : 0), repTopY - (floorH >= 4 ? 1 : 0));
          const glassKey = resolveKey(cmd.glassBlock || cmd.block || "G");
          const sillKey = cmd.sillBlock ? resolveKey(cmd.sillBlock) : null;
          const lintelKey = cmd.lintelBlock ? resolveKey(cmd.lintelBlock) : null;
          const outDx = side === "west" ? -1 : side === "east" ? 1 : 0;
          const outDz = side === "north" ? -1 : side === "south" ? 1 : 0;
          const inFacing = side === "north" ? "south" : side === "south" ? "north" : side === "west" ? "east" : "west";
          const placeWin = (wx, wz) => {
            for (let by = by1; by <= by2; by++) setVoxel(wx, by, wz, glassKey, packVoxelMeta("pane", "auto", "bottom"), "none");
            if (sillKey && by1 - 1 >= 0 && inBounds(wx + outDx, wz + outDz, w, h)) setVoxel(wx + outDx, by1 - 1, wz + outDz, sillKey, packVoxelMeta("slab", inFacing, "top"), "none");
            if (lintelKey && by2 + 1 < totalH && inBounds(wx + outDx, wz + outDz, w, h)) setVoxel(wx + outDx, by2 + 1, wz + outDz, lintelKey, packVoxelMeta("stairs", inFacing, "top"), "none");
          };
          if (side === "north" || side === "south") {
            const wz = side === "north" ? z1 : z2;
            for (let x = x1; x + winW - 1 <= x2; x += stepSz) for (let d = 0; d < winW; d++) placeWin(x + d, wz);
          } else {
            const wx = side === "west" ? x1 : x2;
            for (let z = z1; z + winW - 1 <= z2; z += stepSz) for (let d = 0; d < winW; d++) placeWin(wx, z + d);
          }
          return;
        }

        if (op === "stairs_flight") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const dir = String(cmd.dir || (x2 - x1 >= z2 - z1 ? "east" : "south")).toLowerCase();
          const [by1, by2] = resolveCmdYRange(cmd, repBaseY, repTopY);
          const stairKey = resolveKey(cmd.block || "E");
          const underKey = cmd.underBlock ? resolveKey(cmd.underBlock) : null;
          const railKey = cmd.railBlock ? resolveKey(cmd.railBlock) : null;
          const alongX = dir === "east" || dir === "west";
          const span = alongX ? (x2 - x1 + 1) : (z2 - z1 + 1);
          const rise = Math.max(1, by2 - by1 + 1);
          for (let i = 0; i < span; i++) {
            const t = span > 1 ? i / (span - 1) : 0;
            const yStep = by1 + Math.min(rise - 1, Math.floor(t * rise));
            const coord = dir === "east" ? x1 + i : dir === "west" ? x2 - i : dir === "south" ? z1 + i : z2 - i;
            if (alongX) {
              for (let z = z1; z <= z2; z++) {
                const isEdge = railKey && (z === z1 || z === z2) && z2 - z1 >= 2;
                if (underKey) for (let uy = by1; uy < yStep; uy++) setVoxel(coord, uy, z, underKey, packVoxelMeta("cube"), "none");
                setVoxel(coord, yStep, z, isEdge ? railKey : stairKey, packVoxelMeta(isEdge ? "cube" : "stairs", dir, "bottom"), "none");
                if (isEdge && yStep + 1 < totalH) setVoxel(coord, yStep + 1, z, railKey, packVoxelMeta("wall"), "none");
              }
            } else {
              for (let x = x1; x <= x2; x++) {
                const isEdge = railKey && (x === x1 || x === x2) && x2 - x1 >= 2;
                if (underKey) for (let uy = by1; uy < yStep; uy++) setVoxel(x, uy, coord, underKey, packVoxelMeta("cube"), "none");
                setVoxel(x, yStep, coord, isEdge ? railKey : stairKey, packVoxelMeta(isEdge ? "cube" : "stairs", dir, "bottom"), "none");
                if (isEdge && yStep + 1 < totalH) setVoxel(x, yStep + 1, coord, railKey, packVoxelMeta("wall"), "none");
              }
            }
          }
          return;
        }

        const key = resolveKey(cmd.block);
        const isDig = isDigCommand(cmd, op, key);
        const floorProtect = !force && !isDig && !isWorldY && FLOOR_ROLES.has(palette[key]?.role) ? "structural" : "none";

        if (op === "rect" || op === "dig" || op === "excavate") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const fill = isDig ? (cmd.fill !== false) : Boolean(cmd.fill);
          for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) {
            if (fill || z === z1 || z === z2 || x === x1 || x === x2) writeColumn(x, z, key, cmd, floorProtect, false, isDig);
          }
        } else if (op === "wall" || op === "line") {
          const x1 = toInt(cmd.x1), z1 = toInt(cmd.z1), x2 = toInt(cmd.x2), z2 = toInt(cmd.z2);
          const isCutout = key === "." && Math.max(Math.abs(x2 - x1), Math.abs(z2 - z1)) + 1 <= 7 && !hasExplicitY(cmd) && !isDig;
          drawLine2D(x1, z1, x2, z2, (cx, cz) => writeColumn(cx, cz, key, cmd, floorProtect, isCutout, isDig));
        } else if (op === "column") {
          (Array.isArray(cmd.points) ? cmd.points : []).forEach((pt) => {
            if (Array.isArray(pt) && pt.length >= 2) writeColumn(toInt(pt[0]), toInt(pt[1]), key, cmd, "none", false, isDig);
            else if (pt && typeof pt === "object") writeColumn(toInt(pt.x), toInt(pt.z), key, { ...cmd, ...pt }, "none", false, isDig);
          });
        } else if (op === "shaft") {
          const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2)), x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
          const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2)), z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
          const [by1, by2] = resolveCmdYRange(cmd, repBaseY, repTopY);
          for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) {
            for (let by = by1; by <= by2; by++) setVoxel(x, by, z, key, defaultMetaFor(key, cmd), "none", isDig);
            if (inBounds(x, z, w, h)) shaftMask[z * w + x] = 1;
          }
          if (repIdx === 0 && trackOpts.captureShafts) {
            const cx1 = Math.max(0, x1), cz1 = Math.max(0, z1), cx2 = Math.min(w - 1, x2), cz2 = Math.min(h - 1, z2);
            if (cx1 <= cx2 && cz1 <= cz2) {
              const d = String(cmd.dir || "").toLowerCase();
              const label = cmd.label ? String(cmd.label) : "Шахта";
              capturedShafts.push({ x1: cx1, z1: cz1, x2: cx2, z2: cz2, block: key, label, type: detectShaftType(label, cmd.type), dir: ["north", "south", "west", "east"].includes(d) ? d : "" });
            }
          }
        } else if (op === "point") {
          writeColumn(toInt(cmd.x), toInt(cmd.z), key, cmd, floorProtect, key === "." && !hasExplicitY(cmd) && !isDig, isDig);
        } else {
          warnOnce(`Шаг «${step.title}»: неизвестная команда "${op}"`);
        }
      };

      step.commands.forEach((cmd) => applyCommand(cmd, 0));
      step.overrides.forEach((ov) => {
        if (!ov || typeof ov !== "object") return;
        const k = resolveKey(ov.block);
        writeColumn(toInt(ov.x), toInt(ov.z), k, ov, "none", false, isDigCommand(ov, String(ov.op || "").toLowerCase(), k));
      });
    };

    for (let r = 0; r < repeatCount; r++) {
      repBaseY = isWorldY ? step.yStart : (step.yStart + r * floorH);
      repTopY = isWorldY ? step.yEnd : (repBaseY + floorH - 1);
      shaftMask = new Uint8Array(sliceLen);
      runRep(r);
    }
    if (trackOpts.captureShafts) step.shafts = capturedShafts;
  }

  function computeBuildingAxes(raw, dims, finalVoxels, palette, paletteKeys, totalH, minY) {
    const normalizeAxisList = (list, maxVal, isLetters) => list.map((item, idx) => {
      if (typeof item === "number") return { pos: Math.max(0, Math.min(maxVal, toInt(item))), label: isLetters ? (GOST_LETTERS[idx] || `О${idx + 1}`) : String(idx + 1) };
      if (item && typeof item === "object" && item.pos !== undefined) return { pos: Math.max(0, Math.min(maxVal, toInt(item.pos))), label: String(item.label || (isLetters ? (GOST_LETTERS[idx] || `О${idx + 1}`) : String(idx + 1))) };
      return null;
    }).filter(Boolean).sort((a, b) => a.pos - b.pos);

    const autoDetect = (axis) => {
      const len = axis === "x" ? dims.x : dims.z, other = axis === "x" ? dims.z : dims.x;
      const score = new Float32Array(len), sliceLen = dims.x * dims.z;
      const yFrom = Math.max(0, -minY), yTo = Math.min(totalH - 1, yFrom + 5);
      for (let by = yFrom; by <= yTo; by++) {
        const off = by * sliceLen;
        for (let z = 0; z < dims.z; z++) for (let x = 0; x < dims.x; x++) {
          const kIdx = finalVoxels[off + z * dims.x + x];
          if (kIdx === 0) continue;
          const role = palette[paletteKeys[kIdx]]?.role;
          if (role === "wall") score[axis === "x" ? x : z] += 1.0;
          else if (role === "column") score[axis === "x" ? x : z] += 3.5;
        }
      }
      const minGap = Math.max(6, Math.min(28, Math.round(len / 10))), threshold = Math.max(4, other * 0.25);
      let firstW = -1, lastW = -1;
      for (let i = 0; i < len; i++) if (score[i] >= threshold * 0.45) { if (firstW < 0) firstW = i; lastW = i; }
      const cands = [];
      for (let i = 0; i < len; i++) if (score[i] >= threshold) cands.push({ pos: i, score: score[i] });
      cands.sort((a, b) => b.score - a.score);
      const chosen = [];
      if (firstW >= 0) chosen.push(firstW);
      if (lastW >= 0 && lastW - firstW >= minGap) chosen.push(lastW);
      for (const c of cands) { if (chosen.length >= 12) break; if (chosen.every((p) => Math.abs(p - c.pos) >= minGap)) chosen.push(c.pos); }
      if (chosen.length < 2) {
        const st = len > 200 ? 50 : len > 80 ? 20 : 10;
        chosen.length = 0;
        for (let p = 0; p <= len - 1; p += st) chosen.push(p);
        if (len - 1 - chosen[chosen.length - 1] >= st / 2) chosen.push(len - 1);
      }
      chosen.sort((a, b) => a - b);
      const isL = axis === "z";
      return chosen.map((pos, idx) => ({ pos, label: isL ? (GOST_LETTERS[idx] || `О${idx + 1}`) : String(idx + 1) }));
    };

    return {
      x: Array.isArray(raw.axes?.x) && raw.axes.x.length ? normalizeAxisList(raw.axes.x, dims.x - 1, false) : autoDetect("x"),
      z: Array.isArray(raw.axes?.z) && raw.axes.z.length ? normalizeAxisList(raw.axes.z, dims.z - 1, true) : autoDetect("z")
    };
  }

  async function resolveIncludes(raw, baseUrl = "") {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.includes) || raw.includes.length === 0) return raw;
    const merged = {
      ...raw,
      palette: { ...(raw.palette || {}) },
      materials: Array.isArray(raw.materials) ? [...raw.materials] : [],
      steps: Array.isArray(raw.steps) ? raw.steps.map((s) => ({ ...s })) : [],
      layers: Array.isArray(raw.layers) ? raw.layers.map((l) => ({
        ...l, commands: [...(l.commands || [])], labels: [...(l.labels || [])], furniture: [...(l.furniture || [])], overrides: [...(l.overrides || [])]
      })) : []
    };
    const baseDir = baseUrl.includes("/") ? baseUrl.slice(0, baseUrl.lastIndexOf("/") + 1) : "";
    for (const inc of raw.includes) {
      if (typeof inc !== "string" || !inc.trim()) continue;
      const cleanPath = inc.trim().replace(/^\/+/, "");
      const url = cleanPath.startsWith("data/") ? cleanPath : baseDir + cleanPath;
      const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}_=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Не удалось загрузить подключённый файл ${url} (HTTP ${res.status})`);
      const part = await res.json();
      if (part.palette && typeof part.palette === "object") Object.assign(merged.palette, part.palette);
      if (Array.isArray(part.materials)) merged.materials.push(...part.materials);
      if (part.axes && typeof part.axes === "object" && !merged.axes) merged.axes = part.axes;
      if (Array.isArray(part.steps)) merged.steps.push(...part.steps);
      if (Array.isArray(part.layers)) {
        part.layers.forEach((pLayer) => {
          const ex = merged.layers.find((l) => l.id === pLayer.id);
          if (ex) {
            ex.commands.push(...(pLayer.commands || []));
            ex.labels.push(...(pLayer.labels || []));
            ex.furniture.push(...(pLayer.furniture || []));
            ex.overrides.push(...(pLayer.overrides || []));
          } else {
            merged.layers.push({
              ...pLayer, commands: [...(pLayer.commands || [])], labels: [...(pLayer.labels || [])], furniture: [...(pLayer.furniture || [])], overrides: [...(pLayer.overrides || [])]
            });
          }
        });
      }
    }
    return merged;
  }

  function parseBlueprintObject(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Ожидается JSON-объект проекта.");
    const x = toInt(raw.dimensions?.x, 0), z = toInt(raw.dimensions?.z, 0);
    if (x < 1 || z < 1 || x > 512 || z > 512) throw new Error("Поля dimensions.x и dimensions.z должны быть в диапазоне от 1 до 512 блоков.");
    const hasSteps = Array.isArray(raw.steps) && raw.steps.length > 0;
    const hasLayers = Array.isArray(raw.layers) && raw.layers.length > 0;
    if (!hasSteps && !hasLayers) throw new Error("В JSON должен быть непустой массив steps (v3.0) или layers (v1/v2).");

    const dims = { x, z };
    const basePalette = normalizePalette(raw.palette);
    const palette = clonePalette(basePalette);
    const materials = normalizeMaterials(raw.materials);
    const keyTables = buildKeyTables(palette);
    const warnings = [], steps = [];
    let minY = 0, maxY = 0;

    if (hasSteps) {
      minY = 1e9; maxY = -1e9;
      raw.steps.forEach((st, idx) => {
        if (!st || typeof st !== "object") return;
        let sMin = Array.isArray(st.yRange) && st.yRange.length >= 2 ? toInt(st.yRange[0], 0) : 0;
        let sMax = Array.isArray(st.yRange) && st.yRange.length >= 2 ? toInt(st.yRange[1], sMin) : sMin;
        if (sMin > sMax) [sMin, sMax] = [sMax, sMin];
        const cmds = Array.isArray(st.commands) ? st.commands : [];
        const [cMin, cMax] = scanCmdYBounds(cmds, sMin, sMax);
        minY = Math.min(minY, cMin); maxY = Math.max(maxY, cMax);
        steps.push({
          idx: steps.length, id: String(st.id || `step-${idx + 1}`),
          title: String(st.title || st.name || `Шаг ${idx + 1}`), name: String(st.title || st.name || `Шаг ${idx + 1}`),
          category: String(st.category || (isUndergroundLayer(st) ? "excavate" : "general")).toLowerCase(),
          yStart: cMin, yEnd: cMax, yRange: [cMin, cMax], height: Math.max(1, cMax - cMin + 1), repeat: 1,
          isLegacyLayer: false, isUnderground: cMin < 0,
          description: st.description ? String(st.description) : "",
          checklist: normalizeChecklist(st.checklist),
          images: normalizeStepImages(st.images || st.photos || st.references),
          commands: cmds, overrides: Array.isArray(st.overrides) ? st.overrides : [],
          furniture: compileFurniture(st.furniture, dims), labels: Array.isArray(st.labels) ? st.labels : [],
          shafts: [], placedCounts: new Map(), digCount: 0, hasDig: false, cumulativeCounts: new Map(), cumulativeDigCount: 0
        });
      });
      if (minY > maxY) { minY = 0; maxY = 0; }
    } else {
      let basementDepth = 0;
      raw.layers.forEach((l) => { if (isUndergroundLayer(l)) basementDepth += Math.max(1, toInt(l.height, 1)) * Math.max(1, toInt(l.repeat, 1)); });
      let cursorY = -basementDepth;
      raw.layers.forEach((l, idx) => {
        const H = Math.max(1, toInt(l.height, 1)), R = Math.max(1, toInt(l.repeat, 1));
        const sMin = cursorY, sMax = cursorY + H * R - 1;
        cursorY += H * R;
        const isUnd = isUndergroundLayer(l);
        steps.push({
          idx: steps.length, id: String(l.id || `layer-${idx + 1}`),
          title: String(l.name || l.title || `Слой ${idx + 1}`), name: String(l.name || l.title || `Слой ${idx + 1}`),
          category: isUnd ? "excavate" : "general",
          yStart: sMin, yEnd: sMax, yRange: [sMin, sMax], height: H, repeat: R,
          isLegacyLayer: true, isUnderground: isUnd,
          description: l.description ? String(l.description) : "",
          checklist: normalizeChecklist(l.checklist), images: normalizeStepImages(l.images),
          commands: Array.isArray(l.commands) ? l.commands : [], overrides: Array.isArray(l.overrides) ? l.overrides : [],
          furniture: compileFurniture(l.furniture, dims), labels: Array.isArray(l.labels) ? l.labels : [],
          shafts: [], placedCounts: new Map(), digCount: 0, hasDig: false, cumulativeCounts: new Map(), cumulativeDigCount: 0
        });
      });
      minY = steps.reduce((m, s) => Math.min(m, s.yStart), 0);
      maxY = steps.reduce((m, s) => Math.max(m, s.yEnd), 0);
    }

    const totalH = Math.max(1, maxY - minY + 1), sliceLen = dims.x * dims.z;
    if (sliceLen * totalH > MAX_VOXELS) {
      throw new Error(`Слишком большой объём вокселей: ${dims.x}×${dims.z}×${totalH} (${(sliceLen * totalH / 1e6).toFixed(1)} млн). Уменьшите габариты или высоту.`);
    }

    const fullBuf = { voxels: new Uint16Array(sliceLen * totalH), meta: new Uint8Array(sliceLen * totalH), owner: new Uint16Array(sliceLen * totalH), digFlags: null, totalH, minY };
    const countStanding = () => {
      const m = new Map(), v = fullBuf.voxels, pk = keyTables.paletteKeys;
      for (let i = 0; i < v.length; i++) {
        const kIdx = v[i];
        if (kIdx > 0 && palette[pk[kIdx]]?.role !== "air") m.set(pk[kIdx], (m.get(pk[kIdx]) || 0) + 1);
      }
      return m;
    };

    let runningDig = 0;
    steps.forEach((step) => {
      const placedCounts = new Map(), digTracker = new Set();
      executeStepIntoBuffer(step, fullBuf, dims, palette, keyTables, warnings, { placedCounts, digTracker, markDig: false, captureShafts: true });
      step.placedCounts = placedCounts;
      step.digCount = digTracker.size;
      step.hasDig = digTracker.size > 0;
      runningDig += digTracker.size;
      step.cumulativeDigCount = runningDig;
      step.cumulativeCounts = countStanding();
    });

    const totalCounts = countStanding();
    const axes = computeBuildingAxes(raw, dims, fullBuf.voxels, palette, keyTables.paletteKeys, totalH, minY);

    function applyMaterialChoices(choices = {}) {
      Object.keys(basePalette).forEach((k) => {
        palette[k] = { ...basePalette[k] };
      });
      materials.forEach((grp) => {
        const optId = choices[grp.id] || grp.default;
        const opt = grp.options.find((o) => o.id === optId) || grp.options[0];
        if (!opt || !opt.palette) return;
        Object.keys(opt.palette).forEach((k) => {
          if (!palette[k]) return;
          const patch = opt.palette[k];
          const next = { ...palette[k] };
          if (patch.block) next.block = patch.block;
          if (patch.label) next.label = patch.label;
          if (patch.role) next.role = patch.role;
          if (patch.shape) next.shape = patch.shape;
          else if (patch.block && !basePalette[k].shape) next.shape = inferShapeFromBlock(next.block, next.role);
          if (patch.facing) next.facing = patch.facing;
          if (patch.half) next.half = patch.half;
          palette[k] = next;
        });
      });
    }

    function compileState(mode = "cumulative", activeStepIdx = 0) {
      const clampedIdx = Math.max(0, Math.min(steps.length - 1, activeStepIdx));
      const buf = { voxels: new Uint16Array(sliceLen * totalH), meta: new Uint8Array(sliceLen * totalH), owner: new Uint16Array(sliceLen * totalH), digFlags: new Uint8Array(sliceLen * totalH), totalH, minY, maxY, dims };
      if (mode === "step") {
        executeStepIntoBuffer(steps[clampedIdx], buf, dims, palette, keyTables, null, { markDig: true });
      } else {
        const endIdx = mode === "all" ? steps.length - 1 : clampedIdx;
        for (let i = 0; i <= endIdx; i++) executeStepIntoBuffer(steps[i], buf, dims, palette, keyTables, null, { markDig: mode === "all" || i === clampedIdx });
      }
      return buf;
    }

    return {
      model: {
        sourceType: hasSteps ? "json-v3" : "json-legacy",
        schemaVersion: String(raw.schemaVersion || (hasSteps ? "3.0" : "2.0")),
        id: String(raw.id || "custom-guide"), title: String(raw.title || "Без названия"),
        sections: Array.isArray(raw.sections) ? raw.sections : [],
        category: String(raw.category || "Гайд"), district: raw.district ? String(raw.district) : "",
        description: raw.description ? String(raw.description) : "",
        tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
        dimensions: dims, minY, maxY, totalH, axes,
        media: { videoUrl: raw.media?.videoUrl ? String(raw.media.videoUrl) : "", references: Array.isArray(raw.media?.references) ? raw.media.references : [] },
        basePalette,
        palette,
        materials,
        applyMaterialChoices,
        paletteKeys: keyTables.paletteKeys,
        steps, layers: steps,
        totalCounts, totalDigCount: runningDig, compileState, rawJson: raw
      },
      warnings: Array.from(new Set(warnings))
    };
  }

  window.NesteysCAD.importers.register({
    id: "json", label: "Nesteys Guide JSON", extensions: [".json"],
    parseObject: parseBlueprintObject,
    async parseObjectAsync(raw, baseUrl = "") { return parseBlueprintObject(await resolveIncludes(raw, baseUrl)); },
    async parseFile(file) {
      const text = await file.text();
      let parsed;
      try { parsed = JSON.parse(text); } catch (err) { throw new Error(`Ошибка синтаксиса JSON: ${err.message}`); }
      return parseBlueprintObject(parsed);
    }
  });
})();
