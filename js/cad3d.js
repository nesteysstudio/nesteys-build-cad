/* ==========================================================================
   Nesteys Build CAD — 3D-вьювер на Three.js (по текущим JSON Blueprint)
   Уровень земли (подвал ниже Y=0), 3D-сетка и шкала высот X/Y/Z,
   двери с перемычками, объёмные лестницы/лифты/эскалаторы/пандусы,
   окна с перемычками, высоты мебели (palette.height) и касания iOS
   ========================================================================== */

const THREE_CDN_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

let threePromise = null;
function loadThree() {
  if (!threePromise) {
    threePromise = import(THREE_CDN_URL);
  }
  return threePromise;
}

function injectStyles() {
  if (document.getElementById("cad3dStyles")) return;
  const style = document.createElement("style");
  style.id = "cad3dStyles";
  style.textContent = `
    .cad3d-container {
      position: absolute;
      inset: 0;
      z-index: 15;
      background: #1A1D24;
      overflow: hidden;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
    }
    .cad3d-container[hidden] {
      display: none !important;
    }
    .cad3d-canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
      cursor: grab;
    }
    .cad3d-canvas:active {
      cursor: grabbing;
    }
    .cad3d-bar {
      position: absolute;
      top: 10px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 20;
      display: flex;
      align-items: center;
      flex-wrap: nowrap;
      gap: 4px;
      padding: 4px;
      max-width: calc(100% - 16px);
      overflow-x: auto;
      background: rgba(21, 24, 31, 0.92);
      backdrop-filter: blur(6px);
      border: 1px solid #3A4252;
    }
    .cad3d-btn {
      height: 26px;
      padding: 0 9px;
      background: #1A1D24;
      border: 1px solid #3A4252;
      color: #FFFFFF;
      font-family: "JetBrains Mono", monospace;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .cad3d-btn[hidden] {
      display: none;
    }
    .cad3d-btn:hover {
      border-color: #FFFFFF;
    }
    .cad3d-btn.is-active {
      background: #FFC400;
      border-color: #FFC400;
      color: #1A1D24;
    }
    .cad3d-btn--crimson.is-active {
      background: #EE225A;
      border-color: #EE225A;
      color: #FFFFFF;
    }
    .cad3d-sep {
      width: 1px;
      height: 18px;
      background: #3A4252;
      margin: 0 2px;
      flex-shrink: 0;
    }
    .cad3d-hud {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 20;
      min-height: 36px;
      padding: 4px 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: rgba(21, 24, 31, 0.94);
      border-top: 1px solid #3A4252;
      font-family: "JetBrains Mono", monospace;
      font-size: 11px;
      color: #94A3B8;
    }
    .cad3d-stepper {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .cad3d-layer-label {
      color: #FFC400;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 55vw;
    }
    .cad3d-meta {
      white-space: nowrap;
      flex-shrink: 0;
    }
    .cad3d-loading {
      position: absolute;
      inset: 0;
      z-index: 25;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(26, 29, 36, 0.92);
      color: #FFC400;
      font-family: "JetBrains Mono", monospace;
      font-size: 13px;
      font-weight: 700;
      text-align: center;
      padding: 20px;
    }
    .cad3d-loading[hidden] {
      display: none;
    }
    @media (max-width: 560px) {
      .cad3d-bar { top: 6px; gap: 3px; }
      .cad3d-btn { padding: 0 7px; font-size: 10px; }
      .cad3d-meta { display: none; }
    }
  `;
  document.head.appendChild(style);
}

function isUndergroundLayer(layer) {
  const name = String(layer?.name || "").toLowerCase();
  const id = String(layer?.id || "").toLowerCase();
  if (/(?:^|[\s(])[-−]\d+/.test(name)) return true;
  if (/(подзем|подвал|basement|underground)/.test(name)) return true;
  if (/(basement|underground|podval|podzem|minus|sublevel|^b\d+$|^m\d+$)/.test(id)) return true;
  return false;
}

function isDoorEntry(entry) {
  if (!entry) return false;
  const role = String(entry.role || "").toLowerCase();
  const id = String(entry.block || "").toLowerCase();
  return role === "door" || id.includes("door");
}

function isWallLikeEntry(entry) {
  if (!entry) return false;
  const role = String(entry.role || "").toLowerCase();
  return role === "wall" || role === "partition" || role === "column" || role === "glass" || role === "shaft";
}

function getDominantWallBlock(layer, palette) {
  const counts = new Map();
  for (let i = 0; i < layer.grid.length; i++) {
    const key = layer.grid[i];
    if (!key || key === ".") continue;
    const entry = palette[key];
    if (!entry || entry.role !== "wall") continue;
    counts.set(entry.block, (counts.get(entry.block) || 0) + 1);
  }
  let bestBlock = null;
  let bestCount = 0;
  counts.forEach((cnt, blk) => {
    if (cnt > bestCount) {
      bestCount = cnt;
      bestBlock = blk;
    }
  });
  return bestBlock;
}

function classifyBlock3D(entry, rawEntry, H) {
  const role = String(entry.role || "").toLowerCase();
  const id = String(entry.block || "").toLowerCase();

  if (isDoorEntry(entry)) return { kind: "door", y1: H };
  if (role === "water" || id.includes("water")) return { kind: "water", y1: 0.85 };
  if (role === "glass" || id.includes("glass")) return { kind: "window", y1: H };

  // Явная высота из палитры JSON (например, "height": 1.2 — высота в блоках поверх пола)
  const customH = Number(entry.height ?? rawEntry?.height);
  if (Number.isFinite(customH) && customH > 0) {
    const isSurface = role === "floor" || role === "road" || role === "park" || role === "marking";
    const yTop = isSurface ? Math.min(H, customH) : Math.min(H, 1 + customH);
    return { kind: "opaque", y1: yTop };
  }

  // Ограждающие стены шахт (вне внутреннего проёма) рисуются как обычные стены
  if (role === "shaft") return { kind: "shaft_wall", y1: H };

  // Ступени (например, ряды кресел в зале) получают объём, даже если указана роль floor
  if (id.includes("stairs") && role !== "wall" && role !== "column") {
    return { kind: "opaque", y1: Math.min(1.65, H) };
  }

  if (role === "marking" || role === "rail" || role === "track" || id.includes("carpet") || id.includes("rail")) {
    return { kind: "opaque", y1: 1.06 };
  }
  if (role === "floor" || role === "road" || role === "park" || role === "roof" || role === "paving") {
    return { kind: "opaque", y1: 1 };
  }
  if (role === "tree" || id.includes("leaves")) {
    return { kind: "opaque", y1: Math.max(2, Math.min(H, 4)) };
  }
  if (role === "building") {
    return { kind: "opaque", y1: Math.max(H, 6) };
  }

  if (/(furniture|decor|prop|equip|interior|counter|table|desk|seat|bench|turnstile|barrier|train|metro|object|detail|podium)/.test(role)) {
    return { kind: "opaque", y1: Math.min(2, H) };
  }

  if (role !== "wall" && role !== "column") {
    if (/(slab|pressure_plate|trapdoor)/.test(id)) {
      return { kind: "opaque", y1: Math.min(1.5, H) };
    }
    if (/(fence|iron_bars|_bars|chest|barrel|bookshelf|lectern|crafting_table|furnace|anvil|hopper|cauldron|lantern|torch|bed|banner|wool|note_block|jukebox|loom|composter|flower|pot)/.test(id)) {
      return { kind: "opaque", y1: Math.min(2, H) };
    }
  }

  return { kind: "opaque", y1: H };
}

// 2D Greedy Meshing: склеивает одинаковые блоки (двери остаются 1×1 для точной ориентации)
function greedyMeshLayer(layer, dims, palette, shaftInteriorMask) {
  const w = dims.x;
  const h = dims.z;
  const visited = new Uint8Array(w * h);
  const boxes = [];

  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const idx = z * w + x;
      if (visited[idx]) continue;

      const key = layer.grid[idx];
      if (!key || key === ".") {
        visited[idx] = 1;
        continue;
      }
      const entry = palette[key];
      if (!entry || entry.role === "air") {
        visited[idx] = 1;
        continue;
      }

      // Ячейки внутри проёма шахты заполнит детальная 3D-геометрия (лестница/лифт/эскалатор)
      if (shaftInteriorMask[idx] && entry.role === "shaft") {
        visited[idx] = 1;
        continue;
      }

      if (isDoorEntry(entry)) {
        visited[idx] = 1;
        boxes.push({ x, z, bw: 1, bd: 1, key, entry });
        continue;
      }

      let bw = 1;
      while (x + bw < w) {
        const nIdx = z * w + (x + bw);
        if (visited[nIdx] || layer.grid[nIdx] !== key) break;
        if (shaftInteriorMask[nIdx] && entry.role === "shaft") break;
        bw++;
      }

      let bd = 1;
      outer: while (z + bd < h) {
        const rowOff = (z + bd) * w;
        for (let dx = 0; dx < bw; dx++) {
          const nIdx = rowOff + x + dx;
          if (visited[nIdx] || layer.grid[nIdx] !== key) break outer;
          if (shaftInteriorMask[nIdx] && entry.role === "shaft") break outer;
        }
        bd++;
      }

      for (let dz = 0; dz < bd; dz++) {
        const rowOff = (z + dz) * w;
        for (let dx = 0; dx < bw; dx++) {
          visited[rowOff + x + dx] = 1;
        }
      }

      boxes.push({ x, z, bw, bd, key, entry });
    }
  }

  return boxes;
}

