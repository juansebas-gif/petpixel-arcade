import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Space Race - visor de la tríada. Las rutas absolutas funcionan con cleanUrls de Vercel.
// En ausencia de GLB, se muestran figuras DE DEMOSTRACIÓN (no son los modelos del estudiante).
const MODELS = [
  { id: 'hero', name: 'La Estrella', file: '/space-race/models/la_estrella.glb', x: -3.2 },
  { id: 'villain', name: 'El Hombre Sin Rostro', file: '/space-race/models/hombre_sin_rostro_animado.glb', x: 0 },
  { id: 'cyborg', name: 'El Cíborg', file: '/space-race/models/cyborg.glb', x: 3.2 },
];

const wrap = document.getElementById('canvas-wrap');
const mount = document.getElementById('webgl-root');
const fpsElement = document.getElementById('fps-value');
const trisElement = document.getElementById('tri-count');
const loadNote = document.getElementById('load-note');
const sceneLabel = document.getElementById('scene-label');
const canvasError = document.getElementById('canvas-error');
const btnAll = document.getElementById('btn-all');
const btnIsolate = document.getElementById('btn-isolate');
const btnRotate = document.getElementById('btn-rotate');
const btnWire = document.getElementById('btn-wire');
const btnReset = document.getElementById('btn-reset');
const btnPlay = document.getElementById('btn-play');
const clipInfo = document.getElementById('clip-info');
const animNote = document.getElementById('anim-note');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (error) {
  canvasError.textContent = 'Este navegador no pudo iniciar WebGL. Prueba Chrome o Edge con aceleración gráfica habilitada.';
  canvasError.classList.remove('hidden');
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.55;
renderer.shadowMap.enabled = false; // Priorizamos fluidez web.
mount.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 250);
camera.position.set(8.5, 4.5, 11.5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 2.2;
controls.maxDistance = 28;
controls.maxPolarAngle = Math.PI * 0.51;
controls.target.set(0, 1.35, 0);
controls.autoRotate = false;
controls.autoRotateSpeed = 0.55;

const ambient = new THREE.HemisphereLight(0xc6dcff, 0x222b40, 2.5);
scene.add(ambient);
const key = new THREE.DirectionalLight(0xffe8d3, 3.6);
key.position.set(-4, 8, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0x779eda, 2.5);
fill.position.set(5, 3, -4);
scene.add(fill);
const rim = new THREE.PointLight(0xc98ba4, 21, 16, 2);
rim.position.set(1.5, 4.6, -4.5);
scene.add(rim);

// Un mapa ambiental procedural sirve a los materiales metálicos PBR sin descargar HDRIs.
try {
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.06);
  scene.environment = env.texture;
  room.dispose();
  pmrem.dispose();
} catch (error) {
  console.warn('Entorno PBR no disponible; se mantienen las luces de la escena.', error);
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 12),
  new THREE.MeshStandardMaterial({ color: 0x101d2d, metalness: 0.15, roughness: 0.87 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.085;
scene.add(ground);
const grid = new THREE.GridHelper(23, 23, 0x31506b, 0x26394f);
grid.position.y = -0.076;
grid.material.transparent = true;
grid.material.opacity = 0.24;
scene.add(grid);

const slots = new Map();
const modelsLoaded = new Set();
const mixers = new Map();
let chosen = null;
let isolated = false;
let wireframe = false;
let clipAction = null;
let clipPlaying = false;
let allTriangles = 0;
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

for (const entry of MODELS) {
  const group = new THREE.Group();
  group.position.x = entry.x;
  group.userData.characterId = entry.id;
  scene.add(group);
  slots.set(entry.id, { group, content: null, demo: true, triangleCount: 0 });
  createStand(entry.id, entry.x);
  setDemo(entry.id);
}

function createStand(id, x) {
  const c = id === 'hero' ? 0xd2aa73 : id === 'villain' ? 0xb9808f : 0x70b6c7;
  const mat = new THREE.MeshStandardMaterial({ color: 0x192d40, metalness: 0.72, roughness: 0.43 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.17, 0.12, 56), mat);
  base.position.set(x, -0.055, 0);
  scene.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.012, 4, 72), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.58 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, 0.012, 0);
  scene.add(ring);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.007, 4, 72), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.26 }));
  inner.rotation.x = Math.PI / 2;
  inner.position.set(x, 0.015, 0);
  scene.add(inner);
}

