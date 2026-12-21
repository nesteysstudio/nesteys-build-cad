/* ==========================================================================
   Nesteys Build CAD — 3D-вьювер на Three.js (по текущим JSON Blueprint)
   Greedy Meshing по слоям, срез по этажам, подсветка шахт и касания iOS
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

// 2D Greedy Meshing: объединяет соседние одинаковые блоки слоя в крупные прямоугольники
function greedyMeshLayer(layer, dims, palette) {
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

      let bw = 1;
      while (x + bw < w) {
        const nIdx = z * w + (x + bw);
        if (visited[nIdx] || layer.grid[nIdx] !== key) break;
        bw++;
      }

      let bd = 1;
      outer: while (z + bd < h) {
        const rowOff = (z + bd) * w;
        for (let dx = 0; dx < bw; dx++) {
          const nIdx = rowOff + x + dx;
          if (visited[nIdx] || layer.grid[nIdx] !== key) break outer;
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

  // +Y (верх)
  pushQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, topR, topG, topB);
  // -Y (низ)
  pushQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, botR, botG, botB);
  // +Z (юг)
  pushQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, r, g, b);
  // -Z (север)
  pushQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, r, g, b);
  // +X (восток)
  pushQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, sideR, sideG, sideB);
  // -X (запад)
  pushQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, sideR, sideG, sideB);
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
      <button type="button" class="cad3d-btn cad3d-btn--crimson is-active" id="c3dShaftsBtn">Шахты</button>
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
  const metaEl = container.querySelector("#c3dMeta");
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

  // Освещение: мягкий верх/низ + два направленных источника для чётких граней
  const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x334155, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 0.95);
  sunLight.position.set(160, 260, 120);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.42);
  fillLight.position.set(-140, 120, -160);
  scene.add(fillLight);

  // Материалы
  const opaqueMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glassMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    depthWrite: false
  });
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xee225a,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x0f1218,
    transparent: true,
    opacity: 0.42
  });

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const baseGroup = new THREE.Group();
  scene.add(baseGroup);

  const viewState = {
    model: null,
    activeLayerIdx: 0,
    highlightKey: null,
    sliceMode: "all", // "all" | "upto" | "single"
    showShafts: true,
    showEdges: false,
    visible: false,
    rafId: 0,
    layerEntries: [], // { layerIdx, yStart, yEnd, meshes, shaftMeshes, edgeMeshes, opaqueGeo }
    totalHeight: 10
  };

  // Сферическая камера (орбита + панорамирование + pinch-zoom)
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
    const totalH = viewState.totalHeight;
    const diag = Math.hypot(w, h, totalH);

    cam.minRadius = Math.max(6, diag * 0.04);
    cam.maxRadius = Math.max(300, diag * 3.8);
    camera.near = Math.max(0.5, diag * 0.002);
    camera.far = Math.max(2000, diag * 8);
    camera.updateProjectionMatrix();

    cam.desiredTarget.set(w / 2, totalH * 0.42, h / 2);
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
    group.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
    });
    geos.forEach((g) => g.dispose());
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  function buildBaseGrid(w, h) {
    disposeGroup(baseGroup);

    // Подложка под чертёж
    const planeGeo = new THREE.PlaneGeometry(w, h);
    const planeMat = new THREE.MeshBasicMaterial({ color: 0x15181f, side: THREE.DoubleSide });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(w / 2, -0.08, h / 2);
    baseGroup.add(plane);

    // Сетка по шагу 5 или 10 блоков + рамка
    const step = Math.max(w, h) > 160 ? 20 : Math.max(w, h) > 60 ? 10 : 5;
    const pts = [];
    for (let x = 0; x <= w; x += step) {
      pts.push(x, -0.04, 0, x, -0.04, h);
    }
    for (let z = 0; z <= h; z += step) {
      pts.push(0, -0.04, z, w, -0.04, z);
    }
    pts.push(0, -0.03, 0, w, -0.03, 0);
    pts.push(w, -0.03, 0, w, -0.03, h);
    pts.push(w, -0.03, h, 0, -0.03, h);
    pts.push(0, -0.03, h, 0, -0.03, 0);

    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const gridLines = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: 0x3a4252 }));
    baseGroup.add(gridLines);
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

    viewState.layerEntries.forEach((entry) => {
      let show = true;
      if (viewState.sliceMode === "upto") {
        show = entry.layerIdx <= activeIdx;
      } else if (viewState.sliceMode === "single") {
        show = entry.layerIdx === activeIdx;
      }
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

    const activeLayer = viewState.model.layers[activeIdx];
    const activeEntry = viewState.layerEntries[activeIdx];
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
    const getColor = options.getBlockColorPair || (() => ({ base: "#8b929e" }));
    const tmpColor = new THREE.Color();
    const hlKey = viewState.highlightKey;

    let currentY = 0;

    model.layers.forEach((layer, layerIdx) => {
      const H = Math.max(1, layer.height || 1);
      const R = Math.max(1, layer.repeat || 1);
      const boxes = greedyMeshLayer(layer, dims, palette);

      const opaqueBuf = createGeoBuilder();
      const glassBuf = createGeoBuilder();
      const shaftBuf = createGeoBuilder();

      boxes.forEach(({ x, z, bw, bd, key, entry }) => {
        const role = entry.role;
        const blockId = String(entry.block || "").toLowerCase();

        if (role === "shaft") {
          appendBox(shaftBuf, x, 0, z, x + bw, H, z + bd, 0.93, 0.13, 0.35);
          return;
        }

        if (hlKey && key === hlKey) {
          tmpColor.set("#FFC400");
        } else {
          tmpColor.set(getColor(entry.block, role).base);
          if (hlKey && key !== hlKey) {
            tmpColor.multiplyScalar(0.28);
          }
        }

        let y0 = 0;
        let y1 = H;

        if (role === "water" || blockId.includes("water")) {
          y1 = 0.85;
          appendBox(glassBuf, x, y0, z, x + bw, y1, z + bd, tmpColor.r, tmpColor.g, tmpColor.b);
          return;
        }
        if (role === "marking") {
          y1 = 1.03;
        } else if (role === "floor" || role === "road" || role === "park") {
          y1 = 1;
        } else if (blockId.includes("door")) {
          y1 = Math.min(2, H);
        } else if (role === "tree") {
          y1 = Math.max(2, Math.min(H, 4));
        } else if (role === "building") {
          y1 = Math.max(H, 6);
        }

        if (role === "glass" || blockId.includes("glass")) {
          appendBox(glassBuf, x, y0, z, x + bw, y1, z + bd, tmpColor.r, tmpColor.g, tmpColor.b);
        } else {
          appendBox(opaqueBuf, x, y0, z, x + bw, y1, z + bd, tmpColor.r, tmpColor.g, tmpColor.b);
        }
      });

      // Добавляем объёмы шахт (лифты/лестницы) из layer.shafts
      if (Array.isArray(layer.shafts)) {
        layer.shafts.forEach((sh) => {
          appendBox(shaftBuf, sh.x1 + 0.04, 0, sh.z1 + 0.04, sh.x2 + 0.96, H, sh.z2 + 0.96, 0.93, 0.13, 0.35);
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
        yStart,
        yEnd: currentY,
        sliceGroups,
        shaftMeshes,
        edgeMeshes,
        opaqueGeo
      });
    });

    viewState.totalHeight = Math.max(1, currentY);
    buildBaseGrid(dims.x, dims.z);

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

  // Взаимодействие с мышью и тачскрином iPhone
  const dom = renderer.domElement;
  let dragMode = null; // "orbit" | "pan"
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

  // Кнопки панели 3D
  barEl.querySelectorAll("[data-c3d-slice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      viewState.sliceMode = btn.dataset.c3dSlice;
      barEl.querySelectorAll("[data-c3d-slice]").forEach((b) =>
        b.classList.toggle("is-active", b === btn)
      );
      updateVisibility();
    });
  });

  shaftsBtn.addEventListener("click", () => {
    viewState.showShafts = !viewState.showShafts;
    shaftsBtn.classList.toggle("is-active", viewState.showShafts);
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
