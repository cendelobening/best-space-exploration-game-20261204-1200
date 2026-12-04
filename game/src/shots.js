// shots.js — staged demo states for the screenshots. A `?shot=<name>` URL
// parameter puts the game straight into a readable moment: the ship beside a
// planet mid-scan, a full discovery log, or a low-fuel run home. These are the
// same game states a player reaches by playing; they only skip the flying.

import { logDiscovery } from './scan.js';

/** Mark a planet surveyed and log it, as if the player had scanned it. */
function pretendSurvey(world, survey, key, elapsed) {
  const p = world.planets.find((q) => q.key === key);
  if (!p || p.surveyed) return;
  p.surveyed = true;
  p.scanProgress = 1;
  survey.surveyed += 1;
  survey.data += p.yield.data;
  survey.matter += p.yield.matter;
  survey.elapsed = elapsed;
  logDiscovery(survey, `${p.name} surveyed — ${p.blurb} (+${p.yield.data} DATA${p.yield.matter ? ` · +${p.yield.matter} EXOTIC MATTER` : ''})`, 'discovery');
}

/**
 * Put the world into one of the screenshot moments. Returns the screen the
 * game should open on ('title' or 'playing'). Unknown names play normally.
 */
export function applyShot(shot, world, ship, survey) {
  if (shot === 'cover') {
    // Title screen over the ship parked at Beacon Halcyon, star behind.
    ship.x = world.station.x + 90;
    ship.y = world.station.y + 60;
    ship.angle = -0.5;
    return 'title';
  }
  if (shot === 'scan') {
    // Mid-scan of Thalassa, two worlds already charted.
    pretendSurvey(world, survey, 'vireo', 142);
    pretendSurvey(world, survey, 'cinder', 260);
    const target = world.planets.find((p) => p.key === 'thalassa');
    ship.x = target.x - target.radius - 120;
    ship.y = target.y + 40;
    ship.vx = 12;
    ship.vy = -6;
    ship.angle = 0.3;
    target.scanProgress = 0.55;
    survey.elapsed = 341;
    survey.data = 22;
    survey.matter = 6;
    ship.fuel = 74;
    return 'playing';
  }
  if (shot === 'log') {
    // Deep in the Reach: five worlds charted, the log full, Kestrel ahead.
    pretendSurvey(world, survey, 'vireo', 142);
    pretendSurvey(world, survey, 'cinder', 260);
    pretendSurvey(world, survey, 'thalassa', 410);
    pretendSurvey(world, survey, 'mire', 588);
    pretendSurvey(world, survey, 'kestrel', 790);
    const target = world.planets.find((p) => p.key === 'lumen');
    ship.x = (world.planets.find((p) => p.key === 'kestrel').x + target.x) / 2;
    ship.y = (world.planets.find((p) => p.key === 'kestrel').y + target.y) / 2 - 120;
    ship.vx = 90;
    ship.vy = -40;
    ship.angle = 0.6;
    survey.elapsed = 812;
    survey.data = 70;
    survey.matter = 20;
    ship.fuel = 58;
    ship.hull = 82;
    return 'playing';
  }
  if (shot === 'fuel') {
    // Nearly dry on the long leg home: fuel 9, hull scarred, station in sight.
    pretendSurvey(world, survey, 'vireo', 142);
    pretendSurvey(world, survey, 'cinder', 260);
    pretendSurvey(world, survey, 'thalassa', 410);
    logDiscovery(survey, 'Hull breach in the Kestrel belt — asteroid strike, hull down to 41.', 'warn');
    ship.x = world.station.x + 420;
    ship.y = world.station.y - 260;
    ship.vx = -60;
    ship.vy = 30;
    ship.angle = Math.PI - 0.4;
    survey.elapsed = 640;
    survey.data = 38;
    survey.matter = 6;
    ship.fuel = 9;
    ship.hull = 41;
    return 'playing';
  }
  return 'title';
}