function mat(color, metalness = 0.1, roughness = 0.62) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}
function addBox(parent, size, pos, material, rotationZ = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  m.position.set(...pos);
  m.rotation.z = rotationZ;
  parent.add(m);
  return m;
}
function addSphere(parent, radius, pos, material, segments = 12) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), material);
  m.position.set(...pos);
  parent.add(m);
  return m;
}
function addCylinder(parent, radiusA, radiusB, height, pos, material, sides = 12, rotationZ = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusA, radiusB, height, sides), material);
  mesh.position.set(...pos);
  mesh.rotation.z = rotationZ;
  parent.add(mesh);
  return mesh;
}
function starShape(outer, inner, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / points;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (!i) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}
function makeDemo(id) {
  const g = new THREE.Group();
  const black = mat('#1a2230', 0.2, 0.82);
  const darkMetal = mat('#37495b', 0.74, 0.4);
  if (id === 'hero') {
    const gold = mat('#d7ad79', 0.48, 0.4);
    const cream = mat('#d6dfeb', 0.25, 0.46);
    addCylinder(g, 0.49, 0.57, 0.94, [0, 1.65, 0], gold, 12);
    addSphere(g, 0.33, [0, 2.43, 0], cream);
    addCylinder(g, 0.16, 0.16, 0.86, [-0.64, 1.57, 0], gold, 10, -0.3);
    addCylinder(g, 0.16, 0.16, 0.86, [0.64, 1.57, 0], gold, 10, 0.3);
    addCylinder(g, 0.20, 0.17, 0.93, [-0.26, 0.58, 0], black, 10);
    addCylinder(g, 0.20, 0.17, 0.93, [0.26, 0.58, 0], black, 10);
    const logo = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.28, 0.12), { depth: 0.04, bevelEnabled: false }), cream);
    logo.position.set(0, 1.7, 0.52);
    g.add(logo);
  } else if (id === 'villain') {
    const coat = mat('#38271f', 0, 0.78);
    const face = mat('#92979f', 0, 0.52);
    const burgundy = mat('#762338', 0, 0.6);
    addCylinder(g, 0.40, 0.68, 1.52, [0, 1.29, 0], coat, 10);
    addCylinder(g, 0.16, 0.17, 1.0, [-0.24, 0.48, 0], black, 9);
    addCylinder(g, 0.16, 0.17, 1.0, [0.24, 0.48, 0], black, 9);
    addCylinder(g, 0.115, 0.145, 1.1, [-0.47, 1.45, 0], coat, 10, -0.17);
    addCylinder(g, 0.115, 0.145, 1.1, [0.47, 1.45, 0], coat, 10, 0.17);
    addSphere(g, 0.26, [0, 2.36, 0], face);
    addCylinder(g, 0.49, 0.49, 0.045, [0, 2.59, 0], black, 22);
    addCylinder(g, 0.30, 0.35, 0.28, [0, 2.76, 0], black, 18);
    addBox(g, [0.085, 0.32, 0.035], [0, 1.75, 0.42], burgundy);
    addBox(g, [0.09, 0.27, 0.08], [0, 2.17, 0.23], black);
  } else {
    const shell = mat('#6a7b88', 0.86, 0.39);
    const cyan = new THREE.MeshStandardMaterial({ color: '#59c9da', emissive: '#2b9fc4', emissiveIntensity: 1.2, metalness: 0.15, roughness: 0.25 });
    addBox(g, [0.83, 0.95, 0.47], [0, 1.6, 0], shell);
    addBox(g, [0.51, 0.48, 0.42], [0, 2.39, 0], shell);
    addBox(g, [0.17, 0.14, 0.05], [0.16, 2.44, 0.25], cyan);
    addBox(g, [0.21, 0.21, 0.07], [0, 1.68, 0.285], cyan);
    for (const x of [-0.26, 0.26]) {
      addBox(g, [0.24, 0.56, 0.3], [x, 0.86, 0], darkMetal);
      addBox(g, [0.23, 0.57, 0.29], [x, 0.33, 0.02], shell);
      addSphere(g, 0.12, [x, 0.56, 0], darkMetal);
    }
    for (const x of [-0.59, 0.59]) {
      addBox(g, [0.27, 0.59, 0.3], [x, 1.64, 0], darkMetal);
      addSphere(g, 0.12, [x, 1.30, 0], cyan);
      addBox(g, [0.21, 0.43, 0.28], [x, 1.06, 0], shell);
    }
  }
  g.userData.demo = true;
  return g;
}

