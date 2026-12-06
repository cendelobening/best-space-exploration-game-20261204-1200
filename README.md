[![Bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/cendelobening/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/cendelobening/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Starfall Survey — Best Space Exploration Game

Fly the survey ship **SV Halcyon** through the Helix system: seven worlds orbit a single star, each hiding a resource worth credits. Scan them, harvest what they hold, sell the cargo at a station, and bank **600 credits** before the five-minute mission clock runs out. Fuel, hull and time all pull against you — the outer worlds pay the best and cost the most fuel to reach.

## How to play

Open `game/index.html` in a desktop browser. No network is needed — the game runs fully offline.

- **WASD / arrow keys** — thrust (the ship drifts: cut the engines and it keeps its velocity)
- **Shift** — boost burn (faster, thirstier)
- **E** (hold) — scan a nearby planet to reveal its resource
- **Q** (hold) — harvest a scanned planet, or scoop hydrogen near the sun (at the cost of hull heat)
- **Click** — set a nav waypoint
- **M** — mute · **R** — fly again after the mission ends · **Enter** — launch

Fly home to a station to refuel (0.5 cr per unit) and sell cargo. Asteroid belts hurt the hull; the sun's heat bites inside its glow. The discovery log records every find.

## The system

| World | Resource | Value |
| --- | --- | --- |
| Vesta Minor | Ice | 6 cr/unit |
| Ferrum | Iron | 12 cr/unit |
| Thalassa | Ice | 8 cr/unit |
| Kestrel Rock | Titanium | 22 cr/unit |
| Aurora Veil | Helium-3 | 35 cr/unit |
| Nyx Deep | Xenocrystal | 60 cr/unit |
| Terminus | Xenocrystal | 70 cr/unit |

Stations **Helix Gate** and **Wayfarer Rest** refuel and buy cargo. Two asteroid belts and the sun itself stand between you and the outer worlds.

## Screenshots

The four screenshots are real frames of the game playing itself: the autopilot flies the same physics, scans, harvests and docks with the same rules. `?shot=start|survey|haul|win` stages each scene in the browser; `?seed=N` rebuilds the system from another seed.

## Files

- `game/index.html` — the game page (canvas + HUD)
- `game/src/` — one job per file: `config.js` (world data), `rng.js` (seeded random), `system.js` (orbits), `ship.js` (thrust physics), `input.js` (keyboard + mouse), `scan.js` (survey work), `pilot.js` (autopilot), `draw.js` (rendering), `audio.js` (synthesised sounds), `game.js` (simulation step), `shots.js` (screenshot scenes), `main.js` (browser wiring)
- `vendor/makefun-game.ts` — the kit's dossier builder, unchanged
- `main.ts` — the hand-in program (Node 22, standard library only): copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json`

Run it locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

SPDX-License-Identifier: MIT
