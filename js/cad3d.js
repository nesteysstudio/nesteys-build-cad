/* ==========================================================================
   Nesteys Build CAD — 3D-движок v2.0 на Three.js
   Два режима рендера: «Схема» (лёгкий) и «Minecraft» (реальные текстуры + ZIP),
   повоксельная геометрия (stairs/slab/wall/fence/pane/door/carpet/rod),
   Face Culling + 2D Greedy Meshing, исправленные лестницы/лифты/эскалаторы,
   дневное небо, уровень земли (подвал < 0) и 3D-шкала высот X/Y/Z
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
    .cad3d-btn--mc.is-active {
      background: #52A83A;
      border-color: #52A83A;
      color: #FFFFFF;
    }
    .cad3d-btn--sky.is-active {
      background: #38BDF8;
      border-color: #38BDF8;
      color: #0F172A;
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

// --------------------------------------------------------------------------
// Вспомогательная геометрия и упаковка вершин (с UV для режима Minecraft)
// --------------------------------------------------------------------------
function createGeoBuilder() {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

function pushQuad(buf, v0, v1, v2, v3, nx, ny, nz, cr, cg, cb, u0, v0t, u1, v1t) {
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
  buf.uvs.push(u0, v0t, u1, v0t, u1, v1t, u0, v1t);
  buf.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

// Направленное затенение граней в стиле Minecraft (делает объём читаемым даже без тяжёлых теней)
const SHADE = {
  py: 1.0,
  ny: 0.62,
  pz: 0.88,
  nz: 0.88,
  px: 0.78,
  nx: 0.78
};

function appendFaceQuad(buf, face, x0, y0, z0, x1, y1, z1, r, g, b, uvOverride = null) {
  const s = SHADE[face] || 1;
  const cr = Math.min(1, r * s);
  const cg = Math.min(1, g * s);
  const cb = Math.min(1, b * s);

  if (face === "py") {
    const du = uvOverride ? uvOverride.u1 : (x1 - x0);
    const dv = uvOverride ? uvOverride.v1 : (z1 - z0);
    const u0 = uvOverride ? uvOverride.u0 : 0;
    const v0 = uvOverride ? uvOverride.v0 : 0;
    pushQuad(buf, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, cr, cg, cb, u0, v0, du, dv);
  } else if (face === "ny") {
    const du = uvOverride ? uvOverride.u1 : (x1 - x0);
    const dv = uvOverride ? uvOverride.v1 : (z1 - z0);
    const u0 = uvOverride ? uvOverride.u0 : 0;
    const v0 = uvOverride ? uvOverride.v0 : 0;
    pushQuad(buf, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, cr, cg, cb, u0, v0, du, dv);
  } else if (face === "pz") {
    const du = uvOverride ? uvOverride.u1 : (x1 - x0);
    const dv = uvOverride ? uvOverride.v1 : (y1 - y0);
    const u0 = uvOverride ? uvOverride.u0 : 0;
    const v0 = uvOverride ? uvOverride.v0 : 0;
    pushQuad(buf, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, cr, cg, cb, u0, v0, du, dv);
  } else if (face === "nz") {
    const du = uvOverride ? uvOverride.u1 : (x1 - x0);
    const dv = uvOverride ? uvOverride.v1 : (y1 - y0);
    const u0 = uvOverride ? uvOverride.u0 : 0;
    const v0 = uvOverride ? uvOverride.v0 : 0;
    pushQuad(buf, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, cr, cg, cb, u0, v0, du, dv);
  } else if (face === "px") {
    const du = uvOverride ? uvOverride.u1 : (z1 - z0);
    const dv = uvOverride ? uvOverride.v1 : (y1 - y0);
    const u0 = uvOverride ? uvOverride.u0 : 0;
    const v0 = uvOverride ? uvOverride.v0 : 0;
    pushQuad(buf, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, cr, cg, cb, u0, v0, du, dv);
  } else if (face === "nx") {
    const du = uvOverride ? uvOverride.u1 : (z1 - z0);
    const dv = uvOverride ? uvOverride.v1 : (y1 - y0);
    const u0 = uvOverride ? uvOverride.u0 : 0;
    const v0 = uvOverride ? uvOverride.v0 : 0;
    pushQuad(buf, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, cr, cg, cb, u0, v0, du, dv);
  }
}

// Бокс с раздельными буферами для top / side / bottom (или единым буфером в режиме Схема)
function appendTexturedBox(getBuf, x0, y0, z0, x1, y1, z1, r, g, b, uvOpts = null) {
  if (x1 <= x0 || y1 <= y0 || z1 <= z0) return;
  const topBuf = getBuf("top");
  const botBuf = getBuf("bottom");
  const sideBuf = getBuf("side");

  appendFaceQuad(topBuf, "py", x0, y0, z0, x1, y1, z1, r, g, b, uvOpts?.top || null);
  appendFaceQuad(botBuf, "ny", x0, y0, z0, x1, y1, z1, r, g, b, uvOpts?.bottom || null);
  appendFaceQuad(sideBuf, "pz", x0, y0, z0, x1, y1, z1, r, g, b, uvOpts?.sideZ || uvOpts?.side || null);
  appendFaceQuad(sideBuf, "nz", x0, y0, z0, x1, y1, z1, r, g, b, uvOpts?.sideZ || uvOpts?.side || null);
  appendFaceQuad(sideBuf, "px", x0, y0, z0, x1, y1, z1, r, g, b, uvOpts?.sideX || uvOpts?.side || null);
  appendFaceQuad(sideBuf, "nx", x0, y0, z0, x1, y1, z1, r, g, b, uvOpts?.sideX || uvOpts?.side || null);
}

function appendSimpleBox(buf, x0, y0, z0, x1, y1, z1, r, g, b) {
  if (x1 <= x0 || y1 <= y0 || z1 <= z0) return;
  appendFaceQuad(buf, "py", x0, y0, z0, x1, y1, z1, r, g, b);
  appendFaceQuad(buf, "ny", x0, y0, z0, x1, y1, z1, r, g, b);
  appendFaceQuad(buf, "pz", x0, y0, z0, x1, y1, z1, r, g, b);
  appendFaceQuad(buf, "nz", x0, y0, z0, x1, y1, z1, r, g, b);
  appendFaceQuad(buf, "px", x0, y0, z0, x1, y1, z1, r, g, b);
  appendFaceQuad(buf, "nx", x0, y0, z0, x1, y1, z1, r, g, b);
}

function finalizeGeometry(THREE, buf) {
  if (!buf || buf.indices.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(buf.positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(buf.normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(buf.uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(buf.colors, 3));
  geo.setIndex(new THREE.Uint32BufferAttribute(buf.indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

function getTransparencyClass(entry) {
  if (!entry) return "opaque";
  const role = String(entry.role || "").toLowerCase();
  const id = String(entry.block || "").toLowerCase();
  if (role === "water" || id.includes("water")) return "water";
  if (role === "glass" || id.includes("glass")) return "glass";
  if (/(leaves|iron_bars|_bars|_door|rail|flower|poppy|dandelion|vine|lantern)/.test(id)) return "cutout";
  return "opaque";
}

function resolveEffectiveShape(entry, metaObj) {
  if (metaObj && metaObj.shape && metaObj.shape !== "auto") return metaObj.shape;
  if (entry && entry.shape && entry.shape !== "auto") return entry.shape;
  const id = String(entry?.block || "").toLowerCase();
  const role = String(entry?.role || "").toLowerCase();
  if (role === "door" || id.endsWith("_door")) return "door";
  if (id.endsWith("_stairs")) return "stairs";
  if (id.endsWith("_slab")) return "slab";
  if (id.endsWith("_carpet") || id.includes("rail")) return "carpet";
  if (id.endsWith("_pane") || id.includes("iron_bars") || id.endsWith("_bars") || role === "glass") return "pane";
  if (id.endsWith("_wall")) return "wall";
  if (id.endsWith("_fence") || id.endsWith("_fence_gate")) return "fence";
  if (id.includes("end_rod") || id.includes("lightning_rod")) return "rod";
  return "cube";
}

function hasDistinctTopBottom(blockId) {
  const id = String(blockId || "").toLowerCase();
  return /(grass_block|podzol|mycelium|dirt_path|sandstone|quartz|deepslate|basalt|froglight|bookshelf|crafting_table|furnace|bone_block|hay_block|_log|_stem|smooth_stone_slab)/.test(id);
}

// --------------------------------------------------------------------------
// Исправленная объёмная геометрия шахт (лестницы, лифты, эскалаторы, пандусы)
// с чёткой привязкой к направлению входа sh.dir
// --------------------------------------------------------------------------
function appendShaftDetail(getMatBuf, getGlassBuf, sh, H, dimFactor, isMcMode) {
  const x0 = sh.x1;
  const x1 = sh.x2 + 1;
  const z0 = sh.z1;
  const z1 = sh.z2 + 1;
  const sw = x1 - x0;
  const sd = z1 - z0;
  const type = sh.type || "stairs";
  const dir = sh.dir || "south"; // сторона, с которой ВХОДЯТ в шахту

  const yBase = H >= 2 ? 1.0 : 0.0;
  const yTop = H;
  const rise = Math.max(0.5, yTop - yBase);

  const tone = (r, g, b) => isMcMode
    ? [dimFactor, dimFactor, dimFactor]
    : [r * dimFactor, g * dimFactor, b * dimFactor];

  const boxBlock = (blockId, bx0, by0, bz0, bx1, by1, bz1, r, g, b) => {
    const [cr, cg, cb] = tone(r, g, b);
    const getB = (face) => getMatBuf(blockId, "wall", face, "opaque");
    appendTexturedBox(getB, bx0, by0, bz0, bx1, by1, bz1, cr, cg, cb);
  };

  const boxGlass = (bx0, by0, bz0, bx1, by1, bz1, r, g, b) => {
    const [cr, cg, cb] = tone(r, g, b);
    const gb = getGlassBuf("minecraft:light_gray_stained_glass_pane");
    appendSimpleBox(gb, bx0, by0, bz0, bx1, by1, bz1, cr, cg, cb);
  };

  // 1. ЭСКАЛАТОР (привязан к направлению входа и длинной оси)
  if (type === "escalator") {
    const alongX = sw >= sd;
    const len = alongX ? sw : sd;
    const cross = alongX ? sd : sw;
    const pad = Math.min(1.0, len * 0.16);
    const runLen = Math.max(1, len - pad * 2);
    const steps = Math.max(8, Math.round(rise * 2.5));
    // Вход со стороны dir -> едем вверх ОТ входа
    const reverse = alongX ? (dir === "east") : (dir === "south");

    const landStart0 = reverse ? (alongX ? x1 - pad : z1 - pad) : (alongX ? x0 : z0);
    const landEnd0 = reverse ? (alongX ? x0 : z0) : (alongX ? x1 - pad : z1 - pad);

    if (alongX) {
      boxBlock("minecraft:polished_andesite", landStart0, 0, z0, landStart0 + pad, yBase, z1, 0.48, 0.52, 0.58);
      boxBlock("minecraft:polished_andesite", landEnd0, Math.max(0, yTop - 0.5), z0, landEnd0 + pad, yTop, z1, 0.48, 0.52, 0.58);
    } else {
      boxBlock("minecraft:polished_andesite", x0, 0, landStart0, x1, yBase, landStart0 + pad, 0.48, 0.52, 0.58);
      boxBlock("minecraft:polished_andesite", x0, Math.max(0, yTop - 0.5), landEnd0, x1, yTop, landEnd0 + pad, 0.48, 0.52, 0.58);
    }

    const lanes = cross >= 5 ? 2 : 1;
    const dividers = lanes === 2 ? [0, 0.5, 1] : [0, 1];

    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const sy1 = yBase + t1 * rise;
      const sy0 = Math.max(0, sy1 - 0.55);
      const a0 = reverse ? (1 - t1) : t0;
      const a1 = reverse ? (1 - t0) : t1;
      const blk = i % 2 === 0 ? "minecraft:polished_andesite" : "minecraft:polished_deepslate";
      const col = i % 2 === 0 ? [0.46, 0.50, 0.56] : [0.24, 0.27, 0.32];

      if (alongX) {
        const sx0 = x0 + pad + a0 * runLen;
        const sx1 = x0 + pad + a1 * runLen + 0.02;
        boxBlock(blk, sx0, sy0, z0 + 0.16, sx1, sy1, z1 - 0.16, col[0], col[1], col[2]);
        dividers.forEach((f) => {
          const cz = z0 + f * (sd - 0.24) + 0.12;
          boxGlass(sx0, sy1, cz - 0.06, sx1, sy1 + 0.8, cz + 0.06, 0.58, 0.80, 0.92);
          boxBlock("minecraft:black_concrete", sx0, sy1 + 0.8, cz - 0.12, sx1, sy1 + 0.94, cz + 0.12, 0.14, 0.16, 0.20);
        });
      } else {
        const sz0 = z0 + pad + a0 * runLen;
        const sz1 = z0 + pad + a1 * runLen + 0.02;
        boxBlock(blk, x0 + 0.16, sy0, sz0, x1 - 0.16, sy1, sz1, col[0], col[1], col[2]);
        dividers.forEach((f) => {
          const cx = x0 + f * (sw - 0.24) + 0.12;
          boxGlass(cx - 0.06, sy1, sz0, cx + 0.06, sy1 + 0.8, sz1, 0.58, 0.80, 0.92);
          boxBlock("minecraft:black_concrete", cx - 0.12, sy1 + 0.8, sz0, cx + 0.12, sy1 + 0.94, sz1, 0.14, 0.16, 0.20);
        });
      }
    }
    return;
  }

  // 2. РАМПА / ПАНДУС
  if (type === "ramp") {
    const alongX = sw >= sd;
    const len = alongX ? sw : sd;
    const cross = alongX ? sd : sw;
    const segs = Math.max(8, Math.round(rise * 3));
    const reverse = alongX ? (dir === "east") : (dir === "south");

    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const sy1 = yBase + t1 * rise;
      const sy0 = Math.max(0, sy1 - 0.65);
      const a0 = reverse ? (1 - t1) : t0;
      const a1 = reverse ? (1 - t0) : t1;

      if (alongX) {
        const sx0 = x0 + a0 * len;
        const sx1 = x0 + a1 * len + 0.02;
        boxBlock("minecraft:gray_concrete", sx0, sy0, z0, sx1, sy1, z1, 0.32, 0.35, 0.40);
        boxBlock("minecraft:light_gray_concrete", sx0, sy1, z0, sx1, sy1 + 0.35, z0 + 0.25, 0.65, 0.68, 0.72);
        boxBlock("minecraft:light_gray_concrete", sx0, sy1, z1 - 0.25, sx1, sy1 + 0.35, z1, 0.65, 0.68, 0.72);
        if (cross >= 4 && i % 2 === 0) {
          const midZ = (z0 + z1) / 2;
          boxBlock("minecraft:yellow_concrete", sx0, sy1, midZ - 0.09, sx1, sy1 + 0.05, midZ + 0.09, 0.94, 0.76, 0.15);
        }
      } else {
        const sz0 = z0 + a0 * len;
        const sz1 = z0 + a1 * len + 0.02;
        boxBlock("minecraft:gray_concrete", x0, sy0, sz0, x1, sy1, sz1, 0.32, 0.35, 0.40);
        boxBlock("minecraft:light_gray_concrete", x0, sy1, sz0, x0 + 0.25, sy1 + 0.35, sz1, 0.65, 0.68, 0.72);
        boxBlock("minecraft:light_gray_concrete", x1 - 0.25, sy1, sz0, x1, sy1 + 0.35, sz1, 0.65, 0.68, 0.72);
        if (cross >= 4 && i % 2 === 0) {
          const midX = (x0 + x1) / 2;
          boxBlock("minecraft:yellow_concrete", midX - 0.09, sy1, sz0, midX + 0.09, sy1 + 0.05, sz1, 0.94, 0.76, 0.15);
        }
      }
    }
    return;
  }

  // 3. ЛИФТ (двери всегда обращены ровно в сторону входа dir)
  if (type === "elevator") {
    const pad = Math.min(0.2, Math.min(sw, sd) * 0.12);
    const cx0 = x0 + pad;
    const cx1 = x1 - pad;
    const cz0 = z0 + pad;
    const cz1 = z1 - pad;
    const cabY0 = yBase;
    const cabY1 = Math.min(H - 0.25, yBase + Math.min(2.7, rise));
    const midX = (x0 + x1) / 2;
    const midZ = (z0 + z1) / 2;

    boxBlock("minecraft:polished_deepslate", x0, 0, z0, x1, Math.min(0.95, yBase), z1, 0.24, 0.27, 0.32);

    // Стальные направляющие
    if (dir === "north" || dir === "south") {
      boxBlock("minecraft:iron_block", x0 + 0.04, 0, midZ - 0.1, x0 + 0.18, H, midZ + 0.1, 0.32, 0.35, 0.40);
      boxBlock("minecraft:iron_block", x1 - 0.18, 0, midZ - 0.1, x1 - 0.04, H, midZ + 0.1, 0.32, 0.35, 0.40);
    } else {
      boxBlock("minecraft:iron_block", midX - 0.1, 0, z0 + 0.04, midX + 0.1, H, z0 + 0.18, 0.32, 0.35, 0.40);
      boxBlock("minecraft:iron_block", midX - 0.1, 0, z1 - 0.18, midX + 0.1, H, z1 - 0.04, 0.32, 0.35, 0.40);
    }

    if (cabY1 > cabY0 + 0.3) {
      boxBlock("minecraft:polished_andesite", cx0, cabY0, cz0, cx1, cabY1, cz1, 0.50, 0.54, 0.60);
      boxBlock("minecraft:polished_deepslate", cx0 - 0.03, cabY1 - 0.18, cz0 - 0.03, cx1 + 0.03, cabY1, cz1 + 0.03, 0.26, 0.29, 0.34);

      const dTop = cabY1 - 0.32;
      const dSpanX = (cx1 - cx0) * 0.38;
      const dSpanZ = (cz1 - cz0) * 0.38;

      if (dir === "south") {
        boxBlock("minecraft:iron_block", midX - dSpanX, cabY0 + 0.05, cz1, midX - 0.04, dTop, cz1 + 0.09, 0.78, 0.82, 0.88);
        boxBlock("minecraft:iron_block", midX + 0.04, cabY0 + 0.05, cz1, midX + dSpanX, dTop, cz1 + 0.09, 0.78, 0.82, 0.88);
        boxBlock("minecraft:gold_block", midX - 0.28, dTop + 0.06, cz1, midX + 0.28, dTop + 0.2, cz1 + 0.11, 0.98, 0.78, 0.12);
      } else if (dir === "north") {
        boxBlock("minecraft:iron_block", midX - dSpanX, cabY0 + 0.05, cz0 - 0.09, midX - 0.04, dTop, cz0, 0.78, 0.82, 0.88);
        boxBlock("minecraft:iron_block", midX + 0.04, cabY0 + 0.05, cz0 - 0.09, midX + dSpanX, dTop, cz0, 0.78, 0.82, 0.88);
        boxBlock("minecraft:gold_block", midX - 0.28, dTop + 0.06, cz0 - 0.11, midX + 0.28, dTop + 0.2, cz0, 0.98, 0.78, 0.12);
      } else if (dir === "east") {
        boxBlock("minecraft:iron_block", cx1, cabY0 + 0.05, midZ - dSpanZ, cx1 + 0.09, dTop, midZ - 0.04, 0.78, 0.82, 0.88);
        boxBlock("minecraft:iron_block", cx1, cabY0 + 0.05, midZ + 0.04, cx1 + 0.09, dTop, midZ + dSpanZ, 0.78, 0.82, 0.88);
        boxBlock("minecraft:gold_block", cx1, dTop + 0.06, midZ - 0.28, cx1 + 0.11, dTop + 0.2, midZ + 0.28, 0.98, 0.78, 0.12);
      } else {
        boxBlock("minecraft:iron_block", cx0 - 0.09, cabY0 + 0.05, midZ - dSpanZ, cx0, dTop, midZ - 0.04, 0.78, 0.82, 0.88);
        boxBlock("minecraft:iron_block", cx0 - 0.09, cabY0 + 0.05, midZ + 0.04, cx0, dTop, midZ + dSpanZ, 0.78, 0.82, 0.88);
        boxBlock("minecraft:gold_block", cx0 - 0.11, dTop + 0.06, midZ - 0.28, cx0, dTop + 0.2, midZ + 0.28, 0.98, 0.78, 0.12);
      }

      if (H > cabY1 + 0.1) {
        boxBlock("minecraft:polished_deepslate", midX - 0.16, cabY1, midZ - 0.04, midX - 0.08, H, midZ + 0.04, 0.28, 0.31, 0.36);
        boxBlock("minecraft:polished_deepslate", midX + 0.08, cabY1, midZ - 0.04, midX + 0.16, H, midZ + 0.04, 0.28, 0.31, 0.36);
      }
    }
    return;
  }

  // 4. ЛЕСТНИЦА — ориентирована строго от входа sh.dir, широкие реалистичные ступени
  const stepBlk = "minecraft:stone_bricks";
  const landBlk = "minecraft:smooth_stone";
  const railBlk = "minecraft:polished_deepslate";

  const drawFlight = (fx0, fx1, fz0, fz1, y0, y1, climbDir) => {
    const alongX = climbDir === "east" || climbDir === "west";
    const span = alongX ? (fx1 - fx0) : (fz1 - fz0);
    const steps = Math.max(4, Math.min(14, Math.round(Math.abs(y1 - y0) * 2)));
    const stepLen = span / steps;

    for (let i = 0; i < steps; i++) {
      const sy1 = y0 + ((i + 1) / steps) * (y1 - y0);
      const sy0 = Math.max(0, sy1 - 0.55);
      const col = i % 2 === 0 ? [0.72, 0.75, 0.79] : [0.62, 0.65, 0.70];

      if (alongX) {
        const sx0 = climbDir === "east" ? (fx0 + i * stepLen) : (fx1 - (i + 1) * stepLen);
        boxBlock(stepBlk, sx0, sy0, fz0, sx0 + stepLen + 0.01, sy1, fz1, col[0], col[1], col[2]);
      } else {
        const sz0 = climbDir === "south" ? (fz0 + i * stepLen) : (fz1 - (i + 1) * stepLen);
        boxBlock(stepBlk, fx0, sy0, sz0, fx1, sy1, sz0 + stepLen + 0.01, col[0], col[1], col[2]);
      }
    }
  };

  // П-образная двухмаршевая лестница — ТОЛЬКО если шахта реально широкая (>= 5 поперёк входа)
  const entryAlongX = dir === "west" || dir === "east";
  const crossWidth = entryAlongX ? sd : sw;
  const runDepth = entryAlongX ? sw : sd;
  const useTwoFlights = crossWidth >= 5 && runDepth >= 4 && sh.style !== "straight";

  // Нижняя входная площадка у проёма dir
  boxBlock(landBlk, x0, 0, z0, x1, Math.min(0.98, yBase), z1, 0.56, 0.59, 0.64);

  if (useTwoFlights) {
    const yMid = yBase + rise * 0.5;
    const landSz = Math.min(1.5, runDepth * 0.3);

    if (dir === "west") {
      const midZ = (z0 + z1) / 2;
      boxBlock(landBlk, x1 - landSz, yMid - 0.4, z0, x1, yMid, z1, 0.66, 0.69, 0.74);
      drawFlight(x0, x1 - landSz, z0, midZ - 0.12, yBase, yMid, "east");
      drawFlight(x0, x1 - landSz, midZ + 0.12, z1, yMid, yTop, "west");
      boxBlock(railBlk, x0, yBase, midZ - 0.09, x1 - landSz, yTop - 0.1, midZ + 0.09, 0.28, 0.31, 0.36);
    } else if (dir === "east") {
      const midZ = (z0 + z1) / 2;
      boxBlock(landBlk, x0, yMid - 0.4, z0, x0 + landSz, yMid, z1, 0.66, 0.69, 0.74);
      drawFlight(x0 + landSz, x1, z0, midZ - 0.12, yBase, yMid, "west");
      drawFlight(x0 + landSz, x1, midZ + 0.12, z1, yMid, yTop, "east");
      boxBlock(railBlk, x0 + landSz, yBase, midZ - 0.09, x1, yTop - 0.1, midZ + 0.09, 0.28, 0.31, 0.36);
    } else if (dir === "north") {
      const midX = (x0 + x1) / 2;
      boxBlock(landBlk, x0, yMid - 0.4, z1 - landSz, x1, yMid, z1, 0.66, 0.69, 0.74);
      drawFlight(x0, midX - 0.12, z0, z1 - landSz, yBase, yMid, "south");
      drawFlight(midX + 0.12, x1, z0, z1 - landSz, yMid, yTop, "north");
      boxBlock(railBlk, midX - 0.09, yBase, z0, midX + 0.09, yTop - 0.1, z1 - landSz, 0.28, 0.31, 0.36);
    } else {
      const midX = (x0 + x1) / 2;
      boxBlock(landBlk, x0, yMid - 0.4, z0, x1, yMid, z0 + landSz, 0.66, 0.69, 0.74);
      drawFlight(x0, midX - 0.12, z0 + landSz, z1, yBase, yMid, "north");
      drawFlight(midX + 0.12, x1, z0 + landSz, z1, yMid, yTop, "south");
      boxBlock(railBlk, midX - 0.09, yBase, z0 + landSz, midX + 0.09, yTop - 0.1, z1, 0.28, 0.31, 0.36);
    }
  } else {
    // Широкий единый марш во всю ширину шахты, поднимающийся строго ОТ входа dir
    const climbDir = dir === "west" ? "east" : dir === "east" ? "west" : dir === "north" ? "south" : "north";
    const entryPad = runDepth >= 4 ? 0.65 : 0.25;
    if (climbDir === "east") {
      drawFlight(x0 + entryPad, x1, z0 + 0.1, z1 - 0.1, yBase, yTop, "east");
      boxBlock(railBlk, x0 + entryPad, yBase, z0, x1, yBase + 0.9, z0 + 0.1, 0.26, 0.29, 0.34);
      boxBlock(railBlk, x0 + entryPad, yBase, z1 - 0.1, x1, yBase + 0.9, z1, 0.26, 0.29, 0.34);
    } else if (climbDir === "west") {
      drawFlight(x0, x1 - entryPad, z0 + 0.1, z1 - 0.1, yBase, yTop, "west");
      boxBlock(railBlk, x0, yBase, z0, x1 - entryPad, yBase + 0.9, z0 + 0.1, 0.26, 0.29, 0.34);
      boxBlock(railBlk, x0, yBase, z1 - 0.1, x1 - entryPad, yBase + 0.9, z1, 0.26, 0.29, 0.34);
    } else if (climbDir === "south") {
      drawFlight(x0 + 0.1, x1 - 0.1, z0 + entryPad, z1, yBase, yTop, "south");
      boxBlock(railBlk, x0, yBase, z0 + entryPad, x0 + 0.1, yBase + 0.9, z1, 0.26, 0.29, 0.34);
      boxBlock(railBlk, x1 - 0.1, yBase, z0 + entryPad, x1, yBase + 0.9, z1, 0.26, 0.29, 0.34);
    } else {
      drawFlight(x0 + 0.1, x1 - 0.1, z0, z1 - entryPad, yBase, yTop, "north");
      boxBlock(railBlk, x0, yBase, z0, x0 + 0.1, yBase + 0.9, z1 - entryPad, 0.26, 0.29, 0.34);
      boxBlock(railBlk, x1 - 0.1, yBase, z0, x1, yBase + 0.9, z1 - entryPad, 0.26, 0.29, 0.34);
    }
  }
}

// --------------------------------------------------------------------------
// Sprite-подписи для 3D-сетки высот
// --------------------------------------------------------------------------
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

// --------------------------------------------------------------------------
// Главный экспорт createCad3DViewer
// --------------------------------------------------------------------------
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
      <button type="button" class="cad3d-btn" data-c3d-style="scheme">Схема</button>
      <button type="button" class="cad3d-btn cad3d-btn--mc is-active" data-c3d-style="minecraft">Minecraft</button>
      <button type="button" class="cad3d-btn cad3d-btn--sky is-active" id="c3dSkyBtn">Небо</button>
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
  const skyBtn = container.querySelector("#c3dSkyBtn");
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
  renderer.domElement.className = "cad3d-canvas";
  container.insertBefore(renderer.domElement, barEl);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 4000);

  const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 0.9);
  sunLight.position.set(170, 280, 130);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.42);
  fillLight.position.set(-150, 120, -170);
  scene.add(fillLight);

  // Базовые материалы режима «Схема»
  const schemeOpaqueMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const schemeGlassMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: THREE.DoubleSide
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
    opacity: 0.45
  });
  const rulerLevelMat = new THREE.LineBasicMaterial({
    color: 0xffc400,
    transparent: true,
    opacity: 0.25
  });

  const SHARED_MATS = new Set([
    schemeOpaqueMat, schemeGlassMat, shaftMat, edgeMat,
    basePlaneMat, baseGridMat, rulerAxisMat, rulerMajorMat, rulerLevelMat
  ]);

  // Кэш текстур и материалов для режима «Minecraft» (обновляется мгновенно при загрузке PNG / .zip)
  const mcTextureCache = new Map(); // texKey -> THREE.CanvasTexture
  const mcMaterialCache = new Map(); // matKey -> THREE.MeshLambertMaterial

  const getTexEngine = () => options.textures || window.NesteysCAD?.textures || null;

  function getMinecraftMaterial(blockId, role, face, transClass) {
    const actualFace = face === "door"
      ? "door"
      : (hasDistinctTopBottom(blockId) ? face : "top");

    const matKey = `${blockId}|${actualFace}|${transClass}`;
    if (mcMaterialCache.has(matKey)) return mcMaterialCache.get(matKey);

    const te = getTexEngine();
    const texKey = `${blockId}|${actualFace}`;
    let threeTex = mcTextureCache.get(texKey);
    if (!threeTex && te && te.getTileCanvas) {
      const tileCanvas = te.getTileCanvas(blockId, role, actualFace);
      threeTex = new THREE.CanvasTexture(tileCanvas);
      threeTex.magFilter = THREE.NearestFilter;
      threeTex.minFilter = THREE.NearestFilter;
      threeTex.generateMipmaps = false;
      threeTex.wrapS = THREE.RepeatWrapping;
      threeTex.wrapT = THREE.RepeatWrapping;
      threeTex.colorSpace = THREE.SRGBColorSpace;
      threeTex.needsUpdate = true;
      mcTextureCache.set(texKey, threeTex);
    }

    let mat;
    if (transClass === "glass" || transClass === "water") {
      mat = new THREE.MeshLambertMaterial({
        map: threeTex || null,
        vertexColors: true,
        transparent: true,
        opacity: transClass === "water" ? 0.78 : 0.86,
        depthWrite: false,
        side: THREE.DoubleSide
      });
    } else if (transClass === "cutout") {
      mat = new THREE.MeshLambertMaterial({
        map: threeTex || null,
        vertexColors: true,
        alphaTest: 0.35,
        side: THREE.DoubleSide
      });
    } else {
      mat = new THREE.MeshLambertMaterial({
        map: threeTex || null,
        vertexColors: true
      });
    }

    SHARED_MATS.add(mat);
    mcMaterialCache.set(matKey, mat);
    return mat;
  }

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
    renderStyle: "minecraft", // "scheme" | "minecraft"
    daySky: true,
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

  function applyAtmosphere() {
    const isDay = viewState.daySky;
    if (isDay) {
      renderer.setClearColor(0x90c0ec, 1);
      scene.fog = new THREE.Fog(0xaed0f2, 320, 1400);
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0x64748b);
      hemiLight.intensity = 1.05;
      sunLight.intensity = 1.0;
      fillLight.intensity = 0.38;
      basePlaneMat.color.setHex(0x475569);
      baseGridMat.color.setHex(0x64748b);
      rulerMajorMat.color.setHex(0x334155);
    } else {
      renderer.setClearColor(0x1a1d24, 1);
      scene.fog = null;
      hemiLight.color.setHex(0xf1f5f9);
      hemiLight.groundColor.setHex(0x334155);
      hemiLight.intensity = 0.92;
      sunLight.intensity = 0.92;
      fillLight.intensity = 0.42;
      basePlaneMat.color.setHex(0x15181f);
      baseGridMat.color.setHex(0x3a4252);
      rulerMajorMat.color.setHex(0x475569);
    }
    skyBtn.classList.toggle("is-active", isDay);
  }
  applyAtmosphere();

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

    const axisAbovePts = [-2, 0, -2, -2, aboveHeight, -2];
    const gridAbovePts = [];
    const levelAbovePts = [];

    for (let y = 0; y <= aboveHeight; y++) {
      const isMajor = y % 5 === 0 || y === aboveHeight;
      const tick = isMajor ? 1.4 : 0.5;
      axisAbovePts.push(-2, y, -2, -2 + tick, y, -2);
      axisAbovePts.push(-2, y, -2, -2, y, -2 + tick);

      if (y > 0 && y % yLabelStep === 0) {
        gridAbovePts.push(0, y, 0, w, y, 0);
        gridAbovePts.push(0, y, 0, 0, y, h);
      }
    }

    for (let x = 0; x <= w; x += planStep) gridAbovePts.push(x, 0, 0, x, aboveHeight, 0);
    gridAbovePts.push(w, 0, 0, w, aboveHeight, 0);
    for (let z = 0; z <= h; z += planStep) gridAbovePts.push(0, 0, z, 0, aboveHeight, z);
    gridAbovePts.push(0, 0, h, 0, aboveHeight, h);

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
      if (entry.edgeMeshes.length > 0 || entry.opaqueGeos.length === 0) return;
      const edgeGeos = entry.opaqueGeos.map((g) => new THREE.EdgesGeometry(g, 35));
      entry.sliceGroups.forEach((sg) => {
        edgeGeos.forEach((eg) => {
          const lines = new THREE.LineSegments(eg, edgeMat);
          lines.visible = viewState.showEdges;
          sg.add(lines);
          entry.edgeMeshes.push(lines);
        });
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

  // --------------------------------------------------------------------------
  // Компиляция 3D-геометрии одного слоя (Face Culling + Greedy Meshing + формы)
  // --------------------------------------------------------------------------
  function buildLayerMeshes(layer, model, isMcMode, hlKey, getColor) {
    const w = model.dimensions.x;
    const h = model.dimensions.z;
    const sliceLen = w * h;
    const H = Math.max(1, layer.height || 1);
    const voxelH = layer.voxelH || 1;
    const voxels = layer.voxels;
    const meta = layer.meta;
    const palette = model.palette;
    const paletteKeys = model.paletteKeys;
    const unpackMeta = window.NesteysCAD?.VOXEL_META?.unpackVoxelMeta || (() => ({ shape: "auto", facing: "auto", half: "bottom" }));

    // Маска проёмов шахт (внутри них рисуются детальные лестницы/лифты/эскалаторы)
    const shaftInteriorMask = new Uint8Array(sliceLen);
    if (Array.isArray(layer.shafts)) {
      layer.shafts.forEach((sh) => {
        for (let sz = sh.z1; sz <= sh.z2; sz++) {
          for (let sx = sh.x1; sx <= sh.x2; sx++) {
            if (sx >= 0 && sz >= 0 && sx < w && sz < h) {
              shaftInteriorMask[sz * w + sx] = 1;
            }
          }
        }
      });
    }

    // Ведра геометрии: в «Схема» 2 буфера (opaque/glass), в «Minecraft» — по 1 буферу на (текстура+материал)
    const buckets = new Map();
    const shaftBuf = createGeoBuilder();

    const getBucket = (blockId, role, face, transClass) => {
      if (!isMcMode) {
        const key = (transClass === "glass" || transClass === "water") ? "__scheme_glass" : "__scheme_opaque";
        let b = buckets.get(key);
        if (!b) {
          b = {
            buf: createGeoBuilder(),
            mat: key === "__scheme_glass" ? schemeGlassMat : schemeOpaqueMat,
            isOpaque: key === "__scheme_opaque"
          };
          buckets.set(key, b);
        }
        return b.buf;
      }

      const actualFace = face === "door"
        ? "door"
        : (hasDistinctTopBottom(blockId) ? face : "top");
      const key = `${blockId}|${actualFace}|${transClass}`;
      let b = buckets.get(key);
      if (!b) {
        b = {
          buf: createGeoBuilder(),
          mat: getMinecraftMaterial(blockId, role, actualFace, transClass),
          isOpaque: transClass === "opaque"
        };
        buckets.set(key, b);
      }
      return b.buf;
    };

    const tmpColor = new THREE.Color();
    const getVertexRGB = (key, entry) => {
      const dim = hlKey && key !== hlKey ? 0.28 : 1;
      if (hlKey && key === hlKey) {
        tmpColor.set("#FFC400");
        return [tmpColor.r, tmpColor.g, tmpColor.b];
      }
      if (isMcMode) {
        return [dim, dim, dim];
      }
      const roleForCol = entry.role === "shaft" ? "wall" : entry.role;
      tmpColor.set(getColor(entry.block, roleForCol).base);
      return [tmpColor.r * dim, tmpColor.g * dim, tmpColor.b * dim];
    };

    // Классификация каждого вокселя: является ли он полным непрозрачным кубом (для Face Culling и Greedy Mesh)
    const isFullCubeAt = (x, y, z) => {
      if (x < 0 || z < 0 || x >= w || z >= h || y < 0 || y >= voxelH) return false;
      const cellIdx = z * w + x;
      if (shaftInteriorMask[cellIdx]) return false;
      const vIdx = y * sliceLen + cellIdx;
      const kIdx = voxels[vIdx];
      if (kIdx === 0) return false;
      const entry = palette[paletteKeys[kIdx]];
      if (!entry || entry.role === "air") return false;
      if (getTransparencyClass(entry) !== "opaque") return false;
      const shp = resolveEffectiveShape(entry, unpackMeta(meta[vIdx]));
      return shp === "cube" || shp === "pillar";
    };

    const isSolidNeighborAt = (x, y, z) => {
      if (x < 0 || z < 0 || x >= w || z >= h || y < 0 || y >= voxelH) return false;
      const cellIdx = z * w + x;
      if (shaftInteriorMask[cellIdx]) return false;
      const kIdx = voxels[y * sliceLen + cellIdx];
      if (kIdx === 0) return false;
      const entry = palette[paletteKeys[kIdx]];
      if (!entry || entry.role === "air") return false;
      const shp = resolveEffectiveShape(entry, unpackMeta(meta[y * sliceLen + cellIdx]));
      return shp !== "carpet" && shp !== "rod";
    };

    const yScale = layer.isUniformY ? H : 1;

    // ------------------------------------------------------------------------
    // 1. Greedy Meshing + Face Culling для всех полных непрозрачных кубов
    // ------------------------------------------------------------------------
    const visitedXZ = new Uint8Array(sliceLen);

    // 1a. Верхние (+Y) и нижние (-Y) грани по каждому y
    for (let y = 0; y < voxelH; y++) {
      for (const isTop of [true, false]) {
        visitedXZ.fill(0);
        const nyCheck = isTop ? y + 1 : y - 1;
        const faceName = isTop ? "py" : "ny";
        const texFace = isTop ? "top" : "bottom";

        for (let z = 0; z < h; z++) {
          for (let x = 0; x < w; x++) {
            const cIdx = z * w + x;
            if (visitedXZ[cIdx] || !isFullCubeAt(x, y, z) || isFullCubeAt(x, nyCheck, z)) continue;

            const kIdx = voxels[y * sliceLen + cIdx];
            let bw = 1;
            while (x + bw < w) {
              const nc = cIdx + bw;
              if (visitedXZ[nc] || voxels[y * sliceLen + nc] !== kIdx || !isFullCubeAt(x + bw, y, z) || isFullCubeAt(x + bw, nyCheck, z)) break;
              bw++;
            }

            let bd = 1;
            outerY: while (z + bd < h) {
              const rowOff = (z + bd) * w;
              for (let dx = 0; dx < bw; dx++) {
                const nc = rowOff + x + dx;
                if (visitedXZ[nc] || voxels[y * sliceLen + nc] !== kIdx || !isFullCubeAt(x + dx, y, z + bd) || isFullCubeAt(x + dx, nyCheck, z + bd)) {
                  break outerY;
                }
              }
              bd++;
            }

            for (let dz = 0; dz < bd; dz++) {
              const rowOff = (z + dz) * w;
              for (let dx = 0; dx < bw; dx++) visitedXZ[rowOff + x + dx] = 1;
            }

            const key = paletteKeys[kIdx];
            const entry = palette[key];
            const [r, g, b] = getVertexRGB(key, entry);
            const y0 = y;
            const y1 = (yScale > 1 && (entry.role === "floor" || entry.role === "road" || entry.role === "park" || entry.role === "marking"))
              ? 1
              : (y + yScale);
            const buf = getBucket(entry.block, entry.role, texFace, "opaque");
            appendFaceQuad(buf, faceName, x, y0, z, x + bw, y1, z + bd, r, g, b);
          }
        }
      }
    }

    // 1b. Боковые грани +Z и -Z (greedy merge в плоскости X × Y)
    const visitedXY = new Uint8Array(w * voxelH);
    for (let z = 0; z < h; z++) {
      for (const isSouth of [true, false]) {
        visitedXY.fill(0);
        const nzCheck = isSouth ? z + 1 : z - 1;
        const faceName = isSouth ? "pz" : "nz";

        for (let y = 0; y < voxelH; y++) {
          for (let x = 0; x < w; x++) {
            const mIdx = y * w + x;
            if (visitedXY[mIdx] || !isFullCubeAt(x, y, z) || isFullCubeAt(x, y, nzCheck)) continue;

            const kIdx = voxels[y * sliceLen + z * w + x];
            let bw = 1;
            while (x + bw < w) {
              const nm = y * w + (x + bw);
              if (visitedXY[nm] || voxels[y * sliceLen + z * w + x + bw] !== kIdx || !isFullCubeAt(x + bw, y, z) || isFullCubeAt(x + bw, y, nzCheck)) break;
              bw++;
            }

            let bh = 1;
            outerZ: while (y + bh < voxelH) {
              const yOff = (y + bh) * sliceLen + z * w;
              for (let dx = 0; dx < bw; dx++) {
                const nm = (y + bh) * w + x + dx;
                if (visitedXY[nm] || voxels[yOff + x + dx] !== kIdx || !isFullCubeAt(x + dx, y + bh, z) || isFullCubeAt(x + dx, y + bh, nzCheck)) {
                  break outerZ;
                }
              }
              bh++;
            }

            for (let dy = 0; dy < bh; dy++) {
              for (let dx = 0; dx < bw; dx++) visitedXY[(y + dy) * w + x + dx] = 1;
            }

            const key = paletteKeys[kIdx];
            const entry = palette[key];
            const [r, g, b] = getVertexRGB(key, entry);
            const y0 = y;
            const y1 = (yScale > 1 && (entry.role === "floor" || entry.role === "road" || entry.role === "park" || entry.role === "marking"))
              ? 1
              : (y + bh * yScale);
            const buf = getBucket(entry.block, entry.role, "side", "opaque");
            appendFaceQuad(buf, faceName, x, y0, z, x + bw, y1, z + 1, r, g, b);
          }
        }
      }
    }

    // 1c. Боковые грани +X и -X (greedy merge в плоскости Z × Y)
    const visitedZY = new Uint8Array(h * voxelH);
    for (let x = 0; x < w; x++) {
      for (const isEast of [true, false]) {
        visitedZY.fill(0);
        const nxCheck = isEast ? x + 1 : x - 1;
        const faceName = isEast ? "px" : "nx";

        for (let y = 0; y < voxelH; y++) {
          for (let z = 0; z < h; z++) {
            const mIdx = y * h + z;
            if (visitedZY[mIdx] || !isFullCubeAt(x, y, z) || isFullCubeAt(nxCheck, y, z)) continue;

            const kIdx = voxels[y * sliceLen + z * w + x];
            let bd = 1;
            while (z + bd < h) {
              const nm = y * h + (z + bd);
              if (visitedZY[nm] || voxels[y * sliceLen + (z + bd) * w + x] !== kIdx || !isFullCubeAt(x, y, z + bd) || isFullCubeAt(nxCheck, y, z + bd)) break;
              bd++;
            }

            let bh = 1;
            outerX: while (y + bh < voxelH) {
              for (let dz = 0; dz < bd; dz++) {
                const nm = (y + bh) * h + z + dz;
                if (visitedZY[nm] || voxels[(y + bh) * sliceLen + (z + dz) * w + x] !== kIdx || !isFullCubeAt(x, y + bh, z + dz) || isFullCubeAt(nxCheck, y + bh, z + dz)) {
                  break outerX;
                }
              }
              bh++;
            }

            for (let dy = 0; dy < bh; dy++) {
              for (let dz = 0; dz < bd; dz++) visitedZY[(y + dy) * h + z + dz] = 1;
            }

            const key = paletteKeys[kIdx];
            const entry = palette[key];
            const [r, g, b] = getVertexRGB(key, entry);
            const y0 = y;
            const y1 = (yScale > 1 && (entry.role === "floor" || entry.role === "road" || entry.role === "park" || entry.role === "marking"))
              ? 1
              : (y + bh * yScale);
            const buf = getBucket(entry.block, entry.role, "side", "opaque");
            appendFaceQuad(buf, faceName, x, y0, z, x + 1, y1, z + bd, r, g, b);
          }
        }
      }
    }

    // ------------------------------------------------------------------------
    // 2. Нестандартные воксельные формы (stairs, slab, wall, fence, pane, door,
    //    carpet, rod) и полупрозрачные/вырезные блоки (glass, water, leaves)
    // ------------------------------------------------------------------------
    for (let y = 0; y < voxelH; y++)