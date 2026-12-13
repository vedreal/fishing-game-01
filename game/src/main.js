// main.js — Lanternwater's heartbeat: cast, wait, read the bite,
// fight the fish, count the catch, spend the coins, sleep, repeat.
// One seeded stream drives the lake; shot mode freezes the clock.
import { VIEW, DAY, SPECIES, SPOTS, GEAR, WEATHERS, QUEST_POOL, RARITY } from './config.js';
import { makeRng, clamp, lerp, formatClock } from './random.js';
import { fightPull, pickSpecies, rollWeight, fishValue, drawFish } from './fish.js';
import { drawScene, rodTip } from './render.js';
import { drawUI } from './ui.js';
import { LakeAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 20261213);
const rng = makeRng(seed);
const audio = new LakeAudio();

const S = {
  t: 0, day: 1, minutes: DAY.start + 95, weather: WEATHERS[1],
  spotIndex: 0, spot: SPOTS[0], phase: 'idle', panel: 'none', paused: false,
  coins: 60, caughtToday: 0, dayWorth: 0, ledger: [], journal: {},
  gear: { rod: 0, line: 0, bait: 0, lantern: 0 },
  aim: { x: 640, y: VIEW.waterY }, power: 0, powerDir: 1, charging: false,
  castT: 0, castFrom: null, castTo: null, perfectCast: false,
  bobber: { visible: false, x: 640, y: VIEW.waterY },
  lineTarget: null, rodBend: 0.04, tension: 0, reeling: false, lean: 0,
  waited: 0, biteAt: 6, nibbles: [], nibbleFlash: 0,
  biteWindow: 0.9, biteLeft: 0, pendingSpecies: null, pendingKg: 0,
  fight: null, hookFish: null, lastCatch: null, approach: null,
  ambient: [], particles: [], ripples: [], quests: [], buttons: [],
  toast: null, metrics: freshMetrics(), weatherTimer: 240, birdTimer: 6,
  keys: {}, shot: null, message: '',
};
function freshMetrics() {
  return { caught: 0, rare: 0, heavy: 0, spots: new Set(), worth: 0, dusk: 0, perfect: 0, species: new Set() };
}

function announce(text) { statusEl.textContent = text; }
function toast(text, seconds = 2.6) { S.toast = { text, until: S.t + seconds }; announce(text); }

// ---------- save / load (never in shot mode) ----------
function save() {
  if (shotName) return;
  try {
    localStorage.setItem('lanternwater-save', JSON.stringify({
      day: S.day, coins: S.coins, gear: S.gear, journal: S.journal,
    }));
  } catch { /* private mode: the lake forgets, kindly */ }
}
function load() {
  if (shotName) return;
  try {
    const raw = localStorage.getItem('lanternwater-save');
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.day) S.day = data.day;
    if (typeof data.coins === 'number') S.coins = data.coins;
    if (data.gear) S.gear = { ...S.gear, ...data.gear };
    if (data.journal) S.journal = data.journal;
  } catch { /* a torn save starts a fresh morning */ }
}

// ---------- the living lake ----------
function spawnAmbient() {
  S.ambient = [];
  for (let i = 0; i < 9; i++) {
    const species = SPECIES[rng.int(0, 6)];
    S.ambient.push({
      species, kg: rollWeight(rng, species),
      x: rng.range(380, 1220), y: rng.range(486, 592),
      dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(9, 26),
      phase: rng.range(0, 6.28), deep: rng.chance(0.35),
    });
  }
}
function rollQuests() {
  const pool = [...QUEST_POOL];
  S.quests = [];
  for (let i = 0; i < 3; i++) {
    const q = pool.splice(rng.int(0, pool.length - 1), 1)[0];
    S.quests.push({ ...q, progress: 0, done: false });
  }
}
function questProgress(metric) {
  const m = S.metrics;
  if (metric === 'spots') return m.spots.size;
  if (metric === 'species') return m.species.size;
  return m[metric] || 0;
}
function checkQuests() {
  for (const q of S.quests) {
    q.progress = questProgress(q.metric);
    if (!q.done && q.progress >= q.goal) {
      q.done = true;
      S.coins += q.reward;
      audio.questDone();
      toast(`Quest done: ${q.text}  (+${q.reward} coins)`, 3.4);
    }
  }
}
function rollWeather() {
  const hour = S.minutes / 60;
  const weights = hour < 9 ? [2, 3, 2, 4] : hour > 16 ? [4, 3, 2, 1] : [5, 3, 2, 1];
  let total = weights.reduce((a, b) => a + b, 0), roll = rng.next() * total;
  for (let i = 0; i < WEATHERS.length; i++) { roll -= weights[i]; if (roll <= 0) return WEATHERS[i]; }
  return WEATHERS[0];
}

