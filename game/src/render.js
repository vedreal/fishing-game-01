// render.js — painting Lanternwater: sky by the hour, layered hills,
// a glassy lake with a living underwater half, the dock and its angler.
import { VIEW } from './config.js';
import { clamp, lerp, mixColor } from './random.js';
import { drawFish } from './fish.js';

const SKY_STOPS = [
  { m: 330, top: '#2e3a63', mid: '#8a5a7d', low: '#f2a56b', sun: '#ffd9a0', water: '#31536e', deep: '#16283e', hill: '#3d4a6b', hill2: '#2c3a57', tree: '#22334a', light: 0.45 },
  { m: 480, top: '#5b93c4', mid: '#a8c8dd', low: '#f7d9a0', sun: '#fff0c0', water: '#3f7d96', deep: '#1d4258', hill: '#5d7d8c', hill2: '#40606e', tree: '#2c4f4a', light: 0.8 },
  { m: 720, top: '#4a90d9', mid: '#8fc3e8', low: '#d8ecf2', sun: '#fffbe8', water: '#2e7d9b', deep: '#17455e', hill: '#6b9b8c', hill2: '#47755f', tree: '#2c5c46', light: 1 },
  { m: 1020, top: '#5d8fc0', mid: '#b8c9d4', low: '#f2cf96', sun: '#ffe9b0', water: '#35748c', deep: '#1a3d52', hill: '#5d7d72', hill2: '#3f6055', tree: '#294d3e', light: 0.88 },
  { m: 1140, top: '#4a4a7d', mid: '#c96a5e', low: '#ffb35c', sun: '#ffcf7a', water: '#3d5a78', deep: '#1c2f47', hill: '#4a4a66', hill2: '#33334d', tree: '#26324a', light: 0.62 },
  { m: 1230, top: '#141c38', mid: '#33355e', low: '#8a5a6b', sun: '#f2d9b0', water: '#22364f', deep: '#0e1c2e', hill: '#26304a', hill2: '#1a2338', tree: '#141f30', light: 0.32 },
];
export function paletteAt(minutes) {
  let a = SKY_STOPS[0], b = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (minutes >= SKY_STOPS[i].m && minutes <= SKY_STOPS[i + 1].m) { a = SKY_STOPS[i]; b = SKY_STOPS[i + 1]; break; }
  }
  const t = clamp((minutes - a.m) / Math.max(1, b.m - a.m), 0, 1);
  const out = { light: lerp(a.light, b.light, t) };
  for (const k of ['top', 'mid', 'low', 'sun', 'water', 'deep', 'hill', 'hill2', 'tree']) out[k] = mixColor(a[k], b[k], t);
  return out;
}
export function sunPosition(minutes) {
  const t = clamp((minutes - DAY_START) / (DAY_END - DAY_START), 0, 1);
  return { x: lerp(210, 1080, t), y: VIEW.waterY - 26 - Math.sin(t * Math.PI) * 300, t };
}
const DAY_START = 330, DAY_END = 1230;

export function rodTip(S) {
  const bend = S.rodBend || 0;
  const lift = S.phase === 'fight' ? -40 : S.phase === 'charging' ? 30 : S.phase === 'casting' ? -62 : 0;
  return { x: 492 - bend * 78, y: 214 + lift + bend * 108 };
}
export function handPosition() { return { x: 306, y: 356 }; }

export function drawScene(ctx, S) {
  const pal = paletteAt(S.minutes);
  drawSky(ctx, S, pal);
  drawHills(ctx, S, pal);
  drawFarShore(ctx, S, pal);
  drawWater(ctx, S, pal);
  drawUnderwater(ctx, S, pal);
  drawAmbientFish(ctx, S);
  drawDock(ctx, S, pal);
  drawLineAndBobber(ctx, S);
  if (S.hookFish && S.hookFish.visible) {
    const f = S.hookFish;
    drawFish(ctx, f.species, f.x, f.y, f.kg, {
      facing: f.facing, angle: f.angle, bend: f.bend,
      tailPhase: S.t * (f.surge ? 22 : 11), alpha: f.alpha ?? 1,
    });
  }
  drawAngler(ctx, S, pal);
  drawWeather(ctx, S, pal);
  drawParticles(ctx, S);
}

