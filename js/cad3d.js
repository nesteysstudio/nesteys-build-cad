/* ==========================================================================
   Nesteys Build CAD — 3D-вьювер v2.0 (модуль 2 из 2)
   Сцена Three.js, режимы «Схема» / «Minecraft» + «День», 3D-сетка высот X/Y/Z,
   кэш материалов с автообновлением текстур и управление (мышь + iOS touch)
   ========================================================================== */

import { buildLayerGeometry, createLabelSprite } from "./cad3d-geo.js?v=2";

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
    .cad3d-container[hidden] { display: none !important; }
    .cad3d-canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
    .cad3d-canvas:active { cursor: grabbing; }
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
    .cad3d-btn[hidden] { display: none; }
    .cad3d-btn:hover { border-color: #FFFFFF; }
    .cad3d-btn.is-active { background: #FFC400; border-color: #FFC400; color: #1A1D24; }
    .cad3d-btn--crimson.is-active { background: #EE225A; border-color: #EE225A; color: #FFFFFF; }
    .cad3d-btn--sky.is-active { background: #38BDF8; border-color: #38BDF8; color: #0F172A; }
    .cad3d-sep { width: 1px; height: 18px; background: #3A4252; margin: 0 2px; flex-shrink: 0; }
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
    .cad3d-stepper { display: flex; align-items: center; gap: 6px; min-width: 0; }
    .cad3d-layer-label {
      color: #FFC400;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 55vw;
    }
    .cad3d-meta { white-space: nowrap; flex-shrink: 0; }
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
    .cad3d-loading[hidden] { display: none; }
    @media (max-width: 560px) {
      .cad3d-bar { top: 6px; gap: 3px; }
      .cad3d-btn { padding: 0 7px; font-size: 10px; }
      .cad3d-meta { display: none; }
    }
  `;
  document.head.appendChild(style);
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
      <button type="button" class="cad3d-btn" data-c3d-style="scheme">Схема</button>
      <button type="button" class="cad3d-btn is-active" data-c3d-style="minecraft">Minecraft</button>
      <button type="button" class="cad3d-btn cad3d-btn--sky is-active" id="c3dDayBtn">День</button>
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
  const dayBtn = container.querySelector("#c3dDayBtn");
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
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = "cad3d-canvas";
  container.insertBefore(renderer.domElement, barEl);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 4500);

  const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x475569, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.05);
  sunLight.position.set(170, 290, 140);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
  fillLight.position.set(-150, 130, -170);
  scene.add(fillLight);

  const schemeOpaqueMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const schemeGlassMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xee225a, transparent: true, opacity: 0.22, depthWrite: false });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f1218, transparent: true, opacity: 0.42 });
  const basePlaneMat = new THREE.MeshBasicMaterial({ color: 0x15181f, side: THREE.DoubleSide });
  const baseGridMat = new THREE.LineBasicMaterial({ color: 0x3a4252 });
  const rulerAxisMat = new THREE.LineBasicMaterial({ color: 0xffc400 });
  const rulerMajorMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 });
  const rulerLevelMat = new THREE.LineBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.26 });

  const mcMatCache = new Map();

  function getMinecraftMaterial(blockId, role, face, isTransp, isCutout) {
    const normFace = face === "door" ? "door" : face === "bottom" ? "bottom" : face === "top" ? "top" : "side";
    const matKey = `${blockId}|${normFace}|${isTransp ? 1 : 0}|${isCutout ? 1 : 0}`;
    const existing = mcMatCache.get(matKey);
    if (existing) return existing.material;

    const texEng = options.textures || window.NesteysCAD?.textures;
    const canvas = texEng
      ? texEng.getTileCanvas(blockId, role, normFace)
      : (() => {
          const c = document.createElement("canvas");
          c.width = 16;
          c.height = 16;
          const g = c.getContext("2d");
          g.fillStyle = options.getBlockColorPair ? options.getBlockColorPair(blockId, role).base : "#8b929e";
          g.fillRect(0, 0, 16, 16);
          return c;
        })();

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    const isWater = role === "water" || String(blockId).includes("water");
    const material = new THREE.MeshLambertMaterial({
      map: texture,
      vertexColors: true,
      transparent: isTransp,
      opacity: isWater ? 0.76 : isTransp ? 0.62 : 1.0,
      alphaTest: isCutout ? 0.45 : 0,
      depthWrite: !isTransp,
      side: (isTransp || isCutout) ? THREE.DoubleSide : THREE.FrontSide
    });

    mcMatCache.set(matKey, { texture, material });
    return material;
  }

  const SHARED_MATS = new Set([
    schemeOpaqueMat, schemeGlassMat, shaftMat, edgeMat,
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
    sliceMode: "all",
    renderStyle: "minecraft",
    dayLight: true,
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
    if (viewState.dayLight) {
      renderer.setClearColor(0x9ec5f0, 1);
      scene.fog = new THREE.Fog(0x9ec5f0, 260, 1400);
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0x64748b);
      hemiLight.intensity = 1.05;
      sunLight.intensity = 1.15;
      fillLight.intensity = 0.42;
      basePlaneMat.color.setHex(0x5d7a52);
      baseGridMat.color.setHex(0x3a5233);
    } else {
      renderer.setClearColor(0x1a1d24, 1);
      scene.fog = null;
      hemiLight.color.setHex(0xf1f5f9);
      hemiLight.groundColor.setHex(0x334155);
      hemiLight.intensity = 0.88;
      sunLight.intensity = 0.98;
      fillLight.intensity = 0.42;
      basePlaneMat.color.setHex(0x15181f);
      baseGridMat.color.setHex(0x3a4252);
    }
    dayBtn.classList.toggle("is-active", viewState.dayLight);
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
    camera.position.set(
      cam.target.x + cam.radius * sinPhi * Math.sin(cam.theta),
      cam.target.y + cam.radius * Math.cos(cam.phi),
      cam.target.z + cam.radius * sinPhi * Math.cos(cam.theta)
    );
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
    camera.far = Math.max(2500, diag * 8);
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

  function isSharedOrCachedMat(mat) {
    if (SHARED_MATS.has(mat)) return true;
    for (const v of mcMatCache.values()) if (v.material === mat) return true;
    return false;
  }

  function disposeGroup(group) {
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    group.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material && !isSharedOrCachedMat(obj.material)) {
        mats.add(obj.material);
        if (obj.material.map) texs.add(obj.material.map);
      }
    });
    geos.forEach((g) => g.dispose());
    texs.forEach((t) => t.dispose());
    mats.forEach((m) => m.dispose());
    while (group.children.length > 0) group.remove(group.children[0]);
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
    for (let x = 0; x <= w; x += step) pts.push(x, -0.02, 0, x, -0.02, h);
    for (let z = 0; z <= h; z += step) pts.push(0, -0.02, z, w, -0.02, z);
    pts.push(0, -0.01, 0, w, -0.01, 0, w, -0.01, 0, w, -0.01, h, w, -0.01, h, 0, -0.01, h, 0, -0.01, h, 0, -0.01, 0);

    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    baseGroup.add(new THREE.LineSegments(gridGeo, baseGridMat));
  }

  function build3DMeasurementGrid(w, h, basementDepth, aboveHeight) {
    disposeGroup(grid3dGroup);
    const aboveGroup = new THREE.Group();
    gridBelowGroup = new THREE.Group();
    grid3dGroup.add(aboveGroup, gridBelowGroup);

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
      const tick = (y % 5 === 0 || y === aboveHeight) ? 1.4 : 0.5;
      axisAbovePts.push(-2, y, -2, -2 + tick, y, -2, -2, y, -2, -2, y, -2 + tick);
      if (y > 0 && y % yLabelStep === 0) {
        gridAbovePts.push(0, y, 0, w, y, 0, 0, y, 0, 0, y, h);
      }
    }
    for (let x = 0; x <= w; x += planStep) gridAbovePts.push(x, 0, 0, x, aboveHeight, 0);
    gridAbovePts.push(w, 0, 0, w, aboveHeight, 0);
    for (let z = 0; z <= h; z += planStep) gridAbovePts.push(0, 0, z, 0, aboveHeight, z);
    gridAbovePts.push(0, 0, h, 0, aboveHeight, h);

    viewState.layerEntries.forEach((entry) => {
      if (entry.yEnd > 0) levelAbovePts.push(0, entry.yEnd, 0, w, entry.yEnd, 0, 0, entry.yEnd, 0, 0, entry.yEnd, h);
    });

    aboveGroup.add(makeLines(axisAbovePts, rulerAxisMat));
    const gmAbove = makeLines(gridAbovePts, rulerMajorMat);
    if (gmAbove) aboveGroup.add(gmAbove);
    const lmAbove = makeLines(levelAbovePts, rulerLevelMat);
    if (lmAbove) aboveGroup.add(lmAbove);

    for (let y = 0; y <= aboveHeight; y += yLabelStep) {
      const sp = createLabelSprite(THREE, `Y:${y}`, { color: y === 0 ? "#FFC400" : "#E2E8F0", border: y === 0 ? "#FFC400" : "#475569", scale: spriteScale });
      sp.position.set(-2 - spriteScale * 1.4, y, -2);
      aboveGroup.add(sp);
    }
    if (aboveHeight % yLabelStep !== 0) {
      const spTop = createLabelSprite(THREE, `Y:${aboveHeight}`, { color: "#FFC400", border: "#FFC400", scale: spriteScale });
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
        axisBelowPts.push(-2, y, -2, -2 + tick, y, -2, -2, y, -2, -2, y, -2 + tick);
        if (isMajor) {
          gridBelowPts.push(0, y, 0, w, y, 0, 0, y, 0, 0, y, h);
          const sp = createLabelSprite(THREE, `Y:${y}`, { color: "#EE225A", border: "#EE225A", scale: spriteScale });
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
      if (entry.edgeMeshes.length > 0 || entry.edgeSourceGeos.length === 0) return;
      entry.edgeSourceGeos.forEach((srcGeo) => {
        const edgesGeo = new THREE.EdgesGeometry(srcGeo, 35);
        entry.sliceGroups.forEach((sg) => {
          const lines = new THREE.LineSegments(edgesGeo, edgeMat);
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
      if (viewState.sliceMode === "single") show = entry.layerIdx === activeIdx;
      else if (viewState.sliceMode === "upto") show = entry.layerIdx <= activeIdx && (activeIsUnderground || !entry.isUnderground || viewState.showBasement);
      else show = !entry.isUnderground || viewState.showBasement;

      if (show && entry.isUnderground) anyBasementVisible = true;
      entry.sliceGroups.forEach((sg) => { sg.visible = show; });
      entry.shaftMeshes.forEach((sm) => { sm.visible = show && viewState.showShafts; });
      entry.edgeMeshes.forEach((em) => { em.visible = show && viewState.showEdges; });
    });

    if (groundPlaneMesh) groundPlaneMesh.visible = !anyBasementVisible;
    grid3dGroup.visible = viewState.showGrid3D;
    if (gridBelowGroup) gridBelowGroup.visible = viewState.showGrid3D && anyBasementVisible;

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
    const paletteKeys = model.paletteKeys || [".", ...Object.keys(palette).filter((k) => k !== ".")];
    const ctxOpts = {
      isMinecraft: viewState.renderStyle === "minecraft",
      hlKey: viewState.highlightKey,
      getColor: options.getBlockColorPair || (() => ({ base: "#8b929e" })),
      schemeOpaqueMat,
      schemeGlassMat,
      getMinecraftMaterial
    };

    let basementDepth = 0;
    model.layers.forEach((layer) => {
      if (layer.isUnderground) basementDepth += Math.max(1, layer.height || 1) * Math.max(1, layer.repeat || 1);
    });
    viewState.basementDepth = basementDepth;
    viewState.hasBasement = basementDepth > 0;

    let currentY = -basementDepth;
    model.layers.forEach((layer, layerIdx) => {
      const H = Math.max(1, layer.height || 1);
      const R = Math.max(1, layer.repeat || 1);
      const { meshesSpec, shaftGeo, edgeSourceGeos } = buildLayerGeometry(THREE, layer, dims, palette, paletteKeys, ctxOpts);

      const yStart = currentY;
      const sliceGroups = [];
      const shaftMeshes = [];
      const edgeMeshes = [];

      for (let r = 0; r < R; r++) {
        const sg = new THREE.Group();
        sg.position.y = currentY;
        meshesSpec.forEach(({ geo, material }) => sg.add(new THREE.Mesh(geo, material)));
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
        isUnderground: Boolean(layer.isUnderground),
        yStart,
        yEnd: currentY,
        sliceGroups,
        shaftMeshes,
        edgeMeshes,
        edgeSourceGeos
      });
    });

    viewState.aboveGroundHeight = Math.max(1, currentY);
    buildBaseGrid(dims.x, dims.z);
    build3DMeasurementGrid(dims.x, dims.z, basementDepth, viewState.aboveGroundHeight);
    if (viewState.showEdges) ensureEdgesForAll();
    updateVisibility();
    if (!keepCamera) resetCamera(true);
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
    if (!viewState.visible) { viewState.rafId = 0; return; }
    viewState.rafId = requestAnimationFrame(animate);
    updateCameraTransform(false);
    renderer.render(scene, camera);
  }

  const dom = renderer.domElement;
  let dragMode = null, prevX = 0, prevY = 0, pinchDist = 0, pinchMidX = 0, pinchMidY = 0;

  dom.addEventListener("contextmenu", (e) => e.preventDefault());
  dom.addEventListener("mousedown", (e) => {
    dragMode = (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)) ? "pan" : (e.button === 0 ? "orbit" : null);
    prevX = e.clientX;
    prevY = e.clientY;
  });
  window.addEventListener("mousemove", (e) => {
    if (!dragMode || !viewState.visible) return;
    const dx = e.clientX - prevX, dy = e.clientY - prevY;
    prevX = e.clientX; prevY = e.clientY;
    if (dragMode === "orbit") {
      cam.desiredTheta -= dx * 0.007;
      cam.desiredPhi = Math.max(0.06, Math.min(Math.PI * 0.85, cam.desiredPhi - dy * 0.007));
    } else if (dragMode === "pan") panCamera(dx, dy);
  });
  window.addEventListener("mouseup", () => { dragMode = null; });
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
      const dx = e.touches[0].clientX - prevX, dy = e.touches[0].clientY - prevY;
      prevX = e.touches[0].clientX; prevY = e.touches[0].clientY;
      cam.desiredTheta -= dx * 0.008;
      cam.desiredPhi = Math.max(0.06, Math.min(Math.PI * 0.85, cam.desiredPhi - dy * 0.008));
    } else if (e.touches.length === 2 && dragMode === "pinch") {
      const [t1, t2] = e.touches;
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const midX = (t1.clientX + t2.clientX) / 2, midY = (t1.clientY + t2.clientY) / 2;
      if (pinchDist > 0 && dist > 0) {
        cam.desiredRadius = Math.max(cam.minRadius, Math.min(cam.maxRadius, cam.desiredRadius * (pinchDist / dist)));
      }
      panCamera(midX - pinchMidX, midY - pinchMidY);
      pinchDist = dist; pinchMidX = midX; pinchMidY = midY;
    }
  }, { passive: false });
  dom.addEventListener("touchend", () => { dragMode = null; pinchDist = 0; });

  barEl.querySelectorAll("[data-c3d-slice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      viewState.sliceMode = btn.dataset.c3dSlice;
      barEl.querySelectorAll("[data-c3d-slice]").forEach((b) => b.classList.toggle("is-active", b === btn));
      updateVisibility();
    });
  });

  barEl.querySelectorAll("[data-c3d-style]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.c3dStyle;
      if (viewState.renderStyle === next) return;
      viewState.renderStyle = next;
      barEl.querySelectorAll("[data-c3d-style]").forEach((b) => b.classList.toggle("is-active", b === btn));
      rebuildScene(true);
    });
  });

  dayBtn.addEventListener("click", () => { viewState.dayLight = !viewState.dayLight; applyAtmosphere(); });
  basementBtn.addEventListener("click", () => { viewState.showBasement = !viewState.showBasement; updateVisibility(); });
  gridBtn.addEventListener("click", () => { viewState.showGrid3D = !viewState.showGrid3D; updateVisibility(); });
  shaftsBtn.addEventListener("click", () => { viewState.showShafts = !viewState.showShafts; updateVisibility(); });
  edgesBtn.addEventListener("click", () => {
    viewState.showEdges = !viewState.showEdges;
    edgesBtn.classList.toggle("is-active", viewState.showEdges);
    if (viewState.showEdges) ensureEdgesForAll();
    updateVisibility();
  });
  resetBtn.addEventListener("click", () => resetCamera(false));

  const stepLayer = (delta) => {
    if (!viewState.model) return;
    const next = Math.max(0, Math.min(viewState.model.layers.length - 1, viewState.activeLayerIdx + delta));
    if (viewState.sliceMode === "all") {
      viewState.sliceMode = "upto";
      barEl.querySelectorAll("[data-c3d-slice]").forEach((b) => b.classList.toggle("is-active", b.dataset.c3dSlice === "upto"));
    }
    if (options.onSelectLayer) options.onSelectLayer(next);
    else { viewState.activeLayerIdx = next; updateVisibility(); }
  };
  prevLayerBtn.addEventListener("click", () => stepLayer(-1));
  nextLayerBtn.addEventListener("click", () => stepLayer(1));

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => { if (viewState.visible) resize(); }).observe(container);
  } else {
    window.addEventListener("resize", () => { if (viewState.visible) resize(); });
  }

  return {
    setModel(model, activeLayerIdx = 0, highlightKey = null) {
      viewState.model = model;
      viewState.activeLayerIdx = activeLayerIdx;
      viewState.highlightKey = highlightKey;
      rebuildScene(false);
    },
    setActiveLayer(idx) { viewState.activeLayerIdx = idx; updateVisibility(); },
    setHighlightKey(key) {
      if (viewState.highlightKey === key) return;
      viewState.highlightKey = key;
      rebuildScene(true);
    },
    onTexturesUpdated() {
      mcMatCache.forEach(({ texture }) => { texture.needsUpdate = true; });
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
      if (viewState.rafId) { cancelAnimationFrame(viewState.rafId); viewState.rafId = 0; }
    }
  };
}