// ---------- casting ----------
function startCharge() {
  if (S.phase !== 'idle' || S.panel !== 'none') return;
  S.phase = 'charging'; S.power = 0; S.powerDir = 1; S.charging = true;
  audio.wake(); audio.startAmbient();
}
function releaseCast() {
  if (S.phase !== 'charging') return;
  S.charging = false;
  const rod = GEAR.rod[S.gear.rod];
  const [lo, hi] = S.spot.cast;
  const aimX = clamp(S.aim.x, lo, hi);
  const powerX = lerp(lo, hi, clamp(S.power * rod.cast, 0, 1.12));
  const targetX = clamp(lerp(powerX, aimX, 0.38), lo - 30, hi + 40);
  S.perfectCast = S.power >= 0.68 && S.power <= 0.84;
  S.castFrom = rodTip(S);
  S.castTo = { x: targetX, y: VIEW.waterY };
  S.castT = 0; S.phase = 'casting';
  S.bobber.visible = false; S.hookFish = null; S.lastCatch = null;
  audio.cast();
  announce(`Cast toward ${S.spot.name}${S.perfectCast ? ', a perfect cast' : ''}.`);
}
function landLure() {
  S.phase = 'waiting';
  S.bobber = { visible: true, x: S.castTo.x, y: VIEW.waterY };
  S.lineTarget = { x: S.castTo.x, y: VIEW.waterY - 4 };
  S.waited = 0;
  const bait = GEAR.bait[S.gear.bait];
  const duskBoost = S.minutes > 1020 ? 1 + GEAR.lantern[S.gear.lantern].dusk * 0.45 : 1;
  const rate = S.weather.bite * bait.bite * duskBoost * (S.perfectCast ? 1.45 : 1);
  S.biteAt = clamp(rng.range(3.2, 9.5) / rate, 1.4, 16);
  S.nibbles = [0.35, 0.62, 0.85].map((f) => S.biteAt * f * rng.range(0.85, 1.1));
  const hour = S.minutes / 60;
  S.pendingSpecies = pickSpecies(rng, S.spot, hour, bait.rare + (S.perfectCast ? 0.05 : 0), GEAR.lantern[S.gear.lantern].dusk);
  S.pendingKg = rollWeight(rng, S.pendingSpecies);
  S.approach = {
    species: S.pendingSpecies, kg: S.pendingKg,
    x: clamp(S.castTo.x + rng.range(180, 320) * (rng.chance(0.5) ? 1 : -1), 380, 1240),
    y: VIEW.waterY + 60 + S.spot.depth * 150,
  };
  splash(S.castTo.x, VIEW.waterY, S.perfectCast ? 10 : 16);
  audio.plop();
  if (S.perfectCast) toast('Perfect cast — the water barely rings.', 2);
}
function reelInEarly() {
  if (S.phase !== 'waiting' && S.phase !== 'bite') return;
  S.phase = 'idle'; S.bobber.visible = false; S.lineTarget = null; S.approach = null;
  toast('Reeled in. The fish keep their counsel.', 1.8);
}

