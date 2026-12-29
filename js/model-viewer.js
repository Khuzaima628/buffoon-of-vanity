import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const section = document.getElementById('modelStudio');
const canvasWrap = document.getElementById('threeContainer');
const loaderOverlay = document.getElementById('modelLoader');
const loaderBar = document.getElementById('modelLoaderBar');
const loaderPct = document.getElementById('modelLoaderPct');
const loaderText = document.getElementById('modelLoaderText');
const modeTitleEl = document.getElementById('threeModeTitle');
const modeTechEl = document.getElementById('threeModeTech');
const modeDescEl = document.getElementById('threeModeDesc');
const blueprintBusyEl = document.getElementById('blueprintBusy');
const vertStatEl = document.getElementById('statVerts');
const triStatEl = document.getElementById('statTris');

if (!section || !canvasWrap) {
  throw new Error('3D section DOM missing');
}

const MODE_META = {
  pbr: {
    title: 'Default PBR',
    tech: 'MeshStandardMaterial · Embedded GLB Maps',
    desc: 'Original sculpted albedo, normal, and roughness-metallic textures lit with procedural studio reflections and crimson rim accents.',
    theme: 'dark'
  },
  xray: {
    title: 'Hologram / X-Ray',
    tech: 'Custom Fresnel ShaderMaterial · AdditiveBlending',
    desc: 'Transparent core with glowing cyan-to-crimson Fresnel silhouette edges, subtle moving scanlines, and holographic depth layering.',
    theme: 'dark'
  },
  toon: {
    title: 'Sketch / Toon / Outline',
    tech: 'MeshToonMaterial · OutlineEffect Addon',
    desc: 'Stepped cel-shaded ink bands paired with Three.js OutlineEffect drawing crisp dark contour strokes on antique Venetian paper.',
    theme: 'paper'
  },
  blueprint: {
    title: 'Line-Art / Blueprint',
    tech: 'EdgesGeometry · LineSegments + Drafting Base',
    desc: 'Flat architectural Prussian-blue shell layered with crisp crease LineSegments and horizontal elevation contours.',
    theme: 'blueprint'
  },
  clay: {
    title: 'Clay / Untextured',
    tech: 'Matte Warm-Grey MeshStandardMaterial',
    desc: 'Unadorned atelier plaster cast under raking key light to inspect pure silhouette, drape folds, and mask relief.',
    theme: 'dark'
  },
  wireframe: {
    title: 'Wireframe',
    tech: 'Topology Overlay · wireframe: true',
    desc: 'Delicate translucent cyan mesh wireframe draped over a recessed obsidian core so dense sculpt topology reads cleanly.',
    theme: 'dark'
  },
  normals: {
    title: 'Normals',
    tech: 'THREE.MeshNormalMaterial',
    desc: 'Surface normal orientation visualizer mapping X, Y, and Z face directions directly to RGB hues for geometry diagnostics.',
    theme: 'dark'
  },
  lidar: {
    title: 'LiDAR Point Scan',
    tech: 'THREE.Points · Box3Helper · Live Telemetry',
    desc: 'TouchDesigner-inspired 42K-point 3D sculpture scan framed by a wireframe bounding volume, electric-blue tracking nodes, leader lines, and live oscilloscope.',
    theme: 'lidar'
  }
};

/* --------------------------------------------------------------------------
   1. Renderer, Scene, Camera, Environment, Lights
   -------------------------------------------------------------------------- */
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = false;
canvasWrap.appendChild(renderer.domElement);

const outlineEffect = new OutlineEffect(renderer, {
  defaultThickness: 0.0038,
  defaultColor: [0.06, 0.045, 0.035],
  defaultAlpha: 0.96,
  defaultKeepAlive: true
});

const scene = new THREE.Scene();

const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = roomEnv;
scene.environmentIntensity = 0.72;

const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
const DEFAULT_CAM_POS = new THREE.Vector3(0, 0.25, 4.15);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.02, 0);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
// Keep page scrolling effortless; users zoom via buttons or Ctrl+Scroll or pinch
controls.enableZoom = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 1.1;
controls.minDistance = 1.5;
controls.maxDistance = 7.5;
controls.maxPolarAngle = Math.PI * 0.62;
controls.minPolarAngle = Math.PI * 0.18;
controls.target.copy(DEFAULT_TARGET);
controls.update();

