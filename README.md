# Siegewright

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/romafitos/siegewright/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/romafitos/siegewright/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Build siege engines from timber, iron, rope and springs, then watch them break stone.
A 2D physics sandbox on matter-js: every pin joint carries a load, glows from green to red as it
strains, and snaps when you build too light. Kegs blow, boulders fly, keeps fall.

![cover](screenshots/1-cover-siege.jpg)

## The four contracts

| # | Contract | Goal | Budget |
|---|----------|------|--------|
| 1 | Breach the Keep | Knock down half of Ravenmoor Keep: stone, ram or powder | $700 |
| 2 | Cross the Moat | Drive the siege cart over the water to the flag | $450 |
| 3 | Topple the Belfry | Drop the belfry past the red line with at most 2 kegs | $120 |
| 4 | Free Yard | No budget, no goal: build anything and break it | free |

Each contract scores goal progress + budget left + time, for up to three stars.

## Parts (toolbar, hotkeys 1-0, P, X)

Timber Beam, Iron Beam, Rope, Spring, Stone Block, Counterweight, Wheel, Motor Wheel, Boulder,
Powder Keg, Anchor Pin, Erase. Drag to draw a beam between grid nodes; click to drop a solid.

## Controls

LMB place / drag beam · RMB erase · SPACE test run / back to build · E detonate your kegs ·
T slow-mo · H stress view · B reload the blueprint · Z undo · R clear · C next contract.
In a run you can grab and fling any loose body with the mouse.

## Run it

```
node serve.ts            # http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged deterministically from `?shot=` queries listed in `shots.json`.

## Layout

- `game/src/core` config, seeded rng
- `game/src/parts` part catalog, ready-made blueprints
- `game/src/physics` world, machine assembly, joints and snapping, blasts, impact labels
- `game/src/levels` contracts, default designs, the run loop
- `game/src/build` the grid editor
- `game/src/render`, `game/src/ui` scene, materials, effects, HUD, toolbar, result card
- `game/src/input`, `game/src/shots` controls and screenshot staging

MIT licensed. matter-js 0.20.0 is vendored as `game/vendor/matter.min.js` (MIT).