// ---------- bite and fight ----------
function startBite() {
  S.phase = 'bite';
  const rare = S.pendingSpecies.rarity;
  S.biteWindow = clamp(1.05 - rare * 0.11, 0.55, 1.05);
  S.biteLeft = S.biteWindow;
  splash(S.bobber.x, VIEW.waterY, 14);
  audio.bite();
  announce('A bite! Set the hook now.');
}
function setHook() {
  if (S.phase !== 'bite') return;
  const perfect = S.biteLeft / S.biteWindow > 0.52;
  const species = S.pendingSpecies, kg = S.pendingKg;
  const kgNorm = clamp((kg - species.kg[0]) / (species.kg[1] - species.kg[0]), 0, 1);
  S.fight = {
    species, kg, kgNorm, perfect,
    stamina: clamp(0.45 + kgNorm * 0.55 + species.strength * 0.18, 0.4, 1.15),
    distance: clamp((S.bobber.x - 348) / 27, 4, 32),
    surge: false, phase: rng.range(0, 6.28), slack: 0, leap: 0,
  };
  S.phase = 'fight'; S.tension = 0.42; S.bobber.visible = false;
  S.hookFish = {
    species, kg, x: S.bobber.x, y: VIEW.waterY + 60 + S.spot.depth * 140,
    facing: 1, angle: 0.2, bend: 0.3, surge: false, visible: true,
  };
  if (perfect) { S.metrics.perfect++; toast('Perfect hook!', 1.8); }
  else toast(`Hooked: ${species.name}!`, 2);
  splash(S.bobber.x, VIEW.waterY, 18);
  audio.splash();
  checkQuests();
}
function missBite() {
  S.phase = 'idle'; S.bobber.visible = false; S.lineTarget = null; S.approach = null;
  toast('Too slow — it spat the hook and told the others.', 2.6);
  audio.denied();
}
function updateFight(dt) {
  const f = S.fight;
  const { pull, surge } = fightPull(f.species, f, S.t);
  const wasSurge = f.surge;
  f.surge = surge;
  if (surge && !wasSurge) { audio.surge(); if (f.species.fight === 'jumper') f.leap = 1; }
  const cap = GEAR.line[S.gear.line].snap * GEAR.rod[S.gear.rod].tension;
  if (S.reeling) {
    const reelRate = 2.25 * (1 - clamp(S.tension, 0, 1) * 0.45) * (1.25 - f.stamina * 0.45);
    f.distance -= reelRate * dt;
    S.tension += (pull * 0.88 - 0.3 + (surge ? 0.5 : 0)) * dt / cap;
    f.stamina -= dt * (0.03 + pull * 0.038);
    if (rng.chance(dt * 9)) audio.reelClick();
  } else {
    f.distance += pull * 1.5 * dt * (0.4 + f.stamina * 0.6);
    S.tension -= dt * 0.55;
    f.stamina += dt * 0.012;
  }
  // Leaning against the run steadies the line.
  S.tension -= Math.abs(S.lean) * dt * 0.05;
  S.tension = clamp(S.tension, 0, 1.2);
  f.stamina = clamp(f.stamina, 0, 1.15);
  f.distance = clamp(f.distance, 0, 38);
  if (S.reeling) S.tension = Math.max(S.tension, 0.14);
  if (!S.reeling && S.tension < 0.07 && f.stamina > 0.25) {
    f.slack += dt;
    if (f.slack > 2.6) return loseFish('Slack line — it shook free and vanished.');
  } else f.slack = Math.max(0, f.slack - dt * 2);
  if (S.tension >= 1) return loseFish('The line snapped! A heavier line would have held.');
  if (f.distance >= 37.5) return loseFish('It ran to the deep and took the lure with it.');
  if (f.distance <= 1.15) return landFish();
  // Fish position: out on the line, deep by spot, leaping on surges.
  const fx = 348 + f.distance * 27 + S.lean * 26;
  const baseY = VIEW.waterY + 46 + S.spot.depth * 150 * (0.55 + f.stamina * 0.45);
  f.leap = Math.max(0, f.leap - dt * 1.5);
  const leapY = Math.sin(clamp(f.leap, 0, 1) * Math.PI) * 150;
  S.hookFish.x = clamp(fx, 372, 1246);
  S.hookFish.y = baseY - leapY + Math.sin(S.t * 3.1) * 7;
  S.hookFish.facing = S.reeling ? -1 : 1;
  S.hookFish.angle = lerp(S.hookFish.angle, f.leap > 0.1 ? -0.7 : (S.reeling ? 0.35 : -0.15), dt * 6);
  S.hookFish.bend = clamp(pull * 0.42, 0.1, 0.85) * (S.reeling ? 1 : -0.6);
  S.hookFish.surge = surge;
  S.lineTarget = { x: S.hookFish.x - 30 * S.hookFish.facing, y: S.hookFish.y - 8 };
  S.rodBend = clamp(0.18 + S.tension * 0.85, 0, 1.05);
  if (S.hookFish.y < VIEW.waterY + 26 && rng.chance(dt * 7)) splash(S.hookFish.x, VIEW.waterY, 8);
}
function loseFish(reason) {
  S.phase = 'idle'; S.fight = null; S.hookFish = null; S.lineTarget = null;
  S.tension = 0; S.rodBend = 0.04; S.approach = null;
  toast(reason, 3.2);
  audio.snap();
}
function landFish() {
  const f = S.fight;
  const value = fishValue(f.species, f.kg, f.perfect);
  S.coins += value; S.caughtToday++; S.dayWorth += value;
  S.ledger.push({ species: f.species, kg: f.kg, value, time: formatClock(S.minutes) });
  const known = S.journal[f.species.id] || { best: 0, count: 0 };
  known.count++; known.best = Math.max(known.best, f.kg);
  S.journal[f.species.id] = known;
  const m = S.metrics;
  m.caught++; m.worth = S.dayWorth; m.spots.add(S.spot.id); m.species.add(f.species.id);
  if (f.species.rarity >= 2) m.rare++;
  if (f.kg > 2) m.heavy++;
  if (S.minutes >= 1080) m.dusk++;
  S.lastCatch = { species: f.species, kg: f.kg, value, perfect: f.perfect };
  S.phase = 'caught'; S.fight = null; S.tension = 0.08; S.rodBend = 0.14;
  S.hookFish = {
    species: f.species, kg: f.kg, x: 452, y: 402, facing: -1,
    angle: -0.5, bend: 0.34, surge: false, visible: true,
  };
  S.lineTarget = { x: 420, y: 374 };
  splash(452, VIEW.waterY, 20);
  sparkle(452, 392, f.species.rarity >= 2 ? 26 : 14);
  audio.catchFanfare(f.species.rarity);
  toast(`${f.species.name} counted: ${f.kg.toFixed(2)} kg, +${value} coins`, 3.4);
  checkQuests(); save();
}