function createGeoBuilder() {
  return { positions: [], normals: [], colors: [], indices: [] };
}

function appendBox(buf, x0, y0, z0, x1, y1, z1, r, g, b) {
  if (x1 <= x0 || y1 <= y0 || z1 <= z0) return;

  const topR = Math.min(1, r * 1.06);
  const topG = Math.min(1, g * 1.06);
  const topB = Math.min(1, b * 1.06);
  const sideR = r * 0.94;
  const sideG = g * 0.94;
  const sideB = b * 0.94;
  const botR = r * 0.78;
  const botG = g * 0.78;
  const botB = b * 0.78;

  const pushQuad = (v0, v1, v2, v3, nx, ny, nz, cr, cg, cb) => {
    const base = buf.positions.length / 3;
    buf.positions.push(
      v0[0], v0[1], v0[2],
      v1[0], v1[1], v1[2],
      v2[0], v2[1], v2[2],
      v3[0], v3[1], v3[2]
    );
    for (let i = 0; i < 4; i++) {
      buf.normals.push(nx, ny, nz);
      buf.colors.push(cr, cg, cb);
    }
    buf.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  pushQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, topR, topG, topB);
  pushQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, botR, botG, botB);
  pushQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, r, g, b);
  pushQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, r, g, b);
  pushQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, sideR, sideG, sideB);
  pushQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, sideR, sideG, sideB);
}

// Детализированная 3D-дверь: порог, коробка, тонкое полотно, ручки и верхняя перемычка в цвет стены
function appendDetailedDoor(opaqueBuf, x, z, H, layer, dims, palette, doorColor, lintelColor, dimFactor) {
  const w = dims.x;
  const h = dims.z;

  const getEntry = (nx, nz) => {
    if (nx < 0 || nz < 0 || nx >= w || nz >= h) return null;
    const k = layer.grid[nz * w + nx];
    return k && k !== "." ? palette[k] : null;
  };

  const eW = getEntry(x - 1, z);
  const eE = getEntry(x + 1, z);
  const eN = getEntry(x, z - 1);
  const eS = getEntry(x, z + 1);

  const scoreX = (isWallLikeEntry(eW) || isDoorEntry(eW) ? 1 : 0) + (isWallLikeEntry(eE) || isDoorEntry(eE) ? 1 : 0);
  const scoreZ = (isWallLikeEntry(eN) || isDoorEntry(eN) ? 1 : 0) + (isWallLikeEntry(eS) || isDoorEntry(eS) ? 1 : 0);
  const alongX = scoreX >= scoreZ;

  const yBase = H >= 2 ? 1.0 : 0;
  const doorTop = H >= 4 ? 3.0 : H >= 3 ? 2.65 : H;

  const dr = doorColor.r;
  const dg = doorColor.g;
  const db = doorColor.b;
  const fr = dr * 0.65;
  const fg = dg * 0.65;
  const fb = db * 0.65;
  const thr = 0.45 * dimFactor;
  const thg = 0.47 * dimFactor;
  const thb = 0.50 * dimFactor;
  const hr = 0.92 * dimFactor;
  const hg = 0.78 * dimFactor;
  const hb = 0.25 * dimFactor;

  // Порог (плита пола под дверью)
  if (yBase > 0) {
    appendBox(opaqueBuf, x, 0, z, x + 1, yBase, z + 1, thr, thg, thb);
  }

  // Коробка, полотно и ручки с обеих сторон
  if (alongX) {
    // Косяки слева/справа и верхняя рама
    appendBox(opaqueBuf, x, yBase, z + 0.08, x + 0.1, doorTop, z + 0.92, fr, fg, fb);
    appendBox(opaqueBuf, x + 0.9, yBase, z + 0.08, x + 1, doorTop, z + 0.92, fr, fg, fb);
    appendBox(opaqueBuf, x + 0.1, doorTop - 0.1, z + 0.08, x + 0.9, doorTop, z + 0.92, fr, fg, fb);
    // Тонкое дверное полотно
    appendBox(opaqueBuf, x + 0.1, yBase, z + 0.41, x + 0.9, doorTop - 0.1, z + 0.59, dr, dg, db);
    // Филёнка (объёмный рельеф полотна)
    if (doorTop - yBase >= 1.5) {
      appendBox(opaqueBuf, x + 0.22, yBase + 0.25, z + 0.38, x + 0.78, yBase + 0.85, z + 0.62, dr * 0.86, dg * 0.86, db * 0.86);
      appendBox(opaqueBuf, x + 0.22, yBase + 1.05, z + 0.38, x + 0.78, doorTop - 0.25, z + 0.62, dr * 0.86, dg * 0.86, db * 0.86);
    }
    // Ручка с обеих сторон
    const hy = yBase + (doorTop - yBase) * 0.46;
    appendBox(opaqueBuf, x + 0.72, hy - 0.05, z + 0.31, x + 0.84, hy + 0.05, z + 0.69, hr, hg, hb);
  } else {
    appendBox(opaqueBuf, x + 0.08, yBase, z, x + 0.92, doorTop, z + 0.1, fr, fg, fb);
    appendBox(opaqueBuf, x + 0.08, yBase, z + 0.9, x + 0.92, doorTop, z + 1, fr, fg, fb);
    appendBox(opaqueBuf, x + 0.08, doorTop - 0.1, z + 0.1, x + 0.92, doorTop, z + 0.9, fr, fg, fb);
    appendBox(opaqueBuf, x + 0.41, yBase, z + 0.1, x + 0.59, doorTop - 0.1, z + 0.9, dr, dg, db);
    if (doorTop - yBase >= 1.5) {
      appendBox(opaqueBuf, x + 0.38, yBase + 0.25, z + 0.22, x + 0.62, yBase + 0.85, z + 0.78, dr * 0.86, dg * 0.86, db * 0.86);
      appendBox(opaqueBuf, x + 0.38, yBase + 1.05, z + 0.22, x + 0.62, doorTop - 0.25, z + 0.78, dr * 0.86, dg * 0.86, db * 0.86);
    }
    const hy = yBase + (doorTop - yBase) * 0.46;
    appendBox(opaqueBuf, x + 0.31, hy - 0.05, z + 0.72, x + 0.69, hy + 0.05, z + 0.84, hr, hg, hb);
  }

  // Верхняя перемычка стены над дверью до потолка этажа
  if (H > doorTop + 0.02) {
    appendBox(opaqueBuf, x, doorTop, z, x + 1, H, z + 1, lintelColor.r, lintelColor.g, lintelColor.b);
  }
}