// Hold Ctrl/Meta (or pinch on touch) to zoom smoothly with mouse wheel
renderer.domElement.addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
  const nextLen = THREE.MathUtils.clamp(dir.length() * (1 + e.deltaY * 0.0015), controls.minDistance, controls.maxDistance);
  dir.setLength(nextLen);
  camera.position.copy(controls.target).add(dir);
  controls.update();
}, { passive: false });

// Studio lighting matching Section 1's cold cyan top beam + warm mask + crimson rim
const hemiLight = new THREE.HemisphereLight(0xb8e6f0, 0x1a0b0b, 0.65);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xf6ebd8, 2.45);
keyLight.position.set(2.4, 3.6, 3.2);
scene.add(keyLight);

const topCyanLight = new THREE.SpotLight(0x9be2f2, 16, 16, Math.PI / 5, 0.65, 1.35);
topCyanLight.position.set(0, 4.9, 0.6);
topCyanLight.target.position.set(0, 0, 0);
scene.add(topCyanLight);
scene.add(topCyanLight.target);

const crimsonRim = new THREE.DirectionalLight(0xd93a32, 1.65);
crimsonRim.position.set(-3.2, 0.8, -2.4);
scene.add(crimsonRim);

const coolBackRim = new THREE.DirectionalLight(0x7fd4e6, 1.15);
coolBackRim.position.set(2.8, 1.4, -3.1);
scene.add(coolBackRim);