// ---------- particles ----------
function splash(x, y, n) {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x: x + rng.range(-8, 8), y: y - 2,
      vx: rng.range(-95, 95), vy: rng.range(-210, -60),
      life: rng.range(0.35, 0.8), max: 0.8,
      size: rng.range(1.8, 4.4), color: '#eaf6fb', grav: 520, shrink: true,
    });
  }
  S.ripples.push({ x, y: y + 6, r: 12, alpha: 0.8, grow: 90 });
  S.ripples.push({ x, y: y + 6, r: 4, alpha: 0.6, grow: 55 });
}
function sparkle(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, Math.PI * 2), sp = rng.range(24, 110);
    S.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34,
      life: rng.range(0.5, 1.15), max: 1.15,
      size: rng.range(2, 4.2), color: rng.chance(0.7) ? '#ffd97a' : '#fff3c8', grav: 60, shrink: true,
    });
  }
}

// ---------- day flow ----------
function nextDay() {
  S.day++; S.minutes = DAY.start + 30;
  S.caughtToday = 0; S.dayWorth = 0; S.ledger = [];
  S.metrics = freshMetrics();
  S.weather = rollWeather();
  S.phase = 'idle'; S.panel = 'none'; S.lastCatch = null; S.hookFish = null; S.lineTarget = null;
  rollQuests(); save();
  toast(`Day ${S.day}. ${S.weather.name}: ${S.weather.note}`, 4);
}
function buyGear(cat) {
  const level = S.gear[cat];
  const next = GEAR[cat][level + 1];
  if (!next) return;
  if (S.coins < next.price) { audio.denied(); toast(`Not enough coins for ${next.name}.`, 2.2); return; }
  S.coins -= next.price; S.gear[cat] = level + 1;
  audio.buy(); save();
  toast(`${next.name} is yours. ${next.note}`, 3);
}
function setSpot(index) {
  if (S.phase === 'fight' || S.phase === 'waiting' || S.phase === 'bite') {
    toast('Finish this cast before moving spots.', 2); return;
  }
  S.spotIndex = index; S.spot = SPOTS[index];
  S.aim.x = (S.spot.cast[0] + S.spot.cast[1]) / 2;
  toast(`${S.spot.name} — ${S.spot.note}`, 3);
}

