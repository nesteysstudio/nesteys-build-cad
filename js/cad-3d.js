/* ==========================================================================
   Nesteys Build CAD — Встроенный 3D WebGL воксельный движок (js/cad-3d.js) v4.1
   Нулевые внешние зависимости (чистый WebGL 1.0).
   Фирменная тёмно-красная палитра (#0B0C10 + #E5192B / #FE0000).
   Подложка в виде реальной земли Minecraft (дёрн Y=-1 + земля глубже) с сеткой
   поверх и реальным вырезанием котлованов при выемке грунта (dig).
   ========================================================================== */

(function () {
  window.NesteysCAD = window.NesteysCAD || {};

  const VS_VOXEL = `
    attribute vec3 aPos;
    attribute vec2 aUv;
    attribute float aShade;
    attribute vec4 aTint;
    uniform mat4 uMvp;
    varying vec2 vUv;
    varying float vShade;
    varying vec4 vTint;
    void main() {
      gl_Position = uMvp * vec4(aPos, 1.0);
      vUv = aUv;
      vShade = aShade;
      vTint = aTint;
    }
  `;

  const FS_VOXEL = `
    precision mediump float;
    uniform sampler2D uAtlas;
    uniform float uUseTex;
    varying vec2 vUv;
    varying float vShade;
    varying vec4 vTint;
    void main() {
      vec4 tex = uUseTex > 0.5 ? texture2D(uAtlas, vUv) : vec4(1.0);
      if (tex.a < 0.08) discard;
      vec3 col = tex.rgb * vTint.rgb * vShade;
      gl_FragColor = vec4(col, tex.a * vTint.a);
    }
  `;

  const VS_LINE = `
    attribute vec3 aPos;
    attribute vec4 aColor;
    uniform mat4 uMvp;
    varying vec4 vColor;
    void main() {
      gl_Position = uMvp * vec4(aPos, 1.0);
      vColor = aColor;
    }
  `;

  const FS_LINE = `
    precision mediump float;
    varying vec4 vColor;
    void main() {
      gl_FragColor = vColor;
    }
  `;

  // ---- Лёгкая 4x4 матричная математика (column-major для WebGL) ----
  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }

  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl; zy /= zl; zz /= zl;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    let xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1
    ]);
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function mat4Invert(m) {
    const inv = new Float32Array(16);
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
    const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
    const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
    const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return null;
    det = 1.0 / det;
    inv[0]  = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    inv[1]  = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    inv[2]  = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    inv[3]  = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    inv[4]  = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    inv[5]  = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    inv[6]  = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    inv[7]  = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    inv[8]  = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    inv[9]  = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    inv[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    inv[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    inv[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    inv[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    inv[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    inv[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return inv;
  }

  function unproject(ndcX, ndcY, ndcZ, invMvp) {
    const x = invMvp[0] * ndcX + invMvp[4] * ndcY + invMvp[8]  * ndcZ + invMvp[12];
    const y = invMvp[1] * ndcX + invMvp[5] * ndcY + invMvp[9]  * ndcZ + invMvp[13];
    const z = invMvp[2] * ndcX + invMvp[6] * ndcY + invMvp[10] * ndcZ + invMvp[14];
    const w = invMvp[3] * ndcX + invMvp[7] * ndcY + invMvp[11] * ndcZ + invMvp[15] || 1;
    return [x / w, y / w, z / w];
  }

  // ---- Помощники текстур и процедурный дёрн / земля в стиле Minecraft ----
  function getTexEngine() { return window.NesteysCAD?.textures || null; }
  function unpackMeta(byte) {
    const fn = window.NesteysCAD?.VOXEL_META?.unpackVoxelMeta;
    return fn ? fn(byte) : { shape: "auto", facing: "auto", half: "bottom" };
  }

  function isTranslucentBlock(entry) {
    if (!entry) return false;
    const id = String(entry.block || "").toLowerCase();
    const r = String(entry.role || "").toLowerCase();
    return r === "glass" || r === "water" || id.includes("glass") || id.includes("water") || id.includes("ice");
  }

  function resolveShape(entry, metaByte) {
    const m = unpackMeta(metaByte);
    const shape = m.shape !== "auto" ? m.shape : (entry?.shape || "cube");
    const facing = m.facing !== "auto" ? m.facing : (entry?.facing || "auto");
    const half = m.shape !== "auto" ? m.half : (entry?.half || "bottom");
    return { shape, facing, half };
  }

  function pixelHash(x, y, seed) {
    let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) % 100;
  }

  function drawProceduralDirt(g, dx, dy, tileSize) {
    const cell = tileSize / 16;
    const palette = ["#866043", "#79553A", "#966C4A", "#6D4B32", "#5D3E29", "#8E6648"];
    for (let py = 0; py < 16; py++) {
      for (let px = 0; px < 16; px++) {
        const h = pixelHash(px, py, 11);
        g.fillStyle = h === 0 || h === 1 ? "#8A8A8A" : palette[h % palette.length];
        g.fillRect(dx + px * cell, dy + py * cell, cell, cell);
      }
    }
  }

  function drawProceduralGrassTop(g, dx, dy, tileSize) {
    const cell = tileSize / 16;
    const palette = ["#6EAE45", "#79BC4D", "#639F3C", "#83C556", "#5B9436", "#74B549"];
    for (let py = 0; py < 16; py++) {
      for (let px = 0; px < 16; px++) {
        const h = pixelHash(px, py, 29);
        g.fillStyle = palette[h % palette.length];
        g.fillRect(dx + px * cell, dy + py * cell, cell, cell);
      }
    }
  }

  function drawProceduralGrassSide(g, dx, dy, tileSize) {
    drawProceduralDirt(g, dx, dy, tileSize);
    const cell = tileSize / 16;
    const grass = ["#6EAE45", "#79BC4D", "#5E9A38", "#82C455"];
    const depths = [3, 4, 3, 2, 4, 5, 3, 2, 3, 4, 3, 2, 4, 3, 4, 3];
    for (let px = 0; px < 16; px++) {
      const d = depths[px];
      for (let py = 0; py < d; py++) {
        const h = pixelHash(px, py, 47);
        g.fillStyle = py === d - 1 ? "#538A30" : grass[h % grass.length];
        g.fillRect(dx + px * cell, dy + py * cell, cell, cell);
      }
    }
  }

  // Если ванильная текстура grass_block_top пришла в оттенках серого, аккуратно подкрашиваем в зелёный
  function ensureGrassTopGreen(g, dx, dy, tileSize) {
    try {
      const img = g.getImageData(dx, dy, tileSize, tileSize);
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
        g.putImageData(img, dx, dy);
      }
    } catch (_) {}
  }

  // ---- Класс 3D просмотрщика ----
  function createViewer3D() {
    let canvas = null, gl = null;
    let progVoxel = null, progLine = null;
    let atlasTex = null;
    let vboOpaque = null, countOpaque = 0;
    let vboTrans = null, countTrans = 0;
    let vboLines = null, countLines = 0;
    let vboHover = null, countHover = 0;

    let currentModel = null;
    let currentBuf = null;
    let currentOpts = { maxYCut: null, showGround: true, showDig: true, highlightKey: null, isDark: true };
    let atlasMap = new Map();
    let terrainPreloaded = false;
    let hoverHit = null;
    let callbacks = {};
    let rafId = 0;
    let needsRender = false;
    let lastMvp = null, lastInvMvp = null;

    const GROUND_PAD = 4;

    const cam = {
      target: [14, 0, 10.5],
      yaw: 2.54,     // смотрим на входной фасад Z=0 под 3/4 углом
      pitch: 0.62,
      distance: 38,
      baseDist: 38,
      fov: (45 * Math.PI) / 180
    };

    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error("WebGL shader error:", gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    function createProgram(vsSrc, fsSrc) {
      const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return null;
      const p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.error("WebGL link error:", gl.getProgramInfoLog(p));
        return null;
      }
      return p;
    }

    function init(targetCanvas, cbs = {}) {
      canvas = targetCanvas;
      callbacks = cbs || {};
      gl = canvas.getContext("webgl", { antialias: true, alpha: false, preserveDrawingBuffer: true })
        || canvas.getContext("experimental-webgl", { antialias: true, alpha: false, preserveDrawingBuffer: true });
      if (!gl) return false;

      progVoxel = createProgram(VS_VOXEL, FS_VOXEL);
      progLine = createProgram(VS_LINE, FS_LINE);
      if (!progVoxel || !progLine) return false;

      progVoxel.loc = {
        aPos: gl.getAttribLocation(progVoxel, "aPos"),
        aUv: gl.getAttribLocation(progVoxel, "aUv"),
        aShade: gl.getAttribLocation(progVoxel, "aShade"),
        aTint: gl.getAttribLocation(progVoxel, "aTint"),
        uMvp: gl.getUniformLocation(progVoxel, "uMvp"),
        uAtlas: gl.getUniformLocation(progVoxel, "uAtlas"),
        uUseTex: gl.getUniformLocation(progVoxel, "uUseTex")
      };
      progLine.loc = {
        aPos: gl.getAttribLocation(progLine, "aPos"),
        aColor: gl.getAttribLocation(progLine, "aColor"),
        uMvp: gl.getUniformLocation(progLine, "uMvp")
      };

      atlasTex = gl.createTexture();
      vboOpaque = gl.createBuffer();
      vboTrans = gl.createBuffer();
      vboLines = gl.createBuffer();
      vboHover = gl.createBuffer();

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      bindPointerEvents();
      return true;
    }

    // ---- Построение текстурного атласа из js/textures.js ----
    function buildTextureAtlas(model) {
      if (!gl || !model) return;
      const te = getTexEngine();
      if (!terrainPreloaded && te?.preloadPalette) {
        terrainPreloaded = true;
        te.preloadPalette({
          __terrain_grass: { block: "minecraft:grass_block", role: "park" },
          __terrain_dirt: { block: "minecraft:dirt", role: "floor" }
        });
      }

      const TILE = 32, COLS = 16, SIZE = TILE * COLS;
      const off = document.createElement("canvas");
      off.width = SIZE; off.height = SIZE;
      const g = off.getContext("2d");
      g.imageSmoothingEnabled = false;
      atlasMap.clear();
      let slot = 0;

      const reserveUv = (sig, col, row) => {
        const eps = 0.0008;
        atlasMap.set(sig, {
          u0: col / COLS + eps,
          v0: row / COLS + eps,
          u1: (col + 1) / COLS - eps,
          v1: (row + 1) / COLS - eps
        });
      };

      const addTerrainTile = (sig, blockId, role, face, fallbackFn, checkGreen = false) => {
        if (atlasMap.has(sig) || slot >= COLS * COLS) return;
        const col = slot % COLS, row = Math.floor(slot / COLS);
        const dx = col * TILE, dy = row * TILE;
        const tile = te?.getTileCanvas ? te.getTileCanvas(blockId, role, face) : null;
        if (tile) {
          g.drawImage(tile, dx, dy, TILE, TILE);
          if (checkGreen) ensureGrassTopGreen(g, dx, dy, TILE);
        } else {
          fallbackFn(g, dx, dy, TILE);
        }
        reserveUv(sig, col, row);
        slot++;
      };

      const addTile = (sig, blockId, role, face) => {
        if (atlasMap.has(sig) || slot >= COLS * COLS) return;
        const col = slot % COLS, row = Math.floor(slot / COLS);
        const dx = col * TILE, dy = row * TILE;
        const bidLow = String(blockId || "").toLowerCase();
        const isRodSprite = bidLow.includes("lightning_rod") || bidLow.includes("end_rod") || bidLow.includes("chain");
        const tile = (!isRodSprite && te?.getTileCanvas) ? te.getTileCanvas(blockId, role, face) : null;
        if (tile) {
          g.drawImage(tile, dx, dy, TILE, TILE);
          if (bidLow === "minecraft:grass_block" && face === "top") ensureGrassTopGreen(g, dx, dy, TILE);
        } else if (bidLow === "minecraft:grass_block") {
          if (face === "top") drawProceduralGrassTop(g, dx, dy, TILE);
          else if (face === "bottom") drawProceduralDirt(g, dx, dy, TILE);
          else drawProceduralGrassSide(g, dx, dy, TILE);
        } else if (bidLow === "minecraft:dirt") {
          drawProceduralDirt(g, dx, dy, TILE);
        } else {
          let pair = te?.getBlockColorPair ? te.getBlockColorPair(blockId, role) : { base: "#8b929e", alt: "#6f7682" };
          if (bidLow.includes("oxidized") && bidLow.includes("lightning_rod")) pair = { base: "#14b8a6", alt: "#0d9488" };
          else if (bidLow.includes("lightning_rod")) pair = { base: "#f97316", alt: "#ea580c" };
          else if (bidLow.includes("iron_block")) pair = { base: "#e2e6ec", alt: "#cfd6df" };
          else if (bidLow.includes("gray_concrete_powder")) pair = { base: "#585d63", alt: "#464b51" };
          else if (bidLow.includes("iron_door")) pair = { base: "#d8dee6", alt: "#aeb7c2" };
          else if (bidLow.includes("chain")) pair = { base: "#475569", alt: "#334155" };
          else if (bidLow.includes("end_rod")) pair = { base: "#f8fafc", alt: "#e2e8f0" };
          g.fillStyle = pair.base;
          g.fillRect(dx, dy, TILE, TILE);
          g.fillStyle = pair.alt;
          for (let py = 0; py < TILE; py += 4) {
            for (let px = 0; px < TILE; px += 4) {
              if (((px + py) / 4 + ((px * 7 + py * 13) % 3)) % 2 === 0) g.fillRect(dx + px, dy + py, 4, 4);
            }
          }
          g.strokeStyle = "rgba(0,0,0,0.16)";
          g.strokeRect(dx + 0.5, dy + 0.5, TILE - 1, TILE - 1);
        }
        reserveUv(sig, col, row);
        slot++;
      };

      // Слот 0: чистый белый (для полупрозрачной подсветки и фоллбэков)
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, TILE, TILE);
      atlasMap.set("__WHITE__", { u0: 0.002, v0: 0.002, u1: 1 / COLS - 0.002, v1: 1 / COLS - 0.002 });
      slot = 1;

      // Слоты 1–3: подложка земли (дёрн сверху, бок дёрна, земля)
      addTerrainTile("__GRASS_TOP__", "minecraft:grass_block", "park", "top", drawProceduralGrassTop, true);
      addTerrainTile("__GRASS_SIDE__", "minecraft:grass_block", "park", "side", drawProceduralGrassSide, false);
      addTerrainTile("__DIRT__", "minecraft:dirt", "floor", "top", drawProceduralDirt, false);

      Object.keys(model.palette).forEach((k) => {
        const e = model.palette[k];
        if (!e || e.role === "air") return;
        addTile(`${k}|top`, e.block, e.role, "top");
        addTile(`${k}|side`, e.block, e.role, "side");
        addTile(`${k}|bottom`, e.block, e.role, "bottom");
      });

      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    // ---- Генерация 3D-меша (земля + котлован + кубы, плиты, ступени, двери, трубы) ----
    function pushQuad(arr, p0, p1, p2, p3, uv, s0, s1, s2, s3, tint) {
      const [tr, tg, tb, ta] = tint;
      const { u0, v0, u1, v1 } = uv;
      if (s0 + s2 > s1 + s3) {
        arr.push(
          p0[0], p0[1], p0[2], u0, v1, s0, tr, tg, tb, ta,
          p1[0], p1[1], p1[2], u1, v1, s1, tr, tg, tb, ta,
          p2[0], p2[1], p2[2], u1, v0, s2, tr, tg, tb, ta,
          p0[0], p0[1], p0[2], u0, v1, s0, tr, tg, tb, ta,
          p2[0], p2[1], p2[2], u1, v0, s2, tr, tg, tb, ta,
          p3[0], p3[1], p3[2], u0, v0, s3, tr, tg, tb, ta
        );
      } else {
        arr.push(
          p1[0], p1[1], p1[2], u1, v1, s1, tr, tg, tb, ta,
          p2[0], p2[1], p2[2], u1, v0, s2, tr, tg, tb, ta,
          p3[0], p3[1], p3[2], u0, v0, s3, tr, tg, tb, ta,
          p1[0], p1[1], p1[2], u1, v1, s1, tr, tg, tb, ta,
          p3[0], p3[1], p3[2], u0, v0, s3, tr, tg, tb, ta,
          p0[0], p0[1], p0[2], u0, v1, s0, tr, tg, tb, ta
        );
      }
    }

    function pushBox(arr, x0, y0, z0, x1, y1, z1, uvTop, uvSide, uvBot, tint, mask = 63) {
      const uTop = uvTop, uSide = uvSide, uBot = uvBot;
      if (mask & 1)  pushQuad(arr, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], uTop,  1.00, 1.00, 1.00, 1.00, tint);
      if (mask & 2)  pushQuad(arr, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], uBot,  0.58, 0.58, 0.58, 0.58, tint);
      if (mask & 4)  pushQuad(arr, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], uSide, 0.86, 0.86, 0.86, 0.86, tint);
      if (mask & 8)  pushQuad(arr, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], uSide, 0.82, 0.82, 0.82, 0.82, tint);
      if (mask & 16) pushQuad(arr, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], uSide, 0.72, 0.72, 0.72, 0.72, tint);
      if (mask & 32) pushQuad(arr, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], uSide, 0.76, 0.76, 0.76, 0.76, tint);
    }

    function subUv(uv, fx0, fy0, fx1, fy1) {
      const du = uv.u1 - uv.u0, dv = uv.v1 - uv.v0;
      return { u0: uv.u0 + du * fx0, v0: uv.v0 + dv * fy0, u1: uv.u0 + du * fx1, v1: uv.v0 + dv * fy1 };
    }

    function buildGeometry() {
      if (!gl || !currentModel || !currentBuf) {
        countOpaque = 0; countTrans = 0; countLines = 0;
        return;
      }

      const m = currentModel, buf = currentBuf;
      const W = m.dimensions.x, D = m.dimensions.z, H = buf.totalH, minY = m.minY;
      const sliceLen = W * D, pk = m.paletteKeys, palette = m.palette;
      const maxCut = currentOpts.maxYCut !== null && currentOpts.maxYCut !== undefined ? currentOpts.maxYCut : m.maxY;
      const maxBy = Math.max(-1, Math.min(H - 1, maxCut - minY));
      const hlKey = currentOpts.highlightKey || null;
      const showGround = Boolean(currentOpts.showGround);

      const solidCube = new Uint8Array(sliceLen * H);
      const isRodOrPipe = new Uint8Array(sliceLen * H);
      let hasAnyDig = false;
      let minDigY = null;
      let hasSubsurfaceVoxels = false;
      let minSubsurfaceY = 0;

      for (let by = 0; by <= maxBy; by++) {
        const wy = minY + by;
        const off = by * sliceLen;
        for (let i = 0; i < sliceLen; i++) {
          if (buf.digFlags && buf.digFlags[off + i] === 1) {
            hasAnyDig = true;
            if (minDigY === null || wy < minDigY) minDigY = wy;
          }
          const kIdx = buf.voxels[off + i];
          if (kIdx === 0) continue;
          const e = palette[pk[kIdx]];
          if (!e || e.role === "air") continue;
          if (wy <= -2) {
            hasSubsurfaceVoxels = true;
            if (wy < minSubsurfaceY) minSubsurfaceY = wy;
          }
          const sh = resolveShape(e, buf.meta[off + i]).shape;
          if (sh === "cube" && !isTranslucentBlock(e)) solidCube[off + i] = 1;
          if (sh === "rod") isRodOrPipe[off + i] = 1;
        }
      }

      // Параметры подложки земли (дёрн на Y=-1 + земля ниже до дна котлована/подвала)
      const groundMinY = m.minY < 0
        ? Math.min(m.minY, minDigY !== null ? minDigY - 1 : m.minY)
        : -2;
      const groundMaxY = Math.min(-1, maxCut);
      const pad = GROUND_PAD;

      const isSolidAt = (x, by, z) => {
        if (x < 0 || z < 0 || by < 0 || x >= W || z >= D || by > maxBy) return 0;
        return solidCube[by * sliceLen + z * W + x];
      };

      const isTerrainAt = (x, wy, z) => {
        if (!showGround || wy < groundMinY || wy > groundMaxY) return 0;
        if (x < -pad || x >= W + pad || z < -pad || z >= D + pad) return 0;
        if (x >= 0 && x < W && z >= 0 && z < D) {
          const by = wy - minY;
          if (by >= 0 && by < H) {
            const vIdx = by * sliceLen + z * W + x;
            if (buf.voxels[vIdx] > 0) return 0;
            if (buf.digFlags && buf.digFlags[vIdx] === 1) return 0;
          }
          // В режиме «Только шаг» для подземных шагов (стены/трубы без флагов dig) оставляем внутренность подвала открытой
          if (!hasAnyDig && hasSubsurfaceVoxels && x >= 1 && x <= W - 2 && z >= 1 && z <= D - 2 && wy >= Math.max(groundMinY + 1, minSubsurfaceY)) {
            return 0;
          }
        }
        return 1;
      };

      const isSolidWorld = (x, wy, z) => {
        if (isSolidAt(x, wy - minY, z)) return 1;
        return isTerrainAt(x, wy, z);
      };

      const isRodAt = (x, by, z) => {
        if (x < 0 || z < 0 || by < 0 || x >= W || z >= D || by > maxBy) return 0;
        return isRodOrPipe[by * sliceLen + z * W + x];
      };

      const isSameDig = (x, by, z) => {
        if (!buf.digFlags || x < 0 || z < 0 || by < 0 || x >= W || z >= D || by > maxBy) return 0;
        const idx = by * sliceLen + z * W + x;
        return buf.digFlags[idx] === 1 && buf.voxels[idx] === 0 ? 1 : 0;
      };

      const aoFactor = (s1, s2, c) => {
        const occ = (s1 && s2) ? 3 : (s1 + s2 + c);
        return occ === 0 ? 1.0 : occ === 1 ? 0.87 : occ === 2 ? 0.74 : 0.62;
      };

      const emitAoCube = (arr, x, wy, z, uvTop, uvSide, uvBot, tint) => {
        // +Y (верх)
        if (!isSolidWorld(x, wy + 1, z)) {
          const s0 = aoFactor(isSolidWorld(x - 1, wy + 1, z), isSolidWorld(x, wy + 1, z + 1), isSolidWorld(x - 1, wy + 1, z + 1));
          const s1 = aoFactor(isSolidWorld(x + 1, wy + 1, z), isSolidWorld(x, wy + 1, z + 1), isSolidWorld(x + 1, wy + 1, z + 1));
          const s2 = aoFactor(isSolidWorld(x + 1, wy + 1, z), isSolidWorld(x, wy + 1, z - 1), isSolidWorld(x + 1, wy + 1, z - 1));
          const s3 = aoFactor(isSolidWorld(x - 1, wy + 1, z), isSolidWorld(x, wy + 1, z - 1), isSolidWorld(x - 1, wy + 1, z - 1));
          pushQuad(arr, [x, wy + 1, z + 1], [x + 1, wy + 1, z + 1], [x + 1, wy + 1, z], [x, wy + 1, z], uvTop, s0, s1, s2, s3, tint);
        }
        // -Y (низ)
        if (!isSolidWorld(x, wy - 1, z)) {
          pushQuad(arr, [x, wy, z], [x + 1, wy, z], [x + 1, wy, z + 1], [x, wy, z + 1], uvBot, 0.56, 0.56, 0.56, 0.56, tint);
        }
        // +Z (юг)
        if (!isSolidWorld(x, wy, z + 1)) {
          const b = 0.86;
          const s0 = b * aoFactor(isSolidWorld(x - 1, wy, z + 1), isSolidWorld(x, wy - 1, z + 1), isSolidWorld(x - 1, wy - 1, z + 1));
          const s1 = b * aoFactor(isSolidWorld(x + 1, wy, z + 1), isSolidWorld(x, wy - 1, z + 1), isSolidWorld(x + 1, wy - 1, z + 1));
          const s2 = b * aoFactor(isSolidWorld(x + 1, wy, z + 1), isSolidWorld(x, wy + 1, z + 1), isSolidWorld(x + 1, wy + 1, z + 1));
          const s3 = b * aoFactor(isSolidWorld(x - 1, wy, z + 1), isSolidWorld(x, wy + 1, z + 1), isSolidWorld(x - 1, wy + 1, z + 1));
          pushQuad(arr, [x, wy, z + 1], [x + 1, wy, z + 1], [x + 1, wy + 1, z + 1], [x, wy + 1, z + 1], uvSide, s0, s1, s2, s3, tint);
        }
        // -Z (север)
        if (!isSolidWorld(x, wy, z - 1)) {
          const b = 0.82;
          const s0 = b * aoFactor(isSolidWorld(x + 1, wy, z - 1), isSolidWorld(x, wy - 1, z - 1), isSolidWorld(x + 1, wy - 1, z - 1));
          const s1 = b * aoFactor(isSolidWorld(x - 1, wy, z - 1), isSolidWorld(x, wy - 1, z - 1), isSolidWorld(x - 1, wy - 1, z - 1));
          const s2 = b * aoFactor(isSolidWorld(x - 1, wy, z - 1), isSolidWorld(x, wy + 1, z - 1), isSolidWorld(x - 1, wy + 1, z - 1));
          const s3 = b * aoFactor(isSolidWorld(x + 1, wy, z - 1), isSolidWorld(x, wy + 1, z - 1), isSolidWorld(x + 1, wy + 1, z - 1));
          pushQuad(arr, [x + 1, wy, z], [x, wy, z], [x, wy + 1, z], [x + 1, wy + 1, z], uvSide, s0, s1, s2, s3, tint);
        }
        // +X (восток)
        if (!isSolidWorld(x + 1, wy, z)) {
          const b = 0.72;
          const s0 = b * aoFactor(isSolidWorld(x + 1, wy, z + 1), isSolidWorld(x + 1, wy - 1, z), isSolidWorld(x + 1, wy - 1, z + 1));
          const s1 = b * aoFactor(isSolidWorld(x + 1, wy, z - 1), isSolidWorld(x + 1, wy - 1, z), isSolidWorld(x + 1, wy - 1, z - 1));
          const s2 = b * aoFactor(isSolidWorld(x + 1, wy, z - 1), isSolidWorld(x + 1, wy + 1, z), isSolidWorld(x + 1, wy + 1, z - 1));
          const s3 = b * aoFactor(isSolidWorld(x + 1, wy, z + 1), isSolidWorld(x + 1, wy + 1, z), isSolidWorld(x + 1, wy + 1, z + 1));
          pushQuad(arr, [x + 1, wy, z + 1], [x + 1, wy, z], [x + 1, wy + 1, z], [x + 1, wy + 1, z + 1], uvSide, s0, s1, s2, s3, tint);
        }
        // -X (запад)
        if (!isSolidWorld(x - 1, wy, z)) {
          const b = 0.76;
          const s0 = b * aoFactor(isSolidWorld(x - 1, wy, z - 1), isSolidWorld(x - 1, wy - 1, z), isSolidWorld(x - 1, wy - 1, z - 1));
          const s1 = b * aoFactor(isSolidWorld(x - 1, wy, z + 1), isSolidWorld(x - 1, wy - 1, z), isSolidWorld(x - 1, wy - 1, z + 1));
          const s2 = b * aoFactor(isSolidWorld(x - 1, wy, z + 1), isSolidWorld(x - 1, wy + 1, z), isSolidWorld(x - 1, wy + 1, z + 1));
          const s3 = b * aoFactor(isSolidWorld(x - 1, wy, z - 1), isSolidWorld(x - 1, wy + 1, z), isSolidWorld(x - 1, wy + 1, z - 1));
          pushQuad(arr, [x, wy, z], [x, wy, z + 1], [x, wy + 1, z + 1], [x, wy + 1, z], uvSide, s0, s1, s2, s3, tint);
        }
      };

      const opq = [];
      const trn = [];
      const whiteUv = atlasMap.get("__WHITE__") || { u0: 0, v0: 0, u1: 0.05, v1: 0.05 };
      const grassTopUv = atlasMap.get("__GRASS_TOP__") || whiteUv;
      const grassSideUv = atlasMap.get("__GRASS_SIDE__") || whiteUv;
      const dirtUv = atlasMap.get("__DIRT__") || whiteUv;

      // 1. Подложка в виде земли Minecraft (с реальными выкопанными котлованами и AO)
      if (showGround && groundMaxY >= groundMinY) {
        const groundTint = (hlKey && hlKey !== "__DIG__") ? [0.64, 0.67, 0.70, 1] : [1, 1, 1, 1];
        for (let wy = groundMinY; wy <= groundMaxY; wy++) {
          for (let z = -pad; z < D + pad; z++) {
            for (let x = -pad; x < W + pad; x++) {
              if (!isTerrainAt(x, wy, z)) continue;
              const isGrass = wy === -1 && !isSolidAt(x, 0 - minY, z);
              emitAoCube(
                opq, x, wy, z,
                isGrass ? grassTopUv : dirtUv,
                isGrass ? grassSideUv : dirtUv,
                dirtUv,
                groundTint
              );
            }
          }
        }
      }

      // 2. Блоки постройки (+ подсветка выемки, если выключена земля или выбрана «Выемка» в смете)
      for (let by = 0; by <= maxBy; by++) {
        const wy = minY + by;
        const off = by * sliceLen;
        for (let z = 0; z < D; z++) {
          const row = off + z * W;
          for (let x = 0; x < W; x++) {
            const vIdx = row + x;
            const kIdx = buf.voxels[vIdx];

            if (kIdx === 0) {
              // Когда земля включена — котлован реально выкопан в земле; оранжевую подсветку рисуем только при клике на «Выемка» в смете или при выключенной земле
              const showOrangeDig = currentOpts.showDig && buf.digFlags && buf.digFlags[vIdx] === 1 && (!showGround || hlKey === "__DIG__");
              if (showOrangeDig) {
                let dMask = 0;
                if (!isSameDig(x, by + 1, z) && !isSolidWorld(x, wy + 1, z)) dMask |= 1;
                if (!isSameDig(x, by - 1, z) && !isSolidWorld(x, wy - 1, z)) dMask |= 2;
                if (!isSameDig(x, by, z + 1) && !isSolidWorld(x, wy, z + 1)) dMask |= 4;
                if (!isSameDig(x, by, z - 1) && !isSolidWorld(x, wy, z - 1)) dMask |= 8;
                if (!isSameDig(x + 1, by, z) && !isSolidWorld(x + 1, wy, z)) dMask |= 16;
                if (!isSameDig(x - 1, by, z) && !isSolidWorld(x - 1, wy, z)) dMask |= 32;
                if (dMask) {
                  const a = hlKey === "__DIG__" ? 0.36 : (hlKey ? 0.12 : 0.26);
                  pushBox(trn, x + 0.02, wy + 0.02, z + 0.02, x + 0.98, wy + 0.98, z + 0.98, whiteUv, whiteUv, whiteUv, [0.95, 0.45, 0.09, a], dMask);
                }
              }
              continue;
            }

            const pKey = pk[kIdx];
            const entry = palette[pKey];
            if (!entry || entry.role === "air") continue;

            const isTrans = isTranslucentBlock(entry);
            const targetArr = isTrans ? trn : opq;
            const uvTop = atlasMap.get(`${pKey}|top`) || whiteUv;
            const uvSide = atlasMap.get(`${pKey}|side`) || uvTop;
            const uvBot = atlasMap.get(`${pKey}|bottom`) || uvTop;

            let tint = isTrans ? [1, 1, 1, 0.58] : [1, 1, 1, 1];
            if (hlKey) {
              if (hlKey === pKey) tint = [1.32, 0.46, 0.50, isTrans ? 0.88 : 1];
              else tint = [0.42, 0.44, 0.48, isTrans ? 0.22 : 1];
            }

            const { shape, facing, half } = resolveShape(entry, buf.meta[vIdx]);

            if (shape === "cube") {
              if (isTrans) {
                let mask = 0;
                const sameT = (nx, nby, nz) => {
                  if (nx < 0 || nz < 0 || nby < 0 || nx >= W || nz >= D || nby > maxBy) return false;
                  return buf.voxels[nby * sliceLen + nz * W + nx] === kIdx;
                };
                if (!isSolidWorld(x, wy + 1, z) && !sameT(x, by + 1, z)) mask |= 1;
                if (!isSolidWorld(x, wy - 1, z) && !sameT(x, by - 1, z)) mask |= 2;
                if (!isSolidWorld(x, wy, z + 1) && !sameT(x, by, z + 1)) mask |= 4;
                if (!isSolidWorld(x, wy, z - 1) && !sameT(x, by, z - 1)) mask |= 8;
                if (!isSolidWorld(x + 1, wy, z) && !sameT(x + 1, by, z)) mask |= 16;
                if (!isSolidWorld(x - 1, wy, z) && !sameT(x - 1, by, z)) mask |= 32;
                if (mask) pushBox(targetArr, x, wy, z, x + 1, wy + 1, z + 1, uvTop, uvSide, uvBot, tint, mask);
              } else {
                emitAoCube(targetArr, x, wy, z, uvTop, uvSide, uvBot, tint);
              }
            } else if (shape === "slab") {
              const isTop = half === "top";
              const sy0 = isTop ? wy + 0.5 : wy;
              const sy1 = isTop ? wy + 1.0 : wy + 0.5;
              const sUv = isTop ? subUv(uvSide, 0, 0, 1, 0.5) : subUv(uvSide, 0, 0.5, 1, 1);
              pushBox(targetArr, x, sy0, z, x + 1, sy1, z + 1, uvTop, sUv, uvBot, tint, 63);
            } else if (shape === "stairs") {
              const isTop = half === "top";
              const baseY0 = isTop ? wy + 0.5 : wy, baseY1 = isTop ? wy + 1.0 : wy + 0.5;
              const stepY0 = isTop ? wy : wy + 0.5, stepY1 = isTop ? wy + 0.5 : wy + 1.0;
              const sUv = subUv(uvSide, 0, 0.5, 1, 1);
              pushBox(targetArr, x, baseY0, z, x + 1, baseY1, z + 1, uvTop, sUv, uvBot, tint, 63);
              let sx0 = x, sx1 = x + 1, sz0 = z, sz1 = z + 1;
              if (facing === "north") sz1 = z + 0.5;
              else if (facing === "east") sx0 = x + 0.5;
              else if (facing === "west") sx1 = x + 0.5;
              else sz0 = z + 0.5;
              pushBox(targetArr, sx0, stepY0, sz0, sx1, stepY1, sz1, uvTop, sUv, uvBot, tint, 63);
            } else if (shape === "door") {
              let dx0 = x, dx1 = x + 1, dz0 = z, dz1 = z + 1;
              if (facing === "north") dz0 = z + 0.82;
              else if (facing === "east") dx1 = x + 0.18;
              else if (facing === "west") dx0 = x + 0.82;
              else dz1 = z + 0.18;
              pushBox(targetArr, dx0, wy, dz0, dx1, wy + 1, dz1, uvSide, uvSide, uvSide, tint, 63);
            } else if (shape === "rod") {
              const rxN = isRodAt(x - 1, by, z), rxP = isRodAt(x + 1, by, z);
              const rzN = isRodAt(x, by, z - 1), rzP = isRodAt(x, by, z + 1);
              const ryN = isRodAt(x, by - 1, z), ryP = isRodAt(x, by + 1, z);
              const wxN = isSolidWorld(x - 1, wy, z), wxP = isSolidWorld(x + 1, wy, z);
              const wzN = isSolidWorld(x, wy, z - 1), wzP = isSolidWorld(x, wy, z + 1);
              const wyN = isSolidWorld(x, wy - 1, z), wyP = isSolidWorld(x, wy + 1, z);

              const hasX = rxN || rxP, hasZ = rzN || rzP, hasY = ryN || ryP;
              const r = 0.11, hub = 0.16;
              pushBox(targetArr, x + 0.5 - hub, wy + 0.5 - hub, z + 0.5 - hub, x + 0.5 + hub, wy + 0.5 + hub, z + 0.5 + hub, uvTop, uvSide, uvBot, tint, 63);

              if (!hasX && !hasZ && !hasY) {
                pushBox(targetArr, x + 0.5 - r, wy, z + 0.5 - r, x + 0.5 + r, wy + 1, z + 0.5 + r, uvTop, uvSide, uvBot, tint, 63);
              } else {
                if (rxN || (hasX && wxN)) pushBox(targetArr, x, wy + 0.5 - r, z + 0.5 - r, x + 0.5, wy + 0.5 + r, z + 0.5 + r, uvTop, uvSide, uvBot, tint, 63);
                if (rxP || (hasX && wxP)) pushBox(targetArr, x + 0.5, wy + 0.5 - r, z + 0.5 - r, x + 1, wy + 0.5 + r, z + 0.5 + r, uvTop, uvSide, uvBot, tint, 63);
                if (rzN || (hasZ && wzN)) pushBox(targetArr, x + 0.5 - r, wy + 0.5 - r, z, x + 0.5 + r, wy + 0.5 + r, z + 0.5, uvTop, uvSide, uvBot, tint, 63);
                if (rzP || (hasZ && wzP)) pushBox(targetArr, x + 0.5 - r, wy + 0.5 - r, z + 0.5, x + 0.5 + r, wy + 0.5 + r, z + 1, uvTop, uvSide, uvBot, tint, 63);
                if (ryN || (hasY && wyN)) pushBox(targetArr, x + 0.5 - r, wy, z + 0.5 - r, x + 0.5 + r, wy + 0.5, z + 0.5 + r, uvTop, uvSide, uvBot, tint, 63);
                if (ryP || (hasY && wyP)) pushBox(targetArr, x + 0.5 - r, wy + 0.5, z + 0.5 - r, x + 0.5 + r, wy + 1, z + 0.5 + r, uvTop, uvSide, uvBot, tint, 63);
              }
            } else if (shape === "pane") {
              const cx0 = isSolidWorld(x - 1, wy, z) ? x : x + 0.43;
              const cx1 = isSolidWorld(x + 1, wy, z) ? x + 1 : x + 0.57;
              const cz0 = isSolidWorld(x, wy, z - 1) ? z : z + 0.43;
              const cz1 = isSolidWorld(x, wy, z + 1) ? z + 1 : z + 0.57;
              if (cx1 - cx0 > cz1 - cz0) pushBox(targetArr, cx0, wy, z + 0.43, cx1, wy + 1, z + 0.57, uvSide, uvSide, uvSide, tint, 63);
              else pushBox(targetArr, x + 0.43, wy, cz0, x + 0.57, wy + 1, cz1, uvSide, uvSide, uvSide, tint, 63);
            } else if (shape === "carpet") {
              pushBox(targetArr, x, wy, z, x + 1, wy + 0.08, z + 1, uvTop, uvSide, uvBot, tint, 63);
            } else if (shape === "wall" || shape === "fence") {
              const p = shape === "wall" ? 0.25 : 0.36;
              pushBox(targetArr, x + p, wy, z + p, x + 1 - p, wy + 1, z + 1 - p, uvTop, uvSide, uvBot, tint, 63);
            } else {
              pushBox(targetArr, x, wy, z, x + 1, wy + 1, z + 1, uvTop, uvSide, uvBot, tint, 63);
            }
          }
        }
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, vboOpaque);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(opq), gl.STATIC_DRAW);
      countOpaque = opq.length / 10;

      gl.bindBuffer(gl.ARRAY_BUFFER, vboTrans);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(trn), gl.STATIC_DRAW);
      countTrans = trn.length / 10;

      buildGridLines();
    }

    function pushLine(arr, x0, y0, z0, x1, y1, z1, r, g, b, a) {
      arr.push(x0, y0, z0, r, g, b, a, x1, y1, z1, r, g, b, a);
    }

    function buildGridLines() {
      if (!gl || !currentModel) { countLines = 0; return; }
      const W = currentModel.dimensions.x, D = currentModel.dimensions.z;
      const dark = Boolean(currentOpts.isDark);
      const showGround = Boolean(currentOpts.showGround);
      const maxCut = currentOpts.maxYCut !== null && currentOpts.maxYCut !== undefined ? currentOpts.maxYCut : currentModel.maxY;
      const lines = [];

      // Сетка 1:1 и 5×5 прямо поверх земли (Y=0) или на уровне среза, если срез ниже земли
      const y0 = (showGround && maxCut < -1 ? maxCut + 1 : 0) + 0.008;
      const pad = GROUND_PAD;
      const cMin = showGround
        ? (dark ? [1.0, 1.0, 1.0, 0.22] : [0.05, 0.08, 0.12, 0.25])
        : (dark ? [0.18, 0.22, 0.30, 0.55] : [0.72, 0.77, 0.84, 0.70]);
      const cMaj = showGround
        ? (dark ? [1.0, 1.0, 1.0, 0.46] : [0.05, 0.08, 0.12, 0.52])
        : (dark ? [0.30, 0.36, 0.48, 0.82] : [0.52, 0.59, 0.69, 0.85]);
      const cRim = dark ? [0.98, 0.14, 0.22, 0.95] : [0.88, 0.08, 0.14, 0.95];

      for (let x = -pad; x <= W + pad; x++) {
        const isMaj = x >= 0 && x <= W && x % 5 === 0;
        const col = (x === 0 || x === W) ? cRim : (isMaj ? cMaj : cMin);
        pushLine(lines, x, y0, -pad, x, y0, D + pad, col[0], col[1], col[2], col[3]);
      }
      for (let z = -pad; z <= D + pad; z++) {
        const isMaj = z >= 0 && z <= D && z % 5 === 0;
        const col = (z === 0 || z === D) ? cRim : (isMaj ? cMaj : cMin);
        pushLine(lines, -pad, y0, z, W + pad, y0, z, col[0], col[1], col[2], col[3]);
      }

      // Оси начала координат (X — красная, Z — синяя, Y — белая)
      const ay = Math.max(0.025, (currentModel.minY || 0) + 0.025);
      pushLine(lines, 0, ay, 0, Math.min(6, W), ay, 0, 0.98, 0.14, 0.22, 1);
      pushLine(lines, 0, ay, 0, 0, ay, Math.min(6, D), 0.20, 0.56, 0.96, 1);
      pushLine(lines, 0, currentModel.minY, 0, 0, currentModel.maxY + 2, 0, 0.92, 0.94, 0.98, 0.85);

      gl.bindBuffer(gl.ARRAY_BUFFER, vboLines);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.STATIC_DRAW);
      countLines = lines.length / 7;
    }

    function updateHoverWireframe() {
      if (!gl || !hoverHit) { countHover = 0; return; }
      const { x, y, z } = hoverHit;
      const e = 0.015;
      const x0 = x - e, y0 = y - e, z0 = z - e;
      const x1 = x + 1 + e, y1 = y + 1 + e, z1 = z + 1 + e;
      const c = currentOpts.isDark ? [1.0, 0.22, 0.30, 1.0] : [0.85, 0.09, 0.15, 1.0];
      const l = [];
      pushLine(l, x0, y0, z0, x1, y0, z0, c[0], c[1], c[2], c[3]);
      pushLine(l, x1, y0, z0, x1, y0, z1, c[0], c[1], c[2], c[3]);
      pushLine(l, x1, y0, z1, x0, y0, z1, c[0], c[1], c[2], c[3]);
      pushLine(l, x0, y0, z1, x0, y0, z0, c[0], c[1], c[2], c[3]);
      pushLine(l, x0, y1, z0, x1, y1, z0, c[0], c[1], c[2], c[3]);
      pushLine(l, x1, y1, z0, x1, y1, z1, c[0], c[1], c[2], c[3]);
      pushLine(l, x1, y1, z1, x0, y1, z1, c[0], c[1], c[2], c[3]);
      pushLine(l, x0, y1, z1, x0, y1, z0, c[0], c[1], c[2], c[3]);
      pushLine(l, x0, y0, z0, x0, y1, z0, c[0], c[1], c[2], c[3]);
      pushLine(l, x1, y0, z0, x1, y1, z0, c[0], c[1], c[2], c[3]);
      pushLine(l, x1, y0, z1, x1, y1, z1, c[0], c[1], c[2], c[3]);
      pushLine(l, x0, y0, z1, x0, y1, z1, c[0], c[1], c[2], c[3]);
      gl.bindBuffer(gl.ARRAY_BUFFER, vboHover);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(l), gl.STATIC_DRAW);
      countHover = l.length / 7;
    }

    // ---- 3D Raycast (Amanatides & Woo DDA) ----
    function pickVoxelAt(clientX, clientY) {
      if (!canvas || !currentModel || !currentBuf || !lastInvMvp) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
      const p0 = unproject(ndcX, ndcY, -1, lastInvMvp);
      const p1 = unproject(ndcX, ndcY, 1, lastInvMvp);
      let dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len; dy /= len; dz /= len;

      const m = currentModel, buf = currentBuf;
      const W = m.dimensions.x, D = m.dimensions.z, minY = m.minY;
      const maxCut = currentOpts.maxYCut !== null && currentOpts.maxYCut !== undefined ? currentOpts.maxYCut : m.maxY;
      const maxY = Math.min(m.maxY, maxCut);
      if (maxY < minY) return null;

      let tMin = 0.0, tMax = 400.0;
      const slab = (o, d, b0, b1) => {
        if (Math.abs(d) < 1e-8) return o >= b0 && o <= b1;
        let t1 = (b0 - o) / d, t2 = (b1 - o) / d;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        return tMin <= tMax;
      };
      if (!slab(p0[0], dx, 0, W) || !slab(p0[1], dy, minY, maxY + 1) || !slab(p0[2], dz, 0, D)) return null;

      const startT = Math.max(0, tMin + 0.001);
      let vx = Math.floor(p0[0] + dx * startT);
      let vy = Math.floor(p0[1] + dy * startT);
      let vz = Math.floor(p0[2] + dz * startT);

      const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
      const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
      const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
      const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;
      let tMaxX = dx !== 0 ? ((dx > 0 ? vx + 1 : vx) - p0[0]) / dx : 1e9;
      let tMaxY = dy !== 0 ? ((dy > 0 ? vy + 1 : vy) - p0[1]) / dy : 1e9;
      let tMaxZ = dz !== 0 ? ((dz > 0 ? vz + 1 : vz) - p0[2]) / dz : 1e9;

      const sliceLen = W * D, pk = m.paletteKeys;
      for (let i = 0; i < 240; i++) {
        if (vx >= 0 && vx < W && vz >= 0 && vz < D && vy >= minY && vy <= maxY) {
          const vIdx = (vy - minY) * sliceLen + vz * W + vx;
          const kIdx = buf.voxels[vIdx];
          if (kIdx > 0) return { x: vx, y: vy, z: vz, key: pk[kIdx], isDig: false };
          if (currentOpts.showDig && buf.digFlags && buf.digFlags[vIdx] === 1) {
            return { x: vx, y: vy, z: vz, key: ".", isDig: true };
          }
        }
        if (tMaxX < tMaxY && tMaxX < tMaxZ) {
          if (tMaxX > tMax) break;
          vx += stepX; tMaxX += tDeltaX;
        } else if (tMaxY < tMaxZ) {
          if (tMaxY > tMax) break;
          vy += stepY; tMaxY += tDeltaY;
        } else {
          if (tMaxZ > tMax) break;
          vz += stepZ; tMaxZ += tDeltaZ;
        }
      }
      return null;
    }

    // ---- Камера и отрисовка ----
    function getEyePos() {
      const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
      return [
        cam.target[0] + cam.distance * cp * sy,
        cam.target[1] + cam.distance * sp,
        cam.target[2] + cam.distance * cp * cy
      ];
    }

    function resize() {
      if (!canvas || !gl) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function render() {
      if (!gl || !canvas || canvas.hidden) return;
      resize();
      const dark = Boolean(currentOpts.isDark);
      if (dark) gl.clearColor(0.043, 0.047, 0.063, 1.0);
      else gl.clearColor(0.961, 0.965, 0.973, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = Math.max(0.1, canvas.width / Math.max(1, canvas.height));
      const proj = mat4Perspective(cam.fov, aspect, 0.25, 800);
      const eye = getEyePos();
      const view = mat4LookAt(eye, cam.target, [0, 1, 0]);
      lastMvp = mat4Multiply(proj, view);
      lastInvMvp = mat4Invert(lastMvp);

      // 1. Непрозрачные воксели (земля + здание)
      const drawVoxelBuf = (vbo, count, blend) => {
        if (count <= 0) return;
        gl.useProgram(progVoxel);
        gl.uniformMatrix4fv(progVoxel.loc.uMvp, false, lastMvp);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, atlasTex);
        gl.uniform1i(progVoxel.loc.uAtlas, 0);
        gl.uniform1f(progVoxel.loc.uUseTex, 1.0);

        if (blend) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
        } else {
          gl.disable(gl.BLEND);
          gl.depthMask(true);
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        const stride = 40;
        gl.enableVertexAttribArray(progVoxel.loc.aPos);
        gl.vertexAttribPointer(progVoxel.loc.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(progVoxel.loc.aUv);
        gl.vertexAttribPointer(progVoxel.loc.aUv, 2, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(progVoxel.loc.aShade);
        gl.vertexAttribPointer(progVoxel.loc.aShade, 1, gl.FLOAT, false, stride, 20);
        gl.enableVertexAttribArray(progVoxel.loc.aTint);
        gl.vertexAttribPointer(progVoxel.loc.aTint, 4, gl.FLOAT, false, stride, 24);
        gl.drawArrays(gl.TRIANGLES, 0, count);
        gl.depthMask(true);
      };

      drawVoxelBuf(vboOpaque, countOpaque, false);

      // 2. Сетка поверх земли Y=0 и оси координат
      if (countLines > 0) {
        gl.useProgram(progLine);
        gl.uniformMatrix4fv(progLine.loc.uMvp, false, lastMvp);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.bindBuffer(gl.ARRAY_BUFFER, vboLines);
        gl.enableVertexAttribArray(progLine.loc.aPos);
        gl.vertexAttribPointer(progLine.loc.aPos, 3, gl.FLOAT, false, 28, 0);
        gl.enableVertexAttribArray(progLine.loc.aColor);
        gl.vertexAttribPointer(progLine.loc.aColor, 4, gl.FLOAT, false, 28, 12);
        gl.drawArrays(gl.LINES, 0, countLines);
        gl.depthMask(true);
      }

      // 3. Полупрозрачные воксели (стекло, вода, подсветка выемки)
      drawVoxelBuf(vboTrans, countTrans, true);

      // 4. Рамка выбранного блока при наведении
      if (countHover > 0) {
        gl.useProgram(progLine);
        gl.uniformMatrix4fv(progLine.loc.uMvp, false, lastMvp);
        gl.disable(gl.BLEND);
        gl.bindBuffer(gl.ARRAY_BUFFER, vboHover);
        gl.enableVertexAttribArray(progLine.loc.aPos);
        gl.vertexAttribPointer(progLine.loc.aPos, 3, gl.FLOAT, false, 28, 0);
        gl.enableVertexAttribArray(progLine.loc.aColor);
        gl.vertexAttribPointer(progLine.loc.aColor, 4, gl.FLOAT, false, 28, 12);
        gl.drawArrays(gl.LINES, 0, countHover);
      }
    }

    function schedule() {
      if (needsRender) return;
      needsRender = true;
      rafId = requestAnimationFrame(() => {
        needsRender = false;
        render();
      });
    }

    function fit(keepAngle = false) {
      if (!currentModel) return;
      const W = currentModel.dimensions.x, D = currentModel.dimensions.z;
      const minY = currentModel.minY, maxY = currentModel.maxY;
      cam.target = [W / 2, (minY + maxY + 1) / 2, D / 2];
      const radius = Math.hypot(W, D, maxY - minY + 1) * 0.62;
      cam.baseDist = Math.max(12, radius / Math.sin(cam.fov / 2));
      cam.distance = cam.baseDist;
      if (!keepAngle) {
        cam.yaw = 2.54;
        cam.pitch = 0.58;
      }
      if (callbacks.onZoom) callbacks.onZoom(getZoomPct());
      schedule();
    }

    function setPreset(name) {
      if (!currentModel) return;
      if (name === "iso") { cam.yaw = 2.54; cam.pitch = 0.58; }
      else if (name === "front") { cam.yaw = Math.PI; cam.pitch = 0.16; }
      else if (name === "back") { cam.yaw = 0; cam.pitch = 0.16; }
      else if (name === "left") { cam.yaw = -Math.PI / 2; cam.pitch = 0.16; }
      else if (name === "right") { cam.yaw = Math.PI / 2; cam.pitch = 0.16; }
      else if (name === "top") { cam.yaw = Math.PI; cam.pitch = 1.48; }
      fit(true);
    }

    function getZoomPct() {
      return Math.max(5, Math.round((cam.baseDist / Math.max(1, cam.distance)) * 100));
    }

    function zoomBy(factor) {
      cam.distance = Math.max(4, Math.min(260, cam.distance / factor));
      if (callbacks.onZoom) callbacks.onZoom(getZoomPct());
      schedule();
    }

    function bindPointerEvents() {
      let mode = null, lx = 0, ly = 0, pinchDist = 0;

      const panBy = (dx, dy) => {
        const sp = cam.distance * 0.0014;
        const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
        const rx = cy, rz = -sy;
        const ux = -Math.sin(cam.pitch) * sy, uy = Math.cos(cam.pitch), uz = -Math.sin(cam.pitch) * cy;
        cam.target[0] += (-dx * rx + dy * ux) * sp;
        cam.target[1] += (dy * uy) * sp;
        cam.target[2] += (-dx * rz + dy * uz) * sp;
      };

      canvas.addEventListener("contextmenu", (e) => e.preventDefault());

      canvas.addEventListener("mousedown", (e) => {
        if (canvas.hidden) return;
        lx = e.clientX; ly = e.clientY;
        mode = (e.button === 2 || e.button === 1 || e.shiftKey) ? "pan" : "orbit";
        canvas.classList.add("is-panning");
      });

      window.addEventListener("mousemove", (e) => {
        if (canvas.hidden) return;
        if (mode) {
          const dx = e.clientX - lx, dy = e.clientY - ly;
          lx = e.clientX; ly = e.clientY;
          if (mode === "orbit") {
            cam.yaw -= dx * 0.0075;
            cam.pitch = Math.max(-1.48, Math.min(1.52, cam.pitch + dy * 0.0075));
          } else {
            panBy(dx, dy);
          }
          schedule();
          return;
        }
        const rect = canvas.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          const hit = pickVoxelAt(e.clientX, e.clientY);
          const changed = Boolean(hit) !== Boolean(hoverHit)
            || (hit && hoverHit && (hit.x !== hoverHit.x || hit.y !== hoverHit.y || hit.z !== hoverHit.z));
          hoverHit = hit;
          if (changed) {
            updateHoverWireframe();
            if (callbacks.onHover) callbacks.onHover(hit);
            schedule();
          }
        }
      });

      window.addEventListener("mouseup", () => {
        mode = null;
        canvas.classList.remove("is-panning");
      });

      canvas.addEventListener("wheel", (e) => {
        if (canvas.hidden) return;
        e.preventDefault();
        zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15);
      }, { passive: false });

      canvas.addEventListener("touchstart", (e) => {
        if (canvas.hidden) return;
        if (e.touches.length === 1) {
          mode = "orbit"; lx = e.touches[0].clientX; ly = e.touches[0].clientY;
        } else if (e.touches.length === 2) {
          mode = "pinch";
          const [t1, t2] = e.touches;
          pinchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
          lx = (t1.clientX + t2.clientX) / 2; ly = (t1.clientY + t2.clientY) / 2;
        }
      }, { passive: true });

      canvas.addEventListener("touchmove", (e) => {
        if (canvas.hidden) return;
        e.preventDefault();
        if (e.touches.length === 1 && mode === "orbit") {
          const dx = e.touches[0].clientX - lx, dy = e.touches[0].clientY - ly;
          lx = e.touches[0].clientX; ly = e.touches[0].clientY;
          cam.yaw -= dx * 0.008;
          cam.pitch = Math.max(-1.48, Math.min(1.52, cam.pitch + dy * 0.008));
          schedule();
        } else if (e.touches.length === 2 && mode === "pinch") {
          const [t1, t2] = e.touches;
          const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
          const mx = (t1.clientX + t2.clientX) / 2, my = (t1.clientY + t2.clientY) / 2;
          if (pinchDist > 0) zoomBy(dist / pinchDist);
          panBy(mx - lx, my - ly);
          pinchDist = dist; lx = mx; ly = my;
          schedule();
        }
      }, { passive: false });

      canvas.addEventListener("touchend", () => { mode = null; pinchDist = 0; });
    }

    function setScene(model, buf, opts = {}, rebuildAtlas = true) {
      const modelChanged = currentModel?.id !== model?.id;
      currentModel = model;
      currentBuf = buf;
      currentOpts = { ...currentOpts, ...opts };
      hoverHit = null;
      countHover = 0;
      if (rebuildAtlas) buildTextureAtlas(model);
      buildGeometry();
      if (modelChanged) fit(false);
      else schedule();
    }

    function refreshTextures() {
      if (!currentModel) return;
      buildTextureAtlas(currentModel);
      buildGeometry();
      schedule();
    }

    function setTheme(isDark) {
      currentOpts.isDark = Boolean(isDark);
      buildGridLines();
      updateHoverWireframe();
      schedule();
    }

    function captureCanvas() {
      if (!canvas || !gl) return null;
      render();
      return canvas;
    }

    return {
      init, setScene, refreshTextures, setTheme,
      fit, setPreset, zoomBy, getZoomPct,
      resize, render, schedule, captureCanvas
    };
  }

  window.NesteysCAD.createViewer3D = createViewer3D;
})();
