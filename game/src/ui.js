// ui.js — the interface that stays out of the water: a slim top bar,
// meters that only appear when they matter, and three paper panels
// (shop, journal, help) that show what the day was worth.
import { VIEW, GEAR, GEAR_LABEL, RARITY, RARITY_COLOR, SPECIES } from './config.js';
import { clamp, formatClock, dayPhaseLabel } from './random.js';
import { drawFish } from './fish.js';

const INK = '#f4ecd8', PAPER = 'rgba(24,34,48,0.88)', GOLD = '#ffd97a', TEAL = '#7fd0c0';

export function drawUI(ctx, S) {
  S.buttons = [];
  drawTopBar(ctx, S);
  if (S.phase === 'idle' || S.phase === 'charging') drawAim(ctx, S);
  if (S.phase === 'charging') drawPowerMeter(ctx, S);
  if (S.phase === 'waiting') drawWaitingHint(ctx, S);
  if (S.phase === 'bite') drawBitePrompt(ctx, S);
  if (S.phase === 'fight') drawFightMeters(ctx, S);
  if (S.phase === 'caught' && S.lastCatch) drawCatchCard(ctx, S);
  if (S.toast && S.t < S.toast.until) drawToast(ctx, S);
  if (S.panel === 'shop') drawShop(ctx, S);
  if (S.panel === 'log') drawJournal(ctx, S);
  if (S.panel === 'help') drawHelp(ctx, S);
  if (S.panel === 'summary') drawDaySummary(ctx, S);
  if (S.paused && S.panel === 'none') drawPaused(ctx);
  drawBottomBar(ctx, S);
}

