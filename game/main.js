// main.js — AURORA THERMAL SHEPHERD. A night motorglider sortie: ride
// aurora thermals, thread rings, escort a sky-whale, photograph storm
// cells and land on a moonlit runway, across five valleys with upgrades.
// Keyboard and mouse, offline, no assets: every pixel is canvas code.

import { makeAircraft, stepFlight, gradeLanding, clamp } from './flight-model.js';
import { VALLEYS, UPGRADES, makeSortie } from './missions.js';
import {
  VIEW_W, VIEW_H, terrainHeight, drawSky, drawTerrain, drawThermalColumns,
  drawAuroraRings, drawStormCells, drawSkyWhale, drawRunway,
} from './world.js';
import { drawMotorglider, drawCockpitFrame } from './aircraft.js';
import {
  drawTopBar, drawGauges, drawMissionPanel, drawBottomBars, drawWarnings,
  drawTitleScreen, drawUpgradeScreen, drawDebrief, panel,
} from './hud.js';
import { CockpitAudio } from './audio.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const state = {
  mode: 'title', // title | flying | debrief | upgrade
  time: 0,
  title: 'AURORA THERMAL SHEPHERD',
  message: '',
  messageUntil: 0,
  controlsHint: '←→ bank · ↑↓ pitch · SHIFT/CTRL throttle · G gear · B airbrake · P photo',
  valleyIndex: 0,
  installed: [],
  hoverUpgrade: -1,
  choices: [],
  result: null,
  nextLine: '',
  cockpit: false,
  flash: 0,
  shake: 0,
};

let plane = makeAircraft();
let sortie = makeSortie(0, seed);
const audio = new CockpitAudio();
const keys = new Set();
const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, active: false, down: false };

function say(text, seconds = 3.2) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

function startSortie(valleyIndex) {
  state.valleyIndex = valleyIndex;
  sortie = makeSortie(valleyIndex, seed + valleyIndex * 13);
  plane = makeAircraft();
  if (state.installed.includes('tank')) plane.fuel = 135;
  state.mode = 'flying';
  state.cockpit = false;
  say(sortie.valley.briefing, 5);
}

function readInput() {
  let bank = 0;
  let pitch = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) bank -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) bank += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) pitch += 0.85;
  if (keys.has('ArrowDown') || keys.has('KeyS')) pitch -= 0.85;
  if (mouse.active && bank === 0 && pitch === 0) {
    bank = clamp((mouse.x - VIEW_W / 2) / 330, -1, 1);
    pitch = clamp((VIEW_H / 2 - mouse.y) / 260, -0.9, 0.9);
  }
  let throttleDelta = 0;
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) throttleDelta += 0.55;
  if (keys.has('ControlLeft') || keys.has('ControlRight')) throttleDelta -= 0.55;
  return {
    bank,
    pitch,
    throttleDelta,
    gearDown: plane.gearDown,
    airbrake: keys.has('KeyB') || plane.airbrake && shot === 'land',
  };
}

function updateFlying(dt) {
  const input = readInput();
  const storm = sortie.storms.find((s) =>
    Math.abs(s.distance - plane.distance) < s.radius
    && Math.abs(s.x - plane.x) < s.radius
    && Math.abs(s.altitude - plane.altitude) < 460);
  const env = {
    thermals: sortie.thermals,
    terrainHeight,
    time: state.time,
    distanceScale: 6,
    inStorm: Boolean(storm),
    gustAt: (distance, time) =>
      Math.sin(distance * 0.0016 + time * 0.9) * sortie.valley.wind
      + Math.sin(distance * 0.004 + time * 2.2) * sortie.valley.wind * 0.45,
  };
  const hullBefore = plane.hull;
  stepFlight(plane, input, env, dt);
  if (state.installed.includes('plating') && plane.hull < hullBefore) {
    plane.hull = hullBefore - (hullBefore - plane.hull) * 0.5;
  }
  if (state.installed.includes('winglets')) plane.altitude += dt * 0.35;
  if (state.installed.includes('prop') && plane.fuel > 0) {
    // Feathering prop: a quarter more climb for a seventh less burn.
    plane.altitude += plane.throttle * dt * 0.95;
    plane.fuel = Math.min(135, plane.fuel + plane.throttle * dt * 0.082);
  }
  if (storm) {
    state.shake = Math.min(9, state.shake + dt * 22);
    if (Math.random() < dt * 0.7) say('STORM CELL — HULL TAKING A BEATING', 1.6);
  } else {
    state.shake = Math.max(0, state.shake - dt * 16);
  }
  plane.altitude += env.gustAt(plane.distance, state.time) * dt * 0.55;

  updateWhale(dt);
  checkObjectives();
  checkTouchdown();
  audio.update(plane, state.time);
}

