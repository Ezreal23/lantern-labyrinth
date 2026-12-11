// seeded-rng.js — every labyrinth is a pure function of (seed, level),
// so a run is shareable as one number and a screenshot is reproducible.
'use strict';

function makeRng(seed) {
  let state = (seed >>> 0) || 2654435769;
  function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    int(n) { return Math.floor(next() * n); },
    chance(p) { return next() < p; },
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
  };
}

function seedFromQuery() {
  const raw = new URLSearchParams(location.search).get('seed');
  const n = raw === null ? NaN : Number(raw);
  return Number.isInteger(n) && n > 0 ? n : 20261213;
}
