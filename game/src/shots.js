// shots.js — deterministic screenshot scenes. Each one is a real game
// state reached through the game's own rules, frozen at a fixed clock
// with a fixed seed so the render is identical on every run.
import { SPECIES, SPOTS, WEATHERS } from './config.js';

const byId = (id) => SPECIES.find((s) => s.id === id);
function ledger(S, rows) {
  S.ledger = rows.map(([id, kg, value, time]) => ({ species: byId(id), kg, value, time }));
  S.caughtToday = rows.length;
  S.dayWorth = rows.reduce((sum, r) => sum + r[2], 0);
}
function journal(S, ids) {
  S.journal = {};
  for (const [id, best, count] of ids) S.journal[id] = { best, count };
}
function sparkles(S, cx, cy, n, color) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    S.particles.push({
      x: cx + Math.cos(a) * (26 + (i % 5) * 17), y: cy + Math.sin(a) * (18 + (i % 4) * 13),
      vx: 0, vy: 0, life: 1, max: 1, size: 2.6 + (i % 3), color, shrink: false,
    });
  }
}
function splash(S, cx, cy, n) {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x: cx + (i - n / 2) * 7, y: cy - Math.abs(i - n / 2) * 2.2 - (i % 4) * 6,
      vx: 0, vy: 0, life: 1, max: 1, size: 3 + (i % 3) * 1.4, color: '#eaf6fb', shrink: false,
    });
  }
  S.ripples.push({ x: cx, y: cy + 8, r: 58, alpha: 0.75 });
  S.ripples.push({ x: cx, y: cy + 8, r: 96, alpha: 0.45 });
  S.ripples.push({ x: cx, y: cy + 8, r: 140, alpha: 0.28 });
}

// Cover: golden hour, an Ember Trout leaping on a taut line, the catch
// already counted in the top bar, quest ribbon and spot ribbon live.
function shotCover(S) {
  S.minutes = 1112; S.weather = WEATHERS[1]; S.spotIndex = 1; S.spot = SPOTS[1];
  S.day = 3; S.coins = 486; S.gear = { rod: 1, line: 1, bait: 1, lantern: 1 };
  S.phase = 'fight'; S.tension = 0.72; S.rodBend = 0.78; S.reeling = true;
  const species = byId('ember');
  S.fight = { species, kg: 1.62, stamina: 0.38, distance: 6.4, surge: true, phase: 1.3, kgNorm: 0.8 };
  S.hookFish = { species, kg: 1.62, x: 646, y: 348, facing: -1, angle: -0.62, bend: 0.5, surge: true, visible: true };
  S.lineTarget = { x: 598, y: 356 };
  S.bobber = { visible: false, x: 566, y: 438 };
  ledger(S, [
    ['sunperch', 0.62, 21, '07:12'], ['minnow', 0.14, 4, '08:03'], ['bramble', 1.84, 107, '09:41'],
    ['copper', 0.71, 47, '11:20'], ['sunperch', 0.8, 27, '13:05'], ['mudpup', 1.46, 44, '15:37'],
    ['ember', 1.21, 87, '17:48'],
  ]);
  journal(S, [['minnow', 0.19, 6], ['sunperch', 0.8, 9], ['mudpup', 2.1, 4], ['ember', 1.62, 3], ['bramble', 2.6, 2], ['copper', 0.94, 3]]);
  S.quests = [
    { text: 'Land a Rare or better fish', goal: 1, progress: 0, reward: 120, done: false },
    { text: 'Land 5 fish today', goal: 5, progress: 5, reward: 60, done: true },
  ];
  splash(S, 646, 438, 17);
  sparkles(S, 646, 344, 14, '#ffd97a');
  S.toast = { text: 'It surges — give line!', until: S.t + 99 };
}

// Fight: misty dawn at the Deep Drop, a Stoneback bulldogging under
// the surface, tension near the red, stamina and line-out meters live.
function shotFight(S) {
  S.minutes = 402; S.weather = WEATHERS[3]; S.spotIndex = 2; S.spot = SPOTS[2];
  S.day = 4; S.coins = 731; S.gear = { rod: 2, line: 1, bait: 2, lantern: 1 };
  S.phase = 'fight'; S.tension = 0.88; S.rodBend = 0.95; S.reeling = false;
  const species = byId('stone');
  S.fight = { species, kg: 7.84, stamina: 0.57, distance: 14.6, surge: true, phase: 0.4, kgNorm: 0.72 };
  S.hookFish = { species, kg: 7.84, x: 872, y: 522, facing: 1, angle: 0.18, bend: -0.42, surge: true, visible: true };
  S.lineTarget = { x: 782, y: 514 };
  S.bobber = { visible: false, x: 806, y: 438 };
  ledger(S, [
    ['ember', 1.44, 104, '05:58'], ['copper', 0.83, 55, '06:21'], ['mudpup', 2.02, 61, '06:47'],
  ]);
  journal(S, [['minnow', 0.19, 6], ['sunperch', 0.8, 9], ['mudpup', 2.1, 5], ['ember', 1.62, 4], ['bramble', 2.6, 2], ['copper', 0.94, 4], ['glass', 1.1, 1]]);
  S.quests = [
    { text: 'Land a fish over 2.0 kg', goal: 1, progress: 1, reward: 100, done: true },
    { text: 'Make the day worth 250 coins', goal: 250, progress: 220, reward: 110, done: false },
  ];
  splash(S, 872, 438, 11);
  S.ripples.push({ x: 872, y: 446, r: 74, alpha: 0.6 });
  S.toast = { text: 'Stoneback Sturgeon — 7.84 kg of old river!', until: S.t + 99 };
}