function updateWhale(dt) {
  const whale = sortie.whale;
  if (!whale) return;
  whale.distance += dt * 118;
  whale.x += Math.sin(state.time * 0.22 + whale.phase) * dt * 26;
  whale.x = clamp(whale.x, -640, 640);
  whale.altitude += Math.sin(state.time * 0.5 + whale.phase) * dt * 7;
  const near = Math.abs(whale.x - plane.x) < (state.installed.includes('whistle') ? 560 : 430)
    && Math.abs(whale.altitude - plane.altitude) < 300
    && whale.distance - plane.distance > -260
    && whale.distance - plane.distance < 1050;
  if (near && state.mode === 'flying') {
    whale.escorted += dt;
    if (Math.floor(whale.escorted) % 5 === 0 && whale.escorted % 1 < dt) {
      sortie.score += state.installed.includes('whistle') ? 40 : 25;
      say(`ESCORTING THE SKY-WHALE · ${Math.floor(whale.escorted)}s`, 1.8);
    }
  }
}

function completeObjective(id, points, text) {
  const objective = sortie.objectives.find((o) => o.id === id);
  if (objective && !objective.done) {
    objective.done = true;
    sortie.score += points;
    say(text, 3.6);
  }
}

function checkObjectives() {
  if (plane.altitude >= 2400) {
    completeObjective('climb', 300, 'THERMAL CLIMB COMPLETE · +300');
  }
  for (const ring of sortie.rings) {
    if (ring.taken || ring.missed) continue;
    if (plane.distance >= ring.distance) {
      const through = Math.abs(plane.x - ring.x) < ring.radius + 46
        && Math.abs(plane.altitude - ring.altitude) < ring.radius + 46;
      if (through) {
        ring.taken = true;
        sortie.ringCombo += 1;
        const points = 120 * sortie.ringCombo;
        sortie.score += points;
        audio.chime(sortie.ringCombo);
        say(`AURORA RING · COMBO ×${sortie.ringCombo} · +${points}`, 2.4);
      } else {
        ring.missed = true;
        sortie.ringCombo = 0;
        say('RING MISSED — COMBO LOST', 2.2);
      }
    }
  }
  if (sortie.rings.every((r) => r.taken || r.missed)
    && sortie.rings.filter((r) => r.taken).length >= Math.ceil(sortie.rings.length * 0.6)) {
    completeObjective('rings', 250, 'RING COURSE FLOWN · +250');
  }
  if (sortie.whale && sortie.whale.escorted >= 20) {
    completeObjective('whale', 350, 'SKY-WHALE SHEPHERDED HOME · +350');
  }
  if (sortie.storms.some((s) => s.photographed)) {
    completeObjective('photo', 0, 'STORM PHOTOGRAPH IN THE LEDGER');
  }
  const runwayDz = sortie.runway.distance - plane.distance;
  if (runwayDz < 2600 && runwayDz > 2300) {
    say('RUNWAY 04 AHEAD — GEAR DOWN (G), SPEED UNDER 128', 4);
  }
}

function takePhotograph() {
  const storm = sortie.storms.find((s) => !s.photographed
    && Math.abs(s.distance - plane.distance) < 820
    && Math.abs(s.x - plane.x) < s.radius + 120
    && Math.abs(s.altitude - plane.altitude) < 520);
  state.flash = 1;
  audio.shutter();
  if (storm) {
    storm.photographed = true;
    sortie.photos += 1;
    const points = state.installed.includes('camera') ? 600 : 300;
    sortie.score += points;
    say(`STORM CELL PHOTOGRAPHED · +${points}`, 3.4);
  } else {
    say('NO STORM IN FRAME — FLY INTO THE AMBER HALO', 2.4);
  }
}

function checkTouchdown() {
  if (state.mode !== 'flying') return;
  const runway = sortie.runway;
  const nearRunway = Math.abs(plane.distance - runway.distance) < 1900
    && Math.abs(plane.x - runway.x) < 420;
  if (plane.altitude <= runway.altitude + 26 && nearRunway && plane.distance > runway.distance - 1900) {
    finishSortie(gradeLanding(plane, runway));
    return;
  }
  const ground = terrainHeight(plane.x) + 18;
  if (plane.altitude <= ground && plane.distance > 700) {
    plane.hull = Math.max(0, plane.hull - 46);
    finishSortie({
      score: 8,
      label: 'SNOWFIELD ARRIVAL',
      reasons: ['terrain reached before the runway'],
    });
    return;
  }
  if (plane.hull <= 0) {
    finishSortie({ score: 0, label: 'AIRFRAME SPENT', reasons: ['hull gave out'] });
  }
  if (plane.distance > runway.distance + 3200) {
    finishSortie({ score: 18, label: 'MISSED APPROACH', reasons: ['flew past runway 04'] });
  }
}