function drawSky(ctx, S, pal) {
  const { w, waterY } = VIEW;
  const grad = ctx.createLinearGradient(0, 0, 0, waterY);
  grad.addColorStop(0, pal.top); grad.addColorStop(0.55, pal.mid); grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, waterY + 2);
  const sun = sunPosition(S.minutes);
  const dusk = S.minutes > 1120 || S.minutes < 400;
  // Stars fade in at the day's edges.
  if (pal.light < 0.62) {
    ctx.fillStyle = `rgba(255,250,230,${(0.62 - pal.light) * 1.6})`;
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % w, sy = (i * 97) % 240;
      const tw = 0.6 + 0.4 * Math.sin(S.t * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun (or low moon at dusk) with a halo.
  const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 150);
  halo.addColorStop(0, pal.sun); halo.addColorStop(0.25, 'rgba(255,214,140,0.35)'); halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, dusk ? 26 : 34, 0, Math.PI * 2); ctx.fill();
  if (dusk) { ctx.fillStyle = pal.mid; ctx.beginPath(); ctx.arc(sun.x + 14, sun.y - 8, 22, 0, Math.PI * 2); ctx.fill(); }
  // Clouds: slow rounded banks, tinted by the hour.
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 241 + S.t * (4 + S.weather.wind * 14) * (1 + i * 0.13)) % (w + 320)) - 160;
    const cy = 86 + (i % 3) * 40 + Math.sin(i * 2.3) * 10;
    const s = 0.55 + (i % 4) * 0.16;
    ctx.fillStyle = S.weather.id === 'rain' ? 'rgba(90,104,124,0.55)' : `rgba(255,244,230,${0.14 + pal.light * 0.22})`;
    for (const [ox, oy, r] of [[0, 0, 42], [44, 6, 32], [-46, 8, 30], [14, -14, 28], [-18, -10, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Birds crossing in the calm hours.
  if (S.weather.id !== 'rain' && pal.light > 0.5) {
    ctx.strokeStyle = 'rgba(30,42,58,0.7)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((S.t * 26 + i * 190) % (w + 200)) - 100;
      const by = 92 + i * 26 + Math.sin(S.t * 1.4 + i * 2) * 9;
      const flap = Math.sin(S.t * 7 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function hillPath(ctx, baseY, amp, seed, w) {
  ctx.beginPath(); ctx.moveTo(0, baseY);
  for (let x = 0; x <= w; x += 32) {
    const y = baseY - amp * (0.55 + 0.45 * Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0016 + seed * 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, VIEW.waterY + 2); ctx.lineTo(0, VIEW.waterY + 2); ctx.closePath();
}
function drawHills(ctx, S, pal) {
  const { w, waterY } = VIEW;
  ctx.fillStyle = pal.hill; hillPath(ctx, waterY - 96, 150, 1.7, w); ctx.fill();
  // Snowy caps sitting exactly on the far ridge line.
  ctx.fillStyle = 'rgba(255,246,235,0.55)';
  for (const px of [210, 560, 940]) {
    const ridgeY = (x) => waterY - 96 - 150 * (0.55 + 0.45 * Math.sin(x * 0.004 + 1.7) * Math.cos(x * 0.0016 + 3.4));
    const py = ridgeY(px);
    ctx.beginPath();
    ctx.moveTo(px - 46, ridgeY(px - 46) + 4); ctx.lineTo(px, py - 34); ctx.lineTo(px + 46, ridgeY(px + 46) + 4);
    ctx.lineTo(px + 16, py + 8); ctx.lineTo(px, py - 2); ctx.lineTo(px - 18, py + 10);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = pal.hill2; hillPath(ctx, waterY - 34, 92, 4.2, w); ctx.fill();
  // Pine forest silhouette along the far shore.
  ctx.fillStyle = pal.tree;
  for (let i = 0; i < 64; i++) {
    const tx = i * 21 + ((i * 37) % 13);
    const th = 44 + ((i * 53) % 46);
    const ty = waterY - 8 - ((i * 29) % 16);
    pine(ctx, tx, ty, th);
  }
}
function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x + h * 0.24, baseY - h * 0.42); ctx.lineTo(x + h * 0.11, baseY - h * 0.42);
  ctx.lineTo(x + h * 0.3, baseY); ctx.lineTo(x - h * 0.3, baseY);
  ctx.lineTo(x - h * 0.11, baseY - h * 0.42); ctx.lineTo(x - h * 0.24, baseY - h * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 2, baseY - 4, 4, 8);
}

function drawFarShore(ctx, S, pal) {
  const { waterY } = VIEW;
  // Mara's cabin on the right point, windows lit as light fades.
  const cx = 1092, cy = waterY - 14;
  ctx.fillStyle = '#4a3628'; ctx.fillRect(cx, cy - 52, 96, 52);
  ctx.fillStyle = '#33241a';
  ctx.beginPath(); ctx.moveTo(cx - 10, cy - 50); ctx.lineTo(cx + 48, cy - 88); ctx.lineTo(cx + 106, cy - 50); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4632'; ctx.fillRect(cx + 70, cy - 84, 14, 30);
  // Chimney smoke curls.
  ctx.fillStyle = 'rgba(240,240,245,0.4)';
  for (let i = 0; i < 4; i++) {
    const sy = cy - 92 - i * 17, sx = cx + 78 + Math.sin(S.t * 0.9 + i * 1.6) * 7 + i * 5;
    ctx.beginPath(); ctx.arc(sx, sy, 6 + i * 3.4, 0, Math.PI * 2); ctx.fill();
  }
  const lit = pal.light < 0.75;
  ctx.fillStyle = lit ? '#ffd97a' : '#2c3e50';
  ctx.fillRect(cx + 14, cy - 38, 20, 20); ctx.fillRect(cx + 58, cy - 38, 20, 20);
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 2;
  ctx.strokeRect(cx + 14, cy - 38, 20, 20); ctx.strokeRect(cx + 58, cy - 38, 20, 20);
  ctx.fillStyle = '#3a2a1e'; ctx.fillRect(cx + 40, cy - 34, 16, 34);
  if (lit) {
    const g = ctx.createRadialGradient(cx + 48, cy - 28, 4, cx + 48, cy - 28, 90);
    g.addColorStop(0, 'rgba(255,201,102,0.4)'); g.addColorStop(1, 'rgba(255,201,102,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + 48, cy - 28, 90, 0, Math.PI * 2); ctx.fill();
  }
  // A moored rowboat bobbing by the reeds.
  const bx = 884, by = waterY + 4 + Math.sin(S.t * 1.3) * 2.4;
  ctx.fillStyle = '#6b4a30';
  ctx.beginPath();
  ctx.moveTo(bx - 58, by - 12); ctx.lineTo(bx + 58, by - 12); ctx.lineTo(bx + 38, by + 8); ctx.lineTo(bx - 38, by + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#86603e'; ctx.fillRect(bx - 58, by - 16, 116, 7);
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx + 10, by - 14); ctx.lineTo(bx + 52, by + 4); ctx.stroke();
}

function drawWater(ctx, S, pal) {
  const { w, h, waterY } = VIEW;
  const grad = ctx.createLinearGradient(0, waterY, 0, h);
  grad.addColorStop(0, pal.water); grad.addColorStop(0.35, mixColor('#000000', pal.water, 0.001) === pal.water ? pal.water : pal.water);
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad; ctx.fillRect(0, waterY, w, h - waterY);
  // Sun glitter path.
  const sun = sunPosition(S.minutes);
  ctx.fillStyle = 'rgba(255,224,160,0.5)';
  for (let i = 0; i < 46; i++) {
    const gy = waterY + 8 + i * 5.6;
    const spread = 26 + i * 3.4;
    const gx = sun.x + Math.sin(i * 12.9 + S.t * 2.2) * spread * 0.7;
    const gw = 12 + ((i * 31) % 30) * (0.5 + i / 46);
    ctx.globalAlpha = Math.max(0, 0.55 - i * 0.011) * (0.5 + pal.light * 0.6);
    ctx.fillRect(gx - gw / 2, gy, gw, 2.4);
  }
  ctx.globalAlpha = 1;
  // Surface sparkle lines drifting with the wind.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const sx = ((i * 149 + S.t * (6 + S.weather.wind * 26)) % (w + 120)) - 60;
    const sy = waterY + 12 + ((i * 47) % 120);
    const len = 16 + (i % 5) * 9;
    ctx.globalAlpha = 0.16 + 0.2 * Math.sin(S.t * 1.8 + i * 2.1) ** 2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + len, sy); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Ripples from bobber, fish and rain.
  for (const r of S.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${r.alpha})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // The bright surface line itself.
  ctx.fillStyle = 'rgba(255,250,238,0.75)';
  ctx.fillRect(0, waterY - 1.5, w, 3);
}

function drawUnderwater(ctx, S, pal) {
  const { w, h, waterY } = VIEW;
  // God rays slanting from the sun side.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, waterY, w, h - waterY); ctx.clip();
  const sun = sunPosition(S.minutes);
  ctx.fillStyle = `rgba(255,238,190,${0.025 + pal.light * 0.04})`;
  for (let i = 0; i < 6; i++) {
    const rx = sun.x - 260 + i * 105 + Math.sin(S.t * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, waterY); ctx.lineTo(rx + 44, waterY); ctx.lineTo(rx - 60, h); ctx.lineTo(rx - 150, h);
    ctx.closePath(); ctx.fill();
  }
  // Lake bed: sand shelf, rocks, sunken fence, weed beds.
  ctx.fillStyle = mixColor(pal.deep, '#8a7a5a', 0.35);
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, h - 42);
  ctx.quadraticCurveTo(360, h - 66, 720, h - 38);
  ctx.quadraticCurveTo(1020, h - 58, w, h - 30);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(40,54,66,0.85)';
  for (const [rx, ry, rr] of [[470, 676, 34], [540, 690, 22], [980, 682, 40], [1060, 694, 24], [760, 694, 18]]) {
    ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.55, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(58,44,32,0.9)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const fx = 612 + i * 34;
    ctx.beginPath(); ctx.moveTo(fx, 692); ctx.lineTo(fx + 6, 622 + (i % 2) * 14); ctx.stroke();
  }
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(600, 648); ctx.lineTo(730, 634); ctx.stroke();
  // Swaying weed.
  for (let i = 0; i < 42; i++) {
    const wx = 350 + ((i * 83) % 900);
    const wh = 44 + ((i * 41) % 66);
    const sway = Math.sin(S.t * 1.1 + i * 1.3) * 9;
    ctx.strokeStyle = i % 3 ? 'rgba(52,110,78,0.75)' : 'rgba(84,140,92,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx, h - 34);
    ctx.quadraticCurveTo(wx + sway * 0.4, h - 34 - wh * 0.6, wx + sway, h - 34 - wh);
    ctx.stroke();
  }
  // Reeds at the surface near the reed bed, in uneven clumps.
  for (let i = 0; i < 30; i++) {
    if (i % 7 === 3) continue;
    const rx = 692 + i * 8.4 + ((i * 29) % 11);
    const rh = 34 + ((i * 37) % 62);
    const sway = Math.sin(S.t * 0.9 + i) * (2 + S.weather.wind * 6);
    ctx.strokeStyle = 'rgba(64,104,62,0.95)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(rx, waterY + 16);
    ctx.quadraticCurveTo(rx + sway * 0.5, waterY - rh * 0.55, rx + sway, waterY - rh);
    ctx.stroke();
    if (i % 4 === 0) { ctx.fillStyle = '#6b4a2e'; ctx.fillRect(rx + sway - 2.5, waterY - rh - 16, 5, 18); }
  }
  // Lily pads in the shallows.
  for (const [lx, ly, lr] of [[520, 466, 26], [586, 482, 19], [468, 488, 15], [1010, 472, 22]]) {
    const bob = Math.sin(S.t * 1.2 + lx) * 1.6;
    ctx.fillStyle = '#3f7d4f';
    ctx.beginPath(); ctx.ellipse(lx, ly + bob, lr, lr * 0.32, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(lx, ly + bob); ctx.fill();
    ctx.fillStyle = '#f2a7bb';
    ctx.beginPath(); ctx.arc(lx + lr * 0.3, ly + bob - 4, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawAmbientFish(ctx, S) {
  for (const f of S.ambient) {
    drawFish(ctx, f.species, f.x, f.y + Math.sin(S.t * 1.6 + f.phase) * 5, f.kg, {
      facing: f.dir, tailPhase: S.t * 7 + f.phase, alpha: f.deep ? 0.5 : 0.78,
      silhouette: f.deep, length: 44 + Math.cbrt(f.kg) * 26,
    });
  }
}

function drawDock(ctx, S, pal) {
  const { waterY, dockX } = VIEW;
  // Posts down into the water.
  ctx.fillStyle = '#4c3826';
  for (const px of [36, 150, 262, 322]) ctx.fillRect(px, waterY - 6, 17, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (const px of [36, 150, 262, 322]) ctx.fillRect(px, waterY + 26, 17, 4);
  // Deck planks with grain and gaps.
  for (let i = 0; i < 9; i++) {
    const px = i * 40 - 8;
    ctx.fillStyle = i % 2 ? '#7d5a3a' : '#8a6542';
    ctx.fillRect(px, waterY - 14, 37, 15);
    ctx.strokeStyle = 'rgba(60,40,24,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(px + 4, waterY - 8); ctx.lineTo(px + 32, waterY - 9); ctx.stroke();
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath(); ctx.arc(px + 6, waterY - 7, 1.8, 0, Math.PI * 2); ctx.arc(px + 31, waterY - 7, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5d4630'; ctx.fillRect(0, waterY + 1, dockX + 24, 9);
  // Lantern post at the dock end; lit when owned or at dusk.
  const lx = 330, ly = waterY - 14;
  ctx.fillStyle = '#3d2c1e'; ctx.fillRect(lx - 4, ly - 118, 8, 118);
  ctx.fillRect(lx - 4, ly - 122, 34, 7);
  const lit = S.gear.lantern > 0 || pal.light < 0.6;
  if (lit) {
    const g = ctx.createRadialGradient(lx + 24, ly - 96, 3, lx + 24, ly - 96, 120);
    g.addColorStop(0, 'rgba(255,201,102,0.55)'); g.addColorStop(1, 'rgba(255,201,102,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx + 24, ly - 96, 120, 0, Math.PI * 2); ctx.fill();
    // Amber reflection under the lantern.
    ctx.fillStyle = 'rgba(255,201,102,0.4)';
    for (let i = 0; i < 12; i++) {
      const ry = waterY + 12 + i * 9;
      const rw = 10 + i * 4 + Math.sin(S.t * 3 + i * 2) * 6;
      ctx.globalAlpha = 0.4 - i * 0.03;
      ctx.fillRect(lx + 24 - rw / 2, ry, rw, 2.6);
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#2c2118'; ctx.fillRect(lx + 13, ly - 112, 22, 30);
  ctx.fillStyle = lit ? '#ffd97a' : '#8a97a3'; ctx.fillRect(lx + 16, ly - 108, 16, 22);
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.moveTo(lx + 10, ly - 112); ctx.lineTo(lx + 24, ly - 124); ctx.lineTo(lx + 38, ly - 112); ctx.closePath(); ctx.fill();
  // Bucket, creel and tackle box: the day's tools.
  ctx.fillStyle = '#7d8a96';
  ctx.beginPath(); ctx.moveTo(96, waterY - 44); ctx.lineTo(134, waterY - 44); ctx.lineTo(128, waterY - 14); ctx.lineTo(102, waterY - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8c8d8'; ctx.beginPath(); ctx.ellipse(115, waterY - 44, 19, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5d6a74'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(115, waterY - 44, 18, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#9b7a4a'; ctx.fillRect(148, waterY - 40, 52, 27);
  ctx.fillStyle = '#7d6038'; ctx.fillRect(148, waterY - 46, 52, 9);
  ctx.strokeStyle = 'rgba(90,64,36,0.8)'; ctx.lineWidth = 1.6;
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(148 + i * 10.4, waterY - 37); ctx.lineTo(148 + i * 10.4, waterY - 14); ctx.stroke(); }
  ctx.fillStyle = '#b84a3a'; ctx.fillRect(58, waterY - 34, 40, 21);
  ctx.fillStyle = '#93392c'; ctx.fillRect(58, waterY - 38, 40, 7);
  ctx.fillStyle = '#e8dcc8'; ctx.fillRect(72, waterY - 26, 12, 5);
  // Spot signpost.
  ctx.fillStyle = '#4c3826'; ctx.fillRect(18, waterY - 128, 7, 114);
  const signs = ['1 Shallows', '2 Reed Bed', '3 Deep Drop'];
  signs.forEach((label, i) => {
    const sy = waterY - 128 + i * 27;
    ctx.fillStyle = S.spotIndex === i ? '#c9853c' : '#6b4f33';
    ctx.beginPath();
    ctx.moveTo(10, sy); ctx.lineTo(112, sy); ctx.lineTo(124, sy + 11); ctx.lineTo(112, sy + 22); ctx.lineTo(10, sy + 22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = S.spotIndex === i ? '#2c1e10' : '#e8dcc8';
    ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 18, sy + 11.5);
  });
}

function drawLineAndBobber(ctx, S) {
  const tip = rodTip(S);
  const target = S.lineTarget;
  if (!target) return;
  const tension = S.phase === 'fight' ? S.tension : 0.15;
  const sag = lerp(56, 4, clamp(tension, 0, 1));
  const midX = (tip.x + target.x) / 2, midY = (tip.y + target.y) / 2 + sag;
  ctx.strokeStyle = S.phase === 'fight' && S.tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(250,248,240,0.9)';
  ctx.lineWidth = S.phase === 'fight' ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
  if (S.bobber.visible) {
    const b = S.bobber;
    const dip = S.phase === 'bite' ? 7 : Math.sin(S.t * 2.4) * 2;
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c93a2e';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(b.x - 1.4, b.y + dip - 17, 2.8, 10);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip - 18, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawAngler(ctx, S, pal) {
  const feetY = VIEW.waterY - 14;
  const lean = S.phase === 'fight' ? -10 - S.tension * 12 : S.phase === 'charging' ? 7 : S.phase === 'casting' ? 12 : Math.sin(S.t * 0.8) * 1.6;
  const hipX = 262 + lean * 0.4, hipY = feetY - 66;
  const shoulderX = 272 + lean, shoulderY = feetY - 118;
  const hand = handPosition();
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#3d4a5e'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(246, feetY - 30); ctx.lineTo(240, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 8, hipY); ctx.lineTo(284, feetY - 32); ctx.lineTo(292, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(226, feetY - 9, 30, 9); ctx.fillRect(280, feetY - 9, 32, 9);
  // Coat.
  ctx.fillStyle = '#2e6b6b';
  ctx.beginPath();
  ctx.moveTo(hipX - 22, hipY + 16);
  ctx.quadraticCurveTo(shoulderX - 24, shoulderY + 16, shoulderX - 15, shoulderY - 8);
  ctx.lineTo(shoulderX + 19, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX + 24, hipY - 6, hipX + 24, hipY + 18);
  ctx.quadraticCurveTo(hipX, hipY + 26, hipX - 22, hipY + 16);
  ctx.fill();
  ctx.fillStyle = '#265858'; ctx.fillRect(shoulderX - 2, shoulderY - 4, 5, 62);
  ctx.fillStyle = '#e8c96a';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(shoulderX + 9, shoulderY + 14 + i * 19, 2.6, 0, Math.PI * 2); ctx.fill(); }
  // Scarf, fluttering in the wind.
  const flutter = Math.sin(S.t * 3.2) * (3 + S.weather.wind * 8);
  ctx.fillStyle = '#c94f38';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 12, shoulderY - 10);
  ctx.quadraticCurveTo(shoulderX - 44, shoulderY - 2 + flutter, shoulderX - 58, shoulderY + 20 + flutter);
  ctx.lineTo(shoulderX - 40, shoulderY + 26 + flutter * 0.7);
  ctx.quadraticCurveTo(shoulderX - 26, shoulderY + 8, shoulderX - 8, shoulderY + 4);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulderX + 2, shoulderY - 9, 17, 8, 0.15, 0, Math.PI * 2); ctx.fill();
  // Head, hair, hat.
  const headX = shoulderX + 5, headY = shoulderY - 30;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.arc(headX - 5, headY - 6, 14, Math.PI * 0.9, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#c9853c';
  ctx.beginPath(); ctx.ellipse(headX + 1, headY - 13, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(headX, headY - 19, 16, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a28'; ctx.fillRect(headX - 16, headY - 16, 32, 5);
  // Face: eye on the bobber, smile that widens on a catch.
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(headX + 9, headY - 1, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a40'; ctx.lineWidth = 2;
  ctx.beginPath();
  const smile = S.phase === 'caught' ? 7 : 4;
  ctx.arc(headX + 8, headY + 5, smile, 0.15, Math.PI * 0.62);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,130,110,0.55)';
  ctx.beginPath(); ctx.arc(headX + 13, headY + 4, 4.4, 0, Math.PI * 2); ctx.fill();
  // Arms to the rod handle, reel in hand.
  ctx.strokeStyle = '#2e6b6b'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(shoulderX + 12, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 30, hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = '#265858';
  ctx.beginPath(); ctx.moveTo(shoulderX + 4, shoulderY + 12);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY + 44, hand.x - 16, hand.y + 13); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.x - 16, hand.y + 13, 7, 0, Math.PI * 2); ctx.fill();
  // The rod: tapered, bending under load, guides along its length.
  const tip = rodTip(S);
  const butt = { x: hand.x - 34, y: hand.y + 26 };
  const ctrl = { x: (butt.x + tip.x) / 2 + 8 - (S.rodBend || 0) * 34, y: (butt.y + tip.y) / 2 - 26 + (S.rodBend || 0) * 74 };
  for (let i = 0; i < 16; i++) {
    const t0 = i / 16, t1 = (i + 1) / 16;
    const p0 = quad(butt, ctrl, tip, t0), p1 = quad(butt, ctrl, tip, t1);
    ctx.strokeStyle = i < 3 ? '#5d4630' : '#7d5a3a';
    ctx.lineWidth = lerp(6.5, 1.6, t0);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    if (i % 4 === 3) {
      ctx.strokeStyle = '#c9ccd4'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p1.x, p1.y + 4, 3.4 - t0 * 1.4, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // Reel with a spinning handle while reeling.
  ctx.fillStyle = '#39424e';
  ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 17, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9ccd4';
  ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 17, 5.5, 0, Math.PI * 2); ctx.fill();
  const spin = S.reeling ? S.t * 14 : 0.8;
  ctx.strokeStyle = '#39424e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hand.x - 8, hand.y + 17);
  ctx.lineTo(hand.x - 8 + Math.cos(spin) * 13, hand.y + 17 + Math.sin(spin) * 13); ctx.stroke();
  ctx.fillStyle = '#c9853c';
  ctx.beginPath(); ctx.arc(hand.x - 8 + Math.cos(spin) * 13, hand.y + 17 + Math.sin(spin) * 13, 3.6, 0, Math.PI * 2); ctx.fill();
  // Warm rim light at golden hour.
  if (pal.light < 0.75) {
    ctx.strokeStyle = 'rgba(255,190,110,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(headX, headY, 17, -0.9, 0.7); ctx.stroke();
  }
}
function quad(a, c, b, t) {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

function drawWeather(ctx, S, pal) {
  const { w, h, waterY } = VIEW;
  if (S.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(200,222,238,0.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const rx = ((i * 97 + S.t * 320) % (w + 80)) - 40;
      const ry = ((i * 61 + S.t * 640) % h);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15); ctx.stroke();
    }
  }
  if (S.weather.id === 'mist') {
    for (let i = 0; i < 6; i++) {
      const my = waterY - 30 - i * 34;
      const mx = ((S.t * 12 * (1 + i * 0.2) + i * 260) % (w + 500)) - 250;
      const g = ctx.createRadialGradient(mx, my, 10, mx, my, 300);
      g.addColorStop(0, 'rgba(238,244,246,0.34)'); g.addColorStop(1, 'rgba(238,244,246,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(mx, my, 300, 42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Fireflies once the lanterns matter.
  if (pal.light < 0.55) {
    for (let i = 0; i < 26; i++) {
      const fx = 360 + ((i * 131) % 820) + Math.sin(S.t * 0.7 + i * 2.4) * 26;
      const fy = waterY - 24 - ((i * 47) % 130) + Math.cos(S.t * 0.9 + i * 1.8) * 14;
      const glow = 0.35 + 0.65 * Math.max(0, Math.sin(S.t * 1.6 + i * 2.9));
      ctx.fillStyle = `rgba(255,230,140,${glow})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,230,140,${glow * 0.22})`;
      ctx.beginPath(); ctx.arc(fx, fy, 8, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawParticles(ctx, S) {
  for (const p of S.particles) {
    const a = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.shrink ? a : 1), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
