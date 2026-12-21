/* ==========================================================================
   Nesteys Build CAD — Модуль реестра импортёров и парсер JSON Blueprint v1.0
   Поддержка команд: rect, wall, line, column, shaft, point, repeat
   ========================================================================== */

(function () {
  window.NesteysCAD = window.NesteysCAD || {};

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

  // Встроенный демо-чертёж (совпадает с data/blueprints/panel-1-464.json).
  window.NesteysCAD.FALLBACK_BLUEPRINT = {
    schemaVersion: "1.0",
    id: "panel-1-464",
    title: "Панелька 1-464 (1 подъезд)",
    sections: ["chertoga", "general"],
    category: "Жилые",
    description: "Типовой пятиэтажный панельный дом 19×13 с выровненной лестничной клеткой, двумя вентшахтами и выходом на крышу.",
    tags: ["панелька", "5 этажей", "хрущёвка"],
    dimensions: { x: 19, z: 13 },
    media: {
      videoUrl: "",
      references: []
    },
    palette: {
      W: { block: "minecraft:light_gray_concrete", role: "wall" },
      P: { block: "minecraft:smooth_stone", role: "partition" },
      C: { block: "minecraft:gray_concrete", role: "column" },
      G: { block: "minecraft:light_gray_stained_glass_pane", role: "glass" },
      V: { block: "minecraft:andesite", role: "shaft" },
      D: { block: "minecraft:iron_door", role: "partition" },
      A: { block: "minecraft:oak_planks", role: "floor" },
      F: { block: "minecraft:cobblestone", role: "floor" },
      R: { block: "minecraft:stone_bricks", role: "floor" },
      ".": { block: "minecraft:air", role: "air" }
    },
    layers: [
      {
        id: "basement",
        name: "Подвал",
        height: 3,
        repeat: 1,
        commands: [
          { op: "rect", x1: 0, z1: 0, x2: 18, z2: 12, block: "C", fill: false },
          { op: "rect", x1: 1, z1: 1, x2: 17, z2: 11, block: "F", fill: true },
          { op: "wall", x1: 7, z1: 1, x2: 7, z2: 11, block: "C" },
          { op: "wall", x1: 11, z1: 1, x2: 11, z2: 11, block: "C" },
          { op: "wall", x1: 1, z1: 5, x2: 6, z2: 5, block: "P" },
          { op: "wall", x1: 12, z1: 5, x2: 17, z2: 5, block: "P" },
          { op: "point", x: 2, z: 5, block: "." },
          { op: "point", x: 16, z: 5, block: "." },
          { op: "point", x: 7, z: 6, block: "." },
          { op: "point", x: 11, z: 6, block: "." },
          { op: "shaft", x1: 8, z1: 2, x2: 10, z2: 5, block: ".", label: "Лестница" },
          { op: "shaft", x1: 6, z1: 2, x2: 6, z2: 3, block: "V", label: "Вент." },
          { op: "shaft", x1: 12, z1: 2, x2: 12, z2: 3, block: "V", label: "Вент." },
          { op: "line", x1: 3, z1: 0, x2: 4, z2: 0, block: "G" },
          { op: "line", x1: 14, z1: 0, x2: 15, z2: 0, block: "G" },
          { op: "line", x1: 3, z1: 12, x2: 4, z2: 12, block: "G" },
          { op: "line", x1: 14, z1: 12, x2: 15, z2: 12, block: "G" },
          { op: "point", x: 9, z: 12, block: "D" },
          { op: "column", points: [[0, 0], [18, 0], [0, 12], [18, 12], [7, 0], [11, 0], [7, 12], [11, 12]], block: "C" }
        ],
        overrides: []
      },
      {
        id: "typical",
        name: "Жилой этаж (типовой)",
        height: 4,
        repeat: 5,
        commands: [
          { op: "rect", x1: 0, z1: 0, x2: 18, z2: 12, block: "W", fill: false },
          { op: "rect", x1: 1, z1: 1, x2: 17, z2: 11, block: "A", fill: true },
          { op: "rect", x1: 8, z1: 6, x2: 10, z2: 11, block: "R", fill: true },
          { op: "wall", x1: 7, z1: 1, x2: 7, z2: 11, block: "W" },
          { op: "wall", x1: 11, z1: 1, x2: 11, z2: 11, block: "W" },
          { op: "wall", x1: 1, z1: 5, x2: 6, z2: 5, block: "P" },
          { op: "wall", x1: 4, z1: 1, x2: 4, z2: 4, block: "P" },
          { op: "wall", x1: 1, z1: 7, x2: 6, z2: 7, block: "P" },
          { op: "wall", x1: 4, z1: 8, x2: 4, z2: 11, block: "P" },
          { op: "point", x: 7, z: 6, block: "." },
          { op: "point", x: 2, z: 5, block: "." },
          { op: "point", x: 5, z: 5, block: "." },
          { op: "point", x: 2, z: 7, block: "." },
          { op: "point", x: 5, z: 7, block: "." },
          { op: "wall", x1: 12, z1: 5, x2: 17, z2: 5, block: "P" },
          { op: "wall", x1: 14, z1: 1, x2: 14, z2: 4, block: "P" },
          { op: "wall", x1: 12, z1: 7, x2: 17, z2: 7, block: "P" },
          { op: "wall", x1: 14, z1: 8, x2: 14, z2: 11, block: "P" },
          { op: "point", x: 11, z: 6, block: "." },
          { op: "point", x: 16, z: 5, block: "." },
          { op: "point", x: 13, z: 5, block: "." },
          { op: "point", x: 16, z: 7, block: "." },
          { op: "point", x: 13, z: 7, block: "." },
          { op: "shaft", x1: 8, z1: 2, x2: 10, z2: 5, block: ".", label: "Лестница" },
          { op: "shaft", x1: 6, z1: 2, x2: 6, z2: 3, block: "V", label: "Вент." },
          { op: "shaft", x1: 12, z1: 2, x2: 12, z2: 3, block: "V", label: "Вент." },
          { op: "line", x1: 2, z1: 0, x2: 3, z2: 0, block: "G" },
          { op: "point", x: 9, z: 0, block: "G" },
          { op: "line", x1: 15, z1: 0, x2: 16, z2: 0, block: "G" },
          { op: "line", x1: 2, z1: 12, x2: 3, z2: 12, block: "G" },
          { op: "point", x: 5, z: 12, block: "G" },
          { op: "point", x: 9, z: 12, block: "D" },
          { op: "point", x: 13, z: 12, block: "G" },
          { op: "line", x1: 15, z1: 12, x2: 16, z2: 12, block: "G" },
          { op: "line", x1: 0, z1: 9, x2: 0, z2: 10, block: "G" },
          { op: "line", x1: 18, z1: 9, x2: 18, z2: 10, block: "G" },
          { op: "column", points: [[0, 0], [18, 0], [0, 12], [18, 12], [7, 0], [11, 0], [7, 12], [11, 12]], block: "C" }
        ],
        overrides: []
      },
      {
        id: "roof",
        name: "Крыша",
        height: 2,
        repeat: 1,
        commands: [
          { op: "rect", x1: 0, z1: 0, x2: 18, z2: 12, block: "R", fill: true },
          { op: "rect", x1: 0, z1: 0, x2: 18, z2: 12, block: "C", fill: false },
          { op: "rect", x1: 7, z1: 1, x2: 11, z2: 6, block: "W", fill: false },
          { op: "shaft", x1: 8, z1: 2, x2: 10, z2: 5, block: ".", label: "Выход на крышу" },
          { op: "point", x: 9, z: 6, block: "D" },
          { op: "shaft", x1: 6, z1: 2, x2: 6, z2: 3, block: "V", label: "Вент." },
          { op: "shaft", x1: 12, z1: 2, x2: 12, z2: 3, block: "V", label: "Вент." },
          { op: "column", points: [[0, 0], [18, 0], [0, 12], [18, 12], [7, 0], [11, 0], [7, 12], [11, 12]], block: "C" }
        ],
        overrides: []
      }
    ]
  };

  function toInt(val, fallback = 0) {
    const n = Math.round(Number(val));
    return Number.isFinite(n) ? n : fallback;
  }

  function inBounds(x, z, w, h) {
    return x >= 0 && z >= 0 && x < w && z < h;
  }

  // Алгоритм Брезенхема: рисует прямую/диагональную стену или линию
  function drawLine(setCell, x1, z1, x2, z2, key) {
    let cx = x1;
    let cz = z1;
    const dx = Math.abs(x2 - x1);
    const dz = Math.abs(z2 - z1);
    const sx = x1 < x2 ? 1 : -1;
    const sz = z1 < z2 ? 1 : -1;
    let err = dx - dz;

    while (true) {
      setCell(cx, cz, key);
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
  }

  // Сдвигает все координаты команды на (offX, offZ) — используется в op: "repeat"
  function shiftCommand(cmd, offX, offZ) {
    if (!cmd || typeof cmd !== "object") return cmd;
    if (offX === 0 && offZ === 0) return cmd;

    const copy = { ...cmd };
    if (copy.x !== undefined) copy.x = toInt(copy.x) + offX;
    if (copy.z !== undefined) copy.z = toInt(copy.z) + offZ;
    if (copy.x1 !== undefined) copy.x1 = toInt(copy.x1) + offX;
    if (copy.z1 !== undefined) copy.z1 = toInt(copy.z1) + offZ;
    if (copy.x2 !== undefined) copy.x2 = toInt(copy.x2) + offX;
    if (copy.z2 !== undefined) copy.z2 = toInt(copy.z2) + offZ;

    if (Array.isArray(copy.points)) {
      copy.points = copy.points.map((pt) => {
        if (Array.isArray(pt) && pt.length >= 2) {
          return [toInt(pt[0]) + offX, toInt(pt[1]) + offZ];
        }
        if (pt && typeof pt === "object") {
          return { ...pt, x: toInt(pt.x) + offX, z: toInt(pt.z) + offZ };
        }
        return pt;
      });
    }

    if (copy.cmd && typeof copy.cmd === "object") {
      copy.cmd = shiftCommand(copy.cmd, offX, offZ);
    }
    if (Array.isArray(copy.commands)) {
      copy.commands = copy.commands.map((sub) => shiftCommand(sub, offX, offZ));
    }

    return copy;
  }

  function normalizePalette(rawPalette) {
    const palette = {};
    if (rawPalette && typeof rawPalette === "object") {
      Object.keys(rawPalette).forEach((key) => {
        const entry = rawPalette[key];
        if (entry && typeof entry === "object") {
          palette[key] = {
            block: String(entry.block || "minecraft:stone"),
            role: String(entry.role || "wall")
          };
        } else if (typeof entry === "string") {
          palette[key] = {
            block: entry,
            role: entry === "minecraft:air" ? "air" : "wall"
          };
        }
      });
    }
    if (!palette["."]) {
      palette["."] = { block: "minecraft:air", role: "air" };
    }
    return palette;
  }

  function compileLayer(rawLayer, dims, palette, warnings) {
    const w = dims.x;
    const h = dims.z;
    const grid = new Array(w * h).fill(".");
    const shafts = [];

    const resolveKey = (k) => {
      if (k === undefined || k === null || k === "") return ".";
      const str = String(k);
      if (!palette[str]) {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: неизвестный ключ палитры "${str}"`);
        return ".";
      }
      return str;
    };

    const setCell = (x, z, key) => {
      if (inBounds(x, z, w, h)) {
        grid[z * w + x] = key;
      } else {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: координаты (${x}, ${z}) вне поля ${w}×${h}`);
      }
    };

    const applyCommand = (cmd, depth = 0) => {
      if (!cmd || typeof cmd !== "object") return;
      const op = String(cmd.op || "").toLowerCase();

      if (op === "repeat") {
        if (depth >= 3) {
          warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: превышена глубина вложенности repeat`);
          return;
        }
        const count = Math.max(0, Math.min(256, toInt(cmd.count, 0)));
        const dx = toInt(cmd.dx, 0);
        const dz = toInt(cmd.dz, 0);
        const subCommands = Array.isArray(cmd.commands)
          ? cmd.commands
          : (cmd.cmd && typeof cmd.cmd === "object" ? [cmd.cmd] : []);

        for (let i = 0; i < count; i++) {
          const offX = dx * i;
          const offZ = dz * i;
          subCommands.forEach((sub) => {
            applyCommand(shiftCommand(sub, offX, offZ), depth + 1);
          });
        }
        return;
      }

      const key = resolveKey(cmd.block);

      if (op === "rect") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));
        const fill = Boolean(cmd.fill);

        for (let z = z1; z <= z2; z++) {
          for (let x = x1; x <= x2; x++) {
            if (fill || z === z1 || z === z2 || x === x1 || x === x2) {
              setCell(x, z, key);
            }
          }
        }
      } else if (op === "wall" || op === "line") {
        drawLine(setCell, toInt(cmd.x1), toInt(cmd.z1), toInt(cmd.x2), toInt(cmd.z2), key);
      } else if (op === "column") {
        const pts = Array.isArray(cmd.points) ? cmd.points : [];
        pts.forEach((pt) => {
          if (Array.isArray(pt) && pt.length >= 2) {
            setCell(toInt(pt[0]), toInt(pt[1]), key);
          } else if (pt && typeof pt === "object") {
            setCell(toInt(pt.x), toInt(pt.z), key);
          }
        });
      } else if (op === "shaft") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));

        for (let z = z1; z <= z2; z++) {
          for (let x = x1; x <= x2; x++) {
            setCell(x, z, key);
          }
        }

        const cx1 = Math.max(0, x1);
        const cz1 = Math.max(0, z1);
        const cx2 = Math.min(w - 1, x2);
        const cz2 = Math.min(h - 1, z2);
        if (cx1 <= cx2 && cz1 <= cz2) {
          shafts.push({
            x1: cx1,
            z1: cz1,
            x2: cx2,
            z2: cz2,
            block: key,
            label: cmd.label ? String(cmd.label) : "Шахта"
          });
        }
      } else if (op === "point") {
        setCell(toInt(cmd.x), toInt(cmd.z), key);
      } else {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: неизвестная команда "${op}"`);
      }
    };

    const commands = Array.isArray(rawLayer.commands) ? rawLayer.commands : [];
    commands.forEach((cmd) => applyCommand(cmd, 0));

    // Слой ручных правок
    const overrides = Array.isArray(rawLayer.overrides) ? rawLayer.overrides : [];
    overrides.forEach((ov) => {
      if (!ov || typeof ov !== "object") return;
      setCell(toInt(ov.x), toInt(ov.z), resolveKey(ov.block));
    });

    return {
      id: String(rawLayer.id || "layer"),
      name: String(rawLayer.name || rawLayer.id || "Слой"),
      height: Math.max(1, toInt(rawLayer.height, 1)),
      repeat: Math.max(1, toInt(rawLayer.repeat, 1)),
      grid,
      shafts
    };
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
    const warnings = [];
    const compiledLayers = raw.layers.map((layer) => compileLayer(layer, dims, palette, warnings));

    const model = {
      sourceType: "json",
      schemaVersion: String(raw.schemaVersion || "1.0"),
      id: String(raw.id || "custom-blueprint"),
      title: String(raw.title || "Без названия"),
      sections: Array.isArray(raw.sections) ? raw.sections : [],
      category: String(raw.category || "Без категории"),
      district: raw.district ? String(raw.district) : "",
      description: raw.description ? String(raw.description) : "",
      tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
      dimensions: dims,
      media: {
        videoUrl: raw.media?.videoUrl ? String(raw.media.videoUrl) : "",
        references: Array.isArray(raw.media?.references) ? raw.media.references : []
      },
      palette,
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