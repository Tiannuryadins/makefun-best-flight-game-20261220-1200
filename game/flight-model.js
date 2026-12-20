// flight-model.js — motorglider physics: throttle, thermals, ridge lift,
// stall and spin, wind gusts, fuel burn and hull damage. Pure functions of
// state so the model can be unit-tested headlessly.

export const STALL_SPEED_KMH = 62;
export const NEVER_EXCEED_KMH = 238;
export const SERVICE_CEILING_M = 4200;

export function makeAircraft() {
  return {
    x: 0,               // lateral offset from valley centreline, metres
    altitude: 1450,     // metres above sea level
    distance: 0,        // metres flown down the valley
    heading: 42,        // degrees, drifts with bank
    bank: 0,            // -1 (left) .. 1 (right)
    pitch: 0,           // -1 (nose down) .. 1 (nose up)
    speed: 118,         // km/h indicated
    verticalSpeed: 0,   // m/s, positive climbing
    throttle: 0.42,     // 0..1
    fuel: 100,          // percent
    hull: 100,          // percent
    gearDown: false,
    airbrake: false,
    stalled: false,
    spinning: false,
    inThermal: 0,       // current thermal lift, m/s
    gust: 0,            // current gust strength, m/s
    gLoad: 1,
  };
}

// Thermal columns rise where aurora ribbons touch the snowfields. Each has a
// centre, a radius and a core lift; lift fades toward the edge and the top.
export function thermalLiftAt(thermals, x, distance, altitude) {
  let lift = 0;
  for (const t of thermals) {
    const dx = x - t.x;
    // Aurora thermals are ribbons stretched down the valley, not round
    // chimneys: along-track distance counts for less, so a pilot who finds
    // the ribbon can ride it for a real climb.
    const dz = (distance - t.distance) * 0.32;
    const d = Math.hypot(dx, dz);
    if (d > t.radius) continue;
    const core = 1 - (d / t.radius) * (d / t.radius);
    const topFade = Math.max(0, 1 - Math.max(0, altitude - t.top) / 900);
    lift = Math.max(lift, t.strength * core * topFade);
  }
  return lift;
}

// Wind forced up a ridge face gives a band of lift on the windward side and
// rotor sink just behind the crest — free altitude if you read the terrain.
export function ridgeLiftAt(x, terrainHeight) {
  const slope = terrainHeight(x + 60) - terrainHeight(x - 60);
  return Math.max(-2.4, Math.min(2.8, slope * 0.045));
}

export function stepFlight(plane, input, env, dt) {
  const targetBank = input.bank;
  plane.bank += (targetBank - plane.bank) * Math.min(1, dt * 3.2);
  plane.pitch += (input.pitch - plane.pitch) * Math.min(1, dt * 2.6);
  plane.throttle = clamp(plane.throttle + input.throttleDelta * dt, 0, 1);
  plane.gearDown = input.gearDown;
  plane.airbrake = input.airbrake;

  // Heading follows bank; the valley bends, so heading is a flown number.
  plane.heading = (plane.heading + plane.bank * 26 * dt + 360) % 360;
  plane.x += plane.bank * plane.speed * 0.22 * dt;
  plane.x = clamp(plane.x, -980, 980);

  // Energy: throttle adds, pitch trades speed for height, drag takes.
  const drag = 0.011 * plane.speed
    + (plane.gearDown ? 9 : 0)
    + (plane.airbrake ? 16 : 0)
    + Math.abs(plane.bank) * 4.5;
  const thrust = plane.throttle * 34 * (plane.fuel > 0 ? 1 : 0);
  const gravityTrade = -plane.pitch * 21;
  plane.speed += (thrust - drag + gravityTrade) * dt;
  plane.speed = clamp(plane.speed, 28, 272);

  // Stall: below stall speed the nose drops and lift collapses; a banked
  // stall becomes a spin until the pilot centres the stick and dives.
  plane.stalled = plane.speed < STALL_SPEED_KMH;
  if (plane.stalled && Math.abs(plane.bank) > 0.55) plane.spinning = true;
  if (plane.spinning && Math.abs(plane.bank) < 0.18 && plane.pitch < -0.25) {
    plane.spinning = false;
  }

  const lift = thermalLiftAt(env.thermals, plane.x, plane.distance, plane.altitude);
  plane.inThermal = lift;
  const ridge = ridgeLiftAt(plane.x, env.terrainHeight);
  plane.gust = env.gustAt(plane.distance, env.time);

  let climb = plane.pitch * (plane.speed - 58) * 0.075
    + plane.throttle * 3.8 * (plane.fuel > 0 ? 1 : 0)
    + lift + ridge - 1.15; // the glider's own sink
  if (plane.stalled) climb -= 6.5;
  if (plane.spinning) climb -= 11;
  if (plane.altitude > SERVICE_CEILING_M) climb = Math.min(climb, 0);
  plane.verticalSpeed += (climb - plane.verticalSpeed) * Math.min(1, dt * 1.8);
  plane.altitude += plane.verticalSpeed * dt;
  plane.distance += plane.speed * 0.2778 * dt * env.distanceScale;
  plane.gLoad = 1 + Math.abs(plane.bank) * 0.9 + Math.max(0, plane.pitch) * 0.35;

  // Fuel burns with throttle; storm cells and overspeed shake the hull.
  if (plane.fuel > 0) plane.fuel = Math.max(0, plane.fuel - plane.throttle * dt * 0.55);
  if (plane.speed > NEVER_EXCEED_KMH) plane.hull = Math.max(0, plane.hull - dt * 2.2);
  if (env.inStorm) plane.hull = Math.max(0, plane.hull - dt * 3.1);
  if (plane.spinning) plane.hull = Math.max(0, plane.hull - dt * 1.4);
  return plane;
}

// A landing is graded on touchdown speed, sink rate, alignment and gear.
export function gradeLanding(plane, runway) {
  const offset = Math.abs(plane.x - runway.x);
  const sink = -plane.verticalSpeed;
  const reasons = [];
  if (!plane.gearDown) reasons.push('gear was up');
  if (offset > runway.halfWidth) reasons.push('off the runway edge');
  if (plane.speed > 128) reasons.push('too fast at touchdown');
  if (sink > 3.4) reasons.push('arrived like a dropped piano');
  const score = Math.max(0, Math.round(
    100
    - offset * 0.55
    - Math.max(0, plane.speed - 92) * 0.9
    - Math.max(0, sink - 0.8) * 11
    - (plane.gearDown ? 0 : 38),
  ));
  const label = score >= 88 ? 'SILK LANDING'
    : score >= 68 ? 'FIRM BUT FAIR'
    : score >= 42 ? 'ROUGH ARRIVAL'
    : 'WRITE-OFF';
  return { score, label, reasons };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function compassPoint(heading) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(heading / 45) % 8];
}
