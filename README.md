# AURORA THERMAL SHEPHERD

A night motorglider game for the browser. Ride aurora thermals, thread
ring gates, escort a migrating sky-whale, photograph storm cells from
inside their amber halos, and land on a moonlit runway — across five
valleys, choosing one of eight upgrades after every sortie.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```
node serve.ts        # http://localhost:8080
```

- **← →** bank · **↑ ↓** pitch · mouse steers too
- **SHIFT / CTRL** throttle · **G** landing gear · **B** airbrake
- **P** photograph a storm cell · **C** cockpit view · **ENTER** start

## Systems

- Flight model with throttle discipline, thermal columns, ridge lift,
  wind gusts, stall and spin, fuel burn and hull damage
  (`game/flight-model.js`)
- Five valleys with different goals: thermal climb, ring course,
  sky-whale escort, storm photography, graded landing (`game/missions.js`)
- Aurora ribbons, layered snow ridges, pine forest, frozen lake, village
  lights, storm cells and a lit runway, all drawn in code (`game/world.js`)
- Lit instruments: airspeed, altimeter, variometer, compass, artificial
  horizon, mission panel and valley minimap (`game/hud.js`)
- Synthesized cockpit audio: engine, wind, singing variometer
  (`game/audio.js`)

No assets, no network requests, no build step. MIT licensed.
