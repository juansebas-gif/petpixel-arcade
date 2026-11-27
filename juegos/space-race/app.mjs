import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const { createEngine } = window.SpaceRaceEngine;
const engine = createEngine();
const GAME_METERS_PER_UNIT = 50;
const SPEED_TO_KMH = GAME_METERS_PER_UNIT * 3.6;
const canvasHost = document.querySelector('#flight-view');
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
const glContext = renderer.getContext();
let gpuRendererName = '';
try {
  const rendererInfoExtension = glContext.getExtension('WEBGL_debug_renderer_info');
  if (rendererInfoExtension) gpuRendererName = glContext.getParameter(rendererInfoExtension.UNMASKED_RENDERER_WEBGL) || '';
} catch (error) { /* El nombre del renderer puede estar oculto por el navegador. */ }
const softwareRenderer = /swiftshader|llvmpipe|software/i.test(gpuRendererName);
const maxPixelRatio = softwareRenderer ? 0.65 : 1;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
renderer.setSize(canvasHost.clientWidth, canvasHost.clientHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.domElement.setAttribute('aria-label', 'Vista tridimensional de Space Race: Overdrive');
canvasHost.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x170d35);
scene.fog = new THREE.FogExp2(0x170d35, 0.0095);
const camera = new THREE.PerspectiveCamera(69, 1, 0.1, 260);
camera.position.set(0, 2.8, 10);
camera.lookAt(0, 0, -30);
const clock = new THREE.Clock();
const input = { left: false, right: false, up: false, down: false, overdrive: false, brake: false };
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const reducedMotionToggle = document.querySelector('#reduced-motion');
reducedMotionToggle.checked = reducedMotionQuery.matches;

const ambient = new THREE.HemisphereLight(0xc8c7ff, 0x291044, 2.7);
scene.add(ambient);
const keyLight = new THREE.PointLight(0x48e9ff, 55, 95, 2);
keyLight.position.set(0, 8, -38);
scene.add(keyLight);

const world = new THREE.Group();
scene.add(world);

// La geometría del avión se crea una sola vez y forma una silueta con alas, fuselaje y dos motores.
function makeShip() {
  const ship = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xd9f5ff, metalness: 0.78, roughness: 0.22, flatShading: true });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x8295cf, emissive: 0x304a9b, emissiveIntensity: 0.72, metalness: 0.62, roughness: 0.34, flatShading: true });
  const glow = new THREE.MeshStandardMaterial({ color: 0x4ff8ff, emissive: 0x14c7ff, emissiveIntensity: 2.6, metalness: 0.25, roughness: 0.2 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 2.8, 10), metal);
  body.rotation.x = -Math.PI / 2;
  body.position.z = 0.1;
  ship.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 10), glow);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -1.72;
  ship.add(nose);

  const wingGeometry = new THREE.BufferGeometry();
  const wingPoints = [];
  [-0.03, 0.03].forEach((height) => {
    [-1, 1].forEach((side) => {
      const a = [side * 0.45, height, -0.55];
      const b = [side * 2.38, height, 0.48];
      const c = [side * 2.95, height, 1.28];
      const d = [side * 0.3, height, 0.52];
      [a, b, c, a, c, d].forEach((point) => wingPoints.push(...point));
    });
  });
  wingGeometry.setAttribute('position', new THREE.Float32BufferAttribute(wingPoints, 3));
  wingGeometry.computeVertexNormals();
  const wings = new THREE.Mesh(wingGeometry, darkMetal);
  wings.material.side = THREE.DoubleSide;
  ship.add(wings);

  const engineGeometry = new THREE.CylinderGeometry(0.28, 0.4, 1.3, 8);
  const flameGeometry = new THREE.ConeGeometry(0.25, 1.25, 8);
  [-1.05, 1.05].forEach((x) => {
    const pod = new THREE.Mesh(engineGeometry, metal);
    pod.rotation.x = -Math.PI / 2;
    pod.position.set(x, 0, 0.72);
    ship.add(pod);
    const flame = new THREE.Mesh(flameGeometry, glow);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(x, 0, 1.75);
    flame.name = 'engine-flame';
    ship.add(flame);
  });
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), new THREE.MeshStandardMaterial({ color: 0x7bfff4, emissive: 0x19b5d8, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.16 }));
  cockpit.scale.set(0.72, 0.56, 2.3);
  cockpit.position.set(0, 0.3, -0.55);
  ship.add(cockpit);
  return ship;
}

