/* Pruebas deterministas del simulador y almacenamiento separado de Space Race. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createEngine, BALANCE } = require('../juegos/space-race/engine.js');

let passed = 0;
function test(name, callback) {
  callback();
  passed += 1;
  console.log(`PASS ${name}`);
}

test('inicia el vuelo y limita el delta time a 50 ms', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start();
  engine.update(0.5, {});
  assert.equal(engine.state.mode, 'playing');
  assert.ok(engine.state.distance <= BALANCE.initialSpeed * BALANCE.maxDelta + 0.01, `delta temporal no limitado: ${engine.state.distance}`);
  assert.ok(!engine.state.events.some((event) => event.type === 'spawn'), 'la primera fila no debe duplicarse en el primer frame');
});

test('incrementa la velocidad a lo largo de la distancia', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start();
  engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  engine.state.distance = 500;
  engine.state.nextSpawnAt = 10000;
  engine.update(0.05, {});
  assert.ok(engine.state.speed > BALANCE.initialSpeed);
});

test('Overdrive aumenta la aceleración y consume energía; al soltarla recupera', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start();
  for (let i = 0; i < 8; i += 1) engine.update(0.05, { overdrive: true });
  assert.equal(engine.state.overdrive, true);
  assert.ok(engine.state.speed > BALANCE.initialSpeed);
  assert.ok(engine.state.energy < 100);
  const energy = engine.state.energy;
  engine.update(0.05, {});
  assert.ok(engine.state.energy > energy);
});

test('cada fila deja rutas abiertas conectadas entre sí', () => {
  const engine = createEngine({ random: () => 0.99 });
  for (let i = 0; i < 12; i += 1) {
    engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
    engine.spawnRow();
    const event = engine.state.events.at(-1);
    assert.ok(event.safeLanes.length >= 1);
    assert.ok(event.safeLanes.length <= 2);
  }
  assert.equal(engine.obstacles.length, 36);
});

test('detecta una colisión aunque el objeto cruce la nave durante el delta', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start();
  engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  const obstacle = engine.obstacles[0];
  obstacle.active = true; obstacle.x = 0; obstacle.y = 0; obstacle.z = -0.7;
  engine.update(0.05, {});
  assert.equal(engine.state.health, 2);
  assert.ok(engine.state.events.some((event) => event.type === 'collision'));
});

test('tres impactos terminan la partida y reiniciar restaura la integridad', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start();
  engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  for (let hit = 0; hit < 3; hit += 1) {
    engine.state.invulnerability = 0;
    const obstacle = engine.obstacles[0];
    obstacle.active = true; obstacle.x = 0; obstacle.y = 0; obstacle.z = -0.7;
    engine.update(0.05, {});
  }
  assert.equal(engine.state.mode, 'gameover');
  assert.equal(engine.state.health, 0);
  assert.ok(engine.state.events.some((event) => event.type === 'gameover'));
  engine.start();
  assert.equal(engine.state.mode, 'playing');
  assert.equal(engine.state.health, 3);
  assert.equal(engine.state.distance, 0);
});

test('pausa detiene el avance y permite reanudar', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start();
  engine.update(0.05, {});
  const distance = engine.state.distance;
  assert.equal(engine.pause(), true);
  engine.update(0.05, {});
  assert.equal(engine.state.distance, distance);
  assert.equal(engine.resume(), true);
});

test('el portal aparece, se atraviesa, recompensa y retorna a Drakaria', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start();
  engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  engine.state.distance = BALANCE.firstBreachDistance - 0.1;
  engine.state.energy = 50;
  engine.state.nextSpawnAt = 10000;
  engine.update(0.05, {});
  assert.equal(engine.state.stage, 'Portal de brecha');
  assert.equal(engine.state.portalActive, true);
  assert.ok(engine.state.events.some((event) => event.type === 'breach-approach'));
  for (let i = 0; i < 100 && engine.state.stage !== 'Brecha dimensional'; i += 1) engine.update(0.05, {});
  assert.equal(engine.state.stage, 'Brecha dimensional');
  assert.equal(engine.state.portalActive, false);
  assert.ok(engine.state.energy > 50);
  assert.ok(engine.state.events.some((event) => event.type === 'breach-enter'));
  const endDistance = engine.state.breachEndAt;
  engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  for (let i = 0; i < 120 && engine.state.distance < endDistance; i += 1) engine.update(0.05, {});
  assert.equal(engine.state.stage, 'Drakaria');
  assert.ok(engine.state.distance >= endDistance);
});

test('portal fallido no entrega recompensas y devuelve el tramo a Drakaria', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start(); engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  engine.state.distance = BALANCE.firstBreachDistance - 0.1;
  engine.state.nextSpawnAt = 10000;
  engine.update(0.05, {});
  engine.state.x = 6.2;
  for (let i = 0; i < 100 && engine.state.portalActive; i += 1) engine.update(0.05, {});
  assert.equal(engine.state.stage, 'Drakaria');
  assert.equal(engine.state.portalActive, false);
  assert.equal(engine.state.bonusScore, 0);
  assert.ok(engine.state.events.some((event) => event.type === 'breach-missed'));
});

test('Overdrive mantiene diferencia de velocidad medible frente a crucero', () => {
  const normal = createEngine({ random: () => 0.6 });
  const boost = createEngine({ random: () => 0.6 });
  normal.start(); boost.start();
  for (let i = 0; i < 50; i += 1) { normal.update(0.05, {}); boost.update(0.05, { overdrive: true }); }
  assert.ok(boost.state.speed >= normal.state.speed * 1.8, `${boost.state.speed} vs ${normal.state.speed}`);
  assert.ok(boost.state.energy < normal.state.energy);
});

test('Near Miss recompensa una vez, acumula combo y no duplica puntos ni energía', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start(); engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  engine.state.energy = 30;
  const obstacle = engine.obstacles[0];
  Object.assign(obstacle, { active: true, x: 2.2, y: 0, z: -0.5, nearMissAwarded: false });
  engine.update(0.05, {});
  assert.equal(engine.state.nearMisses, 1);
  assert.equal(engine.state.combo, 1);
  assert.equal(engine.state.multiplier, 1);
  const bonusScore = engine.state.bonusScore, energy = engine.state.energy;
  engine.update(0.05, {});
  assert.equal(engine.state.bonusScore, bonusScore);
  assert.equal(engine.state.nearMisses, 1);
  assert.ok(engine.state.energy <= 100 && engine.state.energy >= energy - 1);
  Object.assign(obstacle, { active: true, x: 2.2, y: 0, z: -0.5, nearMissAwarded: false });
  engine.update(0.05, {});
  assert.equal(engine.state.combo, 2);
  assert.equal(engine.state.multiplier, 1 + BALANCE.comboStep);
});

test('colisión reinicia combo y el detector barrido captura velocidades extremas', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start(); engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  engine.state.combo = 4; engine.state.multiplier = 1.75; engine.state.speed = 2000;
  const obstacle = engine.obstacles[0];
  Object.assign(obstacle, { active: true, x: 0, y: 0, z: -40 });
  engine.update(0.05, {});
  assert.equal(engine.state.health, 2);
  assert.equal(engine.state.combo, 0);
  assert.equal(engine.state.multiplier, 1);
  assert.ok(engine.state.events.some((event) => event.type === 'collision'));
});

test('integración de movimiento es comparable entre 30 y 60 pasos por segundo', () => {
  const at60 = createEngine({ random: () => 0.6 });
  const at30 = createEngine({ random: () => 0.6 });
  at60.start(); at30.start();
  for (let i = 0; i < 120; i += 1) at60.update(1 / 60, {});
  for (let i = 0; i < 60; i += 1) at30.update(1 / 30, {});
  const relativeDifference = Math.abs(at60.state.distance - at30.state.distance) / at60.state.distance;
  assert.ok(relativeDifference < 0.025, `diferencia relativa ${relativeDifference}`);
});

test('progresión sube el nivel y alterna patrones conservando carriles transitables', () => {
  const engine = createEngine({ random: () => 0.6 });
  engine.start();
  engine.obstacles.forEach((obstacle) => { obstacle.active = false; });
  engine.state.distance = BALANCE.patternTierDistance * 4;
  engine.spawnRow();
  const row = engine.state.events.at(-1);
  assert.equal(row.intensityTier, 4);
  assert.ok(row.blocked <= 4);
  assert.ok(row.safeLanes.length >= 2);
  assert.ok(['weave', 'split', 'crosswind'].includes(row.pattern));
});

test('registra récord e historial en una clave propia sin alterar datos Arcade previos', () => {
  const values = new Map([
    ['petpixel_arcade_data', '{"pong":{"highScore":17},"futbol":{"history":[{"id":"keep"}]}}'],
    ['pong_impossible_highscore', '17'],
    ['petpixel_ar_showroom', '{"scale":1.2}']
  ]);
  const sandbox = {
    window: { localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    } },
    Math, Date
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../juegos/space-race/persistence.js'), 'utf8'), sandbox);
  const api = sandbox.window.SpaceRacePersistence;
  assert.equal(api.KEY, 'petpixel_space_race_records');
  const saved = api.record({ score: 240, distance: 74, maxSpeed: 42 });
  assert.equal(saved.saved, true);
  assert.equal(api.read().bestScore, 240);
  assert.equal(JSON.parse(values.get('petpixel_arcade_data')).pong.highScore, 17);
  assert.equal(JSON.parse(values.get('petpixel_arcade_data')).futbol.history[0].id, 'keep');
  assert.equal(values.get('pong_impossible_highscore'), '17');
  assert.equal(values.get('petpixel_ar_showroom'), '{"scale":1.2}');
});

console.log(`\nSpace Race: ${passed}/15 pruebas unitarias superadas.`);
