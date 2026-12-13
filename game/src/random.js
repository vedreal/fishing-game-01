// random.js — one seeded stream for every cast, bite and raindrop.
// Shot mode reseeds it, so a screenshot is the same lake every run.
export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    // A bell-ish curve in [0,1] for fish weights: most fish are ordinary.
    bell: () => (next() + next() + next()) / 3,
    reseed: (s) => { state = (s >>> 0) || 0x9e3779b9; },
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { const u = clamp(t, 0, 1); return a + (b - a) * u * u * (3 - 2 * u); };
export function mixColor(c1, c2, t) {
  const p = (c, i) => parseInt(c.slice(i, i + 2), 16);
  const r = Math.round(lerp(p(c1, 1), p(c2, 1), t));
  const g = Math.round(lerp(p(c1, 3), p(c2, 3), t));
  const b = Math.round(lerp(p(c1, 5), p(c2, 5), t));
  return `rgb(${r},${g},${b})`;
}
export function formatClock(minutes) {
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function dayPhaseLabel(minutes) {
  if (minutes < 390) return 'First light';
  if (minutes < 600) return 'Morning';
  if (minutes < 840) return 'Midday';
  if (minutes < 1050) return 'Afternoon';
  if (minutes < 1170) return 'Golden hour';
  return 'Lantern dusk';
}