const ship = makeShip();
ship.scale.setScalar(1.28);
world.add(ship);

// Tramo de Drakaria: suelo técnico, carriles laterales y aros de profundidad.
const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x221341, emissive: 0x2c1454, emissiveIntensity: 0.34, metalness: 0.55, roughness: 0.56, side: THREE.DoubleSide });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(38, 230), floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, -3.15, -100);
world.add(floor);
const grid = new THREE.GridHelper(38, 38, 0xd044ff, 0x542578);
grid.position.set(0, -3.12, -100);
world.add(grid);
const ringGeometry = new THREE.TorusGeometry(8.8, 0.16, 5, 44);
const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x933bff, transparent: true, opacity: 0.55 });
const tunnelRingCount = 8;
const tunnelRings = new THREE.InstancedMesh(ringGeometry, ringMaterial, tunnelRingCount);
tunnelRings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
const ringTransforms = Array.from({ length: tunnelRingCount }, (_, index) => -22 - index * 23);
const ringTransform = new THREE.Object3D();
ringTransforms.forEach((z, index) => {
  ringTransform.position.set(0, 1, z);
  ringTransform.updateMatrix();
  tunnelRings.setMatrixAt(index, ringTransform.matrix);
});
world.add(tunnelRings);

// La Bola de Luz Misteriosa es el punto de fuga; el resplandor usa una luz y una esfera compartidas.
const blmCorona = new THREE.Mesh(new THREE.SphereGeometry(8, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.15, depthWrite: false }));
blmCorona.position.set(0, 1.2, -145);
world.add(blmCorona);
const blm = new THREE.Mesh(new THREE.IcosahedronGeometry(3.5, 1), new THREE.MeshBasicMaterial({ color: 0xfff2a6 }));
blm.position.set(0, 1.2, -145);
world.add(blm);
const blmLight = new THREE.PointLight(0xffd867, 90, 90, 2);
blmLight.position.copy(blm.position);
world.add(blmLight);

// Ráfagas reutilizables; solo se desplazan y reubican, sin crear geometría cada fotograma.
const streakPositions = new Float32Array(34 * 2 * 3);
for (let i = 0; i < 34; i += 1) {
  const offset = i * 6;
  const x = (Math.random() - 0.5) * 24;
  const y = (Math.random() - 0.5) * 15;
  const z = -Math.random() * 210;
  streakPositions[offset] = x; streakPositions[offset + 1] = y; streakPositions[offset + 2] = z;
  streakPositions[offset + 3] = x * 1.04; streakPositions[offset + 4] = y * 1.04; streakPositions[offset + 5] = z - 2;
}
const streakGeometry = new THREE.BufferGeometry();
streakGeometry.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
const streaks = new THREE.LineSegments(streakGeometry, new THREE.LineBasicMaterial({ color: 0x74eeff, transparent: true, opacity: 0.46 }));
scene.add(streaks);

// Semillas fijas para motas: los slots inactivos del pool de obstáculos se reutilizan como partículas.
const particleSeeds = Array.from({ length: 18 }, (_, index) => ({
  x: Math.sin(index * 12.9898) * 8.5,
  y: Math.cos(index * 7.233) * 4.8,
  z: (index * 17.17) % 42,
  phase: index * 0.73
}));

