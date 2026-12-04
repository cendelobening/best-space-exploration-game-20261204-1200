[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/cendelobening/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/cendelobening/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Halcyon Drift

An original 2D space exploration game built for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

You are the survey ship SV Halcyon, charting the eight worlds of the
Halcyon Reach. Every planet hides a discovery — a volcanic world that
condenses exotic matter, an ocean world with something vast beneath its
ice shelf, a dead world ringed with ruins, and at the far edge, The Pale,
where the signal that started the whole survey is still transmitting.
Thrust burns fuel, so every route is a decision: push on to the next
world, detour to mine ice on Lumen, or limp home to Beacon Halcyon and
refuel. Asteroid belts guard the long legs and eat hull. Survey all eight
worlds to complete the mission — and mind the fuel gauge on the way home.

## How to play

- **Thrust:** WASD or arrow keys (drift has real inertia — plan your burns).
- **Scan:** hold **E** (or hold the mouse button) near a planet to fill its
  scan ring; a completed scan logs the discovery and pays data, exotic
  matter, or fuel.
- **Set course:** click a planet to draw a route line and see the trip's
  fuel cost in the objective line.
- **Dock:** hold **E** inside Beacon Halcyon's dock ring to refuel.
- **Pause:** P. **Restart:** R. **Sound:** M.
- **Win:** survey all 8 worlds. **Lose:** hull destroyed, or out of fuel
  and becalmed far from home.
- **Score:** worlds surveyed, data and exotic matter found, fuel left,
  and mission time.

## Running it

The game is plain static files — serve `game/` with any static HTTP
server and open `game/index.html` in a desktop browser. It loads nothing
from the network; all art is drawn in code and all sound is synthesised
with WebAudio.

`main.ts` is the hand-in program: `MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to `out/` and writes the dossier with
the vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/src/main.js` — game loop, camera, collisions, docking, state machine
- `game/src/world.js` — the Halcyon Reach: star, station, planets, asteroid belts
- `game/src/ship.js` — survey ship physics, drift, hull and fuel
- `game/src/scan.js` — planetary scans, discovery log, mission score
- `game/src/render.js` — drawing the system: nebulae, planets, station, minimap
- `game/src/hud.js` — fuel/hull bars, resource figures, log panel, screens
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — synthesised sound effects and engine hum
- `game/src/shots.js` — staged demo states for the screenshots
