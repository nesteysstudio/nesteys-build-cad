/* ==========================================================================
   Nesteys Build CAD — 3D-геометрия v2.0 (модуль для js/cad3d.js)
   Формы блоков Minecraft, greedy meshing со скрытием внутренних граней
   и генератор шахт (лестницы, лифты, эскалаторы, пандусы) по направлению dir
   ========================================================================== */

const SHADE_TOP = 1.02;
const SHADE_NS = 0.91;
const SHADE_EW = 0.83;
const SHADE_BOT = 0.68;

function unpackMeta(byte) {
  const vm = window.NesteysCAD?.VOXEL_META;
  if (vm && vm.unpackVoxelMeta) return vm.unpackVoxelMeta(byte);
  return { facing: "auto", half: "bottom", shape: "auto" };
}

function resolveShape(entry, metaShape) {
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

function isTransparentBlock(entry) {
  if (!entry) return false;
  const r = String(entry.role || "").toLowerCase();
  const id = String(entry.block || "").toLowerCase();
  return r === "glass" || r === "water" || id.includes("glass") || id.includes("water") || id.includes("ice");
}

function isCutoutBlock(entry, shape) {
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

function createGeoBuilder() {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

function pushFaceQuad(buf, v0, v1, v2, v3, nx, ny, nz, u0, v0t, u1, v1t, cr, cg, cb) {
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

function appendShadedBox(getBuf, x0, y0, z0, x1, y1, z1, r, g, b, uvOpts = null) {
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
      0, 1, 0,
      0, 0, w, d,
      Math.min(1, r * SHADE_TOP), Math.min(1, g * SHADE_TOP), Math.min(1, b * SHADE_TOP)
    );
  }
  if (bBot) {
    pushFaceQuad(
      bBot,
      [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
      0, -1, 0,
      0, 0, w, d,
      r * SHADE_BOT, g * SHADE_BOT, b * SHADE_BOT
    );
  }
  if (bSide) {
    pushFaceQuad(
      bSide,
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
      0, 0, 1,
      uSideX0, vSide0, uSideX1, vSide1,
      r * SHADE_NS, g * SHADE_NS, b * SHADE_NS
    );
    pushFaceQuad(
      bSide,
      [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0],
      0, 0, -1,
      uSideX0, vSide0, uSideX1, vSide1,
      r * SHADE_NS, g * SHADE_NS, b * SHADE_NS
    );
    pushFaceQuad(
      bSide,
      [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1],
      1, 0, 0,
      uSideZ0, vSide0, uSideZ1, vSide1,
      r * SHADE_EW, g * SHADE_EW, b * SHADE_EW
    );
    pushFaceQuad(
      bSide,
      [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0],
      -1, 0, 0,
      uSideZ0, vSide0, uSideZ1, vSide1,
      r * SHADE_EW, g * SHADE_EW, b * SHADE_EW
    );
  }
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
    appendShadedBox(
      (face) => getBufFor(blockId, role, face),
      bx0, by0, bz0, bx1, by1, bz1,
      col[0], col[1], col[2]
    );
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
        put("minecraft:iron_block", "wall", cx1, cabY0 + 0.04, midZ - dSpanZ, cx