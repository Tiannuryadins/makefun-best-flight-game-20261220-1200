// aircraft.js — the motorglider in chase view: long sailplane wings, lit
// canopy, spinning prop, nav lights, gear and airbrakes that visibly move.

export function drawMotorglider(ctx, plane, time, cx, cy, scale) {
  const bank = plane.bank;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(time * 2.1) * 3);
  ctx.rotate(bank * 0.42);
  ctx.scale(scale, scale * (1 - Math.abs(plane.pitch) * 0.08));

  // Wingtip vapour trails when pulling G in a thermal turn.
  if (Math.abs(bank) > 0.45 && plane.speed > 105) {
    ctx.strokeStyle = 'rgba(230,248,255,0.4)';
    ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 330, 6);
      ctx.quadraticCurveTo(side * 360, 74, side * 330, 168);
      ctx.stroke();
    }
  }

  // Long tapered wings with aurora-green tips and ailerons that deflect.
  for (const side of [-1, 1]) {
    const wing = ctx.createLinearGradient(0, 0, side * 340, 0);
    wing.addColorStop(0, '#e8f2fb');
    wing.addColorStop(0.72, '#b9d2e8');
    wing.addColorStop(1, '#37d99a');
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(side * 26, -16);
    ctx.lineTo(side * 338, 2 - Math.abs(bank) * side * 8);
    ctx.lineTo(side * 344, 14);
    ctx.lineTo(side * 30, 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,90,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Aileron deflection opposite on each wing.
    ctx.fillStyle = '#8fb4d4';
    ctx.save();
    ctx.translate(side * 252, 12);
    ctx.rotate(side * bank * 0.24);
    ctx.fillRect(side > 0 ? 0 : -72, 0, 72, 11);
    ctx.restore();
    // Airbrake paddles pop up from the wing when deployed.
    if (plane.airbrake) {
      ctx.fillStyle = '#ffb35c';
      ctx.fillRect(side * 150 - 26, -34, 52, 30);
      ctx.strokeStyle = '#7a4a12';
      ctx.strokeRect(side * 150 - 26, -34, 52, 30);
    }
    // Registration letters along the wing.
    ctx.fillStyle = 'rgba(18,52,84,0.85)';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(side * 168, 13);
    ctx.fillText('AURORA-7', 0, 0);
    ctx.restore();
  }

  // Tailplane and fin with a crescent-moon badge.
  ctx.fillStyle = '#cfe2f2';
  ctx.beginPath();
  ctx.moveTo(-96, 104); ctx.lineTo(96, 104); ctx.lineTo(78, 122); ctx.lineTo(-78, 122);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d5f8a';
  ctx.beginPath();
  ctx.moveTo(-13, 62); ctx.lineTo(4, -6); ctx.lineTo(24, 58); ctx.lineTo(24, 116); ctx.lineTo(-13, 116);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(7, 42, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#1d5f8a';
  ctx.beginPath(); ctx.arc(12, 38, 9.5, 0, 6.29); ctx.fill();

  // Fuselage: teardrop body, cheatline stripe, exhaust and cooling slots.
  const body = ctx.createLinearGradient(0, -78, 0, 128);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.42, '#dbeaf6');
  body.addColorStop(1, '#93b4cf');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.quadraticCurveTo(42, -72, 44, -6);
  ctx.quadraticCurveTo(42, 66, 17, 122);
  ctx.lineTo(-17, 122);
  ctx.quadraticCurveTo(-42, 66, -44, -6);
  ctx.quadraticCurveTo(-42, -72, 0, -96);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,60,90,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#37d99a';
  ctx.beginPath();
  ctx.moveTo(-44, 30); ctx.quadraticCurveTo(0, 48, 44, 30);
  ctx.lineTo(42, 52); ctx.quadraticCurveTo(0, 70, -42, 52);
  ctx.closePath(); ctx.fill();

  // Lit canopy with the pilot's helmet and a glowing instrument coaming.
  const canopy = ctx.createLinearGradient(0, -84, 0, -8);
  canopy.addColorStop(0, '#bfeaff');
  canopy.addColorStop(0.55, '#3d7fb8');
  canopy.addColorStop(1, '#173d63');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.moveTo(0, -88);
  ctx.quadraticCurveTo(31, -70, 30, -26);
  ctx.quadraticCurveTo(28, 2, 0, 8);
  ctx.quadraticCurveTo(-28, 2, -30, -26);
  ctx.quadraticCurveTo(-31, -70, 0, -88);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -34, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#20344c';
  ctx.fillRect(-11, -40, 22, 7);
  ctx.fillStyle = 'rgba(125,255,206,0.95)';
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * 9 - 3, -6, 6, 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-17, -74); ctx.quadraticCurveTo(-24, -40, -16, -14); ctx.stroke();

  // Propeller disc, blurred by throttle, spinner at the nose.
  if (plane.throttle > 0.03 && plane.fuel > 0) {
    ctx.fillStyle = `rgba(220,238,255,${0.10 + plane.throttle * 0.16})`;
    ctx.beginPath(); ctx.ellipse(0, -98, 54, 13, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(240,250,255,0.55)';
    ctx.lineWidth = 4;
    const a = time * (14 + plane.throttle * 46);
    for (const off of [0, Math.PI]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(a + off) * 50, -98 + Math.sin(a + off) * 11);
      ctx.lineTo(-Math.cos(a + off) * 50, -98 - Math.sin(a + off) * 11);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffb35c';
  ctx.beginPath(); ctx.ellipse(0, -98, 11, 8, 0, 0, 6.29); ctx.fill();

  // Landing gear swings down with wheel spats; up, only doors show.
  if (plane.gearDown) {
    ctx.strokeStyle = '#33475e';
    ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 24, 74); ctx.lineTo(side * 44, 122); ctx.stroke();
      ctx.fillStyle = '#16222e';
      ctx.beginPath(); ctx.ellipse(side * 46, 132, 13, 17, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#cfe2f2';
      ctx.beginPath(); ctx.arc(side * 46, 132, 5.5, 0, 6.29); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(0, -30); ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(40,70,100,0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-30, 66, 24, 34);
    ctx.strokeRect(6, 66, 24, 34);
  }

  // Navigation lights: red left, green right, white strobe on the tail.
  const strobe = (time % 1.1) < 0.09;
  glowDot(ctx, -342, 9, '#ff5252', 9);
  glowDot(ctx, 342, 9, '#52ff8a', 9);
  glowDot(ctx, 0, 120, strobe ? '#ffffff' : 'rgba(255,255,255,0.35)', strobe ? 13 : 6);
  glowDot(ctx, 0, 44, (time % 1.6) < 0.16 ? '#ff5252' : 'rgba(255,82,82,0.3)', 7);
  ctx.restore();
}

function glowDot(ctx, x, y, colour, r) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r * 2.6);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, 6.29); ctx.fill();
}

