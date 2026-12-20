// missions.js — five aurora valleys, each a sortie of different goals:
// thermal climbs, ring gates, sky-whale escort, storm photography and a
// graded moonlit landing. Upgrades are chosen between valleys.

export const VALLEYS = [
  {
    name: 'VALLEY 1 · FIRST LIGHT',
    briefing: 'Climb the green thermal, thread the rings, land by moonlight.',
    wind: 0.4, stormCells: 1, rings: 5, whale: false, photo: false,
    thermalStrength: 4.6, palette: ['#0a1e3f', '#123a5e', '#7dffce'],
  },
  {
    name: 'VALLEY 2 · WHALE ROAD',
    briefing: 'A sky-whale is migrating north. Shepherd her through the gates.',
    wind: 0.7, stormCells: 1, rings: 6, whale: true, photo: false,
    thermalStrength: 5.2, palette: ['#0b1740', '#1a2f66', '#8fd8ff'],
  },
  {
    name: 'VALLEY 3 · STORM LEDGER',
    briefing: 'Photograph the storm cell from inside its amber halo. Hull beware.',
    wind: 1.1, stormCells: 2, rings: 6, whale: true, photo: true,
    thermalStrength: 5.8, palette: ['#160f38', '#33205e', '#ffb35c'],
  },
  {
    name: 'VALLEY 4 · THE LONG DARK',
    briefing: 'Fuel is short and the thermals are thin. Glide like you mean it.',
    wind: 1.4, stormCells: 2, rings: 7, whale: true, photo: true,
    thermalStrength: 4.2, palette: ['#070d2e', '#14224e', '#c49bff'],
  },
  {
    name: 'VALLEY 5 · AURORA CROWN',
    briefing: 'Every ribbon at once. Crown the season with a silk landing.',
    wind: 1.7, stormCells: 3, rings: 8, whale: true, photo: true,
    thermalStrength: 6.4, palette: ['#0a1030', '#1d2a63', '#7dffce'],
  },
];

export const UPGRADES = [
  { id: 'winglets', name: 'CARBON WINGLETS', text: 'Sink rate -18%, thermals feel wider.' },
  { id: 'tank', name: 'FERRY TANK', text: '+35% fuel for long dark valleys.' },
  { id: 'plating', name: 'STORM PLATING', text: 'Hull takes half storm and spin damage.' },
  { id: 'vario', name: 'SINGING VARIOMETER', text: 'Thermal core readout on the HUD.' },
  { id: 'lamp', name: 'RUNWAY LAMPS', text: 'Landing grading forgives 12 points.' },
  { id: 'prop', name: 'FEATHERING PROP', text: 'Throttle climb +25%, burn -15%.' },
  { id: 'camera', name: 'AURORA CAMERA', text: 'Storm photos score double.' },
  { id: 'whistle', name: 'WHALE WHISTLE', text: 'The sky-whale follows closer, escort pays more.' },
];

export function makeSortie(valleyIndex, seed) {
  const valley = VALLEYS[valleyIndex % VALLEYS.length];
  const rand = mulberry(seed * 7919 + valleyIndex * 104729 + 17);
  const thermals = [];
  for (let i = 0; i < 6; i++) {
    thermals.push({
      x: -620 + rand() * 1240,
      distance: 900 + i * 2600 + rand() * 900,
      radius: 330 + rand() * 190,
      strength: valley.thermalStrength * (0.75 + rand() * 0.55),
      top: 2600 + rand() * 1100,
    });
  }
  const rings = [];
  for (let i = 0; i < valley.rings; i++) {
    rings.push({
      x: -520 + rand() * 1040,
      altitude: 1250 + rand() * 1250,
      distance: 2400 + i * 2300 + rand() * 700,
      radius: 150,
      taken: false,
      missed: false,
    });
  }
  const storms = [];
  for (let i = 0; i < valley.stormCells; i++) {
    storms.push({
      x: -480 + rand() * 960,
      altitude: 1500 + rand() * 800,
      distance: 5200 + i * 5200 + rand() * 1200,
      radius: 460,
      photographed: false,
    });
  }
  return {
    valley,
    valleyIndex,
    thermals,
    rings,
    storms,
    whale: valley.whale
      ? { x: -260, altitude: 1780, distance: 3600, phase: rand() * 6.28, escorted: 0 }
      : null,
    runway: { x: 0, altitude: 640, distance: 17500, halfWidth: 95 },
    objectives: [
      { id: 'climb', label: 'Climb a thermal past 2,400 m', done: false },
      { id: 'rings', label: `Thread ${valley.rings} aurora rings`, done: false },
      ...(valley.whale ? [{ id: 'whale', label: 'Escort the sky-whale 20 s', done: false }] : []),
      ...(valley.photo ? [{ id: 'photo', label: 'Photograph a storm cell (P)', done: false }] : []),
      { id: 'land', label: 'Land on the moonlit runway', done: false },
    ],
    score: 0,
    ringCombo: 0,
    photos: 0,
  };
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function objectiveLine(sortie) {
  const next = sortie.objectives.find((o) => !o.done);
  return next ? next.label : 'Sortie complete — choose an upgrade';
}