function detectShaftOpenSide(sh, layer, dims, palette) {
  const w = dims.x;
  const h = dims.z;

  const isOpen = (x, z) => {
    if (x < 0 || z < 0 || x >= w || z >= h) return false;
    const k = layer.grid[z * w + x];
    if (!k || k === ".") return true;
    const e = palette[k];
    if (!e) return true;
    return e.role === "air" || e.role === "floor" || e.role === "road" || isDoorEntry(e);
  };

  let north = 0;
  let south = 0;
  let west = 0;
  let east = 0;

  for (let x = sh.x1; x <= sh.x2; x++) {
    if (isOpen(x, sh.z1 - 1) || isOpen(x, sh.z1 - 2)) north++;
    if (isOpen(x, sh.z2 + 1) || isOpen(x, sh.z2 + 2)) south++;
  }
  for (let z = sh.z1; z <= sh.z2; z++) {
    if (isOpen(sh.x1 - 1, z) || isOpen(sh.x1 - 2, z)) west++;
    if (isOpen(sh.x2 + 1, z) || isOpen(sh.x2 + 2, z)) east++;
  }

  const best = Math.max(north, south, west, east);
  if (best === 0) return "south";
  if (south === best) return "south";
  if (north === best) return "north";
  if (west === best) return "west";
  return "east";
}

