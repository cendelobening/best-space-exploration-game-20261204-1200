// The game's heart: one state object and one step function. The browser loop
// in main.js and the screenshot autopilot in shots.js both drive the same
// step, so a staged screenshot is a game really played.
import { MISSION, SHIP, SUN, SUN_HEAT_DPS, ASTEROID } from './config.js';
import { createSystem, stepSystem } from './system.js';
import { createShip, stepShip } from './ship.js';
import { createSurvey, stepSurvey, surveyOutcome } from './scan.js';
import { playSound } from './audio.js';

export function createGame(seed) {
  return {
    system: createSystem(seed),
    ship: createShip(),
    survey: createSurvey(),
    time: 0,
    timeLeft: MISSION.seconds,
    screen: 'title',
    outcome: '',
    waypoint: null,
    invulnUntil: 0,
    alarmed: false,
  };
}

export function resetGame(game) {
  const fresh = createGame();
  game.system = fresh.system;
  game.ship = fresh.ship;
  game.survey = fresh.survey;
  game.time = 0;
  game.timeLeft = MISSION.seconds;
  game.screen = 'play';
  game.outcome = '';
  game.waypoint = null;
  game.invulnUntil = 0;
  game.alarmed = false;
}

/**
 * One fixed step of a running game. `held` is {steer, boost, scan, harvest}.
 * Returns the sound event name for this step, if any.
 */
export function stepGame(game, held, dt) {
  if (game.screen !== 'play') return '';
  game.time += dt;
  game.timeLeft = Math.max(0, MISSION.seconds - game.time);
  stepSystem(game.system, dt);
  stepShip(game.ship, held.steer, held.boost, dt);

  // Asteroid strikes: one hit per brief window, then the ship bounces clear.
  if (game.time >= game.invulnUntil) {
    for (const a of game.system.asteroids) {
      const d = Math.hypot(a.x - game.ship.x, a.y - game.ship.y);
      if (d < a.size + SHIP.radius) {
        game.ship.hull = Math.max(0, game.ship.hull - ASTEROID.hullDamage);
        const nx = (game.ship.x - a.x) / (d || 1);
        const ny = (game.ship.y - a.y) / (d || 1);
        game.ship.vx = nx * 190;
        game.ship.vy = ny * 190;
        game.invulnUntil = game.time + 0.9;
        game.survey.message = 'Hull hit! -' + ASTEROID.hullDamage + ' hull';
        game.survey.messageUntil = game.time + 2;
        playSound('alarm');
        break;
      }
    }
  }

  // The sun's heat bites inside its glow, even while scooping.
  const sunD = Math.hypot(game.ship.x - SUN.x, game.ship.y - SUN.y);
  if (sunD < SUN.heatRadius) {
    game.ship.hull = Math.max(0, game.ship.hull - SUN_HEAT_DPS * dt * 0.5);
  }

  const event = stepSurvey(game.survey, game.system, game.ship, held, game.time, dt);

  if (!game.alarmed && (game.ship.fuel < 20 || game.ship.hull < 30)) {
    game.alarmed = true;
    playSound('alarm');
  }
  if (game.ship.fuel > 25 && game.ship.hull > 35) game.alarmed = false;

  const outcome = surveyOutcome(game.ship, game.timeLeft);
  if (outcome !== '') {
    game.outcome = outcome;
    game.screen = outcome === 'win' ? 'win' : 'over';
    if (outcome === 'win') playSound('win');
  }
  return event;
}

/** Mission progress as a 0..1 share of the credit target. */
export function targetShare(game) {
  return Math.min(1, game.ship.credits / MISSION.targetCredits);
}