function setModelState(id, message, cls = '') {
  const el = document.getElementById(`state-${id}`);
  el.className = `model-state ${cls}`;
  el.textContent = message;
}
function setDemo(id) {
  const s = slots.get(id);
  s.content = makeDemo(id);
  s.group.add(s.content);
  s.demo = true;
}
function clearGroup(group) {
  while (group.children.length > 0) {
    const object = group.children[0];
    group.remove(object);
    if (object.userData.demo) {
      object.traverse((node) => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          const arr = Array.isArray(node.material) ? node.material : [node.material];
          arr.forEach((m) => m.dispose());
        }
      });
    }
  }
}
function triangleCount(root) {
  let total = 0;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const geo = obj.geometry;
    const count = geo.index ? geo.index.count : (geo.attributes.position?.count || 0);
    total += Math.floor(count / 3);
  });
  return total;
}
function applyWireframe(root) {
  root.traverse((object) => {
    if (!object.isMesh || !object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((m) => { if ('wireframe' in m) m.wireframe = wireframe; });
  });
}
function updateTriangles() {
  allTriangles = [...slots.values()].reduce((a, b) => a + b.triangleCount, 0);
  trisElement.textContent = `${new Intl.NumberFormat('es-CO').format(allTriangles)} TRIÁNGULOS CARGADOS`;
}
function updateLoadingNote() {
  const missing = MODELS.filter((m) => !modelsLoaded.has(m.id)).length;
  if (missing === 0) loadNote.textContent = 'Tres modelos GLB cargados. Gira para inspeccionarlos.';
  else loadNote.textContent = `VISTA DEMO · ${missing} MODELO${missing > 1 ? 'S' : ''} SIN GLB · Copia tus archivos en models/ o cárgalos a la derecha`;
}

function configureVillainAnimation(gltf) {
  clipAction = null;
  clipPlaying = false;
  mixers.delete('villain');
  if (!gltf.animations || gltf.animations.length === 0) {
    btnPlay.disabled = true;
    document.getElementById('play-icon').textContent = '▶';
    document.getElementById('play-text').textContent = 'Sin animación exportada';
    clipInfo.textContent = 'SIN CLIP';
    animNote.innerHTML = 'El GLB del villano no contiene clips. En Blender, exporta su <strong>Action activa</strong> con Animation habilitada.';
    return;
  }
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clip = gltf.animations.reduce((a, b) => b.duration > a.duration ? b : a);
  clipAction = mixer.clipAction(clip);
  clipAction.loop = THREE.LoopRepeat;
  clipAction.play();
  clipAction.paused = true; // El usuario decide cuándo reproducir.
  mixers.set('villain', mixer);
  btnPlay.disabled = false;
  document.getElementById('play-icon').textContent = '▶';
  document.getElementById('play-text').textContent = 'Reproducir animación';
  clipInfo.textContent = `${gltf.animations.length} CLIP${gltf.animations.length === 1 ? '' : 'S'}`;
  animNote.textContent = `Clip: ${clip.name || 'Acción principal'} · ${clip.duration.toFixed(1)} segundos · reproducción continua`;
}

function loadGLB(id, url, { fromFile = false } = {}) {
  const current = slots.get(id);
  setModelState(id, 'Cargando...');
  loader.load(url, (gltf) => {
    if (fromFile) URL.revokeObjectURL(url);
    if (!gltf.scene) { setModelState(id, 'GLB inválido', 'error'); return; }
    clearGroup(current.group);
    const norm = new THREE.Group();
    norm.name = `Modelo_${id}`;
    norm.add(gltf.scene);
    // Escalar solo el contenedor, nunca alterar los huesos ni las pistas de animación.
    gltf.scene.updateMatrixWorld(true);
    let bounds = new THREE.Box3().setFromObject(norm);
    const sz = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(sz.y) || sz.y <= 0.001) {
      setModelState(id, 'Geometría vacía', 'error');
      setDemo(id);
      return;
    }
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 2.65 / sz.y;
    norm.scale.setScalar(scale);
    norm.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    current.group.add(norm);
    current.content = norm;
    current.demo = false;
    current.triangleCount = triangleCount(gltf.scene);
    modelsLoaded.add(id);
    applyWireframe(norm);
    updateTriangles();
    updateLoadingNote();
    setModelState(id, `${new Intl.NumberFormat('es-CO').format(current.triangleCount)} tris · GLB listo`, 'ready');
    if (id === 'villain') configureVillainAnimation(gltf);
    if (chosen === id || isolated) updateVisibility();
  }, undefined, (error) => {
    if (fromFile) URL.revokeObjectURL(url);
    console.warn(`No se pudo cargar ${id} desde ${url}.`, error);
    if (!current.content) setDemo(id);
    setModelState(id, current.demo ? 'Falta GLB · Demo' : 'Error · Modelo anterior', 'error');
    updateLoadingNote();
  });
}