// Subtle circular stage plinth halo on the floor beneath the figure
const ringGroup = new THREE.Group();
const outerRing = new THREE.Mesh(
  new THREE.RingGeometry(1.06, 1.08, 96),
  new THREE.MeshBasicMaterial({ color: 0xa81e1c, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
);
outerRing.rotation.x = -Math.PI / 2;
const innerRing = new THREE.Mesh(
  new THREE.RingGeometry(0.76, 0.768, 96),
  new THREE.MeshBasicMaterial({ color: 0x9fd4de, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
);
innerRing.rotation.x = -Math.PI / 2;
ringGroup.position.y = -1.06;
ringGroup.add(outerRing, innerRing);
scene.add(ringGroup);

/* --------------------------------------------------------------------------
   2. Resize Handling
   -------------------------------------------------------------------------- */
function resize() {
  const w = canvasWrap.clientWidth || window.innerWidth;
  const h = canvasWrap.clientHeight || window.innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  outlineEffect.setSize(w, h);
}
resize();
window.addEventListener('resize', resize);

/* --------------------------------------------------------------------------
   3. Procedural Toon Gradient Ramp (Crisp 4-Step Ink Shading)
   -------------------------------------------------------------------------- */
function makeToonRamp() {
  const data = new Uint8Array([
    62, 62, 62, 255,
    126, 126, 126, 255,
    194, 194, 194, 255,
    248, 248, 248, 255
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
const toonGradient = makeToonRamp();

/* --------------------------------------------------------------------------
   4. Shared Materials & Custom Shaders
   -------------------------------------------------------------------------- */
const xrayUniforms = {
  uTime: { value: 0 },
  uRimColor: { value: new THREE.Color(0x6ee4ff) },
  uAccentColor: { value: new THREE.Color(0xe04238) }
};

const xrayMaterial = new THREE.ShaderMaterial({
  uniforms: xrayUniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    uniform vec3 uRimColor;
    uniform vec3 uAccentColor;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vWorldPos;
    void main() {
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.35);
      float scan = 0.72 + 0.28 * sin(vWorldPos.y * 46.0 - uTime * 3.8);
      float sweep = smoothstep(0.92, 1.0, sin(vWorldPos.y * 2.1 - uTime * 1.15));
      vec3 col = mix(uRimColor, uAccentColor, smoothstep(0.75, 1.0, fresnel) * 0.42 + sweep * 0.35);
      float alpha = clamp(0.05 + fresnel * 0.92 * scan + sweep * 0.32, 0.0, 1.0);
      gl_FragColor = vec4(col * (0.85 + fresnel * 1.25 + sweep * 0.8), alpha);
    }
  `
});

// Flat drafting-blue solid material with subtle elevation contour lines for Blueprint mode
const blueprintSolidMat = new THREE.ShaderMaterial({
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
  vertexShader: /* glsl */ `
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vWorldPos;
    void main() {
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float rim = pow(1.0 - clamp(ndv, 0.0, 1.0), 3.1);
      float contour = 1.0 - smoothstep(0.0, 0.045, abs(fract(vWorldPos.y * 14.0) - 0.5));
      vec3 baseBlue = vec3(0.025, 0.085, 0.145);
      vec3 lineCyan = vec3(0.58, 0.89, 1.0);
      vec3 col = mix(baseBlue, lineCyan, rim * 0.82 + contour * 0.22);
      gl_FragColor = vec4(col, 1.0);
    }
  `
});

const blueprintEdgeMat = new THREE.LineBasicMaterial({
  color: 0x9ce8ff,
  transparent: true,
  opacity: 0.58
});

const clayMaterial = new THREE.MeshStandardMaterial({
  color: 0xc8c3ba,
  roughness: 0.82,
  metalness: 0.04,
  envMapIntensity: 0.5
});

const wireBaseMaterial = new THREE.MeshStandardMaterial({
  color: 0x05080c,
  roughness: 0.9,
  metalness: 0.1,
  transparent: true,
  opacity: 0.82,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1
});

const wireLineMaterial = new THREE.MeshBasicMaterial({
  color: 0x76e0f2,
  wireframe: true,
  transparent: true,
  opacity: 0.24,
  depthWrite: false
});

const normalMaterial = new THREE.MeshNormalMaterial({
  flatShading: false
});

/* --------------------------------------------------------------------------
   5. Load GLB & Manage 7 Preview Modes
   -------------------------------------------------------------------------- */
let modelRoot = null;
let baseModelY = 0;
let lidarGroup = null;
let lidarBoxHelper = null;
const lidarAnchorsLocal = [
  new THREE.Vector3(0, 0.72, 0.08),
  new THREE.Vector3(-0.08, 0.34, 0.28),
  new THREE.Vector3(0.24, -0.05, 0.24),
  new THREE.Vector3(-0.04, -0.58, 0.16)
];
const lidarBlobEls = [0, 1, 2, 3].map((i) => document.getElementById(`lb${i}`));
const lidarPolyEl = document.getElementById('lidarPoly');
const lidarNumsEl = document.getElementById('lidarNums');
const lidarWaveEl = document.getElementById('lidarWavePath');
const projTmp = new THREE.Vector3();
let lastHudTick = 0;
const meshRecords = []; // { mesh, pbrMat, toonMat, edgeOverlay, wireOverlay }
let currentMode = 'pbr';
let hasStartedLoad = false;
let edgesBuilt = false;

function buildEdgesLazily() {
  if (edgesBuilt || !meshRecords.length) return;
  edgesBuilt = true;
  for (const rec of meshRecords) {
    // High crease threshold keeps 502K organic sculpture lines crisp and architectural
    const edgesGeom = new THREE.EdgesGeometry(rec.mesh.geometry, 26);
    const lines = new THREE.LineSegments(edgesGeom, blueprintEdgeMat);
    lines.visible = false;
    rec.mesh.add(lines);
    rec.edgeOverlay = lines;
  }
}

function applyMode(nextMode) {
  currentMode = nextMode;
  const meta = MODE_META[nextMode] || MODE_META.pbr;
  section.dataset.theme = meta.theme;

  if (modeTitleEl) modeTitleEl.textContent = meta.title;
  if (modeTechEl) modeTechEl.textContent = meta.tech;
  if (modeDescEl) modeDescEl.textContent = meta.desc;

  document.querySelectorAll('.three-mode-btn').forEach((btn) => {
    const active = btn.dataset.threeMode === nextMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  // Theme-reactive stage ring colors
  if (meta.theme === 'paper') {
    outerRing.material.color.setHex(0x1b1510);
    outerRing.material.opacity = 0.28;
    innerRing.material.color.setHex(0xa81e1c);
    innerRing.material.opacity = 0.36;
  } else if (meta.theme === 'blueprint') {
    outerRing.material.color.setHex(0x7be0ff);
    outerRing.material.opacity = 0.55;
    innerRing.material.color.setHex(0x7be0ff);
    innerRing.material.opacity = 0.32;
  } else {
    outerRing.material.color.setHex(0xa81e1c);
    outerRing.material.opacity = 0.42;
    innerRing.material.color.setHex(0x9fd4de);
    innerRing.material.opacity = 0.28;
  }

  if (!meshRecords.length) return;

  const swapNow = () => {
    const isLidar = nextMode === 'lidar';
    if (lidarGroup) lidarGroup.visible = isLidar;
    if (lidarBoxHelper) lidarBoxHelper.visible = isLidar;
    ringGroup.visible = !isLidar;

    for (const rec of meshRecords) {
      rec.mesh.visible = !isLidar;
      if (rec.edgeOverlay) rec.edgeOverlay.visible = false;
      if (rec.wireOverlay) rec.wireOverlay.visible = false;

      if (isLidar) continue;

      switch (nextMode) {
        case 'pbr':
          rec.mesh.material = rec.pbrMat;
          break;
        case 'xray':
          rec.mesh.material = xrayMaterial;
          break;
        case 'toon':
          rec.mesh.material = rec.toonMat;
          break;
        case 'blueprint':
          rec.mesh.material = blueprintSolidMat;
          if (rec.edgeOverlay) rec.edgeOverlay.visible = true;
          break;
        case 'clay':
          rec.mesh.material = clayMaterial;
          break;
        case 'wireframe':
          rec.mesh.material = wireBaseMaterial;
          if (rec.wireOverlay) rec.wireOverlay.visible = true;
          break;
        case 'normals':
          rec.mesh.material = normalMaterial;
          break;
      }
    }
  };

  if (nextMode === 'blueprint' && !edgesBuilt) {
    if (blueprintBusyEl) blueprintBusyEl.classList.add('is-visible');
    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          buildEdgesLazily();
        } catch (err) {
          console.warn('EdgesGeometry build skipped:', err);
        }
        swapNow();
        if (blueprintBusyEl) blueprintBusyEl.classList.remove('is-visible');
      }, 30);
    });
  } else {
    swapNow();
  }
}

function loadModel() {
  if (hasStartedLoad) return;
  hasStartedLoad = true;

  const gltfLoader = new GLTFLoader();
  gltfLoader.load(
    'assets/venetian-mask.glb?v=2',
    (gltf) => {
      const root = gltf.scene;

      // Center & normalize scale to fit majestically in the 100vh stage
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 2.15 / maxDim;

      root.scale.setScalar(scale);
      root.position.sub(center.multiplyScalar(scale));
      baseModelY = root.position.y;

      // Place plinth neatly under model base
      const scaledBox = new THREE.Box3().setFromObject(root);
      ringGroup.position.y = scaledBox.min.y - 0.03;

      let totalVerts = 0;
      let totalTris = 0;

      const sourceMeshes = [];
      root.traverse((obj) => {
        if (obj.isMesh) sourceMeshes.push(obj);
      });

      for (const obj of sourceMeshes) {
        obj.castShadow = false;
        obj.receiveShadow = false;

        const geom = obj.geometry;
        if (geom.attributes?.position) totalVerts += geom.attributes.position.count;
        totalTris += geom.index ? geom.index.count / 3 : (geom.attributes?.position?.count || 0) / 3;

        const pbrMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (pbrMat) {
          pbrMat.envMapIntensity = 0.85;
          pbrMat.needsUpdate = true;
        }

        // Toon material preserves embedded color map with crisp stepped gradient bands
        const toonMat = new THREE.MeshToonMaterial({
          color: pbrMat?.color ? pbrMat.color.clone() : new THREE.Color(0xffffff),
          map: pbrMat?.map || null,
          gradientMap: toonGradient
        });
        toonMat.userData.outlineParameters = {
          thickness: 0.004,
          color: [0.06, 0.045, 0.035],
          alpha: 0.96,
          visible: true,
          keepAlive: true
        };

        // Dedicated wireframe overlay mesh so 502K tris stay delicate over recessed dark core
        const wireOverlay = new THREE.Mesh(geom, wireLineMaterial);
        wireOverlay.scale.setScalar(1.0012);
        wireOverlay.visible = false;
        obj.add(wireOverlay);

        meshRecords.push({
          mesh: obj,
          pbrMat,
          toonMat,
          edgeOverlay: null,
          wireOverlay
        });
      }

      if (vertStatEl) vertStatEl.textContent = Math.round(totalVerts).toLocaleString();
      if (triStatEl) triStatEl.textContent = Math.round(totalTris).toLocaleString();

      modelRoot = root;
      scene.add(modelRoot);

      // Build TouchDesigner-inspired 42K-point LiDAR Point-Cloud + Bounding Box!
      const srcMesh = sourceMeshes[0];
      if (srcMesh && srcMesh.geometry?.attributes?.position) {
        const posAttr = srcMesh.geometry.attributes.position;
        const total = posAttr.count;
        const targetPts = Math.min(42000, total);
        const step = Math.max(1, Math.floor(total / targetPts));
        const sampled = Math.floor(total / step);
        const pts = new Float32Array(sampled * 3);
        const cols = new Float32Array(sampled * 3);

        for (let i = 0, dst = 0; dst < sampled && i < total; i += step, dst++) {
          const x = posAttr.getX(i);
          const y = posAttr.getY(i);
          const z = posAttr.getZ(i);
          pts[dst * 3] = x;
          pts[dst * 3 + 1] = y;
          pts[dst * 3 + 2] = z;
          // Crisp silver-white depth gradient matching TouchDesigner LiDAR aesthetics
          const bright = 0.35 + 0.65 * Math.min(1, Math.max(0, y));
          cols[dst * 3] = bright * 0.94;
          cols[dst * 3 + 1] = bright * 0.96;
          cols[dst * 3 + 2] = Math.min(1, bright * 1.05);
        }

        const pGeom = new THREE.BufferGeometry();
        pGeom.setAttribute('position', new THREE.BufferAttribute(pts, 3));
        pGeom.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        const pMat = new THREE.PointsMaterial({
          size: 0.012,
          vertexColors: true,
          transparent: true,
          opacity: 0.88,
          depthWrite: false
        });
        const pointCloud = new THREE.Points(pGeom, pMat);
        lidarGroup = new THREE.Group();
        lidarGroup.scale.copy(root.scale);
        lidarGroup.position.copy(root.position);
        lidarGroup.add(pointCloud);
        lidarGroup.visible = false;
        scene.add(lidarGroup);

        const lBox = new THREE.Box3().setFromObject(root);
        lidarBoxHelper = new THREE.Box3Helper(lBox, 0x7d8590);
        lidarBoxHelper.visible = false;
        scene.add(lidarBoxHelper);
      }

      applyMode(currentMode);

      if (loaderOverlay) loaderOverlay.classList.add('is-hidden');
    },
    (xhr) => {
      if (!xhr.lengthComputable) return;
      const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
      const loadedMB = (xhr.loaded / 1048576).toFixed(1);
      const totalMB = (xhr.total / 1048576).toFixed(1);
      if (loaderBar) loaderBar.style.width = `${pct}%`;
      if (loaderPct) loaderPct.textContent = `${String(pct).padStart(2, '0')}%`;
      if (loaderText) loaderText.textContent = `LOADING SCULPTURE · ${loadedMB} / ${totalMB} MB`;
    },
    (err) => {
      console.error('Failed to load GLB:', err);
      if (loaderText) loaderText.textContent = `UNABLE TO LOAD MODEL${err?.message ? ': ' + err.message : ''}`;
    }
  );
}

/* --------------------------------------------------------------------------
   6. Wire Up Controls + Lazy Observer + Subtle Pointer Light Parallax
   -------------------------------------------------------------------------- */
document.querySelectorAll('.three-mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const m = btn.dataset.threeMode;
    if (m) applyMode(m);
  });
});

const autoSpinBtn = document.getElementById('autoSpinBtn');
if (autoSpinBtn) {
  autoSpinBtn.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    autoSpinBtn.setAttribute('aria-pressed', String(controls.autoRotate));
    autoSpinBtn.classList.toggle('is-active', controls.autoRotate);
  });
}

const zoomInBtn = document.getElementById('zoomInBtn');
const zoomOutBtn = document.getElementById('zoomOutBtn');
const resetCamBtn = document.getElementById('resetCamBtn');

function nudgeZoom(factor) {
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
  const next = THREE.MathUtils.clamp(dir.length() * factor, controls.minDistance, controls.maxDistance);
  dir.setLength(next);
  camera.position.copy(controls.target).add(dir);
  controls.update();
}

if (zoomInBtn) zoomInBtn.addEventListener('click', () => nudgeZoom(0.82));
if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => nudgeZoom(1.22));
if (resetCamBtn) {
  resetCamBtn.addEventListener('click', () => {
    camera.position.copy(DEFAULT_CAM_POS);
    controls.target.copy(DEFAULT_TARGET);
    controls.update();
  });
}

// Sensitive subtle light reaction to mouse movement over the 3D stage
let lightTX = 0, lightTY = 0, lightX = 0, lightY = 0;
section.addEventListener('pointermove', (e) => {
  const r = section.getBoundingClientRect();
  lightTX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
  lightTY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
}, { passive: true });

// Lazy-load the 34.45 MB GLB only when user actually scrolls close to Section 3
// (keeps Section 1 & Section 2 frame caching 100% smooth and uncontested!)
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) {
      loadModel();
      io.disconnect();
    }
  }, { rootMargin: '80px 0px' });
  io.observe(section);
} else {
  loadModel();
}

// Also start loading immediately if user clicks jump button to #modelStudio
document.querySelectorAll('a[href="#modelStudio"]').forEach((a) => {
  a.addEventListener('click', () => loadModel());
});

// Expose hook for optional testing / debugging
window.__p1Three = { applyMode, loadModel, controls, camera };

/* --------------------------------------------------------------------------
   7. Render Loop (Pauses cleanly off-screen so Section 1 & 2 stay 60fps!)
   -------------------------------------------------------------------------- */
let sectionInView = false;
let forceRenderOnce = true;

if ('IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    sectionInView = entries.some((en) => en.isIntersecting);
    if (sectionInView) forceRenderOnce = true;
  }, { rootMargin: '200px 0px' }).observe(section);
} else {
  sectionInView = true;
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  if (!sectionInView && !forceRenderOnce) return;
  forceRenderOnce = false;

  const t = clock.getElapsedTime();

  xrayUniforms.uTime.value = t;
  lightX += (lightTX - lightX) * 0.05;
  lightY += (lightTY - lightY) * 0.05;

  keyLight.position.x = 2.4 + lightX * 1.4;
  keyLight.position.y = 3.6 - lightY * 0.8;
  crimsonRim.position.x = -3.2 - lightX * 1.1;

  if (modelRoot) {
    modelRoot.position.y = baseModelY + Math.sin(t * 1.15) * 0.022;
    if (lidarGroup) lidarGroup.position.y = modelRoot.position.y;
  }
  ringGroup.rotation.z = t * 0.06;

  controls.update();

  // Live 3D -> 2D projection for LiDAR tracking blobs, leader polyline & waveform!
  if (currentMode === 'lidar' && modelRoot) {
    const cw = canvasWrap.clientWidth || 1;
    const ch = canvasWrap.clientHeight || 1;
    const polyPts = [];
    lidarAnchorsLocal.forEach((lp, idx) => {
      projTmp.copy(lp).add(modelRoot.position).project(camera);
      const sx = (projTmp.x * 0.5 + 0.5) * cw;
      const sy = (-projTmp.y * 0.5 + 0.5) * ch;
      const el = lidarBlobEls[idx];
      if (el) el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
      polyPts.push(`${((sx / cw) * 100).toFixed(2)},${((sy / ch) * 100).toFixed(2)}`);
    });
    if (lidarPolyEl) lidarPolyEl.setAttribute('points', polyPts.join(' '));

    if (lidarWaveEl) {
      let d = 'M0 17';
      for (let x = 0; x <= 280; x += 14) {
        const y = 17 + Math.sin(x * 0.06 + t * 5.2) * 7 * Math.cos(x * 0.025 - t * 2.1);
        d += ` L${x} ${y.toFixed(1)}`;
      }
      lidarWaveEl.setAttribute('d', d);
    }

    if (lidarNumsEl && t - lastHudTick > 0.14) {
      lastHudTick = t;
      const base = Math.floor(572400 + Math.sin(t * 1.4) * 320);
      lidarNumsEl.innerHTML = [base, base + 31, base + 94, 314037, 502312].join('<br/>');
    }
  }

  if (currentMode === 'toon') {
    outlineEffect.render(scene, camera);
  } else {
    renderer.render(scene, camera);
  }
}

applyMode('pbr');
animate();
