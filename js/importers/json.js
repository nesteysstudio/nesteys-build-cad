/* ==========================================================================
   Nesteys Build CAD — Воксельный парсер JSON Blueprint v2.0
   Обратная совместимость с v1.0 + повоксельный слой (x, y, z), формы блоков
   (stairs/slab/wall/pane/door/rod), макросы roof/cornice/pilasters/
   facade_windows/stairs_flight, направления шахт и строительные оси (ГОСТ)
   ========================================================================== */

(function () {
  window.NesteysCAD = window.NesteysCAD || {};

  // Кодирование метаданных вокселя в 1 байт:
  // bits 0..2: facing (0=auto, 1=north, 2=south, 3=west, 4=east, 5=x, 6=z, 7=y)
  // bit  3:    half   (0=bottom, 1=top)
  // bits 4..7: shape  (0=auto, 1=cube, 2=stairs, 3=slab, 4=wall, 5=fence, 6=pane, 7=pillar, 8=door, 9=carpet, 10=rod)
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
    FACING_TO_CODE,
    CODE_TO_FACING,
    SHAPE_TO_CODE,
    CODE_TO_SHAPE,
    packVoxelMeta,
    unpackVoxelMeta,
    inferShapeFromBlock
  };

  const importers = [];
  window.NesteysCAD.importers = {
    register(importer) {
      importers.push(importer);
    },
    getAll() {
      return importers;
    },
    findByFilename(filename) {
      const lower = String(filename || "").toLowerCase();
      return importers.find((imp) =>
        imp.extensions.some((ext) => lower.endsWith(ext))
      ) || null;
    }
  };

  window.NesteysCAD.FALLBACK_BLUEPRINT = {
    schemaVersion: "2.0",
    id: "panel-1-464",
    title: "Панелька 1-464 (1 подъезд)",
    sections: ["chertoga", "general"],
    category: "Жилые",
    description: "Типовой пятиэтажный панельный дом 19×13.",
    tags: ["панелька", "5 этажей"],
    dimensions: { x: 19, z: 13 },
    media: { videoUrl: "", references: [] },
    palette: {
      W: { block: "minecraft:light_gray_concrete", role: "wall" },
      P: { block: "minecraft:smooth_stone", role: "partition" },
      C: { block: "minecraft:gray_concrete", role: "column" },
      G: { block: "minecraft:light_gray_stained_glass_pane", role: "glass" },
      V: { block: "minecraft:andesite", role: "shaft" },
      A: { block: "minecraft:oak_planks", role: "floor" },
      ".": { block: "minecraft:air", role: "air" }
    },
    layers: [
      {
        id: "typical",
        name: "Жилой этаж",
        height: 4,
        repeat: 5,
        commands: [
          { op: "rect", x1: 0, z1: 0, x2: 18, z2: 12, block: "W", fill: false },
          { op: "rect", x1: 1, z1: 1, x2: 17, z2: 11, block: "A", fill: true },
          { op: "shaft", x1: 8, z1: 2, x2: 10, z2: 5, block: ".", label: "Лестница", dir: "south" }
        ],
        overrides: []
      }
    ]
  };

  const FLOOR_ROLES = new Set(["floor", "road", "marking", "park", "water", "roof", "paving"]);
  const PROTECTED_ROLES = new Set(["wall", "column", "glass", "shaft"]);
  const CORE_PROTECTED_ROLES = new Set(["column", "shaft"]);
  const FURNITURE_RE = /(furniture|decor|prop|equip|interior|counter|table|desk|seat|bench|turnstile|barrier|train|metro|object|detail|podium)/;
  const GOST_LETTERS = ["А", "Б", "В", "Г", "Д", "Е", "Ж", "И", "К", "Л", "М", "Н", "П", "Р", "С", "Т", "У", "Ф", "Ш", "Э", "Ю", "Я"];

  function toInt(val, fallback = 0) {
    const n = Math.round(Number(val));
    return Number.isFinite(n) ? n : fallback;
  }

  function inBounds(x, z, w, h) {
    return x >= 0 && z >= 0 && x < w && z < h;
  }

  function isDoorEntry(entry) {
    if (!entry) return false;
    const role = String(entry.role || "").toLowerCase();
    const id = String(entry.block || "").toLowerCase();
    return role === "door" || id.endsWith("_door");
  }

  function isFurnitureEntry(entry) {
    if (!entry) return false;
    const role = String(entry.role || "").toLowerCase();
    const id = String(entry.block || "").toLowerCase();
    if (FURNITURE_RE.test(role)) return true;
    if (role !== "wall" && role !== "column" && role !== "floor" && role !== "road" && role !== "shaft") {
      if (/(iron_bars|_bars|fence|chest|barrel|bookshelf|lectern|crafting_table|furnace|anvil|lantern|torch|bed|banner|note_block|flower|pot)/.test(id)) {
        return true;
      }
    }
    return false;
  }

  function isUndergroundLayer(layer) {
    const name = String(layer?.name || "").toLowerCase();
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

  function resolveYRange(cmd, H, fallbackY1, fallbackY2) {
    const resolveOne = (v, fb) => {
      if (v === undefined || v === null) return fb;
      const n = toInt(v, fb);
      return n < 0 ? Math.max(0, H + n) : Math.max(0, Math.min(H - 1, n));
    };
    if (cmd.y !== undefined && cmd.y1 === undefined && cmd.y2 === undefined) {
      const yy = resolveOne(cmd.y, fallbackY1);
      return [yy, yy];
    }
    const a = resolveOne(cmd.y1, fallbackY1);
    const b = resolveOne(cmd.y2, fallbackY2);
    return a <= b ? [a, b] : [b, a];
  }

  function hasExplicitY(cmd) {
    return cmd && (cmd.y !== undefined || cmd.y1 !== undefined || cmd.y2 !== undefined);
  }

  function layerNeedsFullVoxels(rawLayer, w, h, H) {
    if (H <= 1) return false;
    // Для зданий стандартного размера (до ~2 млн вокселей на слой) всегда собираем полный 3D-слой
    if (w * h * H <= 2000000) return true;
    const cmds = Array.isArray(rawLayer.commands) ? rawLayer.commands : [];
    const check = (list) => list.some((c) => {
      if (!c || typeof c !== "object") return false;
      const op = String(c.op || "").toLowerCase();
      if (["roof", "cornice", "pilasters", "facade_windows", "stairs_flight"].includes(op)) return true;
      if (hasExplicitY(c)) return true;
      if (op === "repeat") {
        if (c.cmd && check([c.cmd])) return true;
        if (Array.isArray(c.commands) && check(c.commands)) return true;
      }
      return false;
    });
    return check(cmds);
  }

  function shiftCommand(cmd, offX, offZ, offY = 0) {
    if (!cmd || typeof cmd !== "object") return cmd;
    if (offX === 0 && offZ === 0 && offY === 0) return cmd;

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

    if (copy.cmd && typeof copy.cmd === "object") {
      copy.cmd = shiftCommand(copy.cmd, offX, offZ, offY);
    }
    if (Array.isArray(copy.commands)) {
      copy.commands = copy.commands.map((sub) => shiftCommand(sub, offX, offZ, offY));
    }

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
            block,
            role,
            shape: entry.shape ? String(entry.shape).toLowerCase() : inferShapeFromBlock(block, role)
          };
          if (entry.height !== undefined && Number.isFinite(Number(entry.height))) {
            norm.height = Number(entry.height);
          }
          if (entry.facing) norm.facing = String(entry.facing).toLowerCase();
          if (entry.half) norm.half = String(entry.half).toLowerCase();
          if (entry.label) norm.label = String(entry.label);
          palette[key] = norm;
        } else if (typeof entry === "string") {
          const role = entry === "minecraft:air" ? "air" : "wall";
          palette[key] = {
            block: entry,
            role,
            shape: inferShapeFromBlock(entry, role)
          };
        }
      });
    }
    if (!palette["."]) {
      palette["."] = { block: "minecraft:air", role: "air", shape: "cube" };
    }
    return palette;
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

  function compileLayer(rawLayer, dims, palette, keyTables, warnings) {
    const w = dims.x;
    const h = dims.z;
    const H = Math.max(1, toInt(rawLayer.height, 1));
    const R = Math.max(1, toInt(rawLayer.repeat, 1));
    const full3D = layerNeedsFullVoxels(rawLayer, w, h, H);
    const voxelH = full3D ? H : 1;
    const isUniformY = !full3D && H > 1;
    const sliceLen = w * h;

    const voxels = new Uint16Array(sliceLen * voxelH);
    const meta = new Uint8Array(sliceLen * voxelH);
    const shaftMask = new Uint8Array(sliceLen);
    const shafts = [];

    const { paletteKeys, keyToIdx } = keyTables;

    const resolveKey = (k) => {
      if (k === undefined || k === null || k === "") return ".";
      const str = String(k);
      if (!palette[str]) {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: неизвестный ключ палитры "${str}"`);
        return ".";
      }
      return str;
    };

    const getRoleAt = (x, y, z) => {
      if (!inBounds(x, z, w, h) || y < 0 || y >= voxelH) return "air";
      const kIdx = voxels[y * sliceLen + z * w + x];
      return palette[paletteKeys[kIdx]]?.role || "air";
    };

    const isFloorKey = (key) => FLOOR_ROLES.has(palette[key]?.role);

    const findAdjacentFloorIdx = (x, z) => {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dz] of dirs) {
        const nx = x + dx;
        const nz = z + dz;
        if (!inBounds(nx, nz, w, h)) continue;
        const kIdx = voxels[nz * w + nx]; // y = 0
        if (kIdx > 0 && FLOOR_ROLES.has(palette[paletteKeys[kIdx]]?.role)) {
          return kIdx;
        }
      }
      return 0;
    };

    const defaultMetaFor = (key, cmd) => {
      const entry = palette[key];
      const shape = cmd?.shape || entry?.shape || "auto";
      const facing = cmd?.facing || entry?.facing || "auto";
      const half = cmd?.half || entry?.half || "bottom";
      return packVoxelMeta(shape, facing, half);
    };

    const setVoxel = (x, y, z, key, metaByte = 0, protectMode = "none") => {
      if (!inBounds(x, z, w, h)) {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: координаты (${x}, ${z}) вне поля ${w}×${h}`);
        return;
      }
      if (y < 0 || y >= voxelH) return;
      const cellIdx = z * w + x;
      const vIdx = y * sliceLen + cellIdx;

      if (protectMode !== "none") {
        if (shaftMask[cellIdx]) return;
        const curRole = palette[paletteKeys[voxels[vIdx]]]?.role;
        if (protectMode === "structural" && PROTECTED_ROLES.has(curRole)) return;
        if (protectMode === "core" && CORE_PROTECTED_ROLES.has(curRole)) return;
      }

      const kIdx = keyToIdx.get(key) || 0;
      voxels[vIdx] = kIdx;
      meta[vIdx] = kIdx === 0 ? 0 : metaByte;
    };

    // Интеллектуальная запись колонки (x, z) для 2.5D-команд (без явных y1/y2) и с явными y1/y2
    const writeColumn = (x, z, key, cmd, protectMode = "none", isDoorwayCutout = false) => {
      if (!inBounds(x, z, w, h)) {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: координаты (${x}, ${z}) вне поля ${w}×${h}`);
        return;
      }
      const entry = palette[key];
      const role = entry?.role || "air";
      const mByte = defaultMetaFor(key, cmd);

      // 1. Явно указан диапазон y / y1..y2 — пишем строго по вокселям
      if (hasExplicitY(cmd) && full3D) {
        const [y1, y2] = resolveYRange(cmd, voxelH, 0, voxelH - 1);
        for (let y = y1; y <= y2; y++) {
          setVoxel(x, y, z, key, mByte, protectMode);
        }
        return;
      }

      // 2. Упрощённый 1-воксельный слой (для огромных карт >2M вокселей)
      if (!full3D) {
        setVoxel(x, 0, z, key, mByte, protectMode);
        return;
      }

      // 3. Поверхности (пол, дорога, разметка, газон, вода, плоская крыша) -> только y = 0
      if (FLOOR_ROLES.has(role)) {
        setVoxel(x, 0, z, key, mByte, protectMode);
        return;
      }

      // 4. Воздух ("."): дверной проём в стене сохраняет порог и верхнюю перемычку;
      //    крупная заливка (внутренний двор) очищает весь столб 0..H-1.
      if (role === "air") {
        if (isDoorwayCutout && voxelH >= 4) {
          const curY0 = getRoleAt(x, 0, z);
          if (PROTECTED_ROLES.has(curY0) || curY0 === "partition") {
            const adj = findAdjacentFloorIdx(x, z);
            if (adj > 0) {
              voxels[z * w + x] = adj;
              meta[z * w + x] = 0;
            }
          }
          const clearTop = voxelH >= 5 ? Math.min(voxelH - 2, 3) : Math.min(voxelH - 2, 2);
          for (let y = 1; y <= clearTop; y++) {
            setVoxel(x, y, z, ".", 0, protectMode);
          }
          return;
        }
        for (let y = 0; y < voxelH; y++) {
          setVoxel(x, y, z, ".", 0, protectMode);
        }
        return;
      }

      // 5. Двери: стоят на полу (y=1..2), выше остаётся перемычка стены
      if (isDoorEntry(entry)) {
        const curY0 = getRoleAt(x, 0, z);
        if (PROTECTED_ROLES.has(curY0) || curY0 === "partition") {
          const adj = findAdjacentFloorIdx(x, z);
          if (adj > 0) {
            voxels[z * w + x] = adj;
            meta[z * w + x] = 0;
          }
        }
        const yStart = voxelH >= 3 ? 1 : 0;
        const yEnd = voxelH >= 3 ? Math.min(voxelH - 1, 2) : voxelH - 1;
        for (let y = yStart; y <= yEnd; y++) {
          const doorMeta = packVoxelMeta("door", cmd?.facing || entry.facing || "auto", y === yEnd && yEnd > yStart ? "top" : "bottom");
          setVoxel(x, y, z, key, doorMeta, protectMode);
        }
        return;
      }

      // 6. Окна (glass): на этажах H>=3 оставляем существующую стену на y=0 (подоконник) и y=H-1 (перемычка)
      if (role === "glass") {
        if (voxelH >= 3) {
          const yStart = 1;
          const yEnd = voxelH >= 4 ? voxelH - 2 : 1;
          for (let y = yStart; y <= yEnd; y++) {
            setVoxel(x, y, z, key, mByte, protectMode);
          }
        } else {
          for (let y = 0; y < voxelH; y++) {
            setVoxel(x, y, z, key, mByte, protectMode);
          }
        }
        return;
      }

      // 7. Мебель и декор: ставятся поверх пола на y = 1 .. ceil(height)
      if (isFurnitureEntry(entry) || (entry?.height !== undefined && role !== "wall" && role !== "column")) {
        const hBlocks = entry?.height !== undefined
          ? Math.max(1, Math.min(voxelH - 1, Math.round(entry.height)))
          : 1;
        const yStart = voxelH >= 2 ? 1 : 0;
        const yEnd = Math.min(voxelH - 1, yStart + hBlocks - 1);
        for (let y = yStart; y <= yEnd; y++) {
          setVoxel(x, y, z, key, mByte, protectMode);
        }
        return;
      }

      // 8. Деревья / здания (на генпланах)
      if (role === "tree") {
        const yEnd = Math.min(voxelH - 1, 3);
        for (let y = 0; y <= yEnd; y++) setVoxel(x, y, z, key, mByte, protectMode);
        return;
      }

      // 9. Несущие стены, перегородки, колонны, стены шахт -> вся высота 0..H-1
      for (let y = 0; y < voxelH; y++) {
        setVoxel(x, y, z, key, mByte, protectMode);
      }
    };

    const drawLine2D = (x1, z1, x2, z2, cb) => {
      let cx = x1;
      let cz = z1;
      const dx = Math.abs(x2 - x1);
      const dz = Math.abs(z2 - z1);
      const sx = x1 < x2 ? 1 : -1;
      const sz = z1 < z2 ? 1 : -1;
      let err = dx - dz;
      while (true) {
        cb(cx, cz);
        if (cx === x2 && cz === z2) break;
        const e2 = err * 2;
        if (e2 > -dz) {
          err -= dz;
          cx += sx;
        }
        if (e2 < dx) {
          err += dx;
          cz += sz;
        }
      }
    };

    const applyCommand = (cmd, depth = 0) => {
      if (!cmd || typeof cmd !== "object") return;
      const op = String(cmd.op || "").toLowerCase();
      const force = Boolean(cmd.force);

      // ----------------------------------------------------------------------
      // repeat
      // ----------------------------------------------------------------------
      if (op === "repeat") {
        if (depth >= 4) {
          warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: превышена глубина repeat`);
          return;
        }
        const count = Math.max(0, Math.min(256, toInt(cmd.count, 0)));
        const dx = toInt(cmd.dx, 0);
        const dz = toInt(cmd.dz, 0);
        const dy = toInt(cmd.dy, 0);
        const subCommands = Array.isArray(cmd.commands)
          ? cmd.commands
          : (cmd.cmd && typeof cmd.cmd === "object" ? [cmd.cmd] : []);

        for (let i = 0; i < count; i++) {
          subCommands.forEach((sub) =>
            applyCommand(shiftCommand(sub, dx * i, dz * i, dy * i), depth + 1)
          );
        }
        return;
      }

      // ----------------------------------------------------------------------
      // Макрос 1: rooms_row (ряд кабинетов)
      // ----------------------------------------------------------------------
      if (op === "rooms_row") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const step = Math.max(3, toInt(cmd.step, 6));
        const axis = String(cmd.axis || (x2 - x1 >= z2 - z1 ? "x" : "z")).toLowerCase();
        const wallKey = resolveKey(cmd.wallBlock || cmd.block || "P");
        const doorKey = resolveKey(cmd.doorBlock !== undefined ? cmd.doorBlock : ".");
        const doorSide = String(cmd.doorSide || "").toLowerCase();
        const winKey = cmd.windowBlock ? resolveKey(cmd.windowBlock) : null;
        const winSide = String(cmd.windowSide || "").toLowerCase();

        const wallProtect = force || PROTECTED_ROLES.has(palette[wallKey]?.role) ? "none" : "structural";
        const openingProtect = force ? "none" : "core";

        for (let x = x1; x <= x2; x++) {
          writeColumn(x, z1, wallKey, cmd, wallProtect);
          writeColumn(x, z2, wallKey, cmd, wallProtect);
        }
        for (let z = z1; z <= z2; z++) {
          writeColumn(x1, z, wallKey, cmd, wallProtect);
          writeColumn(x2, z, wallKey, cmd, wallProtect);
        }

        if (axis === "x") {
          for (let rx = x1; rx < x2; rx += step) {
            const nextX = Math.min(x2, rx + step);
            if (nextX < x2) {
              for (let z = z1; z <= z2; z++) writeColumn(nextX, z, wallKey, cmd, wallProtect);
            }
            const midX = Math.floor((rx + nextX) / 2);
            if (doorSide === "north") writeColumn(midX, z1, doorKey, { facing: "north" }, openingProtect, true);
            else if (doorSide === "south") writeColumn(midX, z2, doorKey, { facing: "south" }, openingProtect, true);

            if (winKey) {
              const wz = winSide === "north" ? z1 : winSide === "south" ? z2 : -1;
              if (wz >= 0) {
                writeColumn(midX, wz, winKey, {}, openingProtect);
                if (nextX - rx >= 5) writeColumn(midX + 1, wz, winKey, {}, openingProtect);
              }
            }
          }
        } else {
          for (let rz = z1; rz < z2; rz += step) {
            const nextZ = Math.min(z2, rz + step);
            if (nextZ < z2) {
              for (let x = x1; x <= x2; x++) writeColumn(x, nextZ, wallKey, cmd, wallProtect);
            }
            const midZ = Math.floor((rz + nextZ) / 2);
            if (doorSide === "west") writeColumn(x1, midZ, doorKey, { facing: "west" }, openingProtect, true);
            else if (doorSide === "east") writeColumn(x2, midZ, doorKey, { facing: "east" }, openingProtect, true);

            if (winKey) {
              const wx = winSide === "west" ? x1 : winSide === "east" ? x2 : -1;
              if (wx >= 0) {
                writeColumn(wx, midZ, winKey, {}, openingProtect);
                if (nextZ - rz >= 5) writeColumn(wx, midZ + 1, winKey, {}, openingProtect);
              }
            }
          }
        }
        return;
      }

      // ----------------------------------------------------------------------
      // Макрос 2: parking_row
      // ----------------------------------------------------------------------
      if (op === "parking_row") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const step = Math.max(2, toInt(cmd.step, 4));
        const axis = String(cmd.axis || (x2 - x1 >= z2 - z1 ? "x" : "z")).toLowerCase();
        const lineKey = resolveKey(cmd.lineBlock || cmd.block || "M");
        const fillKey = cmd.fillBlock ? resolveKey(cmd.fillBlock) : null;
        const lineProtect = !force && isFloorKey(lineKey) ? "structural" : "none";
        const fillProtect = fillKey && !force && isFloorKey(fillKey) ? "structural" : "none";

        if (fillKey) {
          for (let z = z1; z <= z2; z++) {
            for (let x = x1; x <= x2; x++) writeColumn(x, z, fillKey, cmd, fillProtect);
          }
        }
        if (axis === "x") {
          for (let x = x1; x <= x2; x += step) {
            for (let z = z1; z <= z2; z++) writeColumn(x, z, lineKey, cmd, lineProtect);
          }
          for (let z = z1; z <= z2; z++) writeColumn(x2, z, lineKey, cmd, lineProtect);
        } else {
          for (let z = z1; z <= z2; z += step) {
            for (let x = x1; x <= x2; x++) writeColumn(x, z, lineKey, cmd, lineProtect);
          }
          for (let x = x1; x <= x2; x++) writeColumn(x, z2, lineKey, cmd, lineProtect);
        }
        return;
      }

      // ----------------------------------------------------------------------
      // Макрос 3: zebra
      // ----------------------------------------------------------------------
      if (op === "zebra") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const axis = String(cmd.axis || (x2 - x1 >= z2 - z1 ? "x" : "z")).toLowerCase();
        const key = resolveKey(cmd.block || "M");
        const protectMode = !force && isFloorKey(key) ? "structural" : "none";

        for (let z = z1; z <= z2; z++) {
          for (let x = x1; x <= x2; x++) {
            const stripe = axis === "x" ? ((z - z1) % 2 === 0) : ((x - x1) % 2 === 0);
            if (stripe) writeColumn(x, z, key, cmd, protectMode);
          }
        }
        return;
      }

      // ----------------------------------------------------------------------
      // Макрос 4 (v2): roof — детализированные воксельные крыши Minecraft 1×1×1
      // style: "parapet" | "gable" | "hip" | "pyramid" | "mansard"
      // ----------------------------------------------------------------------
      if (op === "roof") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const style = String(cmd.style || "parapet").toLowerCase();
        const overhang = Math.max(0, Math.min(2, toInt(cmd.overhang, 0)));
        const yBase = Math.max(0, Math.min(voxelH - 1, toInt(cmd.y ?? cmd.y1, 0)));
        const maxRise = Math.max(1, Math.min(voxelH - yBase, toInt(cmd.rise ?? cmd.height, voxelH - yBase)));

        const roofKey = resolveKey(cmd.block || "O");
        const stairKey = cmd.stairBlock ? resolveKey(cmd.stairBlock) : roofKey;
        const trimKey = cmd.trimBlock ? resolveKey(cmd.trimBlock) : roofKey;
        const balKey = cmd.balustradeBlock ? resolveKey(cmd.balustradeBlock) : null;
        const gableKey = cmd.gableBlock ? resolveKey(cmd.gableBlock) : trimKey;
        const finialKey = cmd.finialBlock ? resolveKey(cmd.finialBlock) : null;

        const rx1 = Math.max(0, x1 - overhang);
        const rx2 = Math.min(w - 1, x2 + overhang);
        const rz1 = Math.max(0, z1 - overhang);
        const rz2 = Math.min(h - 1, z2 + overhang);

        const putV = (x, y, z, key, shape = "cube", facing = "auto", half = "bottom") => {
          if (y >= 0 && y < voxelH && inBounds(x, z, w, h)) {
            setVoxel(x, y, z, key, packVoxelMeta(shape, facing, half), "none");
          }
        };

        if (style === "parapet") {
          // 1. Основная плита кровли на yBase
          for (let z = z1; z <= z2; z++) {
            for (let x = x1; x <= x2; x++) {
              putV(x, yBase, z, roofKey, "cube");
            }
          }
          // 2. Выступающий карниз-свес на yBase (перевёрнутые ступени по периметру)
          if (overhang > 0) {
            for (let x = rx1; x <= rx2; x++) {
              putV(x, yBase, rz1, trimKey, "stairs", "south", "top");
              putV(x, yBase, rz2, trimKey, "stairs", "north", "top");
            }
            for (let z = rz1; z <= rz2; z++) {
              putV(rx1, yBase, z, trimKey, "stairs", "east", "top");
              putV(rx2, yBase, z, trimKey, "stairs", "west", "top");
            }
          }
          // 3. Парапет + балюстрада на yBase + 1 (и угловые тумбы/обелиски)
          if (yBase + 1 < voxelH) {
            const pKey = balKey || trimKey;
            const pShape = balKey ? "wall" : "slab";
            for (let x = x1; x <= x2; x++) {
              putV(x, yBase + 1, z1, pKey, pShape);
              putV(x, yBase + 1, z2, pKey, pShape);
            }
            for (let z = z1; z <= z2; z++) {
              putV(x1, yBase + 1, z, pKey, pShape);
              putV(x2, yBase + 1, z, pKey, pShape);
            }
            // Угловые тумбы (и шпили-пинакли, если задан finialBlock)
            const corners = [[x1, z1], [x2, z1], [x1, z2], [x2, z2]];
            corners.forEach(([cx, cz]) => {
              putV(cx, yBase + 1, cz, trimKey, "cube");
              if (finialKey && yBase + 2 < voxelH) {
                putV(cx, yBase + 2, cz, finialKey, "wall");
                if (yBase + 3 < voxelH) putV(cx, yBase + 3, cz, finialKey, "rod");
              }
            });
          }
          return;
        }

        if (style === "gable") {
          const axis = String(cmd.axis || (rx2 - rx1 >= rz2 - rz1 ? "x" : "z")).toLowerCase();
          const span = axis === "x" ? (rz2 - rz1 + 1) : (rx2 - rx1 + 1);
          const steps = Math.min(maxRise, Math.ceil(span / 2));

          for (let s = 0; s < steps; s++) {
            const y = yBase + s;
            if (y >= voxelH) break;
            if (axis === "x") {
              const za = rz1 + s;
              const zb = rz2 - s;
              if (za > zb) break;
              // Фронтоны по торцам x1 и x2
              for (let z = za + 1; z < zb; z++) {
                putV(x1, y, z, gableKey, "cube");
                putV(x2, y, z, gableKey, "cube");
              }
              for (let x = rx1; x <= rx2; x++) {
                if (za === zb) {
                  putV(x, y, za, trimKey, "slab", "auto", "bottom");
                } else {
                  putV(x, y, za, stairKey, "stairs", "south", "bottom");
                  putV(x, y, zb, stairKey, "stairs", "north", "bottom");
                }
              }
            } else {
              const xa = rx1 + s;
              const xb = rx2 - s;
              if (xa > xb) break;
              for (let x = xa + 1; x < xb; x++) {
                putV(x, y, z1, gableKey, "cube");
                putV(x, y, z2, gableKey, "cube");
              }
              for (let z = rz1; z <= rz2; z++) {
                if (xa === xb) {
                  putV(xa, y, z, trimKey, "slab", "auto", "bottom");
                } else {
                  putV(xa, y, z, stairKey, "stairs", "east", "bottom");
                  putV(xb, y, z, stairKey, "stairs", "west", "bottom");
                }
              }
            }
          }
          return;
        }

        // hip / pyramid / mansard — пошаговое сужение по всем 4 сторонам
        const isMansard = style === "mansard";
        const steps = isMansard ? Math.min(maxRise, 3) : maxRise;
        let lastX1 = rx1, lastX2 = rx2, lastZ1 = rz1, lastZ2 = rz2, lastY = yBase;

        for (let s = 0; s < steps; s++) {
          const y = yBase + s;
          if (y >= voxelH) break;
          const ax1 = rx1 + s;
          const ax2 = rx2 - s;
          const az1 = rz1 + s;
          const az2 = rz2 - s;
          if (ax1 > ax2 || az1 > az2) break;

          lastX1 = ax1; lastX2 = ax2; lastZ1 = az1; lastZ2 = az2; lastY = y;

          if (ax1 === ax2 && az1 === az2) {
            putV(ax1, y, az1, finialKey || trimKey, finialKey ? "rod" : "cube");
            continue;
          }

          // Северный и южный скаты (ступени обращены вверх к коньку)
          for (let x = ax1; x <= ax2; x++) {
            putV(x, y, az1, stairKey, "stairs", "south", "bottom");
            putV(x, y, az2, stairKey, "stairs", "north", "bottom");
          }
          // Западный и восточный скаты
          for (let z = az1 + 1; z < az2; z++) {
            putV(ax1, y, z, stairKey, "stairs", "east", "bottom");
            putV(ax2, y, z, stairKey, "stairs", "west", "bottom");
          }
          // Угловые блоки (полные кубы или рёбра для плавного стыка)
          putV(ax1, y, az1, roofKey, "cube");
          putV(ax2, y, az1, roofKey, "cube");
          putV(ax1, y, az2, roofKey, "cube");
          putV(ax2, y, az2, roofKey, "cube");
        }

        // Закрываем верхнюю площадку (для mansard или усечённой hip/pyramid)
        if (lastX2 - lastX1 >= 2 && lastZ2 - lastZ1 >= 2) {
          for (let z = lastZ1 + 1; z < lastZ2; z++) {
            for (let x = lastX1 + 1; x < lastX2; x++) {
              putV(x, lastY, z, roofKey, isMansard ? "cube" : "slab");
            }
          }
          if (isMansard && balKey && lastY + 1 < voxelH) {
            for (let x = lastX1; x <= lastX2; x++) {
              putV(x, lastY + 1, lastZ1, balKey, "wall");
              putV(x, lastY + 1, lastZ2, balKey, "wall");
            }
            for (let z = lastZ1; z <= lastZ2; z++) {
              putV(lastX1, lastY + 1, z, balKey, "wall");
              putV(lastX2, lastY + 1, z, balKey, "wall");
            }
          }
        }
        // Навершие для шатра (pyramid)
        if (style === "pyramid" && finialKey && lastY + 1 < voxelH) {
          const mx = Math.floor((rx1 + rx2) / 2);
          const mz = Math.floor((rz1 + rz2) / 2);
          for (let fy = lastY + 1; fy < voxelH; fy++) {
            putV(mx, fy, mz, finialKey, "rod");
          }
        }
        return;
      }

      // ----------------------------------------------------------------------
      // Макрос 5 (v2): cornice — выступающий карниз / межэтажный пояс
      // ----------------------------------------------------------------------
      if (op === "cornice") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const outset = Math.max(0, Math.min(2, toInt(cmd.outset, 1)));
        const [yTop] = resolveYRange(cmd, voxelH, voxelH - 1, voxelH - 1);
        const topKey = resolveKey(cmd.block || "W");
        const underKey = cmd.underBlock ? resolveKey(cmd.underBlock) : null;
        const topShape = cmd.shape || "slab";
        const topHalf = cmd.half || "top";

        const ox1 = Math.max(0, x1 - outset);
        const ox2 = Math.min(w - 1, x2 + outset);
        const oz1 = Math.max(0, z1 - outset);
        const oz2 = Math.min(h - 1, z2 + outset);

        const putSide = (x, y, z, key, shape, facing, half) => {
          if (y >= 0 && y < voxelH && inBounds(x, z, w, h)) {
            setVoxel(x, y, z, key, packVoxelMeta(shape, facing, half), "none");
          }
        };

        for (let x = ox1; x <= ox2; x++) {
          putSide(x, yTop, oz1, topKey, topShape, "south", topHalf);
          putSide(x, yTop, oz2, topKey, topShape, "north", topHalf);
          if (underKey && yTop - 1 >= 0) {
            putSide(x, yTop - 1, oz1, underKey, "stairs", "south", "top");
            putSide(x, yTop - 1, oz2, underKey, "stairs", "north", "top");
          }
        }
        for (let z = oz1; z <= oz2; z++) {
          putSide(ox1, yTop, z, topKey, topShape, "east", topHalf);
          putSide(ox2, yTop, z, topKey, topShape, "west", topHalf);
          if (underKey && yTop - 1 >= 0) {
            putSide(ox1, yTop - 1, z, underKey, "stairs", "east", "top");
            putSide(ox2, yTop - 1, z, underKey, "stairs", "west", "top");
          }
        }
        return;
      }

      // ----------------------------------------------------------------------
      // Макрос 6 (v2): pilasters — выступающие фасадные пилястры с базой и капителью
      // ----------------------------------------------------------------------
      if (op === "pilasters") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const step = Math.max(2, toInt(cmd.step, 6));
        const outset = Math.max(0, Math.min(2, toInt(cmd.outset, 1)));
        const [y1, y2] = resolveYRange(cmd, voxelH, 0, voxelH - 1);

        const shaftKey = resolveKey(cmd.block || "C");
        const baseKey = cmd.baseBlock ? resolveKey(cmd.baseBlock) : shaftKey;
        const capKey = cmd.capBlock ? resolveKey(cmd.capBlock) : shaftKey;

        const drawPilaster = (px, pz, facing) => {
          if (!inBounds(px, pz, w, h)) return;
          for (let y = y1; y <= y2; y++) {
            const isBase = y === y1;
            const isCap = y === y2;
            const k = isBase ? baseKey : isCap ? capKey : shaftKey;
            const shp = isCap && cmd.capShape ? cmd.capShape : (palette[k]?.shape || "pillar");
            const half = isCap && shp === "stairs" ? "top" : "bottom";
            setVoxel(px, y, pz, k, packVoxelMeta(shp, facing, half), "none");
          }
        };

        const sides = Array.isArray(cmd.sides)
          ? cmd.sides.map((s) => String(s).toLowerCase())
          : cmd.side
            ? [String(cmd.side).toLowerCase()]
            : (x1 === x2 ? ["west"] : z1 === z2 ? ["north"] : ["north", "south", "west", "east"]);

        sides.forEach((side) => {
          if (side === "north") {
            for (let x = x1; x <= x2; x += step) drawPilaster(x, z1 - outset, "south");
          } else if (side === "south") {
            for (let x = x1; x <= x2; x += step) drawPilaster(x, z2 + outset, "north");
          } else if (side === "west") {
            for (let z = z1; z <= z2; z += step) drawPilaster(x1 - outset, z, "east");
          } else if (side === "east") {
            for (let z = z1; z <= z2; z += step) drawPilaster(x2 + outset, z, "west");
          }
        });
        return;
      }

      // ----------------------------------------------------------------------
      // Макрос 7 (v2): facade_windows — глубокие окна с подоконником и сандриком
      // ----------------------------------------------------------------------
      if (op === "facade_windows") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const step = Math.max(3, toInt(cmd.step, 6));
        const winW = Math.max(1, Math.min(step - 1, toInt(cmd.width, 3)));
        const side = String(cmd.side || (z1 === z2 ? "north" : "west")).toLowerCase();
        const [y1, y2] = resolveYRange(cmd, voxelH, 1, Math.max(1, voxelH - 2));

        const glassKey = resolveKey(cmd.glassBlock || cmd.block || "G");
        const sillKey = cmd.sillBlock ? resolveKey(cmd.sillBlock) : null;
        const lintelKey = cmd.lintelBlock ? resolveKey(cmd.lintelBlock) : null;

        const outDx = side === "west" ? -1 : side === "east" ? 1 : 0;
        const outDz = side === "north" ? -1 : side === "south" ? 1 : 0;
        const inFacing = side === "north" ? "south" : side === "south" ? "north" : side === "west" ? "east" : "west";

        const placeWinCell = (wx, wz) => {
          for (let y = y1; y <= y2; y++) {
            setVoxel(wx, y, wz, glassKey, packVoxelMeta("pane", "auto", "bottom"), "none");
          }
          if (sillKey && y1 - 1 >= 0 && inBounds(wx + outDx, wz + outDz, w, h)) {
            setVoxel(wx + outDx, y1 - 1, wz + outDz, sillKey, packVoxelMeta("slab", inFacing, "top"), "none");
          }
          if (lintelKey && y2 + 1 < voxelH && inBounds(wx + outDx, wz + outDz, w, h)) {
            setVoxel(wx + outDx, y2 + 1, wz + outDz, lintelKey, packVoxelMeta("stairs", inFacing, "top"), "none");
          }
        };

        if (side === "north" || side === "south") {
          const wz = side === "north" ? z1 : z2;
          for (let x = x1; x + winW - 1 <= x2; x += step) {
            for (let d = 0; d < winW; d++) placeWinCell(x + d, wz);
          }
        } else {
          const wx = side === "west" ? x1 : x2;
          for (let z = z1; z + winW - 1 <= z2; z += step) {
            for (let d = 0; d < winW; d++) placeWinCell(wx, z + d);
          }
        }
        return;
      }

      // ----------------------------------------------------------------------
      // Макрос 8 (v2): stairs_flight — реальный воксельный марш ступеней
      // ----------------------------------------------------------------------
      if (op === "stairs_flight") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const dir = String(cmd.dir || (x2 - x1 >= z2 - z1 ? "east" : "south")).toLowerCase();
        const [y1, y2] = resolveYRange(cmd, voxelH, 0, voxelH - 1);
        const stairKey = resolveKey(cmd.block || "E");
        const underKey = cmd.underBlock ? resolveKey(cmd.underBlock) : null;
        const railKey = cmd.railBlock ? resolveKey(cmd.railBlock) : null;

        const alongX = dir === "east" || dir === "west";
        const span = alongX ? (x2 - x1 + 1) : (z2 - z1 + 1);
        const rise = Math.max(1, y2 - y1 + 1);

        for (let i = 0; i < span; i++) {
          const t = span > 1 ? i / (span - 1) : 0;
          const yStep = y1 + Math.min(rise - 1, Math.floor(t * rise));
          const coord = dir === "east" ? x1 + i : dir === "west" ? x2 - i : dir === "south" ? z1 + i : z2 - i;

          if (alongX) {
            for (let z = z1; z <= z2; z++) {
              const isEdge = railKey && (z === z1 || z === z2) && z2 - z1 >= 2;
              if (underKey) {
                for (let uy = y1; uy < yStep; uy++) setVoxel(coord, uy, z, underKey, packVoxelMeta("cube"), "none");
              }
              setVoxel(coord, yStep, z, isEdge ? railKey : stairKey, packVoxelMeta(isEdge ? "cube" : "stairs", dir, "bottom"), "none");
              if (isEdge && yStep + 1 < voxelH) {
                setVoxel(coord, yStep + 1, z, railKey, packVoxelMeta("wall"), "none");
              }
            }
          } else {
            for (let x = x1; x <= x2; x++) {
              const isEdge = railKey && (x === x1 || x === x2) && x2 - x1 >= 2;
              if (underKey) {
                for (let uy = y1; uy < yStep; uy++) setVoxel(x, uy, coord, underKey, packVoxelMeta("cube"), "none");
              }
              setVoxel(x, yStep, coord, isEdge ? railKey : stairKey, packVoxelMeta(isEdge ? "cube" : "stairs", dir, "bottom"), "none");
              if (isEdge && yStep + 1 < voxelH) {
                setVoxel(x, yStep + 1, coord, railKey, packVoxelMeta("wall"), "none");
              }
            }
          }
        }
        return;
      }

      // ----------------------------------------------------------------------
      // Базовые команды: rect, wall, line, column, shaft, point
      // ----------------------------------------------------------------------
      const key = resolveKey(cmd.block);
      const floorProtect = !force && isFloorKey(key) ? "structural" : "none";

      if (op === "rect") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const fill = Boolean(cmd.fill);

        for (let z = z1; z <= z2; z++) {
          for (let x = x1; x <= x2; x++) {
            if (fill || z === z1 || z === z2 || x === x1 || x === x2) {
              writeColumn(x, z, key, cmd, floorProtect, false);
            }
          }
        }
      } else if (op === "wall" || op === "line") {
        const x1 = toInt(cmd.x1), z1 = toInt(cmd.z1);
        const x2 = toInt(cmd.x2), z2 = toInt(cmd.z2);
        const len = Math.max(Math.abs(x2 - x1), Math.abs(z2 - z1)) + 1;
        const isCutout = key === "." && len <= 7 && !hasExplicitY(cmd);
        drawLine2D(x1, z1, x2, z2, (cx, cz) => writeColumn(cx, cz, key, cmd, floorProtect, isCutout));
      } else if (op === "column") {
        const pts = Array.isArray(cmd.points) ? cmd.points : [];
        pts.forEach((pt) => {
          if (Array.isArray(pt) && pt.length >= 2) {
            writeColumn(toInt(pt[0]), toInt(pt[1]), key, cmd, "none", false);
          } else if (pt && typeof pt === "object") {
            writeColumn(toInt(pt.x), toInt(pt.z), key, { ...cmd, ...pt }, "none", false);
          }
        });
      } else if (op === "shaft") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));

        for (let z = z1; z <= z2; z++) {
          for (let x = x1; x <= x2; x++) {
            for (let y = 0; y < voxelH; y++) {
              setVoxel(x, y, z, key, defaultMetaFor(key, cmd), "none");
            }
            if (inBounds(x, z, w, h)) shaftMask[z * w + x] = 1;
          }
        }

        const cx1 = Math.max(0, x1);
        const cz1 = Math.max(0, z1);
        const cx2 = Math.min(w - 1, x2);
        const cz2 = Math.min(h - 1, z2);
        if (cx1 <= cx2 && cz1 <= cz2) {
          const dir = String(cmd.dir || "").toLowerCase();
          const validDir = ["north", "south", "west", "east"].includes(dir) ? dir : "";
          const label = cmd.label ? String(cmd.label) : "Шахта";
          const type = detectShaftType(label, cmd.type);

          // Если заданы dir + openEntrance, автоматически прорезаем широкий аккуратный портал с перемычкой
          if (validDir && cmd.openEntrance !== false && cmd.openEntrance !== undefined) {
            const ew = Math.max(1, toInt(cmd.entranceWidth, 2));
            const midX = Math.floor((cx1 + cx2) / 2);
            const midZ = Math.floor((cz1 + cz2) / 2);
            const halfE = Math.floor(ew / 2);
            if (validDir === "north" && cz1 > 0) {
              for (let ex = midX - halfE; ex < midX - halfE + ew; ex++) writeColumn(ex, cz1 - 1, ".", {}, "none", true);
            } else if (validDir === "south" && cz2 < h - 1) {
              for (let ex = midX - halfE; ex < midX - halfE + ew; ex++) writeColumn(ex, cz2 + 1, ".", {}, "none", true);
            } else if (validDir === "west" && cx1 > 0) {
              for (let ez = midZ - halfE; ez < midZ - halfE + ew; ez++) writeColumn(cx1 - 1, ez, ".", {}, "none", true);
            } else if (validDir === "east" && cx2 < w - 1) {
              for (let ez = midZ - halfE; ez < midZ - halfE + ew; ez++) writeColumn(cx2 + 1, ez, ".", {}, "none", true);
            }
          }

          shafts.push({
            x1: cx1,
            z1: cz1,
            x2: cx2,
            z2: cz2,
            block: key,
            label,
            type,
            dir: validDir,
            style: cmd.style ? String(cmd.style).toLowerCase() : ""
          });
        }
      } else if (op === "point") {
        const isCutout = key === "." && !hasExplicitY(cmd);
        writeColumn(toInt(cmd.x), toInt(cmd.z), key, cmd, floorProtect, isCutout);
      } else {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: неизвестная команда "${op}"`);
      }
    };

    const commands = Array.isArray(rawLayer.commands) ? rawLayer.commands : [];
    commands.forEach((cmd) => applyCommand(cmd, 0));

    const overrides = Array.isArray(rawLayer.overrides) ? rawLayer.overrides : [];
    overrides.forEach((ov) => {
      if (!ov || typeof ov !== "object") return;
      const k = resolveKey(ov.block);
      if (hasExplicitY(ov) && full3D) {
        const [y1, y2] = resolveYRange(ov, voxelH, 0, 0);
        for (let y = y1; y <= y2; y++) {
          setVoxel(toInt(ov.x), y, toInt(ov.z), k, defaultMetaFor(k, ov), "none");
        }
      } else {
        writeColumn(toInt(ov.x), toInt(ov.z), k, ov, "none", false);
      }
    });

    // Авто-определение стороны входа для каждой шахты (если dir не был задан явно)
    const yCheck = Math.min(voxelH - 1, 1);
    const isPassableAtEye = (x, z) => {
      if (!inBounds(x, z, w, h)) return false;
      const kIdx = voxels[yCheck * sliceLen + z * w + x];
      if (kIdx === 0) return true;
      const e = palette[paletteKeys[kIdx]];
      return !e || e.role === "air" || FLOOR_ROLES.has(e.role) || isDoorEntry(e);
    };

    shafts.forEach((sh) => {
      if (sh.dir) return;
      // Проверяем, на какой стороне ограждающей стены (расстояние 1 от проёма) пробит проход
      let n = 0, s = 0, we = 0, ea = 0;
      for (let x = sh.x1; x <= sh.x2; x++) {
        if (isPassableAtEye(x, sh.z1 - 1)) n += 3;
        else if (isPassableAtEye(x, sh.z1 - 2)) n += 1;
        if (isPassableAtEye(x, sh.z2 + 1)) s += 3;
        else if (isPassableAtEye(x, sh.z2 + 2)) s += 1;
      }
      for (let z = sh.z1; z <= sh.z2; z++) {
        if (isPassableAtEye(sh.x1 - 1, z)) we += 3;
        else if (isPassableAtEye(sh.x1 - 2, z)) we += 1;
        if (isPassableAtEye(sh.x2 + 1, z)) ea += 3;
        else if (isPassableAtEye(sh.x2 + 2, z)) ea += 1;
      }
      const best = Math.max(n, s, we, ea);
      if (best === 0) {
        sh.dir = (sh.x2 - sh.x1 >= sh.z2 - sh.z1) ? "east" : "south";
      } else if (ea === best) sh.dir = "east";
      else if (we === best) sh.dir = "west";
      else if (s === best) sh.dir = "south";
      else sh.dir = "north";
    });

    // Формируем 2D-композит (план этажа: срез на уровне глаз поверх пола) + точный подсчёт сметы
    const grid = new Array(sliceLen).fill(".");
    const counts = new Map();

    for (let cellIdx = 0; cellIdx < sliceLen; cellIdx++) {
      // 2D план: приоритет y=1 (стены/двери/окна/мебель), затем y=0 (пол), затем вышележащие детали
      let picked = 0;
      if (voxelH >= 2) {
        picked = voxels[sliceLen + cellIdx]; // y = 1
      }
      if (picked === 0) {
        picked = voxels[cellIdx]; // y = 0
      }
      if (picked === 0 && voxelH > 2) {
        for (let y = 2; y < voxelH; y++) {
          const v = voxels[y * sliceLen + cellIdx];
          if (v > 0) {
            picked = v;
            break;
          }
        }
      }
      if (picked > 0) grid[cellIdx] = paletteKeys[picked];

      // Точный подсчёт блоков по всем уровням Y внутри этажа
      if (isUniformY) {
        const kIdx = voxels[cellIdx];
        if (kIdx > 0) {
          const key = paletteKeys[kIdx];
          const mult = FLOOR_ROLES.has(palette[key]?.role) ? 1 : H;
          counts.set(key, (counts.get(key) || 0) + mult);
        }
      } else {
        for (let y = 0; y < voxelH; y++) {
          const kIdx = voxels[y * sliceLen + cellIdx];
          if (kIdx > 0) {
            const key = paletteKeys[kIdx];
            counts.set(key, (counts.get(key) || 0) + 1);
          }
        }
      }
    }

    const sliceCache = new Map();
    const getSliceGrid = (y) => {
      const yy = Math.max(0, Math.min(voxelH - 1, toInt(y, 0)));
      if (sliceCache.has(yy)) return sliceCache.get(yy);
      const arr = new Array(sliceLen);
      const off = yy * sliceLen;
      for (let i = 0; i < sliceLen; i++) {
        const kIdx = voxels[off + i];
        arr[i] = kIdx > 0 ? paletteKeys[kIdx] : ".";
      }
      sliceCache.set(yy, arr);
      return arr;
    };

    return {
      id: String(rawLayer.id || "layer"),
      name: String(rawLayer.name || rawLayer.id || "Слой"),
      height: H,
      repeat: R,
      isUnderground: isUndergroundLayer(rawLayer),
      voxelH,
      isUniformY,
      voxels,
      meta,
      grid,
      getSliceGrid,
      counts,
      shafts,
      labels: Array.isArray(rawLayer.labels) ? rawLayer.labels : []
    };
  }

  // Автоматическая генерация строительных осей (если axes не заданы вручную в JSON)
  function computeBuildingAxes(raw, layers, dims, palette) {
    const normalizeAxisList = (list, maxVal, isLetters) => {
      return list
        .map((item, idx) => {
          if (typeof item === "number") {
            return {
              pos: Math.max(0, Math.min(maxVal, toInt(item))),
              label: isLetters ? (GOST_LETTERS[idx] || `О${idx + 1}`) : String(idx + 1)
            };
          }
          if (item && typeof item === "object" && item.pos !== undefined) {
            return {
              pos: Math.max(0, Math.min(maxVal, toInt(item.pos))),
              label: String(item.label || (isLetters ? (GOST_LETTERS[idx] || `О${idx + 1}`) : String(idx + 1)))
            };
          }
          return null;
        })
        .filter(Boolean)
        .sort((a, b) => a.pos - b.pos);
    };

    const hasManualX = Array.isArray(raw.axes?.x) && raw.axes.x.length > 0;
    const hasManualZ = Array.isArray(raw.axes?.z) && raw.axes.z.length > 0;

    const autoDetect = (axis) => {
      const len = axis === "x" ? dims.x : dims.z;
      const other = axis === "x" ? dims.z : dims.x;
      const score = new Float32Array(len);

      // Берём до 4 основных наземных слоёв, чтобы выявить несущие стены и сетку колонн
      const sampleLayers = layers.filter((l) => !l.isUnderground).slice(0, 4);
      const pool = sampleLayers.length > 0 ? sampleLayers : layers.slice(0, 2);

      pool.forEach((layer) => {
        for (let z = 0; z < dims.z; z++) {
          const row = z * dims.x;
          for (let x = 0; x < dims.x; x++) {
            const key = layer.grid[row + x];
            if (!key || key === ".") continue;
            const role = palette[key]?.role;
            if (role === "wall") score[axis === "x" ? x : z] += 1.0;
            else if (role === "column") score[axis === "x" ? x : z] += 3.5;
          }
        }
      });

      const minGap = Math.max(6, Math.min(28, Math.round(len / 10)));
      const threshold = Math.max(4, other * 0.14 * pool.length);

      // Находим крайние несущие границы постройки
      let firstWall = -1, lastWall = -1;
      for (let i = 0; i < len; i++) {
        if (score[i] >= threshold * 0.45) {
          if (firstWall < 0) firstWall = i;
          lastWall = i;
        }
      }

      const candidates = [];
      for (let i = 0; i < len; i++) {
        if (score[i] >= threshold) {
          candidates.push({ pos: i, score: score[i] });
        }
      }
      candidates.sort((a, b) => b.score - a.score);

      const chosen = [];
      if (firstWall >= 0) chosen.push(firstWall);
      if (lastWall >= 0 && lastWall - firstWall >= minGap) chosen.push(lastWall);

      for (const c of candidates) {
        if (chosen.length >= 12) break;
        if (chosen.every((p) => Math.abs(p - c.pos) >= minGap)) {
          chosen.push(c.pos);
        }
      }

      // Запасной вариант — регулярный шаг, если здание без явных стен (например, генплан)
      if (chosen.length < 2) {
        const step = len > 200 ? 50 : len > 80 ? 20 : 10;
        chosen.length = 0;
        for (let p = 0; p <= len - 1; p += step) chosen.push(p);
        if (len - 1 - chosen[chosen.length - 1] >= step / 2) chosen.push(len - 1);
      }

      chosen.sort((a, b) => a - b);
      const isLetters = axis === "z";
      return chosen.map((pos, idx) => ({
        pos,
        label: isLetters ? (GOST_LETTERS[idx] || `О${idx + 1}`) : String(idx + 1)
      }));
    };

    return {
      x: hasManualX ? normalizeAxisList(raw.axes.x, dims.x - 1, false) : autoDetect("x"),
      z: hasManualZ ? normalizeAxisList(raw.axes.z, dims.z - 1, true) : autoDetect("z")
    };
  }

  // Склейка многофайлового проекта (manifest + includes)
  async function resolveIncludes(raw, baseUrl = "") {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.includes) || raw.includes.length === 0) {
      return raw;
    }

    const merged = {
      ...raw,
      palette: { ...(raw.palette || {}) },
      layers: Array.isArray(raw.layers)
        ? raw.layers.map((l) => ({
            ...l,
            commands: Array.isArray(l.commands) ? [...l.commands] : [],
            labels: Array.isArray(l.labels) ? [...l.labels] : [],
            overrides: Array.isArray(l.overrides) ? [...l.overrides] : []
          }))
        : []
    };

    const baseDir = baseUrl.includes("/") ? baseUrl.slice(0, baseUrl.lastIndexOf("/") + 1) : "";

    for (const inc of raw.includes) {
      if (typeof inc !== "string" || !inc.trim()) continue;
      const cleanPath = inc.trim().replace(/^\/+/, "");
      const url = cleanPath.startsWith("data/") ? cleanPath : baseDir + cleanPath;

      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Не удалось загрузить подключённый файл ${url} (HTTP ${res.status})`);
      }
      const part = await res.json();

      if (part.palette && typeof part.palette === "object") {
        Object.assign(merged.palette, part.palette);
      }
      if (part.axes && typeof part.axes === "object" && !merged.axes) {
        merged.axes = part.axes;
      }

      if (Array.isArray(part.layers)) {
        part.layers.forEach((pLayer) => {
          if (!pLayer || typeof pLayer !== "object") return;
          const existing = merged.layers.find((l) => l.id === pLayer.id);
          if (existing) {
            if (Array.isArray(pLayer.commands)) existing.commands.push(...pLayer.commands);
            if (Array.isArray(pLayer.labels)) existing.labels.push(...pLayer.labels);
            if (Array.isArray(pLayer.overrides)) existing.overrides.push(...pLayer.overrides);
          } else {
            merged.layers.push({
              ...pLayer,
              commands: Array.isArray(pLayer.commands) ? [...pLayer.commands] : [],
              labels: Array.isArray(pLayer.labels) ? [...pLayer.labels] : [],
              overrides: Array.isArray(pLayer.overrides) ? [...pLayer.overrides] : []
            });
          }
        });
      }
    }

    return merged;
  }

  function parseBlueprintObject(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error("Ожидается JSON-объект чертежа.");
    }

    const x = toInt(raw.dimensions?.x, 0);
    const z = toInt(raw.dimensions?.z, 0);
    if (x < 1 || z < 1 || x > 512 || z > 512) {
      throw new Error("Поле dimensions.x / dimensions.z должно быть в диапазоне от 1 до 512 блоков.");
    }

    if (!Array.isArray(raw.layers) || raw.layers.length === 0) {
      throw new Error("В чертеже должен быть хотя бы один слой в массиве layers.");
    }

    const dims = { x, z };
    const palette = normalizePalette(raw.palette);
    const keyTables = buildKeyTables(palette);
    const warnings = [];
    const compiledLayers = raw.layers.map((layer) =>
      compileLayer(layer, dims, palette, keyTables, warnings)
    );

    // Расчёт абсолютных отметок Y (подземные ниже Y=0, наземные с Y=0)
    let basementDepth = 0;
    compiledLayers.forEach((l) => {
      if (l.isUnderground) basementDepth += l.height * l.repeat;
    });
    let cursorY = -basementDepth;
    compiledLayers.forEach((l) => {
      l.yStart = cursorY;
      cursorY += l.height * l.repeat;
      l.yEnd = cursorY;
    });

    const axes = computeBuildingAxes(raw, compiledLayers, dims, palette);

    const model = {
      sourceType: "json",
      schemaVersion: String(raw.schemaVersion || "2.0"),
      id: String(raw.id || "custom-blueprint"),
      title: String(raw.title || "Без названия"),
      sections: Array.isArray(raw.sections) ? raw.sections : [],
      category: String(raw.category || "Без категории"),
      district: raw.district ? String(raw.district) : "",
      description: raw.description ? String(raw.description) : "",
      tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
      dimensions: dims,
      basementDepth,
      aboveGroundHeight: Math.max(1, cursorY),
      axes,
      media: {
        videoUrl: raw.media?.videoUrl ? String(raw.media.videoUrl) : "",
        references: Array.isArray(raw.media?.references) ? raw.media.references : []
      },
      palette,
      paletteKeys: keyTables.paletteKeys,
      layers: compiledLayers,
      rawJson: raw
    };

    const uniqueWarnings = Array.from(new Set(warnings));
    return { model, warnings: uniqueWarnings };
  }

  window.NesteysCAD.importers.register({
    id: "json",
    label: "Nesteys Blueprint JSON",
    extensions: [".json"],
    parseObject: parseBlueprintObject,
    async parseObjectAsync(raw, baseUrl = "") {
      const merged = await resolveIncludes(raw, baseUrl);
      return parseBlueprintObject(merged);
    },
    async parseFile(file) {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        throw new Error(`Ошибка синтаксиса JSON: ${err.message}`);
      }
      return parseBlueprintObject(parsed);
    }
  });
})();