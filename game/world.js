// world.js — the night valley: aurora ribbons, star field, moon, layered
// snow ridges, pine forest, a frozen lake, village lights and the runway.
// Everything is drawn with canvas paths; there are no image assets.

import { mulberry } from './missions.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HORIZON_Y = 452;

// Deterministic ridge profile shared by the flight model (ridge lift) and
// the renderer, so the lift band sits where the slope is drawn.
export function terrainHeight(x) {
  const edge = Math.pow(Math.abs(x) / 1000, 2.2) * 1500;
  return 620 + edge + Math.sin(x * 0.004) * 90 + Math.sin(x * 0.013) * 38;
}

// Chase-camera projection: world metres to screen pixels.
export function project(plane, x, altitude, distance) {
  const dz = distance - plane.distance;
  if (dz < -260) return null;
  const scale = 1050 / (Math.max(dz, -240) + 1050);
  return {
    x: VIEW_W / 2 + (x - plane.x) * scale * 0.92,
    y: HORIZON_Y - (altitude - plane.altitude) * scale * 0.5 + (1 - scale) * 34,
    scale,
    dz,
  };
}

export function drawSky(ctx, palette, time, seed) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 120);
  grad.addColorStop(0, palette[0]);
  grad.addColorStop(0.62, palette[1]);
  grad.addColorStop(1, '#2a4a72');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const rand = mulberry(seed * 31 + 7);
  for (let i = 0; i < 260; i++) {
    const sx = rand() * VIEW_W;
    const sy = rand() * 400;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.fillStyle = `rgba(230,244,255,${0.25 + tw * 0.6})`;
    const r = rand() < 0.08 ? 2.1 : 1.15;
    ctx.fillRect(sx, sy, r, r);
  }

  // Moon with a halo and craters, upper right.
  const mx = 1092, my = 104;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 130);
  halo.addColorStop(0, 'rgba(240,248,255,0.5)');
  halo.addColorStop(1, 'rgba(240,248,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 140, my - 140, 280, 280);
  ctx.fillStyle = '#f4f8ff';
  ctx.beginPath(); ctx.arc(mx, my, 34, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(170,190,215,0.55)';
  for (const [cx, cy, cr] of [[-11, -6, 7], [9, 10, 5.5], [13, -13, 4], [-4, 15, 4.5]]) {
    ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, 6.29); ctx.fill();
  }
  drawAuroraRibbons(ctx, palette[2], time);
}

export function drawAuroraRibbons(ctx, accent, time) {
  const ribbons = [
    { base: 96, amp: 46, width: 92, colour: 'rgba(90,255,190,', speed: 0.16 },
    { base: 150, amp: 58, width: 130, colour: 'rgba(70,220,255,', speed: 0.11 },
    { base: 62, amp: 34, width: 64, colour: 'rgba(190,130,255,', speed: 0.21 },
  ];
  for (const r of ribbons) {
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      for (let x = -40; x <= VIEW_W + 40; x += 32) {
        const y = r.base
          + Math.sin(x * 0.0038 + time * r.speed + layer * 0.7) * r.amp
          + Math.sin(x * 0.011 - time * r.speed * 1.7) * 16
          + layer * 22;
        if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let x = VIEW_W + 40; x >= -40; x -= 32) {
        const y = r.base + r.width + layer * 26
          + Math.sin(x * 0.0038 + time * r.speed + layer * 0.7) * r.amp;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = `${r.colour}${0.10 - layer * 0.026})`;
      ctx.fill();
    }
    // Vertical rays hanging from the brightest ribbon.
    ctx.strokeStyle = `${r.colour}0.13)`;
    ctx.lineWidth = 5;
    for (let x = 30; x < VIEW_W; x += 46) {
      const top = r.base + Math.sin(x * 0.0038 + time * r.speed) * r.amp;
      ctx.beginPath();
      ctx.moveTo(x, top + 8);
      ctx.lineTo(x - 14, top + r.width + 46 + Math.sin(time + x) * 12);
      ctx.stroke();
    }
  }
  ctx.fillStyle = accent;
}