// Cockpit coaming for the instrument close-up shot: glareshield, six lit
// gauges and a yoke, drawn over the same world.
export function drawCockpitFrame(ctx, plane, time) {
  ctx.fillStyle = 'rgba(10,18,30,0.96)';
  ctx.beginPath();
  ctx.moveTo(0, 720); ctx.lineTo(0, 560);
  ctx.quadraticCurveTo(640, 470, 1280, 560);
  ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(125,255,206,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 560); ctx.quadraticCurveTo(640, 470, 1280, 560); ctx.stroke();
  // Side pillars.
  ctx.fillStyle = 'rgba(10,18,30,0.92)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(86, 0); ctx.lineTo(150, 580); ctx.lineTo(0, 620); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 0); ctx.lineTo(1194, 0); ctx.lineTo(1130, 580); ctx.lineTo(1280, 620); ctx.closePath(); ctx.fill();
  // Yoke between the pilot's knees.
  ctx.save();
  ctx.translate(640, 676); ctx.rotate(plane.bank * 0.5);
  ctx.strokeStyle = '#2c4258'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-96, -22); ctx.quadraticCurveTo(0, 26, 96, -22); ctx.stroke();
  ctx.fillStyle = '#37d99a';
  ctx.beginPath(); ctx.arc(0, 8, 15, 0, 6.29); ctx.fill();
  ctx.restore();
  // Six lit dials across the glareshield: speed, altitude, vario, heading,
  // fuel and hull, each with its own needle.
  const dials = [
    ['SPEED', plane.speed / 280, `${Math.round(plane.speed)}`],
    ['ALT', (plane.altitude % 1000) / 1000, `${Math.round(plane.altitude)}`],
    ['VARIO', 0.5 + plane.verticalSpeed / 24, `${plane.verticalSpeed.toFixed(1)}`],
    ['HDG', plane.heading / 360, `${Math.round(plane.heading)}°`],
    ['FUEL', Math.min(1, plane.fuel / 100), `${Math.round(Math.min(100, plane.fuel))}%`],
    ['HULL', plane.hull / 100, `${Math.round(plane.hull)}%`],
  ];
  dials.forEach(([label, fraction, value], i) => {
    const x = 368 + i * 109;
    const y = 604 + Math.abs(i - 2.5) * 7;
    ctx.fillStyle = 'rgba(12,28,48,0.98)';
    ctx.strokeStyle = 'rgba(125,255,206,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 42, 0, 6.29); ctx.fill(); ctx.stroke();
    for (let tick = 0; tick <= 8; tick++) {
      const a = Math.PI * 0.75 + tick * Math.PI * 1.5 / 8;
      ctx.strokeStyle = 'rgba(190,220,245,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 33, y + Math.sin(a) * 33);
      ctx.lineTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38);
      ctx.stroke();
    }
    const needle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
    ctx.strokeStyle = '#7dffce';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(needle) * 30, y + Math.sin(needle) * 30);
    ctx.stroke();
    ctx.fillStyle = '#eaf6ff';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.29); ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(190,220,245,0.85)';
    ctx.font = '700 9.5px system-ui, sans-serif';
    ctx.fillText(label, x, y + 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(value, x, y + 37);
  });
  ctx.fillStyle = 'rgba(255,209,102,0.9)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText((time % 2) < 1 ? '● REC AURORA CAM' : '○ REC AURORA CAM', 640, 540);
}