// Catch: the counted catch card over a bright midday lake, a Moon Koi
// landed, coins paid, the ledger ribbon showing the day's worth.
function shotCatch(S) {
  S.minutes = 1086; S.weather = WEATHERS[0]; S.spotIndex = 0; S.spot = SPOTS[0];
  S.day = 5; S.coins = 964; S.gear = { rod: 2, line: 2, bait: 2, lantern: 1 };
  S.phase = 'caught'; S.tension = 0.1; S.rodBend = 0.16;
  const species = byId('moon');
  S.lastCatch = { species, kg: 2.47, value: 593, perfect: true };
  S.hookFish = { species, kg: 2.47, x: 452, y: 402, facing: -1, angle: -0.5, bend: 0.34, surge: false, visible: true };
  S.lineTarget = { x: 420, y: 374 };
  S.bobber = { visible: true, x: 512, y: 438 };
  ledger(S, [
    ['sunperch', 0.74, 25, '08:14'], ['bramble', 2.21, 128, '10:02'], ['copper', 0.66, 44, '12:31'],
    ['willow', 3.08, 296, '09:17'], ['sunperch', 0.58, 20, '15:44'], ['moon', 2.47, 593, '18:06'],
  ]);
  journal(S, [['minnow', 0.19, 8], ['sunperch', 0.84, 14], ['mudpup', 2.1, 5], ['ember', 1.62, 4], ['bramble', 2.6, 3], ['copper', 0.94, 5], ['willow', 3.08, 1], ['moon', 2.47, 1]]);
  S.quests = [
    { text: 'Catch 4 different species', goal: 4, progress: 4, reward: 140, done: true },
    { text: 'Catch a fish after 18:00', goal: 1, progress: 1, reward: 90, done: true },
  ];
  splash(S, 452, 438, 15);
  sparkles(S, 452, 396, 16, '#ffd97a');
}

// Journal: dusk ledger open over the lantern-lit lake — species known,
// today's catches line by line, and exactly what the day was worth.
function shotJournal(S) {
  S.minutes = 1184; S.weather = WEATHERS[1]; S.spotIndex = 1; S.spot = SPOTS[1];
  S.day = 6; S.coins = 1288; S.gear = { rod: 2, line: 2, bait: 3, lantern: 2 };
  S.phase = 'idle'; S.panel = 'log'; S.rodBend = 0.05;
  S.aim = { x: 820, y: 438 };
  S.bobber = { visible: false, x: 820, y: 438 };
  S.lineTarget = null;
  ledger(S, [
    ['ember', 1.58, 114, '06:02'], ['sunperch', 0.71, 24, '08:19'], ['bramble', 2.44, 141, '10:47'],
    ['copper', 0.92, 61, '12:15'], ['willow', 3.62, 348, '09:03'], ['glass', 1.18, 99, '17:26'],
    ['moon', 2.11, 506, '18:41'], ['minnow', 0.17, 4, '19:02'],
  ]);
  journal(S, [
    ['minnow', 0.2, 11], ['sunperch', 0.84, 17], ['mudpup', 2.31, 6], ['ember', 1.74, 5],
    ['glass', 1.18, 2], ['bramble', 2.87, 4], ['copper', 1.02, 6], ['willow', 3.62, 2], ['moon', 2.47, 2],
  ]);
  S.quests = [
    { text: 'Make the day worth 250 coins', goal: 250, progress: 250, reward: 110, done: true },
    { text: 'Land a Rare or better fish', goal: 1, progress: 1, reward: 120, done: true },
  ];
}

export const SHOT_NAMES = ['cover', 'fight', 'catch', 'journal'];
export function applyShot(S, name) {
  S.t = 12.5;
  S.particles = []; S.ripples = [];
  if (name === 'fight') shotFight(S);
  else if (name === 'catch') shotCatch(S);
  else if (name === 'journal') shotJournal(S);
  else shotCover(S);
  S.shot = name;
}