export function drawTerrain(ctx, plane, time, seed) {
  // Far ridge, mid ridge, then the valley floor the pilot actually flies.
  drawRidge(ctx, plane, 0.12, 300, '#1b2c50', '#cfe4ff', seed + 3);
  drawRidge(ctx, plane, 0.28, 392, '#16283f', '#b9d6f2', seed + 11);

  const floor = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW_H);
  floor.addColorStop(0, '#274b63');
  floor.addColorStop(0.35, '#1d3a4a');
  floor.addColorStop(1, '#10242f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, HORIZON_Y, VIEW_W, VIEW_H - HORIZON_Y);

  // Snowfield streaks rushing past sell the speed.
  ctx.strokeStyle = 'rgba(215,238,255,0.20)';
  ctx.lineWidth = 2;
  const rand = mulberry(seed * 13 + 5);
  for (let i = 0; i < 46; i++) {
    const lane = rand() * 2 - 1;
    const phase = (rand() + plane.distance * 0.00016) % 1;
    const y = HORIZON_Y + 14 + phase * phase * 250;
    const x = VIEW_W / 2 + lane * (120 + phase * 780) - plane.x * 0.16 * phase;
    const len = 14 + phase * 92;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - lane * len * 0.24, y + len * 0.16); ctx.stroke();
  }

  drawFrozenLake(ctx, plane);
  drawVillageLights(ctx, plane, seed, time);
  drawPineForest(ctx, plane, seed);
}

function drawRidge(ctx, plane, parallax, baseY, colour, snow, seed) {
  const rand = mulberry(seed * 101);
  const peaks = [];
  for (let i = 0; i <= 16; i++) peaks.push(30 + rand() * 88);
  const shift = ((plane.distance * parallax * 0.02 + plane.x * parallax * 0.4) % 160 + 160) % 160;
  ctx.beginPath();
  ctx.moveTo(-180, HORIZON_Y + 6);
  for (let i = 0; i <= 16; i++) {
    const x = -180 + i * 104 - shift;
    const y = baseY - peaks[i] + (plane.altitude - 1450) * parallax * 0.05;
    ctx.lineTo(x, y);
    ctx.lineTo(x + 52, baseY - peaks[i] * 0.34);
  }
  ctx.lineTo(VIEW_W + 180, HORIZON_Y + 6);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  // Snow caps on the high points.
  ctx.fillStyle = snow;
  for (let i = 0; i <= 16; i++) {
    if (peaks[i] < 78) continue;
    const x = -180 + i * 104 - shift;
    const y = baseY - peaks[i] + (plane.altitude - 1450) * parallax * 0.05;
    ctx.beginPath();
    ctx.moveTo(x - 17, y + 24); ctx.lineTo(x, y); ctx.lineTo(x + 17, y + 24);
    ctx.lineTo(x + 6, y + 17); ctx.lineTo(x, y + 25); ctx.lineTo(x - 7, y + 16);
    ctx.closePath(); ctx.fill();
  }
}

function drawFrozenLake(ctx, plane) {
  const p = project(plane, -430, 640, plane.distance + 2600);
  if (!p) return;
  const w = 620 * p.scale, h = 92 * p.scale;
  const grad = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, w / 2);
  grad.addColorStop(0, 'rgba(180,230,255,0.85)');
  grad.addColorStop(0.7, 'rgba(110,180,230,0.55)');
  grad.addColorStop(1, 'rgba(90,150,210,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 66 * p.scale, w / 2, h / 2, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.32, p.y + 66 * p.scale + i * h * 0.16);
    ctx.lineTo(p.x + w * 0.3, p.y + 58 * p.scale + i * h * 0.19);
    ctx.stroke();
  }
}

function drawVillageLights(ctx, plane, seed, time) {
  const rand = mulberry(seed * 17 + 23);
  for (let v = 0; v < 3; v++) {
    const vx = [-640, 560, 240][v];
    const vd = plane.distance + 1800 + v * 2400 - ((plane.distance + v * 977) % 2400);
    const p = project(plane, vx, 660, vd);
    if (!p || p.scale < 0.12) continue;
    for (let i = 0; i < 26; i++) {
      const hx = p.x + (rand() - 0.5) * 300 * p.scale;
      const hy = p.y + 44 * p.scale + (rand() - 0.5) * 34 * p.scale;
      const s = Math.max(2, 13 * p.scale);
      ctx.fillStyle = '#0d1c2c';
      ctx.fillRect(hx - s / 2, hy - s * 0.7, s, s * 0.75);
      ctx.beginPath();
      ctx.moveTo(hx - s * 0.62, hy - s * 0.7);
      ctx.lineTo(hx, hy - s * 1.18);
      ctx.lineTo(hx + s * 0.62, hy - s * 0.7);
      ctx.closePath(); ctx.fill();
      const flicker = 0.75 + 0.25 * Math.sin(time * 3 + i * 1.7);
      ctx.fillStyle = `rgba(255,196,92,${0.85 * flicker})`;
      ctx.fillRect(hx - s * 0.16, hy - s * 0.42, s * 0.3, s * 0.3);
    }
  }
}

