// scan.js — planetary scans, the discovery log and the mission score.

export const SCAN_RANGE = 190; // world units from a planet's surface to hold a scan

/** Fresh survey state: resources, log and the count of worlds surveyed. */
export function newSurvey() {
  return {
    data: 0,        // survey data, the mission's main currency of proof
    matter: 0,      // exotic matter, rare and worth the long haul
    surveyed: 0,
    log: [],        // newest first, { time, text, kind }
    startedAt: 0,
    elapsed: 0,
    score: 0,
  };
}

/** Add a line to the discovery log (newest first, capped at 40). */
export function logDiscovery(survey, text, kind = 'info') {
  survey.log.unshift({ time: survey.elapsed, text, kind });
  if (survey.log.length > 40) survey.log.pop();
}

/**
 * Step one frame of scanning. Hold E (or the mouse button) inside SCAN_RANGE of
 * an unsurveyed planet and its scan ring fills; releasing pauses it.
 * Returns the planet whose scan just completed, or null.
 */
export function stepScan(world, ship, survey, scanning, dt) {
  let done = null;
  for (const p of world.planets) {
    const gap = Math.hypot(p.x - ship.x, p.y - ship.y) - p.radius;
    const inRange = gap <= SCAN_RANGE;
    if (p.surveyed) { p.scanProgress = 1; continue; }
    if (inRange && scanning) {
      p.scanProgress = Math.min(1, p.scanProgress + dt / p.scanTime);
      if (p.scanProgress >= 1) {
        p.surveyed = true;
        survey.surveyed += 1;
        survey.data += p.yield.data;
        survey.matter += p.yield.matter;
        if (p.yield.fuel > 0) {
          ship.fuel = Math.min(100, ship.fuel + p.yield.fuel);
        }
        const gains = [];
        gains.push(`+${p.yield.data} DATA`);
        if (p.yield.matter > 0) gains.push(`+${p.yield.matter} EXOTIC MATTER`);
        if (p.yield.fuel > 0) gains.push(`+${p.yield.fuel} FUEL`);
        logDiscovery(survey, `${p.name} surveyed — ${p.blurb} (${gains.join(' · ')})`, 'discovery');
        done = p;
      }
    } else if (!inRange) {
      // A scan only holds while you stay close; drift away and it decays.
      p.scanProgress = Math.max(0, p.scanProgress - dt * 0.25);
    }
  }
  return done;
}

/** Fuel cost of the straight-line route to a planet, at full burn, in fuel units. */
export function routeFuelCost(ship, planet) {
  const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y);
  // Rough: ~1 fuel per 55 units at cruise, plus a launch margin.
  return Math.round(dist / 55) + 6;
}

/** Mission score: discoveries first, then matter, then leftover fuel and speed. */
export function computeScore(survey, ship) {
  const timeBonus = Math.max(0, 900 - Math.floor(survey.elapsed));
  return survey.surveyed * 100 + survey.data * 2 + survey.matter * 15
    + Math.floor(ship.fuel) + timeBonus;
}

/** Human clock: mm:ss of mission time. */
export function clockText(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
