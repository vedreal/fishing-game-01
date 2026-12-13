// fish.js — how each species looks and how it fights once hooked.
// A fish is drawn from its config colours, so a Sunperch never reads
// as a Stoneback, in the water, on the line, or in the catch card.
import { clamp, lerp } from './random.js';
import { SPECIES } from './config.js';

export function fishLengthPx(kg) { return 34 + Math.cbrt(kg) * 52; }

// Draws a fish centred at (x, y), head toward +x when facing=1.
// bend curls the body (fighting), tailPhase drives the tail beat.
export function drawFish(ctx, species, x, y, kg, opts = {}) {
  const len = (opts.length || fishLengthPx(kg));
  const facing = opts.facing ?? 1;
  const bend = opts.bend ?? 0;
  const tail = Math.sin(opts.tailPhase ?? 0) * 0.35;
  const alpha = opts.alpha ?? 1;
  const silhouette = opts.silhouette ?? false;
  const h = len * (species.id === 'stone' ? 0.30 : species.id === 'willow' || species.id === 'glass' ? 0.20 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate((opts.angle ?? 0) * facing);
  ctx.globalAlpha = alpha;
  const body = silhouette ? 'rgba(16,38,58,0.85)' : species.body;
  const belly = silhouette ? 'rgba(16,38,58,0.85)' : species.belly;
  const fin = silhouette ? 'rgba(12,30,48,0.9)' : species.fin;
  const mark = silhouette ? 'rgba(10,26,42,0.9)' : species.mark;

  // Tail fin, beating.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * (0.9 + tail), -len * 0.58, -h * 0.15 + tail * h * 0.5);
  ctx.quadraticCurveTo(-len * 0.50, 0, -len * 0.58, h * 0.15 + tail * h * 0.5);
  ctx.quadraticCurveTo(-len * 0.62, h * (0.9 - tail), -len * 0.38, 0);
  ctx.fill();

  // Body: a tapered curve, head at +len/2, bent by the fight.
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, body); grad.addColorStop(0.55, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, bend * h * 0.4);
  ctx.bezierCurveTo(len * 0.28, -h, -len * 0.18, -h * 0.92 + bend * h, -len * 0.42, bend * h * 1.4);
  ctx.bezierCurveTo(-len * 0.18, h * 0.92 + bend * h, len * 0.28, h, len * 0.5, bend * h * 0.4);
  ctx.fill();

  if (!silhouette) drawPattern(ctx, species, len, h, mark, bend);

  // Dorsal and pectoral fins.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.14, -h * 0.8 + bend * h * 0.3);
  ctx.quadraticCurveTo(-len * 0.02, -h * 1.22, -len * 0.26, -h * 0.68 + bend * h * 0.8);
  ctx.quadraticCurveTo(-len * 0.04, -h * 0.7, len * 0.14, -h * 0.8 + bend * h * 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.35);
  ctx.quadraticCurveTo(len * 0.04, h * 0.92, -len * 0.08, h * 0.52);
  ctx.quadraticCurveTo(len * 0.04, h * 0.3, len * 0.16, h * 0.35);
  ctx.fill();

  // Gill curve, eye, mouth. Catfish get whiskers; the Lanternfish a lamp.
  ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.4, len * 0.018);
  ctx.beginPath();
  ctx.arc(len * 0.24, bend * h * 0.3, h * 0.78, -1.1, 1.1);
  ctx.stroke();
  if (species.id === 'mudpup') {
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, s * h * 0.18);
      ctx.quadraticCurveTo(len * 0.66, s * h * 0.55, len * 0.78, s * h * 0.34);
      ctx.stroke();
    }
  }
  ctx.fillStyle = silhouette ? '#0a1c2e' : '#16222e';
  ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.28 + bend * h * 0.3, Math.max(2.2, len * 0.035), 0, Math.PI * 2); ctx.fill();
  if (!silhouette) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(len * 0.35, -h * 0.34 + bend * h * 0.3, Math.max(0.9, len * 0.013), 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.4, len * 0.016);
  ctx.beginPath();
  ctx.arc(len * 0.47, bend * h * 0.4, h * 0.22, -0.7, 0.9);
  ctx.stroke();
  if (species.pattern === 'lantern' && !silhouette) {
    const lx = len * 0.52, ly = -h * 1.15;
    ctx.strokeStyle = mark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(len * 0.3, -h * 0.7); ctx.quadraticCurveTo(len * 0.55, -h * 1.3, lx, ly); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, len * 0.34);
    glow.addColorStop(0, 'rgba(255,217,122,0.95)'); glow.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, len * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(3, len * 0.05), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPattern(ctx, species, len, h, mark, bend) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(len * 0.5, bend * h * 0.4);
  ctx.bezierCurveTo(len * 0.28, -h, -len * 0.18, -h * 0.92 + bend * h, -len * 0.42, bend * h * 1.4);
  ctx.bezierCurveTo(-len * 0.18, h * 0.92 + bend * h, len * 0.28, h, len * 0.5, bend * h * 0.4);
  ctx.clip();
  ctx.fillStyle = mark; ctx.strokeStyle = mark;
  if (species.pattern === 'bars') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = len * (0.22 - i * 0.14);
      ctx.beginPath();
      ctx.ellipse(bx, bend * h * (0.3 + i * 0.2), len * 0.035, h * 0.95, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'mottle') {
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 26; i++) {
      const px = len * (0.38 - ((i * 37) % 80) / 100);
      const py = h * (((i * 53) % 120) / 100 - 0.6) + bend * h * 0.5;
      ctx.beginPath(); ctx.arc(px, py, len * (0.016 + (i % 3) * 0.008), 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.globalAlpha = 0.75; ctx.lineWidth = h * 0.34;
    ctx.beginPath();
    ctx.moveTo(len * 0.48, bend * h * 0.4);
    ctx.quadraticCurveTo(0, bend * h * 0.7, -len * 0.44, bend * h * 1.4);
    ctx.stroke();
  } else if (species.pattern === 'plates') {
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 6; i++) {
      const px = len * (0.3 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(px, -h * 0.55 + bend * h * i * 0.15);
      ctx.lineTo(px - len * 0.05, bend * h * i * 0.15);
      ctx.lineTo(px, h * 0.55 + bend * h * i * 0.15);
      ctx.lineTo(px + len * 0.04, bend * h * i * 0.15);
      ctx.closePath(); ctx.fill();
    }
  } else if (species.pattern === 'patch') {
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.ellipse(len * 0.05, -h * 0.25, len * 0.17, h * 0.62, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-len * 0.26, h * 0.3, len * 0.1, h * 0.45, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'glow' || species.pattern === 'lantern') {
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 7; i++) {
      const px = len * (0.32 - i * 0.11);
      const py = h * 0.15 * Math.sin(i * 1.7) + bend * h * (0.4 + i * 0.12);
      const g = ctx.createRadialGradient(px, py, 0, px, py, len * 0.07);
      g.addColorStop(0, mark); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, len * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mark;
    }
  }
  ctx.restore();
}

