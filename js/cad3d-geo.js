/* ==========================================================================
   Nesteys Build CAD — 3D-геометрия v2.0 (модуль 1 из 2)
   Воксельный 6-направленный greedy meshing, формы блоков Minecraft
   (stairs/slab/wall/fence/pane/door/carpet/rod), шахты по dir и спрайты
   ========================================================================== */

export const SHADE_TOP = 1.02;
export const SHADE_NS = 0.91;
export const SHADE_EW = 0.83;
export const SHADE_BOT = 0.68;

export function unpackMeta(byte) {
  const vm = window.NesteysCAD?.VOXEL_META;
  if (vm && vm.unpackVoxelMeta) return vm.unpackVoxelMeta(byte);
  return { facing: "auto", half: "bottom", shape: "auto" };
}

export function resolveShape(entry, metaShape) {
  if (metaShape && metaShape !== "auto") return metaShape;
  if (entry?.shape && entry.shape !== "auto") return entry.shape;
  const id = String(entry?.block || "").toLowerCase();
  const r = String(entry?.role || "").toLowerCase();
  if (id.endsWith("_door") || r === "door") return "door";
  if (id.endsWith("_stairs")) return "stairs";
  if (id.endsWith("_slab")) return "slab";
  if (id.endsWith("_carpet") || id.includes("rail")) return "carpet";
  if (id.endsWith("_pane") || id.includes("iron_bars") || id.endsWith("_bars") || r === "glass") return "pane";
  if (id.endsWith("_wall")) return "wall";
  if (id.endsWith("_fence")) return "fence";
  if (id.includes("end_rod") || id.includes("lightning_rod") || id.includes("chain")) return "rod";
  if (id.includes("pillar") || id.endsWith("_log")) return "pillar";
  return "cube";
}

export function isTransparentBlock(entry) {
  if (!entry) return false;
  const r = String(entry.role || "").toLowerCase();
  const id = String(entry.block || "").toLowerCase();
  return r === "glass" || r === "water" || id.includes("glass") || id.includes("water") || id.includes("ice");
}

export function isCutoutBlock(entry, shape) {
  if (!entry) return false;
  const id = String(entry.block || "").toLowerCase();
  return (
    shape === "door" ||
    id.includes("leaves") ||
    id.includes("iron_bars") ||
    id.endsWith("_bars") ||
    id.includes("rail")
  );
}