function finishSortie(result) {
  if (state.installed.includes('lamp')) result.score = Math.min(100, result.score + 12);
  state.result = result;
  sortie.score += result.score * 4;
  const land = sortie.objectives.find((o) => o.id === 'land');
  if (land && result.score >= 42) land.done = true;
  audio.thump(result.score < 42);
  const lastValley = state.valleyIndex >= VALLEYS.length - 1;
  state.nextLine = lastValley
    ? 'The aurora crown season ends. Enter flies valley 1 again, upgrades kept.'
    : `Next: ${VALLEYS[state.valleyIndex + 1].name} — after the workshop.`;
  state.mode = 'debrief';
}

function offerUpgrades() {
  const pool = UPGRADES.filter((u) => !state.installed.includes(u.id));
  state.choices = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const pick = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    state.choices.push(pick);
  }
  state.mode = state.choices.length ? 'upgrade' : 'title';
  if (!state.choices.length) startSortie((state.valleyIndex + 1) % VALLEYS.length);
}

function chooseUpgrade(index) {
  const choice = state.choices[index];
  if (!choice) return;
  state.installed.push(choice.id);
  startSortie((state.valleyIndex + 1) % VALLEYS.length);
  say(`${choice.name} INSTALLED`, 3.4);
}

function draw() {
  const palette = sortie.valley.palette;
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, palette, state.time, seed + state.valleyIndex);
  drawTerrain(ctx, plane, state.time, seed + state.valleyIndex);
  drawThermalColumns(ctx, plane, sortie.thermals, state.time);
  drawRunway(ctx, plane, sortie.runway, state.time);
  drawStormCells(ctx, plane, sortie.storms, state.time);
  drawSkyWhale(ctx, plane, sortie.whale, state.time);
  drawAuroraRings(ctx, plane, sortie.rings, state.time);

  if (state.cockpit) {
    drawCockpitFrame(ctx, plane, state.time);
  } else {
    const planeY = 442 - plane.pitch * 30 + clamp((1450 - plane.altitude) * 0.012, -26, 30);
    drawMotorglider(ctx, plane, state.time, VIEW_W / 2 - plane.bank * 36, planeY, 0.82);
  }
  ctx.restore();

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${state.flash * 0.75})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  drawTopBar(ctx, plane, sortie, state);
  drawGauges(ctx, plane);
  drawMissionPanel(ctx, plane, sortie, state);
  if (!state.cockpit) drawBottomBars(ctx, plane, state);
  if (state.mode === 'flying') drawWarnings(ctx, plane, state.time);
  if (state.time > state.messageUntil) state.message = '';

  if (state.mode === 'title') drawTitleScreen(ctx, sortie, state);
  if (state.mode === 'upgrade') drawUpgradeScreen(ctx, state.choices, state);
  if (state.mode === 'debrief' && state.result) drawDebrief(ctx, state.result, sortie, state);
  if (shot === 'cover') drawCoverBanner();
}

function drawCoverBanner() {
  panel(ctx, 322, 516, 636, 104, 0.78);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffce';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('NIGHT MOTOGLIDER · 5 AURORA VALLEYS · 8 UPGRADES', 640, 546);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('AURORA THERMAL SHEPHERD', 640, 588);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  state.flash = Math.max(0, state.flash - dt * 3.2);
  if (state.mode === 'flying' && !shot) updateFlying(dt);
  if (shot) {
    // Staged screenshots still breathe: aurora, prop and whale keep moving.
    if (sortie.whale) sortie.whale.phase += dt * 0.2;
  }
  draw();
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  audio.ensureStarted();
  keys.add(event.code);
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  if (event.code === 'Enter') {
    if (state.mode === 'title') startSortie(state.valleyIndex);
    else if (state.mode === 'debrief') offerUpgrades();
  }
  if (state.mode === 'flying') {
    if (event.code === 'KeyG') {
      plane.gearDown = !plane.gearDown;
      say(plane.gearDown ? 'GEAR DOWN — THREE GREENS' : 'GEAR UP — CLEAN WING', 2);
    }
    if (event.code === 'KeyP') takePhotograph();
    if (event.code === 'KeyC') state.cockpit = !state.cockpit;
  }
  if (state.mode === 'upgrade' && ['Digit1', 'Digit2', 'Digit3'].includes(event.code)) {
    chooseUpgrade(Number(event.code.slice(-1)) - 1);
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * VIEW_W;
  mouse.y = (event.clientY - rect.top) / rect.height * VIEW_H;
  mouse.active = true;
  if (state.mode === 'upgrade') {
    state.hoverUpgrade = [0, 1, 2].findIndex((i) =>
      mouse.x > 170 + i * 330 && mouse.x < 470 + i * 330 && mouse.y > 226 && mouse.y < 526);
  }
});
canvas.addEventListener('pointerdown', () => {
  audio.ensureStarted();
  mouse.down = true;
  if (state.mode === 'title') startSortie(state.valleyIndex);
  else if (state.mode === 'debrief') offerUpgrades();
  else if (state.mode === 'upgrade' && state.hoverUpgrade >= 0) chooseUpgrade(state.hoverUpgrade);
});
window.addEventListener('pointerup', () => { mouse.down = false; });

