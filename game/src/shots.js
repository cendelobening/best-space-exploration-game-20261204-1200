// The screenshot scenes behind ?shot=start|survey|haul|win. Each one plays
// the real rules forward from a fresh system for a fixed number of steps,
// steered by the autopilot (fly to a planet, scan it, harvest it, dock to
// sell, refuel, repeat), so the frame is what a real game looks like and
// the same seed always gives the same frame.
import { STEP } from './config.js';
import { createGame, resetGame, stepGame } from './game.js';
import { pilotSteer, approachPoint } from './pilot.js';
import { nearestStation } from './system.js';

const START_SECONDS = 6;
const SURVEY_SECONDS = 55;
const HAUL_SECONDS = 80;
const WIN_LIMIT_SECONDS = 900;

/** The pilot's current job: fly, scan, harvest, dock, or sell. */
function planJob(game) {
  const ship = game.ship;
  const system = game.system;
  // Broke or rich in cargo: go home, sell, refuel.
  if (ship.cargo > 0 && (ship.credits + ship.cargoValue >= 600 || ship.fuel < 34)) return { kind: 'dock' };
  if (ship.cargo >= 14) return { kind: 'dock' };
  // Next unscanned planet, nearest first; then the nearest unharvested one.
  let target = null;
  for (const p of system.planets) if (!p.scanned) { target = p; break; }
  if (target === null) for (const p of system.planets) if (!p.harvested) { target = p; break; }
  if (target === null) return { kind: 'dock' };
  return { kind: 'visit', planet: target };
}

function runJob(game, job, dt) {
  const ship = game.ship;
  const survey = game.survey;
  if (job.kind === 'dock') {
    const near = nearestStation(game.system, ship.x, ship.y);
    const st = near.station;
    const d = Math.hypot(st.x - ship.x, st.y - ship.y);
    if (d < 60) {
      // Parked: wait for the sale and a full tank, then leave.
      if (ship.cargo === 0 && ship.fuel > 92) return { steer: { x: 0, y: 0 }, boost: false, scan: false, harvest: false };
      return { steer: { x: 0, y: 0 }, boost: false, scan: false, harvest: false };
    }
    const s = pilotSteer(ship, st.x, st.y, 120, game.system.asteroids);
    return { steer: { x: s.x, y: s.y }, boost: s.boost, scan: false, harvest: false };
  }
  const p = job.planet;
  const d = Math.hypot(p.x - ship.x, p.y - ship.y) - p.size;
  if (!p.scanned && d < 140) {
    return { steer: { x: 0, y: 0 }, boost: false, scan: true, harvest: false };
  }
  if (p.scanned && !p.harvested && d < 88) {
    return { steer: { x: 0, y: 0 }, boost: false, scan: false, harvest: true };
  }
  const point = approachPoint(p, ship.x, ship.y);
  const s = pilotSteer(ship, point.x, point.y, 120, game.system.asteroids);
  return { steer: { x: s.x, y: s.y }, boost: s.boost, scan: false, harvest: false };
}

/**
 * Set the game to the named scene and return the screen to draw over it.
 * Unknown names stage the title scene.
 */
export function stageShot(name, game) {
  resetGame(game);
  if (name !== 'survey' && name !== 'haul' && name !== 'win') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepGame(game, { steer: { x: 0, y: 0 }, boost: false, scan: false, harvest: false }, STEP);
    }
    game.screen = 'title';
    return { screen: 'title' };
  }
  const limit = name === 'win' ? WIN_LIMIT_SECONDS : name === 'haul' ? HAUL_SECONDS : SURVEY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (game.screen !== 'play') break;
    // The haul scene is a rich mid-game frame, not the victory screen: stop
    // while the hold is nearly full and the target is still ahead.
    if (name === 'haul' && game.ship.credits >= 420) break;
    const held = runJob(game, planJob(game), STEP);
    stepGame(game, held, STEP);
  }
  if (game.screen === 'play') game.screen = name === 'win' && game.outcome === 'win' ? 'win' : 'play';
  return { screen: game.screen, outcome: game.outcome };
}

/** A fresh game for the browser to play, staged when ?shot= names a scene. */
export function gameForPage(seed) {
  const game = createGame(seed);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) return { game, staged: stageShot(shot, game) };
  return { game, staged: null };
}