// ---------- update ----------
function update(dt) {
  S.t += dt;
  if (S.panel === 'none' && !S.paused) {
    S.minutes += DAY.minutesPerSecond * dt;
    if (S.minutes >= DAY.end) {
      S.minutes = DAY.end;
      if (S.phase === 'idle' || S.phase === 'caught') { S.panel = 'summary'; save(); }
    }
    S.weatherTimer -= dt;
    if (S.weatherTimer <= 0) {
      S.weatherTimer = rng.range(200, 340);
      const next = rollWeather();
      if (next.id !== S.weather.id) { S.weather = next; toast(`Weather turns: ${next.name}. ${next.note}`, 3.4); }
    }
    S.birdTimer -= dt;
    if (S.birdTimer <= 0) { S.birdTimer = rng.range(7, 18); if (audio.ctx) audio.bird(); }
  }
  // Ambient fish cruise the underwater half.
  for (const f of S.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1260) f.dir = -1;
    if (f.x < 360) f.dir = 1;
  }
  // Particles and ripples.
  for (const p of S.particles) {
    p.life -= dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
    p.vy = (p.vy || 0) + (p.grav || 0) * dt;
  }
  S.particles = S.particles.filter((p) => p.life > 0);
  for (const r of S.ripples) { r.r += (r.grow || 60) * dt; r.alpha -= dt * 0.55; }
  S.ripples = S.ripples.filter((r) => r.alpha > 0.02);
  if (S.weather.id === 'rain' && rng.chance(dt * 22)) {
    S.ripples.push({ x: rng.range(360, 1260), y: VIEW.waterY + rng.range(6, 90), r: 3, alpha: 0.5, grow: 42 });
  }
  S.nibbleFlash = Math.max(0, S.nibbleFlash - dt);
  S.lean = clamp(((S.keys.a ? -1 : 0) + (S.keys.d ? 1 : 0)) + clamp((S.aim.x - 700) / 700, -0.6, 0.6), -1, 1);

  if (S.phase === 'charging') {
    S.power += S.powerDir * dt / 1.05;
    if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
    if (S.power <= 0.04 && S.powerDir < 0) { S.power = 0.04; S.powerDir = 1; }
    S.rodBend = 0.1 + S.power * 0.3;
  } else if (S.phase === 'casting') {
    S.castT += dt / 0.85;
    const t = clamp(S.castT, 0, 1);
    const x = lerp(S.castFrom.x, S.castTo.x, t);
    const y = lerp(S.castFrom.y, S.castTo.y, t) - Math.sin(t * Math.PI) * 190;
    S.lineTarget = { x, y };
    S.bobber = { visible: true, x, y };
    S.rodBend = lerp(0.5, 0.06, t);
    if (S.castT >= 1) landLure();
  } else if (S.phase === 'waiting') {
    S.waited += dt;
    S.rodBend = 0.05 + Math.sin(S.t * 1.7) * 0.015;
    if (S.approach) {
      const a = S.approach;
      const tx = S.bobber.x, ty = VIEW.waterY + 54 + S.spot.depth * 130;
      a.x = lerp(a.x, tx, dt * 0.55); a.y = lerp(a.y, ty, dt * 0.55);
    }
    while (S.nibbles.length && S.waited >= S.nibbles[0]) {
      S.nibbles.shift();
      S.nibbleFlash = 0.7;
      S.ripples.push({ x: S.bobber.x, y: VIEW.waterY + 6, r: 8, alpha: 0.75, grow: 64 });
      audio.nibble();
    }
    if (S.waited >= S.biteAt) startBite();
  } else if (S.phase === 'bite') {
    S.biteLeft -= dt;
    S.rodBend = 0.34 + Math.sin(S.t * 16) * 0.05;
    if (S.biteLeft <= 0) missBite();
  } else if (S.phase === 'fight') {
    updateFight(dt);
  } else {
    S.rodBend = lerp(S.rodBend, S.phase === 'caught' ? 0.14 : 0.04, dt * 4);
  }
}