function drawPineForest(ctx, plane, seed) {
  const rand = mulberry(seed * 29 + 41);
  for (let i = 0; i < 90; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const phase = (rand() + plane.distance * 0.00011) % 1;
    const y = HORIZON_Y + 26 + phase * phase * 238;
    const x = VIEW_W / 2 + side * (300 + phase * 560 + rand() * 130) - plane.x * 0.22 * phase;
    const h = 12 + phase * 64;
    ctx.fillStyle = phase > 0.72 ? '#081a1e' : '#0e2a30';
    for (let tier = 0; tier < 3; tier++) {
      const w = h * (0.52 - tier * 0.11);
      const ty = y - tier * h * 0.3;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, ty); ctx.lineTo(x, ty - h * 0.52); ctx.lineTo(x + w / 2, ty);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(220,242,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(x - h * 0.09, y - h * 1.02); ctx.lineTo(x, y - h * 1.12); ctx.lineTo(x + h * 0.09, y - h * 1.02);
    ctx.closePath(); ctx.fill();
  }
}

export function drawThermalColumns(ctx, plane, thermals, time) {
  for (const t of thermals) {
    const p = project(plane, t.x, plane.altitude, t.distance);
    if (!p || p.dz < -100 || p.dz > 9000) continue;
    const w = t.radius * p.scale * 0.92;
    const top = p.y - 300 * p.scale;
    const grad = ctx.createLinearGradient(0, top, 0, p.y + 150 * p.scale);
    grad.addColorStop(0, 'rgba(125,255,206,0)');
    grad.addColorStop(0.45, 'rgba(125,255,206,0.20)');
    grad.addColorStop(1, 'rgba(125,255,206,0.03)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y + 150 * p.scale);
    ctx.quadraticCurveTo(p.x - w * 0.28, (top + p.y) / 2, p.x - w * 0.18, top);
    ctx.lineTo(p.x + w * 0.18, top);
    ctx.quadraticCurveTo(p.x + w * 0.28, (top + p.y) / 2, p.x + w / 2, p.y + 150 * p.scale);
    ctx.closePath(); ctx.fill();
    // Rising spiral motes inside the column.
    ctx.fillStyle = 'rgba(190,255,230,0.85)';
    for (let i = 0; i < 12; i++) {
      const rise = ((time * 0.14 + i / 12) % 1);
      const ang = rise * 9 + i;
      const mx = p.x + Math.cos(ang) * w * 0.3 * (1 - rise * 0.5);
      const my = p.y + 130 * p.scale - rise * 420 * p.scale;
      ctx.beginPath(); ctx.arc(mx, my, Math.max(1.4, 3.4 * p.scale), 0, 6.29); ctx.fill();
    }
    if (p.dz > 900 && p.dz < 4600) {
      ctx.fillStyle = 'rgba(190,255,230,0.92)';
      ctx.font = `700 ${Math.max(11, 17 * p.scale)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`THERMAL +${t.strength.toFixed(1)} m/s`, p.x, top - 10);
    }
  }
}

export function drawAuroraRings(ctx, plane, rings, time) {
  for (const ring of rings) {
    const p = project(plane, ring.x, ring.altitude, ring.distance);
    if (!p || p.dz < -120 || p.dz > 9500) continue;
    const r = Math.max(7, ring.radius * p.scale * 0.92);
    const pulse = 1 + Math.sin(time * 3.2 + ring.distance * 0.01) * 0.045;
    ctx.lineWidth = Math.max(2.5, 9 * p.scale);
    ctx.strokeStyle = ring.taken ? 'rgba(140,255,190,0.35)'
      : ring.missed ? 'rgba(255,120,120,0.4)' : 'rgba(125,255,206,0.95)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * pulse, r * 0.94 * pulse, 0, 0, 6.29); ctx.stroke();
    ctx.lineWidth = Math.max(1.2, 3 * p.scale);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.86, r * 0.8, 0, 0, 6.29); ctx.stroke();
    // Guide chevrons point the way through.
    ctx.fillStyle = 'rgba(220,255,240,0.9)';
    const cs = Math.max(4, 13 * p.scale);
    ctx.beginPath();
    ctx.moveTo(p.x - cs, p.y - cs * 0.5); ctx.lineTo(p.x, p.y + cs * 0.35); ctx.lineTo(p.x + cs, p.y - cs * 0.5);
    ctx.lineTo(p.x + cs, p.y - cs * 0.05); ctx.lineTo(p.x, p.y + cs * 0.8); ctx.lineTo(p.x - cs, p.y - cs * 0.05);
    ctx.closePath(); ctx.fill();
  }
}

export function drawStormCells(ctx, plane, storms, time) {
  for (const s of storms) {
    const p = project(plane, s.x, s.altitude, s.distance);
    if (!p || p.dz < -200 || p.dz > 10000) continue;
    const r = Math.max(24, s.radius * p.scale * 0.92);
    const rand = mulberry(Math.round(s.distance));
    for (let i = 0; i < 15; i++) {
      const bx = p.x + (rand() - 0.5) * r * 1.7;
      const by = p.y - r * 0.25 + (rand() - 0.5) * r * 0.62;
      const br = r * (0.3 + rand() * 0.34);
      const g = ctx.createRadialGradient(bx, by - br * 0.3, 4, bx, by, br);
      g.addColorStop(0, 'rgba(96,104,150,0.92)');
      g.addColorStop(1, 'rgba(38,42,78,0.88)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.29); ctx.fill();
    }
    // Amber photographic halo: be inside it and press P.
    ctx.strokeStyle = s.photographed ? 'rgba(140,255,190,0.5)' : 'rgba(255,179,92,0.9)';
    ctx.lineWidth = Math.max(2, 5 * p.scale);
    ctx.setLineDash([16, 11]);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.08, r * 0.72, 0, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
    // Lightning forks and rain streaks.
    if (Math.sin(time * 2.3 + s.distance) > 0.72) {
      ctx.strokeStyle = 'rgba(255,244,190,0.95)';
      ctx.lineWidth = Math.max(1.6, 3.4 * p.scale);
      ctx.beginPath();
      let lx = p.x + (rand() - 0.5) * r;
      let ly = p.y + r * 0.1;
      ctx.moveTo(lx, ly);
      for (let seg = 0; seg < 5; seg++) {
        lx += (rand() - 0.5) * r * 0.3; ly += r * 0.17; ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(170,205,255,0.4)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 22; i++) {
      const rx = p.x + (rand() - 0.5) * r * 1.8;
      const ry = p.y + r * 0.32 + ((time * 260 + i * 37) % Math.max(20, r * 0.8));
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 17); ctx.stroke();
    }
    if (p.dz > 900 && p.dz < 5600) {
      ctx.fillStyle = 'rgba(255,205,140,0.95)';
      ctx.font = `700 ${Math.max(11, 16 * p.scale)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(s.photographed ? 'STORM PHOTOGRAPHED' : 'STORM CELL — PHOTO HALO', p.x, p.y - r * 0.86);
    }
  }
}

export function drawSkyWhale(ctx, plane, whale, time) {
  if (!whale) return;
  const p = project(plane, whale.x, whale.altitude + Math.sin(time * 0.8 + whale.phase) * 26, whale.distance);
  if (!p || p.dz < -300 || p.dz > 9000) return;
  const s = Math.max(0.22, p.scale);
  const flap = Math.sin(time * 1.6 + whale.phase) * 0.32;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);
  // Fins first, then the great luminous body.
  ctx.fillStyle = 'rgba(96,170,235,0.9)';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap));
    ctx.beginPath();
    ctx.moveTo(side * 46, 6);
    ctx.quadraticCurveTo(side * 168, 42, side * 238, 6);
    ctx.quadraticCurveTo(side * 150, -20, side * 52, -14);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const body = ctx.createLinearGradient(0, -58, 0, 62);
  body.addColorStop(0, '#bfe6ff');
  body.addColorStop(0.45, '#5f9fd8');
  body.addColorStop(1, '#2c5f96');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-252, 2);
  ctx.quadraticCurveTo(-150, -66, 30, -58);
  ctx.quadraticCurveTo(196, -48, 252, 4);
  ctx.quadraticCurveTo(190, 54, 10, 62);
  ctx.quadraticCurveTo(-168, 62, -252, 2);
  ctx.closePath(); ctx.fill();
  // Tail fluke sweeping behind.
  ctx.fillStyle = 'rgba(96,170,235,0.95)';
  ctx.save();
  ctx.translate(-246, 2); ctx.rotate(Math.sin(time * 1.6 + whale.phase + 1.2) * 0.22);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.quadraticCurveTo(-74, -58, -128, -64);
  ctx.quadraticCurveTo(-86, -8, -118, 34); ctx.quadraticCurveTo(-58, 30, 0, 12);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Belly light spots and a calm eye.
  ctx.fillStyle = 'rgba(190,255,230,0.9)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(-170 + i * 44, 34 + Math.sin(i * 1.3) * 7, 5.5, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = '#0b2038';
  ctx.beginPath(); ctx.arc(196, -14, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(199, -17, 2.6, 0, 6.29); ctx.fill();
  ctx.restore();
  if (p.dz > 200 && p.dz < 6500) {
    ctx.fillStyle = 'rgba(200,235,255,0.95)';
    ctx.font = `700 ${Math.max(11, 16 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SKY-WHALE — STAY WITH HER', p.x, p.y - 92 * s);
  }
}

export function drawRunway(ctx, plane, runway, time) {
  const p = project(plane, runway.x, runway.altitude, runway.distance);
  if (!p || p.dz < -400) return;
  const near = Math.max(0.3, Math.min(1.7, p.scale * 1.9));
  const wTop = 170 * near, wBottom = 620 * near * near + 110;
  const yTop = p.y + 58 * near;
  const yBottom = Math.min(VIEW_H + 40, yTop + 430 * near);
  const cx = p.x;
  // Approach light gantries marching toward the threshold.
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const y = yTop - 8 - t * 66 * near;
    const half = wTop * (0.42 - t * 0.16);
    ctx.fillStyle = `rgba(255,240,190,${0.95 - t * 0.35})`;
    for (const off of [-half, -half / 2, 0, half / 2, half]) {
      ctx.beginPath(); ctx.arc(cx + off, y, Math.max(1.6, 4.4 * near * (1 - t * 0.5)), 0, 6.29); ctx.fill();
    }
  }
  // The strip itself, snow swept, with centreline and threshold bars.
  ctx.beginPath();
  ctx.moveTo(cx - wTop / 2, yTop); ctx.lineTo(cx + wTop / 2, yTop);
  ctx.lineTo(cx + wBottom / 2, yBottom); ctx.lineTo(cx - wBottom / 2, yBottom);
  ctx.closePath();
  ctx.fillStyle = '#232d38'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(2, 5 * near);
  ctx.beginPath(); ctx.moveTo(cx - wTop / 2, yTop); ctx.lineTo(cx - wBottom / 2, yBottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + wTop / 2, yTop); ctx.lineTo(cx + wBottom / 2, yBottom); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 7; i++) {
    const t = i / 7;
    const y = yTop + 14 + t * (yBottom - yTop - 30);
    const w = (wTop + (wBottom - wTop) * t) * 0.045;
    const h = 12 + t * 44 * near;
    if (Math.floor(time * 1.4 + i) % 2 === 0 || near < 0.5) ctx.fillRect(cx - w / 2, y, w, h);
  }
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    ctx.fillRect(cx + i * wTop * 0.11 - 3, yTop + 4, 6, 30 * near);
  }
  // Edge lights, green threshold, red far end, PAPI boxes.
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const y = yTop + t * (yBottom - yTop);
    const half = (wTop + (wBottom - wTop) * t) / 2;
    ctx.fillStyle = i === 0 ? '#5cff9d' : i === 9 ? '#ff6b6b' : '#ffe9a8';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(cx + side * half, y, Math.max(2, 5 * near), 0, 6.29); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(220,245,255,0.96)';
  ctx.font = `800 ${Math.max(12, 21 * near)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('RUNWAY 04 · MOONLIT', cx + wTop * 1.05, yTop - 52 * near);
}