const homeCamera = new THREE.Vector3(8.5, 4.5, 11.5);
const homeTarget = new THREE.Vector3(0, 1.35, 0);
const cameraGoal = homeCamera.clone();
const targetGoal = homeTarget.clone();
let cameraMoving = false;
function moveCamera(cam, target) {
  cameraGoal.copy(cam);
  targetGoal.copy(target);
  cameraMoving = true;
}
function updateVisibility() {
  MODELS.forEach((entry) => { slots.get(entry.id).group.visible = !isolated || entry.id === chosen; });
  btnIsolate.classList.toggle('active', isolated);
  btnIsolate.setAttribute('aria-pressed', isolated ? 'true' : 'false');
}
function focus(id) {
  chosen = id;
  document.querySelectorAll('.character-card').forEach((card) => card.classList.toggle('selected', card.dataset.id === id));
  btnAll.classList.remove('active');
  sceneLabel.querySelector('span').textContent = MODELS.find((m) => m.id === id).name.toUpperCase();
  const x = MODELS.find((m) => m.id === id).x;
  moveCamera(new THREE.Vector3(x + 3.6, 2.7, 5.7), new THREE.Vector3(x, 1.35, 0));
  updateVisibility();
}
function viewAll() {
  chosen = null;
  isolated = false;
  document.querySelectorAll('.character-card').forEach((card) => card.classList.remove('selected'));
  btnAll.classList.add('active');
  sceneLabel.querySelector('span').textContent = 'TRÍADA // VISIÓN GENERAL';
  moveCamera(homeCamera, homeTarget);
  updateVisibility();
}

document.querySelectorAll('[data-select]').forEach((button) => button.addEventListener('click', () => focus(button.dataset.select)));
MODELS.forEach((entry) => {
  document.getElementById(`file-${entry.id}`).addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.glb')) {
      setModelState(entry.id, 'Selecciona un .glb', 'error'); return;
    }
    const url = URL.createObjectURL(file);
    loadGLB(entry.id, url, { fromFile: true });
    event.target.value = '';
  });
});
btnAll.addEventListener('click', viewAll);
btnReset.addEventListener('click', viewAll);
btnIsolate.addEventListener('click', () => {
  if (!chosen) focus('villain');
  isolated = !isolated;
  updateVisibility();
});
btnRotate.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  btnRotate.classList.toggle('active', controls.autoRotate);
  btnRotate.setAttribute('aria-pressed', String(controls.autoRotate));
});
btnWire.addEventListener('click', () => {
  wireframe = !wireframe;
  slots.forEach((s) => { if (s.content) applyWireframe(s.content); });
  btnWire.classList.toggle('active', wireframe);
  btnWire.setAttribute('aria-pressed', String(wireframe));
});
btnPlay.addEventListener('click', () => {
  if (!clipAction) return;
  clipPlaying = !clipPlaying;
  clipAction.paused = !clipPlaying;
  if (clipPlaying) clipAction.play();
  document.getElementById('play-icon').textContent = clipPlaying ? 'Ⅱ' : '▶';
  document.getElementById('play-text').textContent = clipPlaying ? 'Pausar animación' : 'Reproducir animación';
});

// Opcional: clic corto sobre el personaje para enfocar (sin impedir girar con arrastre).
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pressStart = null;
renderer.domElement.addEventListener('pointerdown', (e) => { pressStart = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!pressStart || Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 5) { pressStart = null; return; }
  pressStart = null;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(MODELS.map((m) => slots.get(m.id).group).filter((g) => g.visible), true);
  for (const hit of hits) {
    let node = hit.object;
    while (node && !node.userData.characterId) node = node.parent;
    if (node?.userData.characterId) { focus(node.userData.characterId); break; }
  }
});

function resize() {
  const width = Math.max(wrap.clientWidth, 1);
  const height = Math.max(wrap.clientHeight, 1);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
resize();
new ResizeObserver(resize).observe(wrap);

const clock = new THREE.Clock();
let fpsFrames = 0;
let fpsElapsed = 0;
function animate() {
  const delta = Math.min(clock.getDelta(), 0.1);
  if (clipPlaying && mixers.get('villain')) mixers.get('villain').update(delta);
  if (cameraMoving) {
    camera.position.lerp(cameraGoal, 0.10);
    controls.target.lerp(targetGoal, 0.10);
    if (camera.position.distanceTo(cameraGoal) < 0.015 && controls.target.distanceTo(targetGoal) < 0.015) {
      camera.position.copy(cameraGoal); controls.target.copy(targetGoal); cameraMoving = false;
    }
  }
  controls.update();
  renderer.render(scene, camera);
  fpsFrames += 1;
  fpsElapsed += delta;
  if (fpsElapsed > 0.8) {
    const fps = Math.round(fpsFrames / fpsElapsed);
    fpsElement.textContent = `${fps} FPS`;
    fpsElement.style.color = fps >= 50 ? '#97bcaa' : fps >= 30 ? '#e5c48c' : '#e4a3aa';
    fpsElapsed = 0;
    fpsFrames = 0;
  }
}
renderer.setAnimationLoop(animate);
MODELS.forEach((entry) => loadGLB(entry.id, entry.file));
updateLoadingNote();
