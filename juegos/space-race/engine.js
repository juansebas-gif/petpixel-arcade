/* Lógica de simulación independiente del DOM y de Three.js. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SpaceRaceEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LANES = [
    { x: -4, y: -1.4 }, { x: 0, y: -1.4 }, { x: 4, y: -1.4 },
    { x: -4, y: 1.4 }, { x: 0, y: 1.4 }, { x: 4, y: 1.4 }
  ];
  const BALANCE = Object.freeze({
    maxDelta: 0.05,
    initialSpeed: 27,
    maxCruiseSpeed: 72,
    speedGainPerDistance: 0.025,
    normalAcceleration: 4.2,
    overdriveAcceleration: 7.2,
    overdriveMultiplier: 2.15,
    overdriveDrainPerSecond: 38,
    energyRecoveryPerSecond: 14,
    brakeMultiplier: 0.56,
    breachSpeedMultiplier: 1.24,
    minObstacleSpacing: 22,
    obstacleSpacingSeconds: 0.9,
    obstacleSpawnZ: -92,
    obstacleRadius: 1.5,
    nearMissMargin: 0.95,
    nearMissEnergy: 14,
    nearMissBaseScore: 120,
    comboStep: 0.25,
    comboMaxMultiplier: 3,
    collisionInvulnerability: 1.1,
    firstBreachDistance: 105,
    breachInterval: 360,
    breachPortalSpawnZ: -68,
    breachOpeningX: 5.4,
    breachOpeningY: 2.35,
    breachDuration: 80,
    breachEnergy: 24,
    breachScore: 250,
    patternTierDistance: 240
  });
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function createEngine(options = {}) {
    const random = options.random || Math.random;
    const poolSize = options.poolSize || 36;
    const state = {
      mode: 'ready', x: 0, y: 0, previousX: 0, previousY: 0,
      speed: BALANCE.initialSpeed, maxSpeed: BALANCE.initialSpeed, distance: 0, score: 0, bonusScore: 0,
      health: 3, energy: 100, overdrive: false, stage: 'Drakaria',
      invulnerability: 0, nextSpawnAt: 0, nextBreachAt: BALANCE.firstBreachDistance,
      breachEndAt: 0, breachBonusUntil: 0, portalActive: false, portalZ: BALANCE.breachPortalSpawnZ,
      intensityTier: 0, rowIndex: 0, combo: 0, multiplier: 1, nearMisses: 0, events: []
    };
    const obstacles = Array.from({ length: poolSize }, (_, id) => ({
      id, active: false, nearMissAwarded: false, x: 0, y: 0, z: -200, radius: BALANCE.obstacleRadius, lane: -1
    }));
    let previousSafeLane = 1;
    let lastSpeed = BALANCE.initialSpeed;

    function freeSlots() { return obstacles.filter((obstacle) => !obstacle.active); }

    function spawnRow() {
      const candidates = LANES.map((_, index) => index);
      const previous = LANES[previousSafeLane];
      const reachable = candidates.filter((index) => {
        const lane = LANES[index];
        return Math.hypot(lane.x - previous.x, lane.y - previous.y) <= 4.1;
      });
      const safeLane = reachable[Math.floor(random() * reachable.length)] ?? previousSafeLane;
      previousSafeLane = safeLane;
      const freeLane = new Set([safeLane]);
      const neighbor = LANES.map((lane, index) => ({ lane, index }))
        .filter(({ lane, index }) => index !== safeLane && Math.hypot(lane.x - LANES[safeLane].x, lane.y - LANES[safeLane].y) <= 4.1);
      if (neighbor.length) freeLane.add(neighbor[Math.floor(random() * neighbor.length)].index);

      const slots = freeSlots();
      const tier = Math.min(4, Math.floor(state.distance / BALANCE.patternTierDistance));
      state.intensityTier = tier;
      const patterns = ['weave', 'split', 'crosswind'];
      const pattern = patterns[state.rowIndex % patterns.length];
      const targetCount = Math.min(4, 2 + Math.floor(tier / 1.5));
      const blockedLanes = candidates.filter((index) => !freeLane.has(index));
      if (pattern === 'crosswind') blockedLanes.sort((a, b) => Math.abs(a - safeLane) - Math.abs(b - safeLane));
      if (pattern === 'split') blockedLanes.sort((a, b) => Math.abs(LANES[a].y - LANES[safeLane].y) - Math.abs(LANES[b].y - LANES[safeLane].y));
      if (pattern === 'weave') blockedLanes.sort((a, b) => (a % 2) - (b % 2));
      let used = 0;
      blockedLanes.slice(0, targetCount).forEach((laneIndex) => {
        const lane = LANES[laneIndex];
        if (used >= slots.length) return;
        const obstacle = slots[used++];
        obstacle.active = true;
        obstacle.nearMissAwarded = false;
        obstacle.x = lane.x + (random() - 0.5) * 0.3;
        obstacle.y = lane.y + (random() - 0.5) * 0.2;
        obstacle.z = BALANCE.obstacleSpawnZ;
        obstacle.lane = laneIndex;
      });
      state.rowIndex += 1;
      state.events.push({ type: 'spawn', safeLanes: [...freeLane], pattern, intensityTier: tier, blocked: used });
    }

    function start() {
      state.mode = 'playing';
      state.x = 0; state.y = 0; state.previousX = 0; state.previousY = 0;
      state.speed = BALANCE.initialSpeed; state.maxSpeed = BALANCE.initialSpeed; state.distance = 0; state.score = 0; state.bonusScore = 0;
      state.health = 3; state.energy = 100; state.overdrive = false;
      state.stage = 'Drakaria'; state.invulnerability = 0;
      state.nextSpawnAt = 0; state.nextBreachAt = BALANCE.firstBreachDistance; state.breachEndAt = 0;
      state.breachBonusUntil = 0; state.portalActive = false; state.portalZ = BALANCE.breachPortalSpawnZ;
      state.intensityTier = 0; state.rowIndex = 0; state.combo = 0; state.multiplier = 1; state.nearMisses = 0; state.events.length = 0;
      obstacles.forEach((obstacle) => { obstacle.active = false; obstacle.nearMissAwarded = false; obstacle.z = -200; });
      previousSafeLane = 1;
      lastSpeed = BALANCE.initialSpeed;
      spawnRow();
      state.nextSpawnAt = state.distance + Math.max(BALANCE.minObstacleSpacing, state.speed * BALANCE.obstacleSpacingSeconds);
    }

    function pause() {
      if (state.mode === 'playing') { state.mode = 'paused'; state.overdrive = false; return true; }
      return false;
    }

    function resume() {
      if (state.mode === 'paused') { state.mode = 'playing'; return true; }
      return false;
    }

    function update(deltaSeconds, input = {}) {
      state.events.length = 0;
      if (state.mode !== 'playing') return state;
      const dt = clamp(Number(deltaSeconds) || 0, 0, BALANCE.maxDelta);
      if (!dt) return state;

      state.previousX = state.x;
      state.previousY = state.y;
      const moveX = clamp((input.right ? 1 : 0) - (input.left ? 1 : 0), -1, 1);
      const moveY = clamp((input.up ? 1 : 0) - (input.down ? 1 : 0), -1, 1);
      const normalization = moveX && moveY ? 0.7071 : 1;
      state.x = clamp(state.x + moveX * normalization * 8 * dt, -6.2, 6.2);
      state.y = clamp(state.y + moveY * normalization * 6 * dt, -2.6, 2.6);

      const cruiseSpeed = Math.min(BALANCE.maxCruiseSpeed, BALANCE.initialSpeed + state.distance * BALANCE.speedGainPerDistance);
      state.overdrive = Boolean(input.overdrive && state.energy > 0.5);
      if (state.overdrive) {
        state.energy = Math.max(0, state.energy - BALANCE.overdriveDrainPerSecond * dt);
      } else {
        state.energy = Math.min(100, state.energy + BALANCE.energyRecoveryPerSecond * dt);
      }
      const overdriveFactor = state.overdrive ? BALANCE.overdriveMultiplier : 1;
      const brakeFactor = input.brake ? BALANCE.brakeMultiplier : 1;
      const breachFactor = state.distance < state.breachBonusUntil ? BALANCE.breachSpeedMultiplier : 1;
      const targetSpeed = cruiseSpeed * overdriveFactor * brakeFactor * breachFactor;
      const response = state.overdrive ? BALANCE.overdriveAcceleration : BALANCE.normalAcceleration;
      state.speed += (targetSpeed - state.speed) * Math.min(1, dt * response);
      state.maxSpeed = Math.max(state.maxSpeed, state.speed);
      state.distance += state.speed * dt;
      state.score = Math.floor(state.distance * 2 + Math.max(0, state.maxSpeed - BALANCE.initialSpeed) * 4) + state.bonusScore;

      if (state.speed > lastSpeed + 1.5) state.events.push({ type: 'speed', speed: state.speed });
      lastSpeed = state.speed;
      if (state.distance >= state.nextSpawnAt) {
        spawnRow();
        state.nextSpawnAt = state.distance + Math.max(BALANCE.minObstacleSpacing, state.speed * BALANCE.obstacleSpacingSeconds);
      }

      if (!state.portalActive && state.stage === 'Drakaria' && state.distance >= state.nextBreachAt) {
        state.portalActive = true;
        state.portalZ = BALANCE.breachPortalSpawnZ;
        state.stage = 'Portal de brecha';
        state.nextBreachAt += BALANCE.breachInterval;
        state.events.push({ type: 'breach-approach', distance: state.distance });
      }

      obstacles.forEach((obstacle) => {
        if (!obstacle.active) return;
        const oldZ = obstacle.z;
        obstacle.z += state.speed * dt;
        const start = { x: obstacle.x - state.previousX, y: obstacle.y - state.previousY, z: oldZ };
        const end = { x: obstacle.x - state.x, y: obstacle.y - state.y, z: obstacle.z };
        const dx = end.x - start.x, dy = end.y - start.y, dz = end.z - start.z;
        const lengthSquared = dx * dx + dy * dy + dz * dz;
        const t = lengthSquared ? clamp(-(start.x * dx + start.y * dy + start.z * dz) / lengthSquared, 0, 1) : 0;
        const closestX = start.x + dx * t, closestY = start.y + dy * t, closestZ = start.z + dz * t;
        const clearance = Math.hypot(closestX, closestY, closestZ);
        if (clearance < obstacle.radius) {
          obstacle.active = false;
          obstacle.nearMissAwarded = true;
          state.combo = 0;
          state.multiplier = 1;
          if (state.invulnerability <= 0) {
            state.health = Math.max(0, state.health - 1);
            state.invulnerability = BALANCE.collisionInvulnerability;
            state.events.push({ type: 'collision', health: state.health, comboReset: true });
            if (!state.health) {
              state.mode = 'gameover';
              state.overdrive = false;
              state.events.push({ type: 'gameover' });
            }
          } else state.events.push({ type: 'collision-blocked', health: state.health, comboReset: true });
        } else if (oldZ < 0 && obstacle.z >= 0 && clearance <= obstacle.radius + BALANCE.nearMissMargin && !obstacle.nearMissAwarded) {
          obstacle.nearMissAwarded = true;
          obstacle.active = false;
          state.combo += 1;
          state.multiplier = Math.min(BALANCE.comboMaxMultiplier, 1 + Math.max(0, state.combo - 1) * BALANCE.comboStep);
          const bonus = Math.round(BALANCE.nearMissBaseScore * state.multiplier);
          state.bonusScore += bonus;
          state.score += bonus;
          state.energy = Math.min(100, state.energy + BALANCE.nearMissEnergy);
          state.nearMisses += 1;
          state.events.push({ type: 'near-miss', combo: state.combo, multiplier: state.multiplier, score: bonus, energy: BALANCE.nearMissEnergy });
        }
        if (obstacle.z > 14) obstacle.active = false;
      });
      state.invulnerability = Math.max(0, state.invulnerability - dt);

      if (state.portalActive) {
        const oldPortalZ = state.portalZ;
        state.portalZ += state.speed * dt;
        if (oldPortalZ < 0 && state.portalZ >= 0) {
          const crossing = clamp(-oldPortalZ / Math.max(0.001, state.portalZ - oldPortalZ), 0, 1);
          const crossingX = state.previousX + (state.x - state.previousX) * crossing;
          const crossingY = state.previousY + (state.y - state.previousY) * crossing;
          const aligned = (crossingX / BALANCE.breachOpeningX) ** 2 + (crossingY / BALANCE.breachOpeningY) ** 2 <= 1;
          state.portalActive = false;
          if (aligned) {
            state.stage = 'Brecha dimensional';
            state.breachEndAt = state.distance + BALANCE.breachDuration;
            state.breachBonusUntil = state.breachEndAt;
            state.energy = Math.min(100, state.energy + BALANCE.breachEnergy);
            state.bonusScore += BALANCE.breachScore;
            state.events.push({ type: 'breach-enter', reward: BALANCE.breachEnergy, score: BALANCE.breachScore });
          } else {
            state.stage = 'Drakaria';
            state.events.push({ type: 'breach-missed' });
          }
        }
      } else if (state.stage === 'Brecha dimensional' && state.distance >= state.breachEndAt) {
        state.stage = 'Drakaria';
        state.events.push({ type: 'breach-end' });
      }
      return state;
    }

    return { state, obstacles, start, pause, resume, update, spawnRow, lanes: LANES };
  }

  return { createEngine, LANES, BALANCE };
});
