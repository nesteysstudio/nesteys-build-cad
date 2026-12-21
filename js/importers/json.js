/* ==========================================================================
   Nesteys Build CAD — Парсер JSON Blueprint v1.0
   Поддержка: многофайловые includes + защита каркаса/шахт от заливки полом +
   rect, wall, line, column, shaft, point, repeat + rooms_row, parking_row, zebra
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

  window.NesteysCAD.FALLBACK_BLUEPRINT = {
    schemaVersion: "1.0",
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
          { op: "shaft", x1: 8, z1: 2, x2: 10, z2: 5, block: ".", label: "Лестница" }
        ],
        overrides: []
      }
    ]
  };

  const FLOOR_ROLES = new Set(["floor", "road", "marking", "park", "water"]);
  const PROTECTED_ROLES = new Set(["wall", "column", "glass", "shaft"]);
  const CORE_PROTECTED_ROLES = new Set(["column", "shaft"]);

  function toInt(val, fallback = 0) {
    const n = Math.round(Number(val));
    return Number.isFinite(n) ? n : fallback;
  }

  function inBounds(x, z, w, h) {
    return x >= 0 && z >= 0 && x < w && z < h;
  }

  function drawLine(setCell, x1, z1, x2, z2, key, protectMode = "none") {
    let cx = x1;
    let cz = z1;
    const dx = Math.abs(x2 - x1);
    const dz = Math.abs(z2 - z1);
    const sx = x1 < x2 ? 1 : -1;
    const sz = z1 < z2 ? 1 : -1;
    let err = dx - dz;

    while (true) {
      setCell(cx, cz, key, protectMode);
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
    const shaftMask = new Uint8Array(w * h);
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

    const isFloorKey = (key) => FLOOR_ROLES.has(palette[key]?.role);

    // protectMode: "none" | "structural" (стены, колонны, окна, шахты) | "core" (колонны и шахты)
    const setCell = (x, z, key, protectMode = "none") => {
      if (!inBounds(x, z, w, h)) {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: координаты (${x}, ${z}) вне поля ${w}×${h}`);
        return;
      }
      const idx = z * w + x;
      if (protectMode !== "none") {
        if (shaftMask[idx]) return;
        const curRole = palette[grid[idx]]?.role;
        if (protectMode === "structural" && PROTECTED_ROLES.has(curRole)) return;
        if (protectMode === "core" && CORE_PROTECTED_ROLES.has(curRole)) return;
      }
      grid[idx] = key;
    };

    const applyCommand = (cmd, depth = 0) => {
      if (!cmd || typeof cmd !== "object") return;
      const op = String(cmd.op || "").toLowerCase();
      const force = Boolean(cmd.force);

      if (op === "repeat") {
        if (depth >= 3) {
          warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: превышена глубина repeat`);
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
          subCommands.forEach((sub) => applyCommand(shiftCommand(sub, offX, offZ), depth + 1));
        }
        return;
      }

      // Макрос 1: ряд кабинетов (перегородки + двери в коридор + опционально окна)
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

        // Внешний контур блока кабинетов
        for (let x = x1; x <= x2; x++) {
          setCell(x, z1, wallKey, wallProtect);
          setCell(x, z2, wallKey, wallProtect);
        }
        for (let z = z1; z <= z2; z++) {
          setCell(x1, z, wallKey, wallProtect);
          setCell(x2, z, wallKey, wallProtect);
        }

        if (axis === "x") {
          for (let rx = x1; rx < x2; rx += step) {
            const nextX = Math.min(x2, rx + step);
            if (nextX < x2) {
              for (let z = z1; z <= z2; z++) setCell(nextX, z, wallKey, wallProtect);
            }
            const midX = Math.floor((rx + nextX) / 2);
            if (doorSide === "north") setCell(midX, z1, doorKey, openingProtect);
            else if (doorSide === "south") setCell(midX, z2, doorKey, openingProtect);

            if (winKey) {
              const wz = winSide === "north" ? z1 : winSide === "south" ? z2 : -1;
              if (wz >= 0) {
                setCell(midX, wz, winKey, openingProtect);
                if (nextX - rx >= 5) setCell(midX + 1, wz, winKey, openingProtect);
              }
            }
          }
        } else {
          for (let rz = z1; rz < z2; rz += step) {
            const nextZ = Math.min(z2, rz + step);
            if (nextZ < z2) {
              for (let x = x1; x <= x2; x++) setCell(x, nextZ, wallKey, wallProtect);
            }
            const midZ = Math.floor((rz + nextZ) / 2);
            if (doorSide === "west") setCell(x1, midZ, doorKey, openingProtect);
            else if (doorSide === "east") setCell(x2, midZ, doorKey, openingProtect);

            if (winKey) {
              const wx = winSide === "west" ? x1 : winSide === "east" ? x2 : -1;
              if (wx >= 0) {
                setCell(wx, midZ, winKey, openingProtect);
                if (nextZ - rz >= 5) setCell(wx, midZ + 1, winKey, openingProtect);
              }
            }
          }
        }
        return;
      }

      // Макрос 2: ряд парковочных мест с разделительными линиями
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
            for (let x = x1; x <= x2; x++) setCell(x, z, fillKey, fillProtect);
          }
        }

        if (axis === "x") {
          for (let x = x1; x <= x2; x += step) {
            for (let z = z1; z <= z2; z++) setCell(x, z, lineKey, lineProtect);
          }
          for (let z = z1; z <= z2; z++) setCell(x2, z, lineKey, lineProtect);
        } else {
          for (let z = z1; z <= z2; z += step) {
            for (let x = x1; x <= x2; x++) setCell(x, z, lineKey, lineProtect);
          }
          for (let x = x1; x <= x2; x++) setCell(x, z2, lineKey, lineProtect);
        }
        return;
      }

      // Макрос 3: пешеходный переход (зебра)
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
            if (stripe) setCell(x, z, key, protectMode);
          }
        }
        return;
      }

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
              setCell(x, z, key, floorProtect);
            }
          }
        }
      } else if (op === "wall" || op === "line") {
        drawLine(setCell, toInt(cmd.x1), toInt(cmd.z1), toInt(cmd.x2), toInt(cmd.z2), key, floorProtect);
      } else if (op === "column") {
        const pts = Array.isArray(cmd.points) ? cmd.points : [];
        pts.forEach((pt) => {
          if (Array.isArray(pt) && pt.length >= 2) {
            setCell(toInt(pt[0]), toInt(pt[1]), key, "none");
          } else if (pt && typeof pt === "object") {
            setCell(toInt(pt.x), toInt(pt.z), key, "none");
          }
        });
      } else if (op === "shaft") {
        const x1 = Math.min(toInt(cmd.x1), toInt(cmd.x2));
        const x2 = Math.max(toInt(cmd.x1), toInt(cmd.x2));
        const z1 = Math.min(toInt(cmd.z1), toInt(cmd.z2));
        const z2 = Math.max(toInt(cmd.z1), toInt(cmd.z2));

        for (let z = z1; z <= z2; z++) {
          for (let x = x1; x <= x2; x++) {
            setCell(x, z, key, "none");
            if (inBounds(x, z, w, h)) shaftMask[z * w + x] = 1;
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
        setCell(toInt(cmd.x), toInt(cmd.z), key, floorProtect);
      } else {
        warnings.push(`Слой «${rawLayer.name || rawLayer.id}»: неизвестная команда "${op}"`);
      }
    };

    const commands = Array.isArray(rawLayer.commands) ? rawLayer.commands : [];
    commands.forEach((cmd) => applyCommand(cmd, 0));

    const overrides = Array.isArray(rawLayer.overrides) ? rawLayer.overrides : [];
    overrides.forEach((ov) => {
      if (!ov || typeof ov !== "object") return;
      setCell(toInt(ov.x), toInt(ov.z), resolveKey(ov.block), "none");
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
