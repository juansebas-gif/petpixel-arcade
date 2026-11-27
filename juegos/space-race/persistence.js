/* Almacenamiento aislado: no reescribe petpixel_arcade_data ni las claves Pong/AR. */
(function (root) {
  'use strict';
  const KEY = 'petpixel_space_race_records';
  const MAX_HISTORY = 30;

  function emptyData() { return { version: 1, bestScore: 0, maxSpeed: 0, maxDistance: 0, history: [] }; }

  function read() {
    try {
      const parsed = JSON.parse(root.localStorage.getItem(KEY) || 'null');
      if (!parsed || typeof parsed !== 'object') return emptyData();
      return {
        version: 1,
        bestScore: Math.max(0, Number(parsed.bestScore) || 0),
        maxSpeed: Math.max(0, Number(parsed.maxSpeed) || 0),
        maxDistance: Math.max(0, Number(parsed.maxDistance) || 0),
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_HISTORY) : []
      };
    } catch (error) { return emptyData(); }
  }

  function record(run) {
    const previous = read();
    const result = {
      id: `space-race-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: new Date().toISOString(),
      score: Math.max(0, Math.floor(Number(run.score) || 0)),
      maxSpeed: Math.max(0, Number(run.maxSpeed) || 0),
      distance: Math.max(0, Number(run.distance) || 0)
    };
    previous.bestScore = Math.max(previous.bestScore, result.score);
    previous.maxSpeed = Math.max(previous.maxSpeed, result.maxSpeed);
    previous.maxDistance = Math.max(previous.maxDistance, result.distance);
    previous.history.unshift(result);
    previous.history = previous.history.slice(0, MAX_HISTORY);
    try { root.localStorage.setItem(KEY, JSON.stringify(previous)); return { data: previous, saved: true }; }
    catch (error) { return { data: previous, saved: false }; }
  }

  root.SpaceRacePersistence = { KEY, read, record };
})(typeof window !== 'undefined' ? window : globalThis);
