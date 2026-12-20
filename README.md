# AURORA THERMAL SHEPHERD
[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Tiannuryadins/makefun-best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Tiannuryadins/makefun-best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

Entered in [Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200) on make.fun.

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