// Deterministic staging for the maker's screenshots: real game states,
// posed mid-sortie so each frame shows a different system at work.
function stageShot(name) {
  startSortie(name === 'cover' ? 1 : name === 'play' ? 2 : name === 'land' ? 0 : 1);
  state.message = '';
  if (name === 'cover') {
    plane.distance = 4200; plane.altitude = 1960; plane.x = -60;
    plane.speed = 132; plane.heading = 42; plane.bank = 0.34; plane.pitch = 0.22;
    plane.throttle = 0.38; plane.fuel = 78; plane.hull = 94; plane.inThermal = 5.6;
    plane.verticalSpeed = 4.8;
    sortie.thermals[1] = { x: 120, distance: 6100, radius: 430, strength: 6.1, top: 3400 };
    sortie.rings[0] = { x: -170, altitude: 2190, distance: 5400, radius: 150, taken: false, missed: false };
    sortie.storms.forEach((s) => { s.distance = plane.distance + 11500; });
    state.controlsHint = '';
    sortie.rings[1] = { x: -260, altitude: 2240, distance: 7900, radius: 150, taken: false, missed: false };
    if (sortie.whale) { sortie.whale.x = 520; sortie.whale.altitude = 2140; sortie.whale.distance = 5750; sortie.whale.escorted = 13; }
    sortie.score = 1450; sortie.ringCombo = 3;
    sortie.objectives[0].done = true;
    say('THERMAL +6.1 m/s — CLIMBING WITH THE WHALE', 99);
  } else if (name === 'play') {
    state.cockpit = true;
    plane.distance = 6100; plane.altitude = 1830; plane.x = 90;
    plane.speed = 121; plane.heading = 58; plane.bank = -0.18; plane.pitch = 0.08;
    plane.throttle = 0.52; plane.fuel = 63; plane.hull = 81; plane.inThermal = 1.8;
    plane.verticalSpeed = 1.6;
    sortie.storms[0] = { x: 220, altitude: 1960, distance: 7900, radius: 470, photographed: false };
    sortie.rings[0] = { x: -180, altitude: 1980, distance: 7600, radius: 150, taken: false, missed: false };
    if (sortie.whale) { sortie.whale.x = -560; sortie.whale.altitude = 1980; sortie.whale.distance = 7500; sortie.whale.escorted = 17; }
    sortie.score = 2210; sortie.ringCombo = 4; sortie.photos = 1;
    sortie.objectives[0].done = true;
    say('STORM HALO AHEAD — PRESS P TO PHOTOGRAPH', 99);
  } else if (name === 'land') {
    plane.distance = sortie.runway.distance - 1250;
    plane.altitude = 880; plane.x = 24; plane.speed = 104; plane.heading = 40;
    plane.bank = 0.05; plane.pitch = -0.18; plane.throttle = 0.16;
    plane.fuel = 41; plane.hull = 88; plane.gearDown = true; plane.airbrake = true;
    plane.verticalSpeed = -1.7;
    sortie.thermals = sortie.thermals.filter((t) => t.distance < plane.distance);
    sortie.rings.forEach((r, i) => { r.taken = i < 4; r.missed = i >= 4; r.distance = plane.distance - 900 - i * 100; });
    sortie.score = 3180; sortie.ringCombo = 0;
    sortie.objectives.forEach((o) => { o.done = o.id !== 'land'; });
    say('RUNWAY 04 — GEAR DOWN, AIRBRAKE OUT, 104 km/h', 99);
  } else if (name === 'map') {
    plane.distance = 9000; plane.altitude = 2100; plane.bank = 0.2;
    state.installed = ['CARBON WINGLETS'];
    state.choices = [UPGRADES[1], UPGRADES[4], UPGRADES[7]];
    state.hoverUpgrade = 1;
    state.mode = 'upgrade';
    sortie.score = 3420;
  }
  state.messageUntil = state.time + 999;
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);