// The fight brain. Returns how hard the fish pulls this instant and
// whether it is surging (the moment to stop reeling and give line).
export function fightPull(species, fight, t) {
  const s = species.strength * (0.5 + fight.kgNorm * 0.9);
  const tired = 1 - fight.stamina * 0.55;
  let pull = 0.35, surge = false;
  if (species.fight === 'darter') {
    const burst = Math.max(0, Math.sin(t * 2.6 + fight.phase)) ** 3;
    pull = 0.25 + burst * 1.15; surge = burst > 0.72;
  } else if (species.fight === 'bulldog') {
    const heave = 0.5 + 0.5 * Math.sin(t * 0.9 + fight.phase);
    pull = 0.55 + heave * 0.75; surge = heave > 0.88;
  } else if (species.fight === 'jumper') {
    const cycle = (t * 0.55 + fight.phase) % 1;
    pull = cycle < 0.18 ? 1.5 : 0.3 + 0.3 * Math.sin(t * 3.1);
    surge = cycle < 0.18;
  } else { // spinner
    const roll = Math.sin(t * 1.7 + fight.phase);
    pull = 0.45 + Math.abs(roll) * 0.8; surge = Math.abs(roll) > 0.93;
  }
  return { pull: clamp(pull * s * tired, 0.05, 2.4), surge };
}

export function pickSpecies(rng, spot, hour, rareBonus, duskBonus) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spot.id)) continue;
    const inHours = hour >= sp.hours[0] && hour <= sp.hours[1];
    let w = [100, 42, 15, 4.5, 1.1][sp.rarity];
    if (!inHours) w *= sp.rarity >= 3 ? 0.02 : 0.18;
    if (sp.rarity >= 2) w *= 1 + rareBonus * 6;
    if (hour >= 17.5 && sp.rarity >= 2) w *= 1 + duskBonus * 1.6;
    // Prime feeding windows: dawn and golden hour double the bite quality.
    if ((hour >= 5 && hour <= 8.5) || (hour >= 16.5 && hour <= 20)) w *= sp.rarity >= 1 ? 1.7 : 1.15;
    pool.push({ sp, w });
  }
  let total = 0; for (const p of pool) total += p.w;
  let roll = rng.next() * total;
  for (const p of pool) { roll -= p.w; if (roll <= 0) return p.sp; }
  return pool[0].sp;
}
export function rollWeight(rng, species) {
  const t = rng.bell();
  const kg = lerp(species.kg[0], species.kg[1], t ** 1.35);
  return Math.round(kg * 100) / 100;
}
export function fishValue(species, kg, perfect) {
  const trophy = kg > species.kg[0] + (species.kg[1] - species.kg[0]) * 0.82 ? 1.5 : 1;
  return Math.max(2, Math.round(species.price * kg * trophy * (perfect ? 1.15 : 1)));
}