export function createGeoBuilder() {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

export function pushFaceQuad(buf, v0, v1, v2, v3, nx, ny, nz, u0, v0t, u1, v1t, cr, cg, cb) {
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

export function appendShadedBox(getBuf, x0, y0, z0, x1, y1, z1, r, g, b, uvOpts = null) {
  if (x1 <= x0 || y1 <= y0 || z1 <= z0) return;

  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;

  const uSideX0 = uvOpts?.u0 ?? 0;
  const uSideX1 = uvOpts?.u1 ?? w;
  const uSideZ0 = uvOpts?.u0 ?? 0;
  const uSideZ1 = uvOpts?.u1 ?? d;
  const vSide0 = uvOpts?.v0 ?? 0;
  const vSide1 = uvOpts?.v1 ?? h;

  const bTop = getBuf("top");
  const bBot = getBuf("bottom");
  const bSide = getBuf("side");

  if (bTop) {
    pushFaceQuad(
      bTop,
      [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0],
      0, 1, 0, 0, 0, w, d,
      Math.min(1, r * SHADE_TOP), Math.min(1, g * SHADE_TOP), Math.min(1, b * SHADE_TOP)
    );
  }
  if (bBot) {
    pushFaceQuad(
      bBot,
      [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
      0, -1, 0, 0, 0, w, d,
      r * SHADE_BOT, g * SHADE_BOT, b * SHADE_BOT
    );
  }
  if (bSide) {
    pushFaceQuad(
      bSide,
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
      0, 0, 1, uSideX0, vSide0, uSideX1, vSide1,
      r * SHADE_NS, g * SHADE_NS, b * SHADE_NS
    );
    pushFaceQuad(
      bSide,
      [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0],
      0, 0, -1, uSideX0, vSide0, uSideX1, vSide1,
      r * SHADE_NS, g * SHADE_NS, b * SHADE_NS
    );
    pushFaceQuad(
      bSide,
      [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1],
      1, 0, 0, uSideZ0, vSide0, uSideZ1, vSide1,
      r * SHADE_EW, g * SHADE_EW, b * SHADE_EW
    );
    pushFaceQuad(
      bSide,
      [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0],
      -1, 0, 0, uSideZ0, vSide0, uSideZ1, vSide1,
      r * SHADE_EW, g * SHADE_EW, b * SHADE_EW
    );
  }
}

export function finalizeGeometry(THREE, buf) {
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

export function createLabelSprite(THREE, text, opts = {}) {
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

// ----------------------------------------------------------------------------
// Шахты (лестницы, лифты, эскалаторы, пандусы) с привязкой к стороне входа dir
// ----------------------------------------------------------------------------
function appendShaftGeometry(getBufFor, sh, H, dims, isMinecraft, dimFactor) {
  const x0 = sh.x1;
  const x1 = sh.x2 + 1;
  const z0 = sh.z1;
  const z1 = sh.z2 + 1;
  const sw = x1 - x0;
  const sd = z1 - z0;
  const dir = sh.dir || "south";
  const type = sh.type || "stairs";
  const yBase = H >= 2 ? 1.0 : 0.0;
  const yTop = H;
  const rise = Math.max(0.5, yTop - yBase);

  const put = (blockId, role, bx0, by0, bz0, bx1, by1, bz1, sr, sg, sb) => {
    const col = isMinecraft ? [dimFactor, dimFactor, dimFactor] : [sr * dimFactor, sg * dimFactor, sb * dimFactor];
    appendShadedBox((face) => getBufFor(blockId, role, face), bx0, by0, bz0, bx1, by1, bz1, col[0], col[1], col[2]);
  };

  if (type === "elevator") {
    const pad = Math.min(0.18, Math.min(sw, sd) * 0.12);
    const cx0 = x0 + pad, cx1 = x1 - pad;
    const cz0 = z0 + pad, cz1 = z1 - pad;
    const cabY0 = yBase;
    const cabY1 = Math.min(H - 0.25, yBase + Math.min(2.8, rise));
    const midX = (x0 + x1) / 2;
    const midZ = (z0 + z1) / 2;

    put("minecraft:polished_deepslate", "wall", x0, 0, z0, x1, Math.min(0.95, yBase), z1, 0.25, 0.28, 0.33);

    if (dir === "north" || dir === "south") {
      put("minecraft:deepslate_tiles", "wall", x0 + 0.04, 0, midZ - 0.09, x0 + 0.16, H, midZ + 0.09, 0.28, 0.31, 0.36);
      put("minecraft:deepslate_tiles", "wall", x1 - 0.16, 0, midZ - 0.09, x1 - 0.04, H, midZ + 0.09, 0.28, 0.31, 0.36);
    } else {
      put("minecraft:deepslate_tiles", "wall", midX - 0.09, 0, z0 + 0.04, midX + 0.09, H, z0 + 0.16, 0.28, 0.31, 0.36);
      put("minecraft:deepslate_tiles", "wall", midX - 0.09, 0, z1 - 0.16, midX + 0.09, H, z1 - 0.04, 0.28, 0.31, 0.36);
    }

    if (cabY1 > cabY0 + 0.4) {
      put("minecraft:polished_andesite", "wall", cx0, cabY0, cz0, cx1, cabY1, cz1, 0.52, 0.56, 0.62);
      put("minecraft:polished_deepslate", "wall", cx0 - 0.02, cabY1 - 0.16, cz0 - 0.02, cx1 + 0.02, cabY1, cz1 + 0.02, 0.28, 0.31, 0.36);

      const dTop = cabY1 - 0.28;
      const dSpanX = (cx1 - cx0) * 0.38;
      const dSpanZ = (cz1 - cz0) * 0.38;

      if (dir === "south") {
        put("minecraft:iron_block", "wall", midX - dSpanX, cabY0 + 0.04, cz1, midX - 0.04, dTop, cz1 + 0.08, 0.78, 0.82, 0.86);
        put("minecraft:iron_block", "wall", midX + 0.04, cabY0 + 0.04, cz1, midX + dSpanX, dTop, cz1 + 0.08, 0.78, 0.82, 0.86);
        put("minecraft:gold_block", "wall", midX - 0.24, dTop + 0.05, cz1, midX + 0.24, dTop + 0.18, cz1 + 0.1, 0.98, 0.78, 0.14);
      } else if (dir === "north") {
        put("minecraft:iron_block", "wall", midX - dSpanX, cabY0 + 0.04, cz0 - 0.08, midX - 0.04, dTop, cz0, 0.78, 0.82, 0.86);
        put("minecraft:iron_block", "wall", midX + 0.04, cabY0 + 0.04, cz0 - 0.08, midX + dSpanX, dTop, cz0, 0.78, 0.82, 0.86);
        put("minecraft:gold_block", "wall", midX - 0.24, dTop + 0.05, cz0 - 0.1, midX + 0.24, dTop + 0.18, cz0, 0.98, 0.78, 0.14);
      } else if (dir === "east") {
        put("minecraft:iron_block", "wall", cx1, cabY0 + 0.04, midZ - dSpanZ, cx1 + 0.08, dTop, midZ - 0.04, 0.78, 0.82, 0.86);
        put("minecraft:iron_block", "wall", cx1, cabY0 + 0.04, midZ + 0.04, cx1 + 0.08, dTop, midZ + dSpanZ, 0.78, 0.82, 0.86);
        put("minecraft:gold_block", "wall", cx1, dTop + 0.05, midZ - 0.24, cx1 + 0.1, dTop + 0.18, midZ + 0.24, 0.98, 0.78, 0.14);
      } else {
        put("minecraft:iron_block", "wall", cx0 - 0.08, cabY0 + 0.04, midZ - dSpanZ, cx0, dTop, midZ - 0.04, 0.78, 0.82, 0.86);
        put("minecraft:iron_block", "wall", cx0 - 0.08, cabY0 + 0.04, midZ + 0.04, cx0, dTop, midZ + dSpanZ, 0.78, 0.82, 0.86);
        put("minecraft:gold_block", "wall", cx0 - 0.1, dTop + 0.05, midZ - 0.24, cx0, dTop + 0.18, midZ + 0.24, 0.98, 0.78, 0.14);
      }

      if (H > cabY1 + 0.1) {
        put("minecraft:deepslate_tiles", "wall", midX - 0.15, cabY1, midZ - 0.03, midX - 0.08, H, midZ + 0.03, 0.25, 0.28, 0.32);
        put("minecraft:deepslate_tiles", "wall", midX + 0.08, cabY1, midZ - 0.03, midX + 0.15, H, midZ + 0.03, 0.25, 0.28, 0.32);
      }
    }
    return;
  }

  if (type === "escalator") {
    const alongX = sw >= sd;
    const len = alongX ? sw : sd;
    const cross = alongX ? sd : sw;
    const pad = Math.min(1.0, len * 0.15);
    const runLen = Math.max(1.5, len - pad * 2);
    const steps = Math.max(6, Math.round(rise * 2.2));
    const reverse = alongX ? (dir === "east") : (dir === "south");

    if (alongX) {
      const lowX0 = reverse ? x1 - pad : x0;
      const highX0 = reverse ? x0 : x1 - pad;
      put("minecraft:polished_andesite", "floor", lowX0, 0, z0, lowX0 + pad, yBase, z1, 0.48, 0.52, 0.58);
      put("minecraft:polished_andesite", "floor", highX0, Math.max(0, yTop - 0.5), z0, highX0 + pad, yTop, z1, 0.48, 0.52, 0.58);
    } else {
      const lowZ0 = reverse ? z1 - pad : z0;
      const highZ0 = reverse ? z0 : z1 - pad;
      put("minecraft:polished_andesite", "floor", x0, 0, lowZ0, x1, yBase, lowZ0 + pad, 0.48, 0.52, 0.58);
      put("minecraft:polished_andesite", "floor", x0, Math.max(0, yTop - 0.5), highZ0, x1, yTop, highZ0 + pad, 0.48, 0.52, 0.58);
    }

    const lanes = cross >= 5 ? 2 : 1;
    const dividers = lanes === 2 ? [0, 0.5, 1] : [0, 1];

    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const sy1 = yBase + t1 * rise;
      const sy0 = Math.max(0, sy1 - 0.6);
      const stepBlock = i % 2 === 0 ? "minecraft:polished_andesite" : "minecraft:gray_concrete";
      const [sr, sg, sb] = i % 2 === 0 ? [0.46, 0.50, 0.56] : [0.30, 0.33, 0.39];

      if (alongX) {
        const sx0 = reverse ? (x1 - pad - t1 * runLen) : (x0 + pad + t0 * runLen);
        const sx1 = reverse ? (x1 - pad - t0 * runLen) : (x0 + pad + t1 * runLen);
        put(stepBlock, "wall", sx0, sy0, z0 + 0.16, sx1 + 0.01, sy1, z1 - 0.16, sr, sg, sb);
        dividers.forEach((f) => {
          const cz = z0 + f * (sd - 0.24) + 0.12;
          put("minecraft:light_gray_stained_glass", "glass", sx0, sy1, cz - 0.05, sx1 + 0.01, sy1 + 0.78, cz + 0.05, 0.55, 0.78, 0.90);
          put("minecraft:black_concrete", "wall", sx0, sy1 + 0.78, cz - 0.1, sx1 + 0.01, sy1 + 0.92, cz + 0.1, 0.15, 0.17, 0.21);
        });
      } else {
        const sz0 = reverse ? (z1 - pad - t1 * runLen) : (z0 + pad + t0 * runLen);
        const sz1 = reverse ? (z1 - pad - t0 * runLen) : (z0 + pad + t1 * runLen);
        put(stepBlock, "wall", x0 + 0.16, sy0, sz0, x1 - 0.16, sy1, sz1 + 0.01, sr, sg, sb);
        dividers.forEach((f) => {
          const cx = x0 + f * (sw - 0.24) + 0.12;
          put("minecraft:light_gray_stained_glass", "glass", cx - 0.05, sy1, sz0, cx + 0.05, sy1 + 0.78, sz1 + 0.01, 0.55, 0.78, 0.90);
          put("minecraft:black_concrete", "wall", cx - 0.1, sy1 + 0.78, sz0, cx + 0.1, sy1 + 0.92, sz1 + 0.01, 0.15, 0.17, 0.21);
        });
      }
    }
    return;
  }

  if (type === "ramp") {
    const alongX = sw >= sd;
    const len = alongX ? sw : sd;
    const cross = alongX ? sd : sw;
    const segs = Math.max(8, Math.round(rise * 2.5));
    const reverse = alongX ? (x0 < dims.x - x1) : (z0 < dims.z - z1);

    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const sy1 = yBase + t1 * rise;
      const sy0 = Math.max(0, sy1 - 0.65);

      if (alongX) {
        const sx0 = reverse ? (x1 - t1 * len) : (x0 + t0 * len);
        const sx1 = reverse ? (x1 - t0 * len) : (x0 + t1 * len);
        put("minecraft:gray_concrete", "road", sx0, sy0, z0, sx1 + 0.02, sy1, z1, 0.32, 0.35, 0.40);
        put("minecraft:smooth_stone", "wall", sx0, sy1, z0, sx1 + 0.02, sy1 + 0.35, z0 + 0.25, 0.62, 0.65, 0.70);
        put("minecraft:smooth_stone", "wall", sx0, sy1, z1 - 0.25, sx1 + 0.02, sy1 + 0.35, z1, 0.62, 0.65, 0.70);
        if (cross >= 4 && i % 2 === 0) {
          const midZ = (z0 + z1) / 2;
          put("minecraft:yellow_concrete", "marking", sx0, sy1, midZ - 0.08, sx1 + 0.02, sy1 + 0.05, midZ + 0.08, 0.94, 0.76, 0.14);
        }
      } else {
        const sz0 = reverse ? (z1 - t1 * len) : (z0 + t0 * len);
        const sz1 = reverse ? (z1 - t0 * len) : (z0 + t1 * len);
        put("minecraft:gray_concrete", "road", x0, sy0, sz0, x1, sy1, sz1 + 0.02, 0.32, 0.35, 0.40);
        put("minecraft:smooth_stone", "wall", x0, sy1, sz0, x0 + 0.25, sy1 + 0.35, sz1 + 0.02, 0.62, 0.65, 0.70);
        put("minecraft:smooth_stone", "wall", x1 - 0.25, sy1, sz0, x1, sy1 + 0.35, sz1 + 0.02, 0.62, 0.65, 0.70);
        if (cross >= 4 && i % 2 === 0) {
          const midX = (x0 + x1) / 2;
          put("minecraft:yellow_concrete", "marking", midX - 0.08, sy1, sz0, midX + 0.08, sy1 + 0.05, sz1 + 0.02, 0.94, 0.76, 0.14);
        }
      }
    }
    return;
  }

  // ЛЕСТНИЦА — широкие марши с привязкой к dir
  const drawFlight = (fx0, fx1, fz0, fz1, y0, y1, axis, reverse) => {
    const steps = Math.max(4, Math.round(Math.abs(y1 - y0) * 2));
    for (let i = 0; i < steps; i++) {
      const idx = reverse ? steps - 1 - i : i;
      const sy1 = y0 + ((i + 1) / steps) * (y1 - y0);
      const sy0 = Math.max(0, sy1 - 0.65);
      const blk = i % 2 === 0 ? "minecraft:stone_bricks" : "minecraft:polished_andesite";
      const [sr, sg, sb] = i % 2 === 0 ? [0.68, 0.71, 0.75] : [0.60, 0.63, 0.68];
      if (axis === "x") {
        const dx = (fx1 - fx0) / steps;
        const sx0 = fx0 + idx * dx;
        put(blk, "wall", sx0, sy0, fz0, sx0 + dx + 0.01, sy1, fz1, sr, sg, sb);
      } else {
        const dz = (fz1 - fz0) / steps;
        const sz0 = fz0 + idx * dz;
        put(blk, "wall", fx0, sy0, sz0, fx1, sy1, sz0 + dz + 0.01, sr, sg, sb);
      }
    }
  };

  const axis = (dir === "west" || dir === "east") ? "x" : "z";
  const reverse = dir === "east" || dir === "south";
  const runSpan = axis === "x" ? sw : sd;
  const crossSpan = axis === "x" ? sd : sw;

  if (crossSpan >= 5 && runSpan >= 4) {
    const yMid = yBase + rise * 0.5;
    const land = Math.min(1.5, runSpan * 0.28);
    if (axis === "x") {
      const midZ = (z0 + z1) / 2;
      const landX0 = reverse ? x0 : x1 - land;
      const runX0 = reverse ? x0 + land : x0;
      const runX1 = reverse ? x1 : x1 - land;
      put("minecraft:smooth_stone", "floor", landX0, Math.max(0, yMid - 0.35), z0, landX0 + land, yMid, z1, 0.68, 0.71, 0.75);
      drawFlight(runX0, runX1, z0 + 0.05, midZ - 0.12, yBase, yMid, "x", reverse);
      drawFlight(runX0, runX1, midZ + 0.12, z1 - 0.05, yMid, yTop, "x", !reverse);
      put("minecraft:polished_deepslate", "wall", runX0, yBase, midZ - 0.08, runX1, yTop - 0.15, midZ + 0.08, 0.28, 0.31, 0.36);
    } else {
      const midX = (x0 + x1) / 2;
      const landZ0 = reverse ? z0 : z1 - land;
      const runZ0 = reverse ? z0 + land : z0;
      const runZ1 = reverse ? z1 : z1 - land;
      put("minecraft:smooth_stone", "floor", x0, Math.max(0, yMid - 0.35), landZ0, x1, yMid, landZ0 + land, 0.68, 0.71, 0.75);
      drawFlight(x0 + 0.05, midX - 0.12, runZ0, runZ1, yBase, yMid, "z", reverse);
      drawFlight(midX + 0.12, x1 - 0.05, runZ0, runZ1, yMid, yTop, "z", !reverse);
      put("minecraft:polished_deepslate", "wall", midX - 0.08, yBase, runZ0, midX + 0.08, yTop - 0.15, runZ1, 0.28, 0.31, 0.36);
    }
  } else {
    const entryPad = runSpan >= 4 ? 0.75 : 0.35;
    if (axis === "x") {
      const padX0 = reverse ? x1 - entryPad : x0;
      const runX0 = reverse ? x0 : x0 + entryPad;
      const runX1 = reverse ? x1 - entryPad : x1;
      put("minecraft:smooth_stone", "floor", padX0, 0, z0, padX0 + entryPad, yBase, z1, 0.64, 0.68, 0.73);
      drawFlight(runX0, runX1, z0 + 0.12, z1 - 0.12, yBase, yTop, "x", reverse);
      put("minecraft:polished_deepslate", "wall", runX0, yBase, z0, runX1, yBase + 0.85, z0 + 0.12, 0.28, 0.31, 0.36);
      put("minecraft:polished_deepslate", "wall", runX0, yBase, z1 - 0.12, runX1, yBase + 0.85, z1, 0.28, 0.31, 0.36);
    } else {
      const padZ0 = reverse ? z1 - entryPad : z0;
      const runZ0 = reverse ? z0 : z0 + entryPad;
      const runZ1 = reverse ? z1 - entryPad : z1;
      put("minecraft:smooth_stone", "floor", x0, 0, padZ0, x1, yBase, padZ0 + entryPad, 0.64, 0.68, 0.73);
      drawFlight(x0 + 0.12, x1 - 0.12, runZ0, runZ1, yBase, yTop, "z", reverse);
      put("minecraft:polished_deepslate", "wall", x0, yBase, runZ0, x0 + 0.12, yBase + 0.85, runZ1, 0.28, 0.31, 0.36);
      put("minecraft:polished_deepslate", "wall", x1 - 0.12, yBase, runZ0, x1, yBase + 0.85, runZ1, 0.28, 0.31, 0.36);
    }
  }
}

// ----------------------------------------------------------------------------
// Некубические формы блоков Minecraft (stairs, slab, wall, fence, pane, door, carpet, rod)
// ----------------------------------------------------------------------------
function appendNonCubeVoxel(
  getBuf, x, y, z, shape, facing, half,
  isSolidNeighbor, isConnectableNeighbor,
  r, g, b, isMinecraft, dimFactor
) {
  if (shape === "slab") {
    const y0 = half === "top" ? y + 0.5 : y;
    const y1 = half === "top" ? y + 1.0 : y + 0.5;
    appendShadedBox(getBuf, x, y0, z, x + 1, y1, z + 1, r, g, b, { v0: half === "top" ? 0.5 : 0, v1: half === "top" ? 1 : 0.5 });
    return;
  }
  if (shape === "carpet") {
    appendShadedBox(getBuf, x, y, z, x + 1, y + 0.08, z + 1, r, g, b, { v0: 0, v1: 0.08 });
    return;
  }
  if (shape === "rod") {
    appendShadedBox(getBuf, x + 0.375, y, z + 0.375, x + 0.625, y + 1, z + 0.625, r, g, b, { u0: 0.375, u1: 0.625, v0: 0, v1: 1 });
    return;
  }
  if (shape === "stairs") {
    const isTop = half === "top";
    appendShadedBox(getBuf, x, isTop ? y + 0.5 : y, z, x + 1, isTop ? y + 1 : y + 0.5, z + 1, r, g, b, { v0: isTop ? 0.5 : 0, v1: isTop ? 1 : 0.5 });
    const dir = facing === "auto" ? "north" : facing;
    let sx0 = x, sx1 = x + 1, sz0 = z, sz1 = z + 1;
    if (dir === "north") sz1 = z + 0.5;
    else if (dir === "south") sz0 = z + 0.5;
    else if (dir === "west") sx1 = x + 0.5;
    else if (dir === "east") sx0 = x + 0.5;
    appendShadedBox(getBuf, sx0, isTop ? y : y + 0.5, sz0, sx1, isTop ? y + 0.5 : y + 1, sz1, r, g, b, { v0: isTop ? 0 : 0.5, v1: isTop ? 0.5 : 1 });
    return;
  }
  if (shape === "wall" || shape === "fence") {
    const connN = isConnectableNeighbor(x, y, z - 1);
    const connS = isConnectableNeighbor(x, y, z + 1);
    const connW = isConnectableNeighbor(x - 1, y, z);
    const connE = isConnectableNeighbor(x + 1, y, z);
    const isWall = shape === "wall";
    const straightX = connW && connE && !connN && !connS;
    const straightZ = connN && connS && !connW && !connE;
    const hasPost = !isWall || (!straightX && !straightZ) || isSolidNeighbor(x, y + 1, z);

    if (isWall) {
      if (hasPost) appendShadedBox(getBuf, x + 0.25, y, z + 0.25, x + 0.75, y + 1, z + 0.75, r, g, b, { u0: 0.25, u1: 0.75, v0: 0, v1: 1 });
      const armH = 0.875;
      if (connN) appendShadedBox(getBuf, x + 0.3125, y, z, x + 0.6875, y + armH, z + 0.5, r, g, b, { u0: 0, u1: 0.5, v0: 0, v1: armH });
      if (connS) appendShadedBox(getBuf, x + 0.3125, y, z + 0.5, x + 0.6875, y + armH, z + 1, r, g, b, { u0: 0.5, u1: 1, v0: 0, v1: armH });
      if (connW) appendShadedBox(getBuf, x, y, z + 0.3125, x + 0.5, y + armH, z + 0.6875, r, g, b, { u0: 0, u1: 0.5, v0: 0, v1: armH });
      if (connE) appendShadedBox(getBuf, x + 0.5, y, z + 0.3125, x + 1, y + armH, z + 0.6875, r, g, b, { u0: 0.5, u1: 1, v0: 0, v1: armH });
    } else {
      appendShadedBox(getBuf, x + 0.375, y, z + 0.375, x + 0.625, y + 1, z + 0.625, r, g, b, { u0: 0.375, u1: 0.625, v0: 0, v1: 1 });
      [[0.375, 0.5625], [0.75, 0.9375]].forEach(([by0, by1]) => {
        if (connN) appendShadedBox(getBuf, x + 0.4375, y + by0, z, x + 0.5625, y + by1, z + 0.5, r, g, b);
        if (connS) appendShadedBox(getBuf, x + 0.4375, y + by0, z + 0.5, x + 0.5625, y + by1, z + 1, r, g, b);
        if (connW) appendShadedBox(getBuf, x, y + by0, z + 0.4375, x + 0.5, y + by1, z + 0.5625, r, g, b);
        if (connE) appendShadedBox(getBuf, x + 0.5, y + by0, z + 0.4375, x + 1, y + by1, z + 0.5625, r, g, b);
      });
    }
    return;
  }
  if (shape === "pane") {
    const connN = isConnectableNeighbor(x, y, z - 1);
    const connS = isConnectableNeighbor(x, y, z + 1);
    const connW = isConnectableNeighbor(x - 1, y, z);
    const connE = isConnectableNeighbor(x + 1, y, z);
    const anyConn = connN || connS || connW || connE;
    if (!anyConn || (connW && connE && !connN && !connS)) {
      appendShadedBox(getBuf, x, y, z + 0.4375, x + 1, y + 1, z + 0.5625, r, g, b, { u0: 0, u1: 1, v0: 0, v1: 1 });
    } else if (connN && connS && !connW && !connE) {
      appendShadedBox(getBuf, x + 0.4375, y, z, x + 0.5625, y + 1, z + 1, r, g, b, { u0: 0, u1: 1, v0: 0, v1: 1 });
    } else {
      appendShadedBox(getBuf, x + 0.4375, y, z + 0.4375, x + 0.5625, y + 1, z + 0.5625, r, g, b, { u0: 0.4375, u1: 0.5625, v0: 0, v1: 1 });
      if (connN) appendShadedBox(getBuf, x + 0.4375, y, z, x + 0.5625, y + 1, z + 0.4375, r, g, b, { u0: 0, u1: 0.4375, v0: 0, v1: 1 });
      if (connS) appendShadedBox(getBuf, x + 0.4375, y, z + 0.5625, x + 0.5625, y + 1, z + 1, r, g, b, { u0: 0.5625, u1: 1, v0: 0, v1: 1 });
      if (connW) appendShadedBox(getBuf, x, y, z + 0.4375, x + 0.4375, y + 1, z + 0.5625, r, g, b, { u0: 0, u1: 0.4375, v0: 0, v1: 1 });
      if (connE) appendShadedBox(getBuf, x + 0.5625, y, z + 0.4375, x + 1, y + 1, z + 0.5625, r, g, b, { u0: 0.5625, u1: 1, v0: 0, v1: 1 });
    }
    return;
  }
  if (shape === "door") {
    let alongX = true;
    if (facing === "north" || facing === "south") alongX = true;
    else if (facing === "west" || facing === "east") alongX = false;
    else {
      const scoreX = (isConnectableNeighbor(x - 1, y, z) ? 1 : 0) + (isConnectableNeighbor(x + 1, y, z) ? 1 : 0);
      const scoreZ = (isConnectableNeighbor(x, y, z - 1) ? 1 : 0) + (isConnectableNeighbor(x, y, z + 1) ? 1 : 0);
      alongX = scoreX >= scoreZ;
    }

    if (isMinecraft) {
      const v0 = half === "top" ? 0.5 : 0.0;
      const v1 = half === "top" ? 1.0 : 0.5;
      const leafBuf = () => getBuf("door");
      if (alongX) appendShadedBox(leafBuf, x, y, z + 0.40625, x + 1, y + 1, z + 0.59375, r, g, b, { u0: 0, u1: 1, v0, v1 });
      else appendShadedBox(leafBuf, x + 0.40625, y, z, x + 0.59375, y + 1, z + 1, r, g, b, { u0: 0, u1: 1, v0, v1 });
    } else {
      const fr = r * 0.66, fg = g * 0.66, fb = b * 0.66;
      const hr = 0.94 * dimFactor, hg = 0.78 * dimFactor, hb = 0.22 * dimFactor;
      if (alongX) {
        appendShadedBox(getBuf, x, y, z + 0.1, x + 0.09, y + 1, z + 0.9, fr, fg, fb);
        appendShadedBox(getBuf, x + 0.91, y, z + 0.1, x + 1, y + 1, z + 0.9, fr, fg, fb);
        appendShadedBox(getBuf, x + 0.09, y, z + 0.41, x + 0.91, y + 1, z + 0.59, r, g, b);
        if (half === "top") appendShadedBox(getBuf, x + 0.09, y + 0.9, z + 0.1, x + 0.91, y + 1, z + 0.9, fr, fg, fb);
        else appendShadedBox(getBuf, x + 0.72, y + 0.85, z + 0.32, x + 0.84, y + 0.96, z + 0.68, hr, hg, hb);
      } else {
        appendShadedBox(getBuf, x + 0.1, y, z, x + 0.9, y + 1, z + 0.09, fr, fg, fb);
        appendShadedBox(getBuf, x + 0.1, y, z + 0.91, x + 0.9, y + 1, z + 1, fr, fg, fb);
        appendShadedBox(getBuf, x + 0.41, y, z + 0.09, x + 0.59, y + 1, z + 0.91, r, g, b);
        if (half === "top") appendShadedBox(getBuf, x + 0.1, y + 0.9, z + 0.09, x + 0.9, y + 1, z + 0.91, fr, fg, fb);
        else appendShadedBox(getBuf, x + 0.32, y + 0.85, z + 0.72, x + 0.68, y + 0.96, z + 0.84, hr, hg, hb);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// Компиляция геометрии слоя (6-направленный Greedy Meshing + особые формы + шахты)
// ----------------------------------------------------------------------------
export function buildLayerGeometry(THREE, layer, dims, palette, paletteKeys, ctxOpts) {
  const { isMinecraft, hlKey, getColor, schemeOpaqueMat, schemeGlassMat, getMinecraftMaterial } = ctxOpts;
  const w = dims.x;
  const h = dims.z;
  const sliceLen = w * h;
  const H = Math.max(1, layer.height || 1);
  const voxelH = layer.voxelH || 1;
  const isUniformY = Boolean(layer.isUniformY) || !(layer.voxels instanceof Uint16Array);
  const tmpColor = new THREE.Color();

  const shaftInteriorMask = new Uint8Array(sliceLen);
  if (Array.isArray(layer.shafts)) {
    layer.shafts.forEach((sh) => {
      for (let sz = sh.z1; sz <= sh.z2; sz++) {
        for (let sx = sh.x1; sx <= sh.x2; sx++) {
          if (sx >= 0 && sz >= 0 && sx < w && sz < h) shaftInteriorMask[sz * w + sx] = 1;
        }
      }
    });
  }

  const buckets = new Map();
  const getBucket = (blockId, role, face, isTransp, isCutout) => {
    if (!isMinecraft) {
      const bKey = isTransp ? "__scheme_glass" : "__scheme_opaque";
      let item = buckets.get(bKey);
      if (!item) {
        item = { buf: createGeoBuilder(), material: isTransp ? schemeGlassMat : schemeOpaqueMat, isOpaque: !isTransp };
        buckets.set(bKey, item);
      }
      return item.buf;
    }
    const normFace = face === "door" ? "door" : face === "bottom" ? "bottom" : face === "top" ? "top" : "side";
    const bKey = `${blockId}|${normFace}|${isTransp ? 1 : 0}|${isCutout ? 1 : 0}`;
    let item = buckets.get(bKey);
    if (!item) {
      item = {
        buf: createGeoBuilder(),
        material: getMinecraftMaterial(blockId, role, normFace, isTransp, isCutout),
        isOpaque: !isTransp && !isCutout
      };
      buckets.set(bKey, item);
    }
    return item.buf;
  };

  const colorForKey = (key, entry) => {
    const dim = hlKey && key !== hlKey ? 0.28 : 1.0;
    if (isMinecraft) {
      if (hlKey && key === hlKey) return [1.0, 0.88, 0.35, 1.0];
      return [dim, dim, dim, dim];
    }
    if (hlKey && key === hlKey) {
      tmpColor.set("#FFC400");
      return [tmpColor.r, tmpColor.g, tmpColor.b, 1.0];
    }
    tmpColor.set(getColor(entry.block, entry.role === "shaft" ? "wall" : entry.role).base);
    return [tmpColor.r * dim, tmpColor.g * dim, tmpColor.b * dim, dim];
  };

  if (isUniformY) {
    const grid = layer.grid;
    const visited = new Uint8Array(sliceLen);
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const idx = z * w + x;
        if (visited[idx]) continue;
        const key = grid[idx];
        if (!key || key === "." || shaftInteriorMask[idx]) { visited[idx] = 1; continue; }
        const entry = palette[key];
        if (!entry || entry.role === "air") { visited[idx] = 1; continue; }

        let bw = 1;
        while (x + bw < w && !visited[z * w + x + bw] && grid[z * w + x + bw] === key && !shaftInteriorMask[z * w + x + bw]) bw++;
        let bd = 1;
        outer: while (z + bd < h) {
          const ro = (z + bd) * w;
          for (let dx = 0; dx < bw; dx++) {
            if (visited[ro + x + dx] || grid[ro + x + dx] !== key || shaftInteriorMask[ro + x + dx]) break outer;
          }
          bd++;
        }
        for (let dz = 0; dz < bd; dz++) {
          const ro = (z + dz) * w;
          for (let dx = 0; dx < bw; dx++) visited[ro + x + dx] = 1;
        }

        const role = entry.role;
        const y1 = role === "water" ? 0.85 : role === "marking" ? 1.04 : (role === "floor" || role === "road" || role === "park" || role === "roof") ? 1 : role === "tree" ? Math.max(2, Math.min(H, 4)) : role === "building" ? Math.max(H, 6) : H;
        const isTransp = isTransparentBlock(entry);
        const isCut = isCutoutBlock(entry, "cube");
        const [r, g, b] = colorForKey(key, entry);
        appendShadedBox((face) => getBucket(entry.block, role, face, isTransp, isCut), x, 0, z, x + bw, y1, z + bd, r, g, b);
      }
    }
  } else {
    const voxels = layer.voxels;
    const meta = layer.meta;
    const keyCount = paletteKeys.length;
    const kEntry = new Array(keyCount);
    const kTransp = new Uint8Array(keyCount);
    const kCutout = new Uint8Array(keyCount);
    const kFullOpaque = new Uint8Array(keyCount);
    const kColor = new Array(keyCount);

    for (let i = 1; i < keyCount; i++) {
      const key = paletteKeys[i];
      const entry = palette[key];
      kEntry[i] = entry;
      if (!entry || entry.role === "air") continue;
      const shp = resolveShape(entry, null);
      kTransp[i] = isTransparentBlock(entry) ? 1 : 0;
      kCutout[i] = isCutoutBlock(entry, shp) ? 1 : 0;
      kFullOpaque[i] = (!kTransp[i] && !kCutout[i] && (shp === "cube" || shp === "pillar")) ? 1 : 0;
      kColor[i] = colorForKey(key, entry);
    }

    const isOpaqueCubeAt = (x, y, z) => {
      if (x < 0 || z < 0 || x >= w || z >= h || y < 0 || y >= voxelH) return false;
      const cellIdx = z * w + x;
      if (shaftInteriorMask[cellIdx]) return false;
      const vIdx = y * sliceLen + cellIdx;
      const kIdx = voxels[vIdx];
      if (kIdx === 0) return false;
      const mShape = (meta[vIdx] >> 4) & 0x0f;
      return (mShape === 0 || mShape === 1 || mShape === 7) && kFullOpaque[kIdx] === 1;
    };

    const isConnectableAt = (x, y, z) => {
      if (x < 0 || z < 0 || x >= w || z >= h || y < 0 || y >= voxelH) return false;
      const cellIdx = z * w + x;
      if (shaftInteriorMask[cellIdx]) return false;
      const kIdx = voxels[y * sliceLen + cellIdx];
      if (kIdx === 0) return false;
      const r = kEntry[kIdx]?.role;
      return r !== "air" && r !== "floor" && r !== "road" && r !== "park" && r !== "water" && r !== "marking";
    };

    // ±Y (горизонтальные плоскости)
    const maskHoriz = new Uint16Array(w * h);
    const emitHorizPlane = (y, isTop) => {
      maskHoriz.fill(0);
      const ny = isTop ? y + 1 : y - 1;
      for (let z = 0; z < h; z++) {
        const row = z * w;
        for (let x = 0; x < w; x++) {
          const cellIdx = row + x;
          if (shaftInteriorMask[cellIdx]) continue;
          const vIdx = y * sliceLen + cellIdx;
          const kIdx = voxels[vIdx];
          if (kIdx === 0) continue;
          const mShape = (meta[vIdx] >> 4) & 0x0f;
          if (!(mShape === 0 || mShape === 1 || mShape === 7) || !kFullOpaque[kIdx]) continue;
          if (ny >= 0 && ny < voxelH && isOpaqueCubeAt(x, ny, z)) continue;
          maskHoriz[cellIdx] = kIdx;
        }
      }
      const faceName = isTop ? "top" : "bottom";
      const shade = isTop ? SHADE_TOP : SHADE_BOT;
      const py = isTop ? y + 1 : y;
      for (let z = 0; z < h; z++) {
        for (let x = 0; x < w; x++) {
          const kIdx = maskHoriz[z * w + x];
          if (kIdx === 0) continue;
          let bw = 1;
          while (x + bw < w && maskHoriz[z * w + x + bw] === kIdx) bw++;
          let bd = 1;
          outerH: while (z + bd < h) {
            const ro = (z + bd) * w;
            for (let dx = 0; dx < bw; dx++) if (maskHoriz[ro + x + dx] !== kIdx) break outerH;
            bd++;
          }
          for (let dz = 0; dz < bd; dz++) {
            const ro = (z + dz) * w;
            for (let dx = 0; dx < bw; dx++) maskHoriz[ro + x + dx] = 0;
          }
          const entry = kEntry[kIdx];
          const [r, g, b] = kColor[kIdx];
          const buf = getBucket(entry.block, entry.role, faceName, false, false);
          const cr = Math.min(1, r * shade), cg = Math.min(1, g * shade), cb = Math.min(1, b * shade);
          if (isTop) pushFaceQuad(buf, [x, py, z + bd], [x + bw, py, z + bd], [x + bw, py, z], [x, py, z], 0, 1, 0, 0, 0, bw, bd, cr, cg, cb);
          else pushFaceQuad(buf, [x, py, z], [x + bw, py, z], [x + bw, py, z + bd], [x, py, z + bd], 0, -1, 0, 0, 0, bw, bd, cr, cg, cb);
        }
      }
    };
    for (let y = 0; y < voxelH; y++) { emitHorizPlane(y, true); emitHorizPlane(y, false); }

    // ±Z (север/юг)
    const maskZ = new Uint16Array(w * voxelH);
    const emitZPlane = (z, isSouth) => {
      maskZ.fill(0);
      const nz = isSouth ? z + 1 : z - 1;
      for (let y = 0; y < voxelH; y++) {
        const yOff = y * sliceLen + z * w;
        const mOff = y * w;
        for (let x = 0; x < w; x++) {
          if (shaftInteriorMask[z * w + x]) continue;
          const kIdx = voxels[yOff + x];
          if (kIdx === 0) continue;
          const mShape = (meta[yOff + x] >> 4) & 0x0f;
          if (!(mShape === 0 || mShape === 1 || mShape === 7) || !kFullOpaque[kIdx]) continue;
          if (nz >= 0 && nz < h && isOpaqueCubeAt(x, y, nz)) continue;
          maskZ[mOff + x] = kIdx;
        }
      }
      const pz = isSouth ? z + 1 : z;
      for (let y = 0; y < voxelH; y++) {
        for (let x = 0; x < w; x++) {
          const kIdx = maskZ[y * w + x];
          if (kIdx === 0) continue;
          let bw = 1;
          while (x + bw < w && maskZ[y * w + x + bw] === kIdx) bw++;
          let bh = 1;
          outerZ: while (y + bh < voxelH) {
            const ro = (y + bh) * w;
            for (let dx = 0; dx < bw; dx++) if (maskZ[ro + x + dx] !== kIdx) break outerZ;
            bh++;
          }
          for (let dy = 0; dy < bh; dy++) {
            const ro = (y + dy) * w;
            for (let dx = 0; dx < bw; dx++) maskZ[ro + x + dx] = 0;
          }
          const entry = kEntry[kIdx];
          const [r, g, b] = kColor[kIdx];
          const buf = getBucket(entry.block, entry.role, "side", false, false);
          const cr = r * SHADE_NS, cg = g * SHADE_NS, cb = b * SHADE_NS;
          if (isSouth) pushFaceQuad(buf, [x, y, pz], [x + bw, y, pz], [x + bw, y + bh, pz], [x, y + bh, pz], 0, 0, 1, 0, 0, bw, bh, cr, cg, cb);
          else pushFaceQuad(buf, [x + bw, y, pz], [x, y, pz], [x, y + bh, pz], [x + bw, y + bh, pz], 0, 0, -1, 0, 0, bw, bh, cr, cg, cb);
        }
      }
    };
    for (let z = 0; z < h; z++) { emitZPlane(z, true); emitZPlane(z, false); }

    // ±X (запад/восток)
    const maskX = new Uint16Array(h * voxelH);
    const emitXPlane = (x, isEast) => {
      maskX.fill(0);
      const nx = isEast ? x + 1 : x - 1;
      for (let y = 0; y < voxelH; y++) {
        const yOff = y * sliceLen;
        const mOff = y * h;
        for (let z = 0; z < h; z++) {
          const cellIdx = z * w + x;
          if (shaftInteriorMask[cellIdx]) continue;
          const kIdx = voxels[yOff + cellIdx];
          if (kIdx === 0) continue;
          const mShape = (meta[yOff + cellIdx] >> 4) & 0x0f;
          if (!(mShape === 0 || mShape === 1 || mShape === 7) || !kFullOpaque[kIdx]) continue;
          if (nx >= 0 && nx < w && isOpaqueCubeAt(nx, y, z)) continue;
          maskX[mOff + z] = kIdx;
        }
      }
      const px = isEast ? x + 1 : x;
      for (let y = 0; y < voxelH; y++) {
        for (let z = 0; z < h; z++) {
          const kIdx = maskX[y * h + z];
          if (kIdx === 0) continue;
          let bd = 1;
          while (z + bd < h && maskX[y * h + z + bd] === kIdx) bd++;
          let bh = 1;
          outerX: while (y + bh < voxelH) {
            const ro = (y + bh) * h;
            for (let dz = 0; dz < bd; dz++) if (maskX[ro + z + dz] !== kIdx) break outerX;
            bh++;
          }
          for (let dy = 0; dy < bh; dy++) {
            const ro = (y + dy) * h;
            for (let dz = 0; dz < bd; dz++) maskX[ro + z + dz] = 0;
          }
          const entry = kEntry[kIdx];
          const [r, g, b] = kColor[kIdx];
          const buf = getBucket(entry.block, entry.role, "side", false, false);
          const cr = r * SHADE_EW, cg = g * SHADE_EW, cb = b * SHADE_EW;
          if (isEast) pushFaceQuad(buf, [px, y, z + bd], [px, y, z], [px, y + bh, z], [px, y + bh, z + bd], 1, 0, 0, 0, 0, bd, bh, cr, cg, cb);
          else pushFaceQuad(buf, [px, y, z], [px, y, z + bd], [px, y + bh, z + bd], [px, y + bh, z], -1, 0, 0, 0, 0, bd, bh, cr, cg, cb);
        }
      }
    };
    for (let x = 0; x < w; x++) { emitXPlane(x, true); emitXPlane(x, false); }

    // Особые формы + стекло/вода/листва
    for (let y = 0; y < voxelH; y++) {
      const yOff = y * sliceLen;
      for (let z = 0; z < h; z++) {
        const row = z * w;
        for (let x = 0; x < w; x++) {
          const cellIdx = row + x;
          if (shaftInteriorMask[cellIdx]) continue;
          const vIdx = yOff + cellIdx;
          const kIdx = voxels[vIdx];
          if (kIdx === 0) continue;

          const mByte = meta[vIdx];
          const mShapeCode = (mByte >> 4) & 0x0f;
          if ((mShapeCode === 0 || mShapeCode === 1 || mShapeCode === 7) && kFullOpaque[kIdx]) continue;

          const entry = kEntry[kIdx];
          const um = unpackMeta(mByte);
          const shape = resolveShape(entry, um.shape);
          const isTransp = kTransp[kIdx] === 1;
          const isCut = isCutoutBlock(entry, shape);
          const [r, g, b, dim] = kColor[kIdx];
          const getBufForVoxel = (face) => getBucket(entry.block, entry.role, face, isTransp, isCut);

          if (entry.role === "water" || String(entry.block).includes("water")) {
            appendShadedBox(getBufForVoxel, x, y, z, x + 1, y + 0.85, z + 1, r, g, b);
          } else if (shape === "cube" || shape === "pillar") {
            appendShadedBox(getBufForVoxel, x, y, z, x + 1, y + 1, z + 1, r, g, b);
          } else {
            appendNonCubeVoxel(getBufForVoxel, x, y, z, shape, um.facing, um.half, isOpaqueCubeAt, isConnectableAt, r, g, b, isMinecraft, dim);
          }
        }
      }
    }
  }

  // Начинка шахт
  const shaftBuf = createGeoBuilder();
  if (Array.isArray(layer.shafts)) {
    const shaftDim = hlKey ? 0.35 : 1.0;
    layer.shafts.forEach((sh) => {
      appendShaftGeometry((blk, role, face) => getBucket(blk, role, face, role === "glass", false), sh, H, dims, isMinecraft, shaftDim);
      appendShadedBox(() => shaftBuf, sh.x1 + 0.03, 0, sh.z1 + 0.03, sh.x2 + 0.97, H, sh.z2 + 0.97, 0.93, 0.13, 0.35);
    });
  }

  const meshesSpec = [];
  const edgeSourceGeos = [];
  buckets.forEach((item) => {
    const geo = finalizeGeometry(THREE, item.buf);
    if (!geo) return;
    meshesSpec.push({ geo, material: item.material });
    if (item.isOpaque) edgeSourceGeos.push(geo);
  });

  return { meshesSpec, shaftGeo: finalizeGeometry(THREE, shaftBuf), edgeSourceGeos };
}