function panel(ctx, x, y, w, h, title, subtitle) {
  ctx.fillStyle = 'rgba(10,16,26,0.45)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 30, y + 38);
  ctx.fillStyle = 'rgba(244,236,216,0.75)'; ctx.font = '16px Georgia, serif';
  ctx.fillText(subtitle, x + 30, y + 68);
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function button(ctx, S, x, y, w, h, label, action, data, opts = {}) {
  const enabled = opts.enabled !== false;
  ctx.fillStyle = enabled ? (opts.primary ? '#c9853c' : 'rgba(255,255,255,0.12)') : 'rgba(255,255,255,0.05)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = enabled ? 'rgba(255,217,122,0.6)' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = enabled ? (opts.primary ? '#2c1e10' : INK) : 'rgba(244,236,216,0.4)';
  ctx.font = `bold ${opts.size || 16}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (enabled) S.buttons.push({ x, y, w, h, action, data });
}

function drawTopBar(ctx, S) {
  ctx.fillStyle = 'rgba(16,26,40,0.72)';
  ctx.fillRect(0, 0, VIEW.w, 58);
  ctx.fillStyle = 'rgba(255,217,122,0.5)'; ctx.fillRect(0, 58, VIEW.w, 2);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Lanternwater', 20, 30);
  ctx.fillStyle = INK; ctx.font = '17px Georgia, serif';
  const clock = `Day ${S.day}  ·  ${formatClock(S.minutes)} ${dayPhaseLabel(S.minutes)}  ·  ${S.weather.name}`;
  ctx.fillText(clock, 232, 30);
  // Coins, catch count and the day's worth: the score that matters.
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`${S.coins} coins`, 812, 30);
  ctx.fillStyle = INK; ctx.font = '17px Georgia, serif';
  ctx.fillText(`Caught ${S.caughtToday}  ·  Day worth ${S.dayWorth}`, 1086, 30);
  button(ctx, S, 1102, 10, 76, 38, 'Shop B', 'panel', 'shop', { size: 15 });
  button(ctx, S, 1186, 10, 76, 38, 'Log L', 'panel', 'log', { size: 15 });
  // Quest ribbon under the bar.
  const quest = S.quests.find((q) => !q.done) || S.quests[0];
  if (quest) {
    ctx.fillStyle = 'rgba(16,26,40,0.55)';
    roundRect(ctx, 16, 68, 430, 34, 9); ctx.fill();
    ctx.fillStyle = TEAL; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left';
    const progress = Math.min(quest.progress, quest.goal);
    ctx.fillText(`Quest: ${quest.text}  ${progress}/${quest.goal}  (+${quest.reward})`, 30, 86);
  }
  // Spot ribbon, right side.
  ctx.fillStyle = 'rgba(16,26,40,0.55)';
  roundRect(ctx, 856, 68, 408, 34, 9); ctx.fill();
  ctx.fillStyle = INK; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(`${S.spot.name}  ·  ${GEAR.bait[S.gear.bait].name}`, 1248, 86);
}

function drawBottomBar(ctx, S) {
  ctx.fillStyle = 'rgba(16,26,40,0.66)';
  ctx.fillRect(0, VIEW.h - 42, VIEW.w, 42);
  ctx.fillStyle = 'rgba(244,236,216,0.92)';
  ctx.font = '16px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const hints = {
    idle: 'Mouse aims  ·  hold SPACE or mouse to charge, release to cast  ·  1/2/3 change spot  ·  B shop  ·  L journal  ·  H help',
    charging: 'Release in the gold band for a perfect cast — too much power spooks the shallows',
    casting: 'The lure is flying…',
    waiting: 'Watch the bobber. Nibbles are lies; the plunge and the ! are the truth. R reels in early.',
    bite: 'NOW! Click or press SPACE to set the hook!',
    fight: 'Hold SPACE / mouse to reel  ·  release when it surges  ·  A/D or mouse leans against the run',
    caught: 'A catch counted. Click or press SPACE to cast again.',
  };
  ctx.fillText(S.panel !== 'none' ? 'Click a button, or press B / L / H / Esc to close' : (hints[S.phase] || hints.idle), VIEW.w / 2, VIEW.h - 21);
}

function drawAim(ctx, S) {
  const spot = S.spot;
  // Cast range band on the water for the chosen spot.
  ctx.fillStyle = 'rgba(255,217,122,0.13)';
  ctx.fillRect(spot.cast[0], VIEW.waterY - 3, spot.cast[1] - spot.cast[0], 7);
  ctx.strokeStyle = 'rgba(255,217,122,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
  ctx.beginPath(); ctx.moveTo(spot.cast[0], VIEW.waterY); ctx.lineTo(spot.cast[1], VIEW.waterY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,240,210,0.95)'; ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(spot.name, (spot.cast[0] + spot.cast[1]) / 2, VIEW.waterY + 20);
  // Aim marker and predicted arc.
  const aimX = clamp(S.aim.x, spot.cast[0], spot.cast[1]);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(aimX, VIEW.waterY, 13 + Math.sin(S.t * 4) * 2, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(aimX, VIEW.waterY, 3, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
}

function drawPowerMeter(ctx, S) {
  const x = 440, y = 606, w = 400, h = 26;
  ctx.fillStyle = 'rgba(16,26,40,0.75)'; roundRect(ctx, x - 12, y - 34, w + 24, h + 48, 12); ctx.fill();
  ctx.fillStyle = INK; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CAST POWER', x + w / 2, y - 18);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.62, '#ffd97a'); grad.addColorStop(0.85, '#ff9a5c'); grad.addColorStop(1, '#e85a4a');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w * clamp(S.power, 0, 1), h, 8); ctx.fill();
  // Gold perfect band.
  ctx.strokeStyle = '#fff3c8'; ctx.lineWidth = 3;
  roundRect(ctx, x + w * 0.68, y - 3, w * 0.16, h + 6, 8); ctx.stroke();
  ctx.fillStyle = '#2c1e10'; ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('PERFECT', x + w * 0.76, y + h / 2 + 1);
}

function drawWaitingHint(ctx, S) {
  if (!S.bobber.visible) return;
  const patience = clamp(S.waited / 14, 0, 1);
  ctx.fillStyle = 'rgba(16,26,40,0.55)';
  roundRect(ctx, S.bobber.x - 52, VIEW.waterY - 74, 104, 26, 8); ctx.fill();
  ctx.fillStyle = INK; ctx.font = '14px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(S.nibbleFlash > 0 ? '…a nibble…' : 'waiting…', S.bobber.x, VIEW.waterY - 61);
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(S.bobber.x - 44, VIEW.waterY - 44, 88, 4);
  ctx.fillStyle = TEAL; ctx.fillRect(S.bobber.x - 44, VIEW.waterY - 44, 88 * patience, 4);
}

function drawBitePrompt(ctx, S) {
  const b = S.bobber;
  const pulse = 1 + Math.sin(S.t * 18) * 0.12;
  ctx.save();
  ctx.translate(b.x, VIEW.waterY - 96); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e85a4a';
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff3c8'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 2);
  ctx.restore();
  // Shrinking hook window ring: gold centre is the perfect hook.
  const left = clamp(S.biteLeft / S.biteWindow, 0, 1);
  ctx.strokeStyle = left > 0.45 ? GOLD : '#e85a4a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(b.x, VIEW.waterY - 96, 42, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('BITE!', b.x, VIEW.waterY - 152);
}

function meter(ctx, x, y, w, label, value, color, dangerAt = null) {
  ctx.fillStyle = 'rgba(16,26,40,0.72)';
  roundRect(ctx, x - 10, y - 26, w + 20, 58, 11); ctx.fill();
  ctx.fillStyle = INK; ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 13);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, x, y, w, 17, 7); ctx.fill();
  ctx.fillStyle = dangerAt !== null && value > dangerAt ? '#e85a4a' : color;
  if (value > 0.01) { roundRect(ctx, x, y, w * clamp(value, 0, 1), 17, 7); ctx.fill(); }
  if (dangerAt !== null) {
    ctx.strokeStyle = '#ffb0a0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + w * dangerAt, y - 3); ctx.lineTo(x + w * dangerAt, y + 20); ctx.stroke();
  }
}
function drawFightMeters(ctx, S) {
  const f = S.fight;
  meter(ctx, 440, 566, 400, f.surge ? 'LINE TENSION — IT SURGES, GIVE LINE!' : 'LINE TENSION', S.tension, '#ffd97a', 0.82);
  meter(ctx, 440, 632, 400, `FISH STAMINA — ${f.species.name}, ${f.kg.toFixed(2)} kg`, f.stamina, '#7fd0c0');
  // Distance readout: metres of line still out.
  ctx.fillStyle = 'rgba(16,26,40,0.72)';
  roundRect(ctx, 892, 540, 150, 58, 11); ctx.fill();
  ctx.fillStyle = INK; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('LINE OUT', 967, 556);
  ctx.fillStyle = GOLD; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`${Math.max(0, f.distance).toFixed(1)} m`, 967, 582);
  if (f.surge) {
    ctx.fillStyle = '#ffb0a0'; ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('SURGE!', S.hookFish.x, Math.max(120, S.hookFish.y - 66));
  }
}

function drawCatchCard(ctx, S) {
  const c = S.lastCatch;
  const x = 760, y = 118, w = 452, h = 330;
  ctx.fillStyle = 'rgba(20,32,48,0.92)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = RARITY_COLOR[c.species.rarity]; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(c.perfect ? 'PERFECT HOOK!  CATCH COUNTED' : 'CATCH COUNTED', x + 26, y + 30);
  ctx.fillStyle = INK; ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(c.species.name, x + 26, y + 66);
  ctx.fillStyle = RARITY_COLOR[c.species.rarity]; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`${RARITY[c.species.rarity]}  ·  ${c.kg.toFixed(2)} kg  ·  ${S.spot.name}`, x + 26, y + 96);
  // The fish itself, large, over a ripple.
  ctx.strokeStyle = 'rgba(160,210,225,0.6)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 196, 150, 26, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 196, 96, 16, 0, 0, Math.PI * 2); ctx.stroke();
  drawFish(ctx, c.species, x + w / 2, y + 176, c.kg, { length: 208, tailPhase: S.t * 6, bend: Math.sin(S.t * 3) * 0.16 });
  ctx.fillStyle = 'rgba(244,236,216,0.85)'; ctx.font = 'italic 16px Georgia, serif';
  ctx.textAlign = 'center';
  wrapText(ctx, c.species.blurb, x + w / 2, y + 248, w - 56, 21);
  ctx.fillStyle = GOLD; ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`+${c.value} coins`, x + w / 2, y + 298);
}
export function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { ctx.fillText(line, cx, yy); line = word; yy += lineHeight; }
    else line = test;
  }
  if (line) ctx.fillText(line, cx, yy);
  return yy;
}

function drawToast(ctx, S) {
  const fade = clamp((S.toast.until - S.t) / 0.5, 0, 1);
  ctx.globalAlpha = fade;
  ctx.font = 'bold 19px Georgia, serif';
  const w = ctx.measureText(S.toast.text).width + 52;
  ctx.fillStyle = 'rgba(20,32,48,0.9)';
  roundRect(ctx, VIEW.w / 2 - w / 2, 112, w, 44, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.7)'; ctx.lineWidth = 2;
  roundRect(ctx, VIEW.w / 2 - w / 2, 112, w, 44, 12); ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(S.toast.text, VIEW.w / 2, 135);
  ctx.globalAlpha = 1;
}

function drawShop(ctx, S) {
  const x = 196, y = 76, w = 888, h = 568;
  panel(ctx, x, y, w, h, 'Mara’s Tackle Shop', `Gear changes the cast, the fight and the fish.  You hold ${S.coins} coins; today’s catch is worth ${S.dayWorth}.`);
  const cats = ['rod', 'line', 'bait', 'lantern'];
  cats.forEach((cat, i) => {
    const ry = y + 104 + i * 104;
    const level = S.gear[cat];
    const current = GEAR[cat][level];
    const next = GEAR[cat][level + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 26, ry, w - 52, 92, 13); ctx.fill();
    ctx.fillStyle = TEAL; ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(GEAR_LABEL[cat].toUpperCase(), x + 46, ry + 22);
    ctx.fillStyle = INK; ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(current.name, x + 46, ry + 50);
    ctx.fillStyle = 'rgba(244,236,216,0.72)'; ctx.font = '15px Georgia, serif';
    ctx.fillText(current.note, x + 46, ry + 74);
    // Level pips.
    for (let p = 0; p < GEAR[cat].length; p++) {
      ctx.fillStyle = p <= level ? GOLD : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(x + 430 + p * 22, ry + 24, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (next) {
      ctx.fillStyle = INK; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText(`Next: ${next.name}`, x + 560, ry + 30);
      ctx.fillStyle = 'rgba(244,236,216,0.72)'; ctx.font = '14px Georgia, serif';
      ctx.fillText(next.note, x + 560, ry + 54);
      button(ctx, S, x + w - 196, ry + 24, 150, 46, `Buy ${next.price}`, 'buy', cat, { primary: S.coins >= next.price, enabled: S.coins >= next.price });
    } else {
      ctx.fillStyle = GOLD; ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('BEST OWNED', x + w - 121, ry + 47);
    }
  });
  button(ctx, S, x + w - 176, y + h - 58, 140, 42, 'Close', 'panel', 'none', { primary: true });
  ctx.fillStyle = 'rgba(244,236,216,0.75)'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Sell nothing here: every catch pays its coins the moment it lands.', x + 30, y + h - 37);
}

function drawJournal(ctx, S) {
  const x = 120, y = 70, w = 1040, h = 580;
  panel(ctx, x, y, w, h, 'Catch Journal & Day Ledger',
    `Day ${S.day}: ${S.caughtToday} fish counted, worth ${S.dayWorth} coins.  ${Object.keys(S.journal).length} of ${SPECIES.length} species known.`);
  // Species grid, left.
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = x + 34 + col * 196, cy = y + 104 + row * 106;
    const known = S.journal[sp.id];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, cx, cy, 184, 96, 12); ctx.fill();
    if (known) {
      drawFish(ctx, sp, cx + 92, cy + 33, known.best, { length: 102, tailPhase: S.t * 4 + i });
      ctx.fillStyle = INK; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(sp.name, cx + 92, cy + 68);
      ctx.fillStyle = RARITY_COLOR[sp.rarity]; ctx.font = '13px Georgia, serif';
      ctx.fillText(`${RARITY[sp.rarity]} · best ${known.best.toFixed(2)} kg · x${known.count}`, cx + 92, cy + 85);
    } else {
      drawFish(ctx, sp, cx + 92, cy + 33, 1, { length: 102, silhouette: true, tailPhase: S.t * 3 + i });
      ctx.fillStyle = 'rgba(244,236,216,0.55)'; ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('???', cx + 92, cy + 68);
      ctx.font = '13px Georgia, serif';
      ctx.fillText(`${RARITY[sp.rarity]} · not yet caught`, cx + 92, cy + 85);
    }
  });
  // Today's ledger, right: what the day was worth, line by line.
  const lx = x + 640, lw = w - 674;
  ctx.fillStyle = 'rgba(255,217,122,0.09)';
  roundRect(ctx, lx, y + 104, lw, 396, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.4)'; ctx.lineWidth = 1.6;
  roundRect(ctx, lx, y + 104, lw, 396, 13); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TODAY’S LEDGER', lx + 20, y + 130);
  const rows = S.ledger.slice(-11);
  if (!rows.length) {
    ctx.fillStyle = 'rgba(244,236,216,0.7)'; ctx.font = '16px Georgia, serif';
    ctx.fillText('No fish yet. The lake is patient.', lx + 20, y + 168);
  }
  rows.forEach((entry, i) => {
    const ry = y + 162 + i * 29;
    ctx.fillStyle = RARITY_COLOR[entry.species.rarity];
    ctx.beginPath(); ctx.arc(lx + 24, ry, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.font = '16px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(`${entry.time}  ${entry.species.name}`, lx + 40, ry);
    ctx.textAlign = 'right';
    ctx.fillText(`${entry.kg.toFixed(2)} kg   ${entry.value}`, lx + lw - 18, ry);
  });
  ctx.strokeStyle = 'rgba(255,217,122,0.5)';
  ctx.beginPath(); ctx.moveTo(lx + 18, y + 458); ctx.lineTo(lx + lw - 18, y + 458); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left'; ctx.fillText('Day worth', lx + 20, y + 480);
  ctx.textAlign = 'right'; ctx.fillText(`${S.dayWorth} coins`, lx + lw - 18, y + 480);
  button(ctx, S, x + w - 176, y + h - 58, 140, 42, 'Close', 'panel', 'none', { primary: true });
  ctx.fillStyle = 'rgba(244,236,216,0.75)'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Dawn, rain and lantern light each wake different fish.', x + 30, y + h - 37);
}

function drawHelp(ctx, S) {
  const x = 290, y = 84, w = 700, h = 552;
  panel(ctx, x, y, w, h, 'How to fish Lanternwater', 'One day, three spots, twelve species, one legend.');
  const lines = [
    ['1  Aim & cast', 'Mouse picks the landing spot in the gold band. Hold SPACE or mouse to charge; release in the PERFECT band for a quiet, lucky cast.'],
    ['2  Read the bite', 'Nibbles dip the bobber a little. The real bite plunges it and shows ! — click fast; the gold centre of the ring is a perfect hook (+15% value).'],
    ['3  Fight, don’t mash', 'Hold to reel, but release the instant the fish surges or tension snaps the line. Lean with A/D or the mouse against its run. Slack line lets it shake free.'],
    ['4  Spots & hours', 'Shallows at noon, Reed Bed at dawn, Deep Drop for heavy fish. Rain and mist quicken bites; lanterns wake the dusk species.'],
    ['5  Spend & quest', 'Every catch pays coins at once. Buy rod, line, bait and lanterns in Mara’s shop (B). Finish the daily quests in the ribbon for bonuses.'],
    ['Keys', '1/2/3 spots · B shop · L journal · H help · P pause · M mute · R reel in · Esc close'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 112 + i * 72;
    ctx.fillStyle = TEAL; ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(head, x + 32, ly);
    ctx.fillStyle = INK; ctx.font = '16px Georgia, serif';
    wrapTextLeft(ctx, body, x + 32, ly + 26, w - 64, 21);
  });
  button(ctx, S, x + w - 176, y + h - 58, 140, 42, 'Close', 'panel', 'none', { primary: true });
}
function wrapTextLeft(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { ctx.fillText(line, x, yy); line = word; yy += lineHeight; }
    else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawDaySummary(ctx, S) {
  const x = 340, y = 96, w = 600, h = 500;
  panel(ctx, x, y, w, h, `Day ${S.day} is done`, 'The lanterns come on. Mara counts the creel.');
  const best = S.ledger.reduce((a, e) => (!a || e.value > a.value ? e : a), null);
  const rows = [
    ['Fish counted', `${S.caughtToday}`],
    ['What the day was worth', `${S.dayWorth} coins`],
    ['Best catch', best ? `${best.species.name}, ${best.kg.toFixed(2)} kg (${best.value})` : '—'],
    ['Species known', `${Object.keys(S.journal).length} of ${SPECIES.length}`],
    ['Coins in pocket', `${S.coins}`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 128 + i * 52;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 30, ry - 21, w - 60, 44, 10); ctx.fill();
    ctx.fillStyle = 'rgba(244,236,216,0.8)'; ctx.font = '17px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(k, x + 50, ry);
    ctx.fillStyle = GOLD; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText(v, x + w - 50, ry);
  });
  if (best) drawFish(ctx, best.species, x + w / 2, y + 428, best.kg, { length: 210, tailPhase: S.t * 5 });
  button(ctx, S, x + w / 2 - 130, y + h - 62, 260, 46, 'Sleep — start next day', 'nextDay', null, { primary: true });
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,16,26,0.5)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = INK; ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Paused — the lake waits', VIEW.w / 2, VIEW.h / 2 - 20);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Press P to fish on', VIEW.w / 2, VIEW.h / 2 + 24);
}