// Объёмная 3D-геометрия внутри шахт: лестницы, лифты, эскалаторы, пандусы
function appendShaftDetail(opaqueBuf, glassBuf, sh, H, layer, dims, palette, dimFactor) {
  const x0 = sh.x1;
  const x1 = sh.x2 + 1;
  const z0 = sh.z1;
  const z1 = sh.z2 + 1;
  const sw = x1 - x0;
  const sd = z1 - z0;
  const label = String(sh.label || "").toLowerCase();
  const yBase = H >= 2 ? 1.0 : 0.0;
  const yTop = H;
  const rise = Math.max(0.5, yTop - yBase);

  const c = (r, g, b) => [r * dimFactor, g * dimFactor, b * dimFactor];

  // 1. ЭСКАЛАТОР
  if (/(эскалатор|escalator)/.test(label)) {
    const alongX = sw >= sd;
    const len = alongX ? sw : sd;
    const cross = alongX ? sd : sw;
    const pad = Math.min(0.8, len * 0.18);
    const runLen = Math.max(1, len - pad * 2);
    const steps = Math.max(6, Math.round(rise * 2.5));

    const [sr, sg, sb] = c(0.45, 0.49, 0.55);
    const [dr, dg, db] = c(0.22, 0.25, 0.30);
    const [br, bg, bb] = c(0.16, 0.18, 0.22);
    const [gr, gg, gb] = c(0.55, 0.78, 0.90);

    // Нижняя и верхняя площадки эскалатора
    if (alongX) {
      appendBox(opaqueBuf, x0, 0, z0, x0 + pad, yBase, z1, sr, sg, sb);
      appendBox(opaqueBuf, x1 - pad, Math.max(0, yTop - 0.5), z0, x1, yTop, z1, sr, sg, sb);
    } else {
      appendBox(opaqueBuf, x0, 0, z0, x1, yBase, z0 + pad, sr, sg, sb);
      appendBox(opaqueBuf, x0, Math.max(0, yTop - 0.5), z1 - pad, x1, yTop, z1, sr, sg, sb);
    }

    // Ступени и балюстрады
    const lanes = cross >= 4 ? 2 : 1;
    const dividers = lanes === 2 ? [0, 0.5, 1] : [0, 1];

    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const sy1 = yBase + t1 * rise;
      const sy0 = Math.max(0, sy1 - 0.55);

      if (alongX) {
        const sx0 = x0 + pad + t0 * runLen;
        const sx1 = x0 + pad + t1 * runLen + 0.02;
        appendBox(opaqueBuf, sx0, sy0, z0 + 0.15, sx1, sy1, z1 - 0.15, i % 2 === 0 ? sr : dr, i % 2 === 0 ? sg : dg, i % 2 === 0 ? sb : db);
        dividers.forEach((f) => {
          const cz = z0 + f * (sd - 0.22) + 0.11;
          appendBox(glassBuf, sx0, sy1, cz - 0.06, sx1, sy1 + 0.78, cz + 0.06, gr, gg, gb);
          appendBox(opaqueBuf, sx0, sy1 + 0.78, cz - 0.11, sx1, sy1 + 0.92, cz + 0.11, br, bg, bb);
        });
      } else {
        const sz0 = z0 + pad + t0 * runLen;
        const sz1 = z0 + pad + t1 * runLen + 0.02;
        appendBox(opaqueBuf, x0 + 0.15, sy0, sz0, x1 - 0.15, sy1, sz1, i % 2 === 0 ? sr : dr, i % 2 === 0 ? sg : dg, i % 2 === 0 ? sb : db);
        dividers.forEach((f) => {
          const cx = x0 + f * (sw - 0.22) + 0.11;
          appendBox(glassBuf, cx - 0.06, sy1, sz0, cx + 0.06, sy1 + 0.78, sz1, gr, gg, gb);
          appendBox(opaqueBuf, cx - 0.11, sy1 + 0.78, sz0, cx + 0.11, sy1 + 0.92, sz1, br, bg, bb);
        });
      }
    }
    return;
  }

  // 2. РАМПА / ПАНДУС
  if (/(рамп|пандус|въезд|выезд|ramp)/.test(label)) {
    const alongX = sw >= sd;
    const len = alongX ? sw : sd;
    const cross = alongX ? sd : sw;
    const segs = Math.max(8, Math.round(rise * 3));
    const [ar, ag, ab] = c(0.32, 0.35, 0.40);
    const [cr, cg, cb] = c(0.62, 0.65, 0.70);
    const [yr, yg, yb] = c(0.92, 0.74, 0.14);

    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const sy1 = yBase + t1 * rise;
      const sy0 = Math.max(0, sy1 - 0.6);

      if (alongX) {
        const sx0 = x0 + t0 * len;
        const sx1 = x0 + t1 * len + 0.02;
        appendBox(opaqueBuf, sx0, sy0, z0, sx1, sy1, z1, ar, ag, ab);
        appendBox(opaqueBuf, sx0, sy1, z0, sx1, sy1 + 0.35, z0 + 0.22, cr, cg, cb);
        appendBox(opaqueBuf, sx0, sy1, z1 - 0.22, sx1, sy1 + 0.35, z1, cr, cg, cb);
        if (cross >= 4 && i % 2 === 0) {
          const midZ = (z0 + z1) / 2;
          appendBox(opaqueBuf, sx0, sy1, midZ - 0.08, sx1, sy1 + 0.05, midZ + 0.08, yr, yg, yb);
        }
      } else {
        const sz0 = z0 + t0 * len;
        const sz1 = z0 + t1 * len + 0.02;
        appendBox(opaqueBuf, x0, sy0, sz0, x1, sy1, sz1, ar, ag, ab);
        appendBox(opaqueBuf, x0, sy1, sz0, x0 + 0.22, sy1 + 0.35, sz1, cr, cg, cb);
        appendBox(opaqueBuf, x1 - 0.22, sy1, sz0, x1, sy1 + 0.35, sz1, cr, cg, cb);
        if (cross >= 4 && i % 2 === 0) {
          const midX = (x0 + x1) / 2;
          appendBox(opaqueBuf, midX - 0.08, sy1, sz0, midX + 0.08, sy1 + 0.05, sz1, yr, yg, yb);
        }
      }
    }
    return;
  }

  // 3. ЛИФТ
  if (/(лифт|lift|elev)/.test(label)) {
    const openSide = detectShaftOpenSide(sh, layer, dims, palette);
    const pad = Math.min(0.22, Math.min(sw, sd) * 0.14);
    const cx0 = x0 + pad;
    const cx1 = x1 - pad;
    const cz0 = z0 + pad;
    const cz1 = z1 - pad;
    const cabY0 = yBase;
    const cabY1 = Math.min(H - 0.25, yBase + Math.min(2.6, rise));
    const midX = (x0 + x1) / 2;
    const midZ = (z0 + z1) / 2;

    const [floorR, floorG, floorB] = c(0.24, 0.27, 0.32);
    const [cabR, cabG, cabB] = c(0.50, 0.54, 0.60);
    const [doorR, doorG, doorB] = c(0.76, 0.80, 0.85);
    const [railR, railG, railB] = c(0.28, 0.31, 0.36);
    const [indR, indG, indB] = c(0.98, 0.78, 0.12);

    // Основание шахты
    appendBox(opaqueBuf, x0, 0, z0, x1, Math.min(0.95, yBase), z1, floorR, floorG, floorB);

    // Стальные направляющие по всей высоте шахты
    if (openSide === "north" || openSide === "south") {
      appendBox(opaqueBuf, x0 + 0.04, 0, midZ - 0.1, x0 + 0.18, H, midZ + 0.1, railR, railG, railB);
      appendBox(opaqueBuf, x1 - 0.18, 0, midZ - 0.1, x1 - 0.04, H, midZ + 0.1, railR, railG, railB);
    } else {
      appendBox(opaqueBuf, midX - 0.1, 0, z0 + 0.04, midX + 0.1, H, z0 + 0.18, railR, railG, railB);
      appendBox(opaqueBuf, midX - 0.1, 0, z1 - 0.18, midX + 0.1, H, z1 - 0.04, railR, railG, railB);
    }

    // Кабина лифта
    if (cabY1 > cabY0 + 0.3) {
      appendBox(opaqueBuf, cx0, cabY0, cz0, cx1, cabY1, cz1, cabR, cabG, cabB);
      // Тёмный пояс крыши кабины
      appendBox(opaqueBuf, cx0 - 0.03, cabY1 - 0.18, cz0 - 0.03, cx1 + 0.03, cabY1, cz1 + 0.03, railR, railG, railB);

      // Раздвижные стальные двери и индикатор этажа со стороны входа
      const dTop = cabY1 - 0.32;
      const dSpanX = (cx1 - cx0) * 0.36;
      const dSpanZ = (cz1 - cz0) * 0.36;

      if (openSide === "south") {
        appendBox(opaqueBuf, midX - dSpanX, cabY0 + 0.05, cz1, midX - 0.04, dTop, cz1 + 0.08, doorR, doorG, doorB);
        appendBox(opaqueBuf, midX + 0.04, cabY0 + 0.05, cz1, midX + dSpanX, dTop, cz1 + 0.08, doorR, doorG, doorB);
        appendBox(opaqueBuf, midX - 0.25, dTop + 0.06, cz1, midX + 0.25, dTop + 0.2, cz1 + 0.1, indR, indG, indB);
      } else if (openSide === "north") {
        appendBox(opaqueBuf, midX - dSpanX, cabY0 + 0.05, cz0 - 0.08, midX - 0.04, dTop, cz0, doorR, doorG, doorB);
        appendBox(opaqueBuf, midX + 0.04, cabY0 + 0.05, cz0 - 0.08, midX + dSpanX, dTop, cz0, doorR, doorG, doorB);
        appendBox(opaqueBuf, midX - 0.25, dTop + 0.06, cz0 - 0.1, midX + 0.25, dTop + 0.2, cz0, indR, indG, indB);
      } else if (openSide === "east") {
        appendBox(opaqueBuf, cx1, cabY0 + 0.05, midZ - dSpanZ, cx1 + 0.08, dTop, midZ - 0.04, doorR, doorG, doorB);
        appendBox(opaqueBuf, cx1, cabY0 + 0.05, midZ + 0.04, cx1 + 0.08, dTop, midZ + dSpanZ, doorR, doorG, doorB);
        appendBox(opaqueBuf, cx1, dTop + 0.06, midZ - 0.25, cx1 + 0.1, dTop + 0.2, midZ + 0.25, indR, indG, indB);
      } else {
        appendBox(opaqueBuf, cx0 - 0.08, cabY0 + 0.05, midZ - dSpanZ, cx0, dTop, midZ - 0.04, doorR, doorG, doorB);
        appendBox(opaqueBuf, cx0 - 0.08, cabY0 + 0.05, midZ + 0.04, cx0, dTop, midZ + dSpanZ, doorR, doorG, doorB);
        appendBox(opaqueBuf, cx0 - 0.1, dTop + 0.06, midZ - 0.25, cx0, dTop + 0.2, midZ + 0.25, indR, indG, indB);
      }

      // Несущие тросы от крыши кабины вверх
      if (H > cabY1 + 0.1) {
        appendBox(opaqueBuf, midX - 0.16, cabY1, midZ - 0.04, midX - 0.08, H, midZ + 0.04, railR, railG, railB);
        appendBox(opaqueBuf, midX + 0.08, cabY1, midZ - 0.04, midX + 0.16, H, midZ + 0.04, railR, railG, railB);
      }
    }
    return;
  }

  // 4. ЛЕСТНИЦА (по умолчанию для всех остальных шахт)
  const [stR, stG, stB] = c(0.68, 0.71, 0.75);
  const [st2R, st2G, st2B] = c(0.58, 0.61, 0.66);
  const [hrR, hrG, hrB] = c(0.26, 0.29, 0.34);

  const drawFlightX = (fx0, fx1, fz0, fz1, y0, y1, reverse) => {
    const steps = Math.max(4, Math.round(Math.abs(y1 - y0) * 2.2));
    const dx = (fx1 - fx0) / steps;
    for (let i = 0; i < steps; i++) {
      const idx = reverse ? steps - 1 - i : i;
      const sx0 = fx0 + idx * dx;
      const sx1 = sx0 + dx + 0.01;
      const sy1 = y0 + ((i + 1) / steps) * (y1 - y0);
      const sy0 = Math.max(0, sy1 - 0.55);
      const even = i % 2 === 0;
      appendBox(opaqueBuf, sx0, sy0, fz0, sx1, sy1, fz1, even ? stR : st2R, even ? stG : st2G, even ? stB : st2B);
    }
  };

  const drawFlightZ = (fx0, fx1, fz0, fz1, y0, y1, reverse) => {
    const steps = Math.max(4, Math.round(Math.abs(y1 - y0) * 2.2));
    const dz = (fz1 - fz0) / steps;
    for (let i = 0; i < steps; i++) {
      const idx = reverse ? steps - 1 - i : i;
      const sz0 = fz0 + idx * dz;
      const sz1 = sz0 + dz + 0.01;
      const sy1 = y0 + ((i + 1) / steps) * (y1 - y0);
      const sy0 = Math.max(0, sy1 - 0.55);
      const even = i % 2 === 0;
      appendBox(opaqueBuf, fx0, sy0, sz0, fx1, sy1, sz1, even ? stR : st2R, even ? stG : st2G, even ? stB : st2B);
    }
  };

  if (sw >= 3 && sd >= 3) {
    // Двухмаршевая П-образная лестница с промежуточной площадкой
    const yMid = yBase + rise * 0.5;
    if (sw >= sd) {
      const landW = Math.min(1.3, sw * 0.32);
      const midZ = (z0 + z1) / 2;
      // Промежуточная площадка
      appendBox(opaqueBuf, x1 - landW, Math.max(0, yMid - 0.35), z0, x1, yMid, z1, stR, stG, stB);
      // 1-й марш вверх к площадке, 2-й марш обратно на следующий этаж
      drawFlightX(x0, x1 - landW, z0, midZ - 0.1, yBase, yMid, false);
      drawFlightX(x0, x1 - landW, midZ + 0.1, z1, yMid, yTop, true);
      // Центральная перегородка/перила между маршами
      appendBox(opaqueBuf, x0, yBase, midZ - 0.08, x1 - landW, yTop - 0.1, midZ + 0.08, hrR, hrG, hrB);
    } else {
      const landD = Math.min(1.3, sd * 0.32);
      const midX = (x0 + x1) / 2;
      appendBox(opaqueBuf, x0, Math.max(0, yMid - 0.35), z1 - landD, x1, yMid, z1, stR, stG, stB);
      drawFlightZ(x0, midX - 0.1, z0, z1 - landD, yBase, yMid, false);
      drawFlightZ(midX + 0.1, x1, z0, z1 - landD, yMid, yTop, true);
      appendBox(opaqueBuf, midX - 0.08, yBase, z0, midX + 0.08, yTop - 0.1, z1 - landD, hrR, hrG, hrB);
    }
  } else if (sw >= sd) {
    drawFlightX(x0, x1, z0 + 0.1, z1 - 0.1, yBase, yTop, false);
    appendBox(opaqueBuf, x0, yBase, z0, x1, yBase + 0.9, z0 + 0.1, hrR, hrG, hrB);
    appendBox(opaqueBuf, x0, yBase, z1 - 0.1, x1, yBase + 0.9, z1, hrR, hrG, hrB);
  } else {
    drawFlightZ(x0 + 0.1, x1 - 0.1, z0, z1, yBase, yTop, false);
    appendBox(opaqueBuf, x0, yBase, z0, x0 + 0.1, yBase + 0.9, z1, hrR, hrG, hrB);
    appendBox(opaqueBuf, x1 - 0.1, yBase, z0, x1, yBase + 0.9, z1, hrR, hrG, hrB);
  }
}