// 36 mallas con geometría/material compartidos constituyen el object pool de obstáculos.
const obstacleGeometry = new THREE.IcosahedronGeometry(1, 1);
const obstacleMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x67143b, emissiveIntensity: 0.8, metalness: 0.45, roughness: 0.34, flatShading: true });
const obstacleMesh = new THREE.InstancedMesh(obstacleGeometry, obstacleMaterial, engine.obstacles.length);
obstacleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
obstacleMesh.frustumCulled = false;
const obstacleTransform = new THREE.Object3D();
engine.obstacles.forEach((obstacle, index) => {
  obstacleMesh.setColorAt(index, new THREE.Color(index % 2 ? 0xffa24f : 0xff467a));
  obstacleTransform.scale.setScalar(0);
  obstacleTransform.updateMatrix();
  obstacleMesh.setMatrixAt(index, obstacleTransform.matrix);
});
obstacleMesh.count = engine.obstacles.length;
world.add(obstacleMesh);
const breachPortalMaterial = new THREE.MeshBasicMaterial({ color: 0x5dffe6, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
const breachPortal = new THREE.Mesh(
  new THREE.TorusGeometry(8.5, 0.34, 8, 56),
  breachPortalMaterial
);
breachPortal.position.set(0, 1.1, -68);
breachPortal.scale.set(0.64, 0.47, 0.64);
breachPortal.visible = false;
world.add(breachPortal);

const overlay = document.querySelector('#game-overlay');
const overlayTitle = document.querySelector('#overlay-title');
const overlayCopy = document.querySelector('#overlay-copy');
const overlayAction = document.querySelector('#overlay-action');
const pauseButton = document.querySelector('#pause-game');
const toast = document.querySelector('#event-toast');
const hud = {
  speed: document.querySelector('#hud-speed'), topSpeed: document.querySelector('#hud-max-speed'),
  distance: document.querySelector('#hud-distance'), score: document.querySelector('#hud-score'), combo: document.querySelector('#hud-combo'),
  health: document.querySelector('#hud-integrity'), energy: document.querySelector('#hud-energy'),
  stage: document.querySelector('#hud-stage'),
  energyFill: document.querySelector('#energy-fill'), integrityFill: document.querySelector('#integrity-fill')
};
let animationFrame = 0;
let lastTime = 0;
let savedThisRun = false;
let toastTimer = 0;
let cameraShake = false;
let gameRecord = null;

function showOverlay(title, copy, action) {
  overlayTitle.textContent = title;
  overlayCopy.textContent = copy;
  overlayAction.textContent = action;
  overlay.hidden = false;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1600);
}

function updateOverlayForState() {
  if (engine.state.mode === 'ready') showOverlay('SPACE RACE: OVERDRIVE', 'Persigue la BLM a través de Drakaria. Esquiva los escombros, administra la energía y atraviesa brechas dimensionales para acelerar.', 'Iniciar vuelo');
  if (engine.state.mode === 'paused') showOverlay('VUELO EN PAUSA', 'Tu nave y los obstáculos están detenidos. Tómate un momento y continúa cuando quieras.', 'Continuar');
  if (engine.state.mode === 'gameover') {
    const result = gameRecord || { score: engine.state.score, maxSpeed: engine.state.maxSpeed * SPEED_TO_KMH, distance: engine.state.distance * GAME_METERS_PER_UNIT };
    showOverlay('VUELO TERMINADO', `Puntuación ${result.score.toLocaleString('es-CO')} · ${Math.round(result.distance).toLocaleString('es-CO')} m recorridos · ${Math.round(result.maxSpeed).toLocaleString('es-CO')} km/h de velocidad máxima.`, 'Volver a volar');
  }
}

function saveRun() {
  if (savedThisRun) return;
  savedThisRun = true;
  gameRecord = { score: engine.state.score, maxSpeed: engine.state.maxSpeed * SPEED_TO_KMH, distance: engine.state.distance * GAME_METERS_PER_UNIT };
  const result = window.SpaceRacePersistence.record(gameRecord);
  showToast(result.saved ? 'Récord guardado en este dispositivo' : 'No se pudo guardar el récord');
}

function setStageVisuals(stage) {
  const inBreach = stage === 'Brecha dimensional';
  const approaching = stage === 'Portal de brecha';
  const background = inBreach ? 0x071d39 : 0x170d35;
  scene.background.setHex(background);
  scene.fog.color.setHex(inBreach ? 0x071d39 : 0x170d35);
  floorMaterial.color.setHex(inBreach ? 0x092e47 : 0x221341);
  floorMaterial.emissive.setHex(inBreach ? 0x0b5267 : 0x2c1454);
  const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
  gridMaterials.forEach((material) => { if (material.color) material.color.setHex(inBreach ? 0x19e6d0 : 0x542578); });
  ringMaterial.color.setHex(inBreach ? 0x40ffe0 : 0x933bff);
  keyLight.color.setHex(inBreach ? 0x42ffe1 : 0x48e9ff);
  breachPortalMaterial.color.setHex(approaching ? 0xffdc72 : 0x5dffe6);
  breachPortalMaterial.opacity = approaching ? 0.94 : 0.9;
}

function updateHud() {
  hud.speed.textContent = `${Math.round(engine.state.speed * SPEED_TO_KMH).toLocaleString('es-CO')} km/h`;
  hud.topSpeed.textContent = `${Math.round(engine.state.maxSpeed * SPEED_TO_KMH).toLocaleString('es-CO')} km/h`;
  hud.distance.textContent = `${Math.round(engine.state.distance * GAME_METERS_PER_UNIT).toLocaleString('es-CO')} m`;
  hud.score.textContent = engine.state.score.toLocaleString('es-CO');
  hud.combo.textContent = `×${engine.state.multiplier.toFixed(2)}`;
  hud.combo.parentElement.dataset.active = engine.state.combo ? 'true' : 'false';
  hud.health.textContent = `${engine.state.health} / 3`;
  hud.energy.textContent = `${Math.ceil(engine.state.energy)}%`;
  hud.energyFill.style.width = `${engine.state.energy}%`;
  hud.integrityFill.style.width = `${engine.state.health / 3 * 100}%`;
  hud.energyFill.parentElement.setAttribute('aria-valuenow', String(Math.round(engine.state.energy)));
  hud.integrityFill.parentElement.setAttribute('aria-valuenow', String(engine.state.health));
  hud.stage.textContent = engine.state.stage;
  hud.stage.dataset.stage = engine.state.stage === 'Drakaria' ? 'drakaria' : 'breach';
  pauseButton.setAttribute('aria-label', engine.state.mode === 'paused' ? 'Continuar la partida' : 'Pausar la partida');
}

function handleEvents() {
  engine.state.events.forEach((event) => {
    if (event.type === 'collision') showToast(`Impacto · integridad ${event.health}/3 · combo reiniciado`);
    if (event.type === 'collision-blocked') showToast('Impacto · combo reiniciado');
    if (event.type === 'near-miss') showToast(`¡CASI! +${event.score} · COMBO ×${event.multiplier.toFixed(2)}`);
    if (event.type === 'breach-approach') { setStageVisuals(engine.state.stage); showToast('BRECHA ADELANTE · ¡ALINEA LA NAVE!'); }
    if (event.type === 'breach-enter') { setStageVisuals(engine.state.stage); showToast('BRECHA DIMENSIONAL · IMPULSO + ENERGÍA'); }
    if (event.type === 'breach-missed') { setStageVisuals(engine.state.stage); showToast('BRECHA PERDIDA · SIGUE VOLANDO'); }
    if (event.type === 'breach-end') { setStageVisuals(engine.state.stage); showToast('REGRESO A DRAKARIA'); }
    if (event.type === 'gameover') {
      saveRun();
      updateOverlayForState();
    }
  });
}

function updateWorld(delta) {
  ship.position.set(engine.state.x, engine.state.y, 0);
  ship.rotation.z = THREE.MathUtils.damp(ship.rotation.z, -engine.state.x * 0.085, 5.5, delta);
  ship.rotation.x = THREE.MathUtils.damp(ship.rotation.x, engine.state.y * 0.055, 4.5, delta);
  const overdrive = engine.state.overdrive;
  ship.children.filter((child) => child.name === 'engine-flame').forEach((flame) => {
    const pulse = Math.sin(performance.now() * 0.035);
    flame.scale.setScalar(overdrive ? 2.25 + (reducedMotionToggle.checked ? 0 : pulse * 0.22) : 0.8 + Math.max(0, engine.state.speed - 27) * 0.012);
    flame.material.emissiveIntensity = overdrive ? 7.5 : 2.2 + Math.max(0, engine.state.speed - 27) * 0.035;
  });
  engine.obstacles.forEach((obstacle, index) => {
    if (obstacle.active) {
      obstacleTransform.position.set(obstacle.x, obstacle.y, obstacle.z);
      obstacleTransform.rotation.set(performance.now() * 0.00018, performance.now() * 0.00024, 0);
      obstacleTransform.scale.set(1.16, 1.34, 0.8);
    } else if (index < particleSeeds.length && !reducedMotionToggle.checked) {
      const mote = particleSeeds[index];
      const z = -8 - ((mote.z + engine.state.distance * 1.15) % 42);
      obstacleTransform.position.set(mote.x, mote.y, z);
      obstacleTransform.rotation.set(0, mote.phase, 0);
      obstacleTransform.scale.setScalar(0.032);
    } else obstacleTransform.scale.setScalar(0);
    obstacleTransform.updateMatrix();
    obstacleMesh.setMatrixAt(index, obstacleTransform.matrix);
  });
  obstacleMesh.instanceMatrix.needsUpdate = true;
  breachPortal.visible = engine.state.portalActive;
  if (engine.state.portalActive) {
    breachPortal.position.set(0, 1.1, engine.state.portalZ);
    breachPortal.rotation.z += reducedMotionToggle.checked ? 0 : delta * (engine.state.overdrive ? 1.15 : 0.62);
    const pulse = reducedMotionToggle.checked ? 1 : 1 + Math.sin(performance.now() * 0.008) * 0.035;
    breachPortal.scale.set(0.64 * pulse, 0.47 * pulse, 0.64 * pulse);
  }
  const travel = engine.state.distance % 184;
  ringTransforms.forEach((baseZ, index) => {
    let z = baseZ + travel;
    if (z > 8) z -= 184;
    ringTransform.position.set(0, 1, z);
    ringTransform.updateMatrix();
    tunnelRings.setMatrixAt(index, ringTransform.matrix);
  });
  tunnelRings.instanceMatrix.needsUpdate = true;
  grid.position.z = -100 + engine.state.distance % 5.5;
  floor.position.z = -100 + engine.state.distance % 230;
  const streaksEnabled = !reducedMotionToggle.checked && (engine.state.speed > 30 || overdrive);
  streaks.visible = streaksEnabled;
  if (streaksEnabled) {
    const positions = streakGeometry.attributes.position.array;
    const travelSpeed = engine.state.speed * (overdrive ? 2 : 1) * delta;
    for (let i = 0; i < positions.length; i += 3) {
      positions[i + 2] += travelSpeed;
      if (positions[i + 2] > 8) positions[i + 2] = -185 - Math.random() * 35;
    }
    streakGeometry.attributes.position.needsUpdate = true;
    streaks.material.opacity = overdrive ? 0.88 : 0.4 + Math.min(0.22, Math.max(0, engine.state.speed - 30) * 0.004);
    const segmentLength = overdrive ? 5.6 : 1.6 + Math.min(2.2, Math.max(0, engine.state.speed - 30) * 0.05);
    for (let i = 0; i < streakPositions.length; i += 6) {
      streakPositions[i + 3] = streakPositions[i] * 1.04;
      streakPositions[i + 4] = streakPositions[i + 1] * 1.04;
      streakPositions[i + 5] = streakPositions[i + 2] - segmentLength;
    }
    streakGeometry.attributes.position.needsUpdate = true;
  }
  const cruiseFov = 69 + Math.min(9, Math.max(0, engine.state.speed - 27) * 0.18);
  const targetFov = reducedMotionToggle.checked ? 69 : overdrive ? 96 : cruiseFov;
  camera.fov += (targetFov - camera.fov) * Math.min(1, delta * (overdrive ? 5.5 : 2.8));
  camera.updateProjectionMatrix();
  const shake = cameraShake && !reducedMotionToggle.checked && overdrive ? 0.035 : 0;
  const maneuverFollow = reducedMotionToggle.checked ? 0.04 : 0.12;
  camera.position.x += (engine.state.x * maneuverFollow - camera.position.x) * Math.min(1, delta * 2.3);
  camera.position.y += (2.8 + engine.state.y * maneuverFollow - camera.position.y) * Math.min(1, delta * 2.3);
  camera.position.x += Math.sin(performance.now() * 0.023) * shake;
  camera.position.y += Math.cos(performance.now() * 0.029) * shake;
  keyLight.intensity = overdrive ? 78 : 55;
  updateHud();
}

function renderFrame(now) {
  if (document.hidden) return;
  const delta = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
  lastTime = now;
  engine.update(delta, input);
  handleEvents();
  updateWorld(delta);
  renderer.render(scene, camera);
  if (engine.state.mode === 'playing') animationFrame = requestAnimationFrame(renderFrame);
  else animationFrame = 0;
}

function startOrResume() {
  if (engine.state.mode === 'paused') engine.resume();
  else {
    engine.start();
    savedThisRun = false;
    gameRecord = null;
    setStageVisuals(engine.state.stage);
  }
  overlay.hidden = true;
  lastTime = performance.now();
  updateHud();
  if (!animationFrame) animationFrame = requestAnimationFrame(renderFrame);
}

function togglePause() {
  if (engine.pause()) {
    input.overdrive = false;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    updateOverlayForState();
    updateHud();
    renderer.render(scene, camera);
  } else if (engine.state.mode === 'paused') startOrResume();
}

overlayAction.addEventListener('click', startOrResume);
pauseButton.addEventListener('click', togglePause);
document.querySelector('#camera-shake').addEventListener('change', (event) => { cameraShake = event.target.checked; });

const keyMap = { a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down' };
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'shift', 'escape', ...Object.keys(keyMap)].includes(key)) event.preventDefault();
  if (key === 'escape') { togglePause(); return; }
  if (key === 'shift') input.overdrive = true;
  if (key === ' ') input.brake = true;
  if (keyMap[key]) input[keyMap[key]] = true;
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'shift') input.overdrive = false;
  if (key === ' ') input.brake = false;
  if (keyMap[key]) input[keyMap[key]] = false;
});
window.addEventListener('blur', () => Object.keys(input).forEach((key) => { input[key] = false; }));

