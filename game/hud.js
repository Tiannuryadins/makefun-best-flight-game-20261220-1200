// hud.js — lit instruments and mission furniture: airspeed, altimeter,
// variometer and compass dials, throttle/fuel/hull bars, the objective
// panel, a valley minimap, warnings, title, upgrade and debrief screens.

import { compassPoint, STALL_SPEED_KMH } from './flight-model.js';
import { objectiveLine } from './missions.js';

const INK = '#eaf6ff';
const DIM = 'rgba(190,220,245,0.78)';
const GREEN = '#7dffce';
const AMBER = '#ffb35c';
const RED = '#ff6b6b';

export function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(6,16,30,${alpha})`;
  ctx.strokeStyle = 'rgba(125,220,255,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTopBar(ctx, plane, sortie, state) {
  panel(ctx, 286, 14, 708, 58);
  ctx.textAlign = 'center';
  const cells = [
    ['ALTITUDE', `${Math.round(plane.altitude).toLocaleString('en-US')} m`],
    ['AIRSPEED', `${Math.round(plane.speed)} km/h`],
    ['HEADING', `${String(Math.round(plane.heading)).padStart(3, '0')}° ${compassPoint(plane.heading)}`],
    ['VARIO', `${plane.verticalSpeed >= 0 ? '+' : ''}${plane.verticalSpeed.toFixed(1)} m/s`],
    ['SCORE', `${sortie.score}`],
  ];
  cells.forEach(([label, value], i) => {
    const x = 356 + i * 142;
    ctx.fillStyle = DIM;
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(label, x, 36);
    ctx.fillStyle = label === 'VARIO' && plane.verticalSpeed > 0.4 ? GREEN : INK;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(value, x, 64);
  });
  ctx.fillStyle = GREEN;
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.title, 22, 34);
  ctx.fillStyle = DIM;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(sortie.valley.name, 22, 54);
}

export function drawGauges(ctx, plane) {
  panel(ctx, 16, 96, 196, 424);
  dial(ctx, 114, 172, 62, plane.speed / 280, 'AIRSPEED', `${Math.round(plane.speed)}`,
    plane.speed < STALL_SPEED_KMH ? RED : GREEN, STALL_SPEED_KMH / 280);
  dial(ctx, 114, 312, 62, (plane.altitude % 1000) / 1000, 'ALTIMETER',
    `${Math.round(plane.altitude)}m`, '#8fd8ff', null);
  // Variometer: a centred needle, green up, red down.
  dial(ctx, 70, 438, 40, 0.5 + plane.verticalSpeed / 24, 'VARIO',
    `${plane.verticalSpeed >= 0 ? '+' : ''}${plane.verticalSpeed.toFixed(1)}`,
    plane.verticalSpeed >= 0 ? GREEN : RED, null);
  drawCompass(ctx, 158, 438, 40, plane.heading);
  // Artificial horizon strip under the dials.
  ctx.save();
  ctx.translate(114, 482);
  ctx.rotate(-plane.bank * 0.42);
  ctx.fillStyle = '#2c6ea8';
  ctx.fillRect(-72, -16 - plane.pitch * 12, 144, 16 + plane.pitch * 12);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-72, -plane.pitch * 12, 144, 16);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-72, -plane.pitch * 12); ctx.lineTo(72, -plane.pitch * 12); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(78, 482); ctx.lineTo(104, 482); ctx.lineTo(114, 492); ctx.lineTo(124, 482); ctx.lineTo(150, 482);
  ctx.stroke();
}

function dial(ctx, x, y, r, fraction, label, value, colour, redFrom) {
  ctx.fillStyle = 'rgba(10,24,42,0.95)';
  ctx.strokeStyle = 'rgba(160,220,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill(); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    const inner = i % 5 === 0 ? r - 13 : r - 8;
    ctx.strokeStyle = redFrom !== null && i / 10 < redFrom ? RED : DIM;
    ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14)); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.29); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = DIM; ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillText(label, x, y + r - 22);
  ctx.fillStyle = INK; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(value, x, y + r - 4);
}

function drawCompass(ctx, x, y, r, heading) {
  ctx.fillStyle = 'rgba(10,24,42,0.95)';
  ctx.strokeStyle = 'rgba(160,220,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const points = ['N', 'E', 'S', 'W'];
  points.forEach((p, i) => {
    const a = (i * 90 - heading) * Math.PI / 180 - Math.PI / 2;
    ctx.fillStyle = p === 'N' ? RED : INK;
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(p, x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13));
  });
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(x - 6, y - r + 2); ctx.lineTo(x + 6, y - r + 2); ctx.lineTo(x, y - r + 13); ctx.closePath(); ctx.fill();
  ctx.textBaseline = 'alphabetic';
}

export function drawMissionPanel(ctx, plane, sortie, state) {
  panel(ctx, 1006, 96, 258, 432);
  ctx.textAlign = 'left';
  ctx.fillStyle = GREEN;
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText('SORTIE OBJECTIVES', 1024, 124);
  sortie.objectives.forEach((o, i) => {
    const y = 152 + i * 30;
    ctx.fillStyle = o.done ? GREEN : 'rgba(190,220,245,0.5)';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(o.done ? '✓' : '○', 1024, y);
    ctx.fillStyle = o.done ? DIM : INK;
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillText(o.label, 1048, y);
  });
  const ringsDone = sortie.rings.filter((r) => r.taken).length;
  ctx.fillStyle = DIM; ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`Rings ${ringsDone}/${sortie.rings.length}   Combo ×${Math.max(1, sortie.ringCombo)}`, 1024, 152 + sortie.objectives.length * 30 + 8);
  ctx.fillText(`Photos ${sortie.photos}   G-load ${plane.gLoad.toFixed(1)}g`, 1024, 152 + sortie.objectives.length * 30 + 30);
  if (sortie.whale) {
    ctx.fillText(`Whale escort ${Math.min(20, Math.floor(sortie.whale.escorted))}s / 20s`, 1024, 152 + sortie.objectives.length * 30 + 52);
  }
  ctx.fillStyle = AMBER; ctx.font = '700 13.5px system-ui, sans-serif';
  wrapText(ctx, `▸ ${objectiveLine(sortie)}`, 1024, 392, 224, 18);
  drawMinimap(ctx, plane, sortie, 1024, 428, 222, 74);
  if (state.message) {
    panel(ctx, 390, 88, 500, 44, 0.72);
    ctx.textAlign = 'center';
    ctx.fillStyle = AMBER; ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(state.message, 640, 117);
  }
}

export function drawMinimap(ctx, plane, sortie, x, y, w, h) {
  panel(ctx, x - 6, y - 20, w + 12, h + 30, 0.55);
  ctx.fillStyle = DIM; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('VALLEY MAP · N UP', x, y - 7);
  ctx.strokeStyle = 'rgba(125,220,255,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + h);
  ctx.quadraticCurveTo(x + w * 0.34, y + h * 0.5, x + w * 0.52, y + 4);
  ctx.stroke();
  const plot = (wx, wd, colour, r) => {
    const px = x + w / 2 + wx / 2200 * w;
    const py = y + h - Math.max(0, Math.min(1, wd / 18000)) * h;
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
  };
  for (const t of sortie.thermals) plot(t.x, t.distance, 'rgba(125,255,206,0.8)', 3.4);
  for (const r of sortie.rings) plot(r.x, r.distance, r.taken ? '#3f7d63' : '#ffe9a8', 3);
  for (const s of sortie.storms) plot(s.x, s.distance, AMBER, 4.4);
  if (sortie.whale) plot(sortie.whale.x, sortie.whale.distance, '#8fd8ff', 4);
  plot(sortie.runway.x, sortie.runway.distance, '#ffffff', 4.6);
  // The glider as a triangle, ringed.
  const px = x + w / 2 + plane.x / 2200 * w;
  const py = y + h - Math.max(0, Math.min(1, plane.distance / 18000)) * h;
  ctx.strokeStyle = GREEN; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(px, py, 8, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px - 4.5, py + 5); ctx.lineTo(px + 4.5, py + 5); ctx.closePath(); ctx.fill();
}

export function drawBottomBars(ctx, plane, state) {
  panel(ctx, 286, 636, 708, 68);
  bar(ctx, 312, 652, 164, 'THROTTLE', plane.throttle, AMBER);
  bar(ctx, 312, 682, 164, 'FUEL', plane.fuel / 100, plane.fuel < 22 ? RED : '#8fd8ff');
  bar(ctx, 532, 652, 164, 'HULL', plane.hull / 100, plane.hull < 35 ? RED : GREEN);
  const varioLabel = state.installed.includes('vario')
    ? `THERMAL CORE +${plane.inThermal.toFixed(1)} m/s`
    : 'THERMAL LIFT';
  bar(ctx, 532, 682, 164, varioLabel, Math.min(1, plane.inThermal / 7), GREEN);
  ctx.textAlign = 'left';
  ctx.fillStyle = plane.gearDown ? GREEN : DIM;
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText(plane.gearDown ? 'GEAR ▼ DOWN' : 'GEAR ▲ UP (G)', 786, 664);
  ctx.fillStyle = plane.airbrake ? AMBER : DIM;
  ctx.fillText(plane.airbrake ? 'AIRBRAKE OUT' : 'AIRBRAKE (B)', 786, 690);
  ctx.fillStyle = DIM; ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.controlsHint, 640, 626);
}

function bar(ctx, x, y, w, label, fraction, colour) {
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM; ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.fillText(label, x, y - 3);
  ctx.fillStyle = 'rgba(20,40,64,0.9)';
  roundRect(ctx, x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = colour;
  if (fraction > 0.01) { roundRect(ctx, x, y, Math.max(10, w * Math.min(1, fraction)), 11, 5); ctx.fill(); }
  ctx.fillStyle = INK; ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText(`${Math.round(Math.min(1, fraction) * 100)}%`, x + w + 8, y + 10);
}

export function drawWarnings(ctx, plane, time) {
  const warnings = [];
  if (plane.spinning) warnings.push(['SPIN — CENTRE STICK, NOSE DOWN', RED]);
  else if (plane.stalled) warnings.push(['STALL — LOWER THE NOSE', RED]);
  if (plane.fuel <= 0) warnings.push(['FUEL EMPTY — GLIDE TO THE RUNWAY', AMBER]);
  else if (plane.fuel < 18) warnings.push(['LOW FUEL', AMBER]);
  if (plane.hull < 32) warnings.push(['HULL CRITICAL', RED]);
  warnings.forEach(([text, colour], i) => {
    if ((time * 2 + i) % 2 > 1.55) return;
    panel(ctx, 440, 140 + i * 46, 400, 38, 0.78);
    ctx.textAlign = 'center';
    ctx.fillStyle = colour; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(text, 640, 165 + i * 46);
  });
}

export function drawTitleScreen(ctx, sortie, state) {
  ctx.fillStyle = 'rgba(4,10,22,0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('A NIGHT MOTOGLIDER OVER THE AURORA VALLEYS', 640, 128);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 74px system-ui, sans-serif';
  ctx.fillText('AURORA THERMAL', 640, 196);
  ctx.fillText('SHEPHERD', 640, 268);
  ctx.fillStyle = INK; ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Ride green thermals · thread aurora rings · escort the sky-whale', 640, 312);
  ctx.fillText('photograph storm cells · land on the moonlit runway', 640, 340);
  panel(ctx, 340, 372, 600, 168, 0.72);
  ctx.textAlign = 'left';
  ctx.fillStyle = GREEN; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(sortie.valley.name, 372, 404);
  ctx.fillStyle = INK; ctx.font = '600 16px system-ui, sans-serif';
  wrapText(ctx, sortie.valley.briefing, 372, 432, 536, 22);
  ctx.fillStyle = DIM; ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.fillText('← → bank    ↑ ↓ pitch    SHIFT / CTRL throttle', 372, 486);
  ctx.fillText('G gear    B airbrake    P photograph    mouse steers too', 372, 512);
  ctx.textAlign = 'center';
  ctx.fillStyle = AMBER; ctx.font = '900 25px system-ui, sans-serif';
  if ((state.time % 1.6) < 1.15) ctx.fillText('PRESS ENTER TO FLY', 640, 592);
  ctx.fillStyle = DIM; ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('5 valleys · 8 upgrades · stall, spin, ridge lift, gusts, fuel and hull decisions', 640, 626);
}

export function drawUpgradeScreen(ctx, choices, state) {
  ctx.fillStyle = 'rgba(4,10,22,0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('SORTIE COMPLETE — THE WORKSHOP CREW ROLLS OUT', 640, 118);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText('CHOOSE ONE UPGRADE', 640, 170);
  choices.forEach((u, i) => {
    const x = 170 + i * 330;
    const hovered = state.hoverUpgrade === i;
    panel(ctx, x, 226, 300, 300, hovered ? 0.92 : 0.78);
    ctx.strokeStyle = hovered ? GREEN : 'rgba(125,220,255,0.35)';
    ctx.lineWidth = hovered ? 3 : 1.5;
    roundRect(ctx, x, 226, 300, 300, 12); ctx.stroke();
    ctx.fillStyle = AMBER; ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(`${i + 1}`, x + 150, 300);
    ctx.fillStyle = INK; ctx.font = '800 21px system-ui, sans-serif';
    wrapText(ctx, u.name, x + 150, 356, 250, 26, true);
    ctx.fillStyle = DIM; ctx.font = '600 16px system-ui, sans-serif';
    wrapText(ctx, u.text, x + 150, 430, 248, 23, true);
    ctx.fillStyle = GREEN; ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`PRESS ${i + 1} OR CLICK`, x + 150, 492);
  });
  ctx.fillStyle = DIM; ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`Installed so far: ${state.installed.length ? state.installed.join(' · ') : 'none yet'}`, 640, 586);
}

export function drawDebrief(ctx, result, sortie, state) {
  panel(ctx, 330, 168, 620, 372, 0.88);
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(sortie.valley.name, 640, 212);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(result.label, 640, 272);
  ctx.fillStyle = AMBER; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`LANDING ${result.score} / 100`, 640, 322);
  ctx.fillStyle = INK; ctx.font = '600 17px system-ui, sans-serif';
  const rings = sortie.rings.filter((r) => r.taken).length;
  ctx.fillText(`Rings ${rings}/${sortie.rings.length} · Photos ${sortie.photos} · Score ${sortie.score}`, 640, 366);
  ctx.fillText(result.reasons.length ? `Notes: ${result.reasons.join(', ')}` : 'The tower crew applauds. Quietly, it is night.', 640, 398);
  ctx.fillStyle = DIM; ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(state.nextLine, 640, 448);
  ctx.fillStyle = AMBER; ctx.font = '900 22px system-ui, sans-serif';
  if ((state.time % 1.6) < 1.15) ctx.fillText('PRESS ENTER', 640, 500);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, centred = false) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  const align = ctx.textAlign;
  if (centred) ctx.textAlign = 'center';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word; cy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  ctx.textAlign = align;
  return cy;
}