function finalizeGeometry(THREE, buf) {
  if (buf.indices.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(buf.positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(buf.normals, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(buf.colors, 3));
  geo.setIndex(new THREE.Uint32BufferAttribute(buf.indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

function createLabelSprite(THREE, text, opts = {}) {
  const {
    color = "#E2E8F0",
    bg = "rgba(21, 24, 31, 0.88)",
    border = "#3A4252",
    scale = 3.2
  } = opts;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  ctx.font = '700 44px "JetBrains Mono", monospace';
  const tw = Math.min(220, ctx.measureText(text).width + 36);
  const bx = (256 - tw) / 2;
  const by = 14;
  const bh = 68;

  ctx.fillStyle = bg;
  ctx.fillRect(bx, by, tw, bh);
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, tw, bh);

  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false
  });

  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale * (256 / 96), scale, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export async function createCad3DViewer(container, options = {}) {
  injectStyles();

  container.classList.add("cad3d-container");
  container.innerHTML = `
    <div class="cad3d-loading" id="cad3dLoading">Загрузка 3D-движка (Three.js)...</div>
    <div class="cad3d-bar" id="cad3dBar">
      <button type="button" class="cad3d-btn is-active" data-c3d-slice="all">Всё</button>
      <button type="button" class="cad3d-btn" data-c3d-slice="upto">До слоя</button>
      <button type="button" class="cad3d-btn" data-c3d-slice="single">1 слой</button>
      <span class="cad3d-sep"></span>
      <button type="button" class="cad3d-btn" id="c3dBasementBtn" hidden>Подвал</button>
      <button type="button" class="cad3d-btn is-active" id="c3dGridBtn">Сетка 3D</button>
      <button type="button" class="cad3d-btn cad3d-btn--crimson" id="c3dShaftsBtn">Шахты</button>
      <button type="button" class="cad3d-btn" id="c3dEdgesBtn">Контуры</button>
      <button type="button" class="cad3d-btn" id="c3dResetBtn">Сброс</button>
    </div>
    <div class="cad3d-hud">
      <div class="cad3d-stepper">
        <button type="button" class="cad3d-btn" id="c3dPrevLayer">◀</button>
        <span class="cad3d-layer-label" id="c3dLayerLabel">—</span>
        <button type="button" class="cad3d-btn" id="c3dNextLayer">▶</button>
      </div>
      <span class="cad3d-meta" id="c3dMeta">1 палец: вращать · 2: зум/сдвиг</span>
    </div>
  `;

  const loadingEl = container.querySelector("#cad3dLoading");
  const barEl = container.querySelector("#cad3dBar");
  const layerLabelEl = container.querySelector("#c3dLayerLabel");
  const basementBtn = container.querySelector("#c3dBasementBtn");
  const gridBtn = container.querySelector("#c3dGridBtn");
  const shaftsBtn = container.querySelector("#c3dShaftsBtn");
  const edgesBtn = container.querySelector("#c3dEdgesBtn");
  const resetBtn = container.querySelector("#c3dResetBtn");
  const prevLayerBtn = container.querySelector("#c3dPrevLayer");
  const nextLayerBtn = container.querySelector("#c3dNextLayer");

  let THREE;
  try {
    THREE = await loadThree();
  } catch (err) {
    loadingEl.textContent = "Не удалось загрузить Three.js (проверьте интернет).";
    throw err;
  }

  loadingEl.hidden = true;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x1a1d24, 1);
  renderer.domElement.className = "cad3d-canvas";
  container.insertBefore(renderer.domElement, barEl);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 4000);

  const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x334155, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 0.95);
  sunLight.position.set(160, 260, 120);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.42);
  fillLight.position.set(-140, 120, -160);
  scene.add(fillLight);

  // Общие материалы
  const opaqueMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glassMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.56,
    depthWrite: false
  });
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xee225a,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x0f1218,
    transparent: true,
    opacity: 0.42
  });
  const basePlaneMat = new THREE.MeshBasicMaterial({ color: 0x15181f, side: THREE.DoubleSide });
  const baseGridMat = new THREE.LineBasicMaterial({ color: 0x3a4252 });
  const rulerAxisMat = new THREE.LineBasicMaterial({ color: 0xffc400 });
  const rulerMajorMat = new THREE.LineBasicMaterial({
    color: 0x475569,
    transparent: true,
    opacity: 0.55
  });
  const rulerLevelMat = new THREE.LineBasicMaterial({
    color: 0xffc400,
    transparent: true,
    opacity: 0.25
  });

  const SHARED_MATS = new Set([
    opaqueMat, glassMat, shaftMat, edgeMat,
    basePlaneMat, baseGridMat, rulerAxisMat, rulerMajorMat, rulerLevelMat
  ]);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const baseGroup = new THREE.Group();
  scene.add(baseGroup);

  const grid3dGroup = new THREE.Group();
  scene.add(grid3dGroup);

  let groundPlaneMesh = null;
  let gridBelowGroup = null;

  const viewState = {
    model: null,
    activeLayerIdx: 0,
    highlightKey: null,
    sliceMode: "all", // "all" | "upto" | "single"
    hasBasement: false,
    showBasement: false,
    showGrid3D: true,
    showShafts: false,
    showEdges: false,
    visible: false,
    rafId: 0,
    layerEntries: [],
    basementDepth: 0,
    aboveGroundHeight: 10
  };

  const cam = {
    target: new THREE.Vector3(20, 10, 20),
    desiredTarget: new THREE.Vector3(20, 10, 20),
    theta: Math.PI * 0.25,
    phi: Math.PI * 0.34,
    radius: 120,
    desiredTheta: Math.PI * 0.25,
    desiredPhi: Math.PI * 0.34,
    desiredRadius: 120,
    minRadius: 8,
    maxRadius: 1200
  };

  function updateCameraTransform(immediate = false) {
    const k = immediate ? 1 : 0.22;
    cam.theta += (cam.desiredTheta - cam.theta) * k;
    cam.phi += (cam.desiredPhi - cam.phi) * k;
    cam.radius += (cam.desiredRadius - cam.radius) * k;
    cam.target.lerp(cam.desiredTarget, k);

    const sinPhi = Math.sin(cam.phi);
    const x = cam.target.x + cam.radius * sinPhi * Math.sin(cam.theta);
    const y = cam.target.y + cam.radius * Math.cos(cam.phi);
    const z = cam.target.z + cam.radius * sinPhi * Math.cos(cam.theta);

    camera.position.set(x, y, z);
    camera.lookAt(cam.target);
  }

  function resetCamera(immediate = false) {
    if (!viewState.model) return;
    const { x: w, z: h } = viewState.model.dimensions;
    const yMin = viewState.hasBasement && viewState.showBasement ? -viewState.basementDepth : 0;
    const yMax = Math.max(1, viewState.aboveGroundHeight);
    const spanY = Math.max(1, yMax - yMin);
    const diag = Math.hypot(w, h, spanY);

    cam.minRadius = Math.max(6, diag * 0.04);
    cam.maxRadius = Math.max(300, diag * 3.8);
    camera.near = Math.max(0.5, diag * 0.002);
    camera.far = Math.max(2000, diag * 8);
    camera.updateProjectionMatrix();

    cam.desiredTarget.set(w / 2, yMin + spanY * 0.42, h / 2);
    cam.desiredTheta = Math.PI * 0.24;
    cam.desiredPhi = Math.PI * 0.33;
    cam.desiredRadius = Math.max(28, diag * 0.92);

    if (immediate) updateCameraTransform(true);
  }

  function panCamera(dxPx, dyPx) {
    const rect = renderer.domElement.getBoundingClientRect();
    const hPx = Math.max(1, rect.height);
    const worldPerPx = (2 * cam.radius * Math.tan((camera.fov * Math.PI) / 360)) / hPx;

    const forward = new THREE.Vector3().subVectors(cam.target, camera.position).normalize();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();

    cam.desiredTarget.addScaledVector(right, -dxPx * worldPerPx);
    cam.desiredTarget.addScaledVector(up, dyPx * worldPerPx);
  }

  function disposeGroup(group) {
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    group.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material && !SHARED_MATS.has(obj.material)) {
        mats.add(obj.material);
        if (obj.material.map) texs.add(obj.material.map);
      }
    });
    geos.forEach((g) => g.dispose());
    texs.forEach((t) => t.dispose());
    mats.forEach((m) => m.dispose());
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  function buildBaseGrid(w, h) {
    disposeGroup(baseGroup);

    const planeGeo = new THREE.PlaneGeometry(w, h);
    groundPlaneMesh = new THREE.Mesh(planeGeo, basePlaneMat);
    groundPlaneMesh.rotation.x = -Math.PI / 2;
    groundPlaneMesh.position.set(w / 2, -0.08, h / 2);
    baseGroup.add(groundPlaneMesh);

    const step = Math.max(w, h) > 160 ? 20 : Math.max(w, h) > 60 ? 10 : 5;
    const pts = [];
    for (let x = 0; x <= w; x += step) {
      pts.push(x, -0.02, 0, x, -0.02, h);
    }
    for (let z = 0; z <= h; z += step) {
      pts.push(0, -0.02, z, w, -0.02, z);
    }
    pts.push(0, -0.01, 0, w, -0.01, 0);
    pts.push(w, -0.01, 0, w, -0.01, h);
    pts.push(w, -0.01, h, 0, -0.01, h);
    pts.push(0, -0.01, h, 0, -0.01, 0);

    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    baseGroup.add(new THREE.LineSegments(gridGeo, baseGridMat));
  }

  // 3D-сетка и вертикальная шкала высот (X, Y, Z) в блоках
  function build3DMeasurementGrid(w, h, basementDepth, aboveHeight) {
    disposeGroup(grid3dGroup);

    const aboveGroup = new THREE.Group();
    gridBelowGroup = new THREE.Group();
    grid3dGroup.add(aboveGroup);
    grid3dGroup.add(gridBelowGroup);

    const maxPlan = Math.max(w, h);
    const planStep = maxPlan > 180 ? 25 : maxPlan > 80 ? 20 : maxPlan > 35 ? 10 : 5;
    const yLabelStep = aboveHeight > 80 ? 10 : 5;
    const spriteScale = Math.max(1.8, Math.min(5.2, maxPlan * 0.03));

    const makeLines = (pts, mat) => {
      if (pts.length === 0) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      return new THREE.LineSegments(geo, mat);
    };

    // 1. Вертикальная жёлтая ось Y в углу (-2, Y, -2) + деления каждого блока
    const axisAbovePts = [-2, 0, -2, -2, aboveHeight, -2];
    const gridAbovePts = [];
    const levelAbovePts = [];

    for (let y = 0; y <= aboveHeight; y++) {
      const isMajor = y % 5 === 0 || y === aboveHeight;
      const tick = isMajor ? 1.4 : 0.5;
      axisAbovePts.push(-2, y, -2, -2 + tick, y, -2);
      axisAbovePts.push(-2, y, -2, -2, y, -2 + tick);

      if (y > 0 && y % yLabelStep === 0) {
        // Задняя стеновая сетка по высоте на плоскостях X=0 и Z=0
        gridAbovePts.push(0, y, 0, w, y, 0);
        gridAbovePts.push(0, y, 0, 0, y, h);
      }
    }

    // Вертикальные линии стеновой сетки по шагу planStep
    for (let x = 0; x <= w; x += planStep) {
      gridAbovePts.push(x, 0, 0, x, aboveHeight, 0);
    }
    gridAbovePts.push(w, 0, 0, w, aboveHeight, 0);
    for (let z = 0; z <= h; z += planStep) {
      gridAbovePts.push(0, 0, z, 0, aboveHeight, z);
    }
    gridAbovePts.push(0, 0, h, 0, aboveHeight, h);

    // Линии границ слоёв (этажей)
    viewState.layerEntries.forEach((entry) => {
      if (entry.yEnd > 0) {
        levelAbovePts.push(0, entry.yEnd, 0, w, entry.yEnd, 0);
        levelAbovePts.push(0, entry.yEnd, 0, 0, entry.yEnd, h);
      }
    });

    aboveGroup.add(makeLines(axisAbovePts, rulerAxisMat));
    const gmAbove = makeLines(gridAbovePts, rulerMajorMat);
    if (gmAbove) aboveGroup.add(gmAbove);
    const lmAbove = makeLines(levelAbovePts, rulerLevelMat);
    if (lmAbove) aboveGroup.add(lmAbove);

    // Подписи высот Y (над землёй)
    for (let y = 0; y <= aboveHeight; y += yLabelStep) {
      const sp = createLabelSprite(THREE, `Y:${y}`, {
        color: y === 0 ? "#FFC400" : "#E2E8F0",
        border: y === 0 ? "#FFC400" : "#475569",
        scale: spriteScale
      });
      sp.position.set(-2 - spriteScale * 1.4, y, -2);
      aboveGroup.add(sp);
    }
    if (aboveHeight % yLabelStep !== 0) {
      const spTop = createLabelSprite(THREE, `Y:${aboveHeight}`, {
        color: "#FFC400",
        border: "#FFC400",
        scale: spriteScale
      });
      spTop.position.set(-2 - spriteScale * 1.4, aboveHeight, -2);
      aboveGroup.add(spTop);
    }

    // Подписи координат X и Z по периметру земли Y=0
    for (let x = planStep; x < w; x += planStep) {
      const sp = createLabelSprite(THREE, `${x}`, { color: "#94A3B8", scale: spriteScale * 0.82 });
      sp.position.set(x, 0.2, h + 3.2);
      aboveGroup.add(sp);
    }
    const spXEnd = createLabelSprite(THREE, `X:${w}`, { color: "#FFC400", border: "#FFC400", scale: spriteScale * 0.92 });
    spXEnd.position.set(w, 0.2, h + 3.6);
    aboveGroup.add(spXEnd);

    for (let z = planStep; z < h; z += planStep) {
      const sp = createLabelSprite(THREE, `${z}`, { color: "#94A3B8", scale: spriteScale * 0.82 });
      sp.position.set(w + 3.6, 0.2, z);
      aboveGroup.add(sp);
    }
    const spZEnd = createLabelSprite(THREE, `Z:${h}`, { color: "#FFC400", border: "#FFC400", scale: spriteScale * 0.92 });
    spZEnd.position.set(w + 4.0, 0.2, h);
    aboveGroup.add(spZEnd);

    // 2. Подземная часть шкалы Y (показывается только когда виден подвал)
    if (basementDepth > 0) {
      const axisBelowPts = [-2, 0, -2, -2, -basementDepth, -2];
      const gridBelowPts = [];
      for (let y = -1; y >= -basementDepth; y--) {
        const isMajor = Math.abs(y) % 5 === 0 || y === -basementDepth;
        const tick = isMajor ? 1.4 : 0.5;
        axisBelowPts.push(-2, y, -2, -2 + tick, y, -2);
        axisBelowPts.push(-2, y, -2, -2, y, -2 + tick);
        if (Math.abs(y) % 5 === 0 || y === -basementDepth) {
          gridBelowPts.push(0, y, 0, w, y, 0);
          gridBelowPts.push(0, y, 0, 0, y, h);
          const sp = createLabelSprite(THREE, `Y:${y}`, {
            color: "#EE225A",
            border: "#EE225A",
            scale: spriteScale
          });
          sp.position.set(-2 - spriteScale * 1.4, y, -2);
          gridBelowGroup.add(sp);
        }
      }
      gridBelowGroup.add(makeLines(axisBelowPts, rulerAxisMat));
      const gmBelow = makeLines(gridBelowPts, rulerMajorMat);
      if (gmBelow) gridBelowGroup.add(gmBelow);
    }
  }

  function ensureEdgesForAll() {
    viewState.layerEntries.forEach((entry) => {
      if (entry.edgeMeshes.length > 0 || !entry.opaqueGeo) return;
      const edgesGeo = new THREE.EdgesGeometry(entry.opaqueGeo, 35);
      entry.sliceGroups.forEach((sg) => {
        const lines = new THREE.LineSegments(edgesGeo, edgeMat);
        lines.visible = viewState.showEdges;
        sg.add(lines);
        entry.edgeMeshes.push(lines);
      });
    });
  }

  function updateVisibility() {
    if (!viewState.model) return;
    const activeIdx = viewState.activeLayerIdx;
    const activeEntry = viewState.layerEntries[activeIdx];
    const activeIsUnderground = Boolean(activeEntry?.isUnderground);

    let anyBasementVisible = false;

    viewState.layerEntries.forEach((entry) => {
      let show = true;
      if (viewState.sliceMode === "single") {
        show = entry.layerIdx === activeIdx;
      } else if (viewState.sliceMode === "upto") {
        show = entry.layerIdx <= activeIdx && (activeIsUnderground || !entry.isUnderground || viewState.showBasement);
      } else {
        show = !entry.isUnderground || viewState.showBasement;
      }

      if (show && entry.isUnderground) anyBasementVisible = true;

      entry.sliceGroups.forEach((sg) => {
        sg.visible = show;
      });
      entry.shaftMeshes.forEach((sm) => {
        sm.visible = show && viewState.showShafts;
      });
      entry.edgeMeshes.forEach((em) => {
        em.visible = show && viewState.showEdges;
      });
    });

    if (groundPlaneMesh) {
      groundPlaneMesh.visible = !anyBasementVisible;
    }

    grid3dGroup.visible = viewState.showGrid3D;
    if (gridBelowGroup) {
      gridBelowGroup.visible = viewState.showGrid3D && anyBasementVisible;
    }

    basementBtn.hidden = !viewState.hasBasement;
    basementBtn.classList.toggle("is-active", viewState.showBasement);
    gridBtn.classList.toggle("is-active", viewState.showGrid3D);
    shaftsBtn.classList.toggle("is-active", viewState.showShafts);

    const activeLayer = viewState.model.layers[activeIdx];
    if (activeLayer && activeEntry) {
      layerLabelEl.textContent = `${activeLayer.name} (H:${activeLayer.height}×${activeLayer.repeat} · Y:${activeEntry.yStart}..${activeEntry.yEnd})`;
    }
  }

  function rebuildScene(keepCamera = false) {
    disposeGroup(rootGroup);
    viewState.layerEntries = [];

    const model = viewState.model;
    if (!model) return;

    const dims = model.dimensions;
    const palette = model.palette;
    const rawPalette = model.rawJson?.palette || {};
    const getColor = options.getBlockColorPair || (() => ({ base: "#8b929e" }));
    const tmpColor = new THREE.Color();
    const sillColor = new THREE.Color();
    const lintelColor = new THREE.Color();
    const hlKey = viewState.highlightKey;

    let basementDepth = 0;
    model.layers.forEach((layer) => {
      if (isUndergroundLayer(layer)) {
        basementDepth += Math.max(1, layer.height || 1) * Math.max(1, layer.repeat || 1);
      }
    });

    viewState.basementDepth = basementDepth;
    viewState.hasBasement = basementDepth > 0;

    let currentY = -basementDepth;

    model.layers.forEach((layer, layerIdx) => {
      const H = Math.max(1, layer.height || 1);
      const R = Math.max(1, layer.repeat || 1);
      const underground = isUndergroundLayer(layer);

      // Маска внутренних проёмов шахт (чтобы 3D-лестницы/лифты не перекрывались сплошным кубом)
      const shaftInteriorMask = new Uint8Array(dims.x * dims.z);
      if (Array.isArray(layer.shafts)) {
        layer.shafts.forEach((sh) => {
          for (let sz = sh.z1; sz <= sh.z2; sz++) {
            for (let sx = sh.x1; sx <= sh.x2; sx++) {
              if (sx >= 0 && sz >= 0 && sx < dims.x && sz < dims.z) {
                shaftInteriorMask[sz * dims.x + sx] = 1;
              }
            }
          }
        });
      }

      const boxes = greedyMeshLayer(layer, dims, palette, shaftInteriorMask);
      const domWallBlock = getDominantWallBlock(layer, palette);
      const domWallHex = domWallBlock ? getColor(domWallBlock, "wall").base : "#b8b094";

      const opaqueBuf = createGeoBuilder();
      const glassBuf = createGeoBuilder();
      const shaftBuf = createGeoBuilder();

      const findNeighborWallHex = (x, z) => {
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dx, dz] of dirs) {
          const nx = x + dx;
          const nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= dims.x || nz >= dims.z) continue;
          const nk = layer.grid[nz * dims.x + nx];
          const ne = nk && nk !== "." ? palette[nk] : null;
          if (ne && (ne.role === "wall" || ne.role === "partition" || ne.role === "column")) {
            return getColor(ne.block, ne.role).base;
          }
        }
        return domWallHex;
      };

      boxes.forEach(({ x, z, bw, bd, key, entry }) => {
        const rawEntry = rawPalette[key];
        const cls = classifyBlock3D(entry, rawEntry, H);
        const dimFactor = hlKey && key !== hlKey ? 0.28 : 1;

        if (hlKey && key === hlKey) {
          tmpColor.set("#FFC400");
        } else if (cls.kind === "shaft_wall") {
          tmpColor.set(getColor(entry.block, "wall").base);
          tmpColor.multiplyScalar(dimFactor);
        } else {
          tmpColor.set(getColor(entry.block, entry.role).base);
          tmpColor.multiplyScalar(dimFactor);
        }

        if (cls.kind === "door") {
          lintelColor.set(findNeighborWallHex(x, z));
          lintelColor.multiplyScalar(dimFactor);
          appendDetailedDoor(opaqueBuf, x, z, H, layer, dims, palette, tmpColor, lintelColor, dimFactor);
          return;
        }

        if (cls.kind === "water") {
          appendBox(glassBuf, x, 0, z, x + bw, cls.y1, z + bd, tmpColor.r, tmpColor.g, tmpColor.b);
          return;
        }

        if (cls.kind === "window") {
          let gx0 = x;
          let gx1 = x + bw;
          let gz0 = z;
          let gz1 = z + bd;
          if (bw === 1 && bd >= 1) {
            gx0 = x + 0.18;
            gx1 = x + 0.82;
          } else if (bd === 1 && bw > 1) {
            gz0 = z + 0.18;
            gz1 = z + 0.82;
          }

          if (H >= 3) {
            sillColor.set(domWallHex);
            sillColor.multiplyScalar(dimFactor);

            const sillH = 1;
            const lintelStart = H >= 4 ? H - 1 : H - 0.5;
            appendBox(opaqueBuf, x, 0, z, x + bw, sillH, z + bd, sillColor.r, sillColor.g, sillColor.b);
            appendBox(opaqueBuf, x, lintelStart, z, x + bw, H, z + bd, sillColor.r, sillColor.g, sillColor.b);
            appendBox(glassBuf, gx0, sillH, gz0, gx1, lintelStart, gz1, tmpColor.r, tmpColor.g, tmpColor.b);
          } else {
            appendBox(glassBuf, gx0, 0, gz0, gx1, H, gz1, tmpColor.r, tmpColor.g, tmpColor.b);
          }
          return;
        }

        appendBox(opaqueBuf, x, 0, z, x + bw, cls.y1, z + bd, tmpColor.r, tmpColor.g, tmpColor.b);
      });

      // Объёмная начинка шахт (лестницы, лифты, эскалаторы, пандусы) + опциональная розовая подсветка
      if (Array.isArray(layer.shafts)) {
        const shaftDim = hlKey ? 0.35 : 1;
        layer.shafts.forEach((sh) => {
          appendShaftDetail(opaqueBuf, glassBuf, sh, H, layer, dims, palette, shaftDim);
          appendBox(shaftBuf, sh.x1 + 0.03, 0, sh.z1 + 0.03, sh.x2 + 0.97, H, sh.z2 + 0.97, 0.93, 0.13, 0.35);
        });
      }

      const opaqueGeo = finalizeGeometry(THREE, opaqueBuf);
      const glassGeo = finalizeGeometry(THREE, glassBuf);
      const shaftGeo = finalizeGeometry(THREE, shaftBuf);

      const yStart = currentY;
      const sliceGroups = [];
      const shaftMeshes = [];
      const edgeMeshes = [];

      for (let r = 0; r < R; r++) {
        const sg = new THREE.Group();
        sg.position.y = currentY;

        if (opaqueGeo) {
          sg.add(new THREE.Mesh(opaqueGeo, opaqueMat));
        }
        if (glassGeo) {
          sg.add(new THREE.Mesh(glassGeo, glassMat));
        }
        if (shaftGeo) {
          const sm = new THREE.Mesh(shaftGeo, shaftMat);
          sg.add(sm);
          shaftMeshes.push(sm);
        }

        rootGroup.add(sg);
        sliceGroups.push(sg);
        currentY += H;
      }

      viewState.layerEntries.push({
        layerIdx,
        isUnderground: underground,
        yStart,
        yEnd: currentY,
        sliceGroups,
        shaftMeshes,
        edgeMeshes,
        opaqueGeo
      });
    });

    viewState.aboveGroundHeight = Math.max(1, currentY);
    buildBaseGrid(dims.x, dims.z);
    build3DMeasurementGrid(dims.x, dims.z, basementDepth, viewState.aboveGroundHeight);

    if (viewState.showEdges) {
      ensureEdgesForAll();
    }
    updateVisibility();

    if (!keepCamera) {
      resetCamera(true);
    }
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function animate() {
    if (!viewState.visible) {
      viewState.rafId = 0;
      return;
    }
    viewState.rafId = requestAnimationFrame(animate);
    updateCameraTransform(false);
    renderer.render(scene, camera);
  }

  const dom = renderer.domElement;
  let dragMode = null;
  let prevX = 0;
  let prevY = 0;
  let pinchDist = 0;
  let pinchMidX = 0;
  let pinchMidY = 0;

  dom.addEventListener("contextmenu", (e) => e.preventDefault());

  dom.addEventListener("mousedown", (e) => {
    if (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)) {
      dragMode = "pan";
    } else if (e.button === 0) {
      dragMode = "orbit";
    }
    prevX = e.clientX;
    prevY = e.clientY;
  });

  window.addEventListener("mousemove", (e) => {
    if (!dragMode || !viewState.visible) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;

    if (dragMode === "orbit") {
      cam.desiredTheta -= dx * 0.007;
      cam.desiredPhi = Math.max(0.06, Math.min(Math.PI * 0.85, cam.desiredPhi - dy * 0.007));
    } else if (dragMode === "pan") {
      panCamera(dx, dy);
    }
  });

  window.addEventListener("mouseup", () => {
    dragMode = null;
  });

  dom.addEventListener("wheel", (e) => {
    if (!viewState.visible) return;
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 1 / 1.12;
    cam.desiredRadius = Math.max(cam.minRadius, Math.min(cam.maxRadius, cam.desiredRadius * factor));
  }, { passive: false });

  dom.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) {
      dragMode = "orbit";
      prevX = e.touches[0].clientX;
      prevY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      dragMode = "pinch";
      const [t1, t2] = e.touches;
      pinchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      pinchMidX = (t1.clientX + t2.clientX) / 2;
      pinchMidY = (t1.clientY + t2.clientY) / 2;
    }
  }, { passive: true });

  dom.addEventListener("touchmove", (e) => {
    if (!viewState.visible) return;
    e.preventDefault();
    if (e.touches.length === 1 && dragMode === "orbit") {
      const dx = e.touches[0].clientX - prevX;
      const dy = e.touches[0].clientY - prevY;
      prevX = e.touches[0].clientX;
      prevY = e.touches[0].clientY;
      cam.desiredTheta -= dx * 0.008;
      cam.desiredPhi = Math.max(0.06, Math.min(Math.PI * 0.85, cam.desiredPhi - dy * 0.008));
    } else if (e.touches.length === 2 && dragMode === "pinch") {
      const [t1, t2] = e.touches;
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;

      if (pinchDist > 0 && dist > 0) {
        const factor = pinchDist / dist;
        cam.desiredRadius = Math.max(cam.minRadius, Math.min(cam.maxRadius, cam.desiredRadius * factor));
      }
      panCamera(midX - pinchMidX, midY - pinchMidY);

      pinchDist = dist;
      pinchMidX = midX;
      pinchMidY = midY;
    }
  }, { passive: false });

  dom.addEventListener("touchend", () => {
    dragMode = null;
    pinchDist = 0;
  });

  barEl.querySelectorAll("[data-c3d-slice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      viewState.sliceMode = btn.dataset.c3dSlice;
      barEl.querySelectorAll("[data-c3d-slice]").forEach((b) =>
        b.classList.toggle("is-active", b === btn)
      );
      updateVisibility();
    });
  });

  basementBtn.addEventListener("click", () => {
    viewState.showBasement = !viewState.showBasement;
    updateVisibility();
  });

  gridBtn.addEventListener("click", () => {
    viewState.showGrid3D = !viewState.showGrid3D;
    updateVisibility();
  });

  shaftsBtn.addEventListener("click", () => {
    viewState.showShafts = !viewState.showShafts;
    updateVisibility();
  });

  edgesBtn.addEventListener("click", () => {
    viewState.showEdges = !viewState.showEdges;
    edgesBtn.classList.toggle("is-active", viewState.showEdges);
    if (viewState.showEdges) ensureEdgesForAll();
    updateVisibility();
  });

  resetBtn.addEventListener("click", () => resetCamera(false));

  prevLayerBtn.addEventListener("click", () => {
    if (!viewState.model) return;
    const next = Math.max(0, viewState.activeLayerIdx - 1);
    if (viewState.sliceMode === "all") {
      viewState.sliceMode = "upto";
      barEl.querySelectorAll("[data-c3d-slice]").forEach((b) =>
        b.classList.toggle("is-active", b.dataset.c3dSlice === "upto")
      );
    }
    if (options.onSelectLayer) options.onSelectLayer(next);
    else {
      viewState.activeLayerIdx = next;
      updateVisibility();
    }
  });

  nextLayerBtn.addEventListener("click", () => {
    if (!viewState.model) return;
    const next = Math.min(viewState.model.layers.length - 1, viewState.activeLayerIdx + 1);
    if (viewState.sliceMode === "all") {
      viewState.sliceMode = "upto";
      barEl.querySelectorAll("[data-c3d-slice]").forEach((b) =>
        b.classList.toggle("is-active", b.dataset.c3dSlice === "upto")
      );
    }
    if (options.onSelectLayer) options.onSelectLayer(next);
    else {
      viewState.activeLayerIdx = next;
      updateVisibility();
    }
  });

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => {
      if (viewState.visible) resize();
    });
    ro.observe(container);
  } else {
    window.addEventListener("resize", () => {
      if (viewState.visible) resize();
    });
  }

  return {
    setModel(model, activeLayerIdx = 0, highlightKey = null) {
      viewState.model = model;
      viewState.activeLayerIdx = activeLayerIdx;
      viewState.highlightKey = highlightKey;
      rebuildScene(false);
    },
    setActiveLayer(idx) {
      viewState.activeLayerIdx = idx;
      updateVisibility();
    },
    setHighlightKey(key) {
      if (viewState.highlightKey === key) return;
      viewState.highlightKey = key;
      rebuildScene(true);
    },
    show() {
      viewState.visible = true;
      container.hidden = false;
      resize();
      if (!viewState.rafId) animate();
    },
    hide() {
      viewState.visible = false;
      container.hidden = true;
      if (viewState.rafId) {
        cancelAnimationFrame(viewState.rafId);
        viewState.rafId = 0;
      }
    }
  };
}