// The approaching shadow is drawn with the hook fish slot while waiting.
function drawApproach() {
  if (S.phase !== 'waiting' || !S.approach) return;
  const a = S.approach;
  drawFish(ctx, a.species, a.x, a.y, a.kg, {
    facing: a.x > S.bobber.x ? -1 : 1, tailPhase: S.t * 8, alpha: 0.88,
  });
}

// ---------- input ----------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.w,
    y: (event.clientY - rect.top) / rect.height * VIEW.h,
  };
}
function pressAction() {
  audio.wake(); audio.startAmbient();
  if (S.panel !== 'none') return;
  if (S.phase === 'idle') startCharge();
  else if (S.phase === 'bite') setHook();
  else if (S.phase === 'fight') S.reeling = true;
  else if (S.phase === 'caught') { S.phase = 'idle'; S.hookFish = null; S.lineTarget = null; }
}
function releaseAction() {
  if (S.phase === 'charging') releaseCast();
  S.reeling = false;
}
canvas.addEventListener('pointermove', (event) => { S.aim = canvasPoint(event); });
canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  S.aim = p;
  const hit = S.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) {
    audio.wake();
    if (hit.action === 'panel') S.panel = hit.data;
    else if (hit.action === 'buy') buyGear(hit.data);
    else if (hit.action === 'nextDay') nextDay();
    return;
  }
  pressAction();
});
window.addEventListener('pointerup', releaseAction);
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.repeat && key !== ' ') return;
  S.keys[key] = true;
  if (key === ' ') { event.preventDefault(); pressAction(); }
  else if (key === '1' || key === '2' || key === '3') setSpot(Number(key) - 1);
  else if (key === 'b') S.panel = S.panel === 'shop' ? 'none' : 'shop';
  else if (key === 'l') S.panel = S.panel === 'log' ? 'none' : 'log';
  else if (key === 'h') S.panel = S.panel === 'help' ? 'none' : 'help';
  else if (key === 'escape') S.panel = 'none';
  else if (key === 'p') S.paused = !S.paused;
  else if (key === 'm') toast(audio.toggleMute() ? 'Sound off.' : 'Sound on.', 1.4);
  else if (key === 'r') reelInEarly();
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  S.keys[key] = false;
  if (key === ' ') releaseAction();
});

// ---------- boot and loop ----------
load();
spawnAmbient();
rollQuests();
S.weather = rollWeather();
if (shotName) {
  rng.reseed(seed);
  spawnAmbient();
  applyShot(S, shotName);
  drawScene(ctx, S);
  drawApproach();
  drawUI(ctx, S);
  announce(`Lanternwater screenshot scene: ${shotName}.`);
} else {
  toast(`Day ${S.day} on Lanternwater. ${S.weather.name}: ${S.weather.note}`, 4);
  let last = performance.now();
  const frame = (now) => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (!S.paused) update(dt);
    drawScene(ctx, S);
    drawApproach();
    drawUI(ctx, S);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// A small handle for headless play-tests: drive the real rules, read state.
window.__lanternwater = {
  state: S, startCharge, releaseCast, setHook, buyGear, setSpot, nextDay,
  step: (seconds) => { const n = Math.ceil(seconds / 0.016); for (let i = 0; i < n; i++) update(0.016); },
  setReeling: (v) => { S.reeling = v; },
};