document.querySelectorAll('[data-control]').forEach((button) => {
  const control = button.dataset.control;
  const release = (event) => { event.preventDefault(); input[control] = false; button.classList.remove('is-active'); };
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    input[control] = true;
    button.classList.add('is-active');
  });
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (engine.pause()) updateOverlayForState();
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    Object.keys(input).forEach((key) => { input[key] = false; });
  } else {
    lastTime = performance.now();
    if (engine.state.mode === 'playing') animationFrame = requestAnimationFrame(renderFrame);
    else renderer.render(scene, camera);
  }
});

window.addEventListener('resize', () => {
  const width = canvasHost.clientWidth;
  const height = canvasHost.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
  renderer.setSize(width, height, false);
  if (engine.state.mode !== 'playing') renderer.render(scene, camera);
});

window.addEventListener('beforeunload', () => {
  cancelAnimationFrame(animationFrame);
  window.clearTimeout(toastTimer);
  const geometries = new Set();
  const materials = new Set();
  scene.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => materials.add(material));
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  renderer.dispose();
});

showOverlay('SPACE RACE: OVERDRIVE', 'Persigue la BLM a través de Drakaria. Esquiva los escombros, administra la energía y atraviesa brechas dimensionales para acelerar.', 'Iniciar vuelo');
updateHud();
renderer.render(scene, camera);

window.SpaceRaceGame = {
  get state() { return engine.state; },
  get obstacleCount() { return engine.obstacles.filter((obstacle) => obstacle.active).length; },
  get cameraFov() { return camera.fov; },
  get portalVisible() { return breachPortal.visible; },
  get portalZ() { return breachPortal.position.z; },
  get rendererQuality() { return { renderer: gpuRendererName || 'no expuesto', softwareFallback: softwareRenderer, pixelRatio: renderer.getPixelRatio() }; },
  get rendererInfo() { return { ...renderer.info.render, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; }
};
