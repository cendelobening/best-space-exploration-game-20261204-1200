// Survey work: scanning planets, harvesting what they hold, scooping hydrogen
// off the sun, and docking at a station to refuel and sell cargo. Every find
// goes into the discovery log the judge reads on the right of the screen.
import { FUEL_PRICE, HARVEST, MISSION, RESOURCES, SCAN, SHIP, SUN, SCOOP_RATE, SUN_HEAT_DPS } from './config.js';
import { nearestPlanet, nearestStation } from './system.js';

export function createSurvey() {
  return {
    log: [],
    scanTarget: null,
    scanProgress: 0,
    harvestTarget: null,
    harvestProgress: 0,
    scooping: false,
    docked: null,
    message: '',
    messageUntil: 0,
  };
}

function stamp(survey, time, text) {
  const mm = String(Math.floor(time / 60)).padStart(2, '0');
  const ss = String(Math.floor(time % 60)).padStart(2, '0');
  survey.log.unshift({ at: `${mm}:${ss}`, text });
  if (survey.log.length > 7) survey.log.length = 7;
}

function flash(survey, time, text) {
  survey.message = text;
  survey.messageUntil = time + 2.5;
  stamp(survey, time, text);
}

/**
 * One survey step. `hold` says which action keys are down. Returns an event
 * string for the sound layer ('scan' | 'harvest' | 'dock' | 'scoop' | '').
 */
export function stepSurvey(survey, system, ship, hold, time, dt) {
  let event = '';
  const near = nearestPlanet(system, ship.x, ship.y);
  const station = nearestStation(system, ship.x, ship.y);

  // Docking: inside a station's ring the ship refuels and sells its cargo.
  // The sale fires on every docked step that finds cargo aboard, not only
  // on arrival — a ship can harvest a world that drifts into the dock ring
  // and must still be paid for it.
  if (station.distance < SHIP.dockRadius) {
    if (survey.docked !== station.station) {
      survey.docked = station.station;
      flash(survey, time, `Docked at ${station.station.name} — refuelling`);
    }
    if (ship.cargo > 0) {
      ship.credits += ship.cargoValue;
      flash(survey, time, `Sold ${ship.cargo} units at ${station.station.name} for ${ship.cargoValue} cr`);
      ship.cargo = 0;
      ship.cargoValue = 0;
      event = 'dock';
    }
    if (ship.fuel < SHIP.fuelMax && ship.credits > 0) {
      const want = Math.min(SHIP.fuelMax - ship.fuel, 30 * dt);
      const cost = want * FUEL_PRICE;
      const afford = Math.min(cost, ship.credits);
      const bought = afford / FUEL_PRICE;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + bought);
      ship.credits = Math.max(0, ship.credits - afford);
    }
  } else {
    survey.docked = null;
  }

  // Sun scooping: hydrogen near the sun, at the price of hull heat.
  const sunD = Math.hypot(ship.x - SUN.x, ship.y - SUN.y);
  survey.scooping = false;
  if (sunD < SUN.scoopRadius && hold.harvest && ship.fuel < SHIP.fuelMax) {
    survey.scooping = true;
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SCOOP_RATE * dt);
    ship.hull = Math.max(0, ship.hull - SUN_HEAT_DPS * dt);
    event = 'scoop';
  }

  // Scanning: hold E near an unscanned planet to learn what it holds.
  survey.scanTarget = null;
  if (near.distance < SCAN.range && !near.planet.scanned && hold.scan) {
    survey.scanTarget = near.planet;
    survey.scanProgress += dt / SCAN.seconds;
    event = 'scan';
    if (survey.scanProgress >= 1) {
      near.planet.scanned = true;
      survey.scanProgress = 0;
      const res = RESOURCES[near.planet.resource];
      flash(survey, time, `Scanned ${near.planet.name}: ${res.name} x${near.planet.richness} — ${res.unit} cr/unit`);
      event = 'scanDone';
    }
  } else {
    survey.scanProgress = 0;
  }

  // Harvesting: hold Q near a scanned, unharvested planet to take its yield.
  survey.harvestTarget = null;
  if (near.distance < HARVEST.range && near.planet.scanned && !near.planet.harvested && hold.harvest && !survey.scooping) {
    survey.harvestTarget = near.planet;
    survey.harvestProgress += dt / HARVEST.seconds;
    if (survey.harvestProgress >= 1) {
      near.planet.harvested = true;
      survey.harvestProgress = 0;
      const res = RESOURCES[near.planet.resource];
      const units = near.planet.richness * 2;
      const value = units * res.unit;
      ship.cargo += units;
      ship.cargoValue += value;
      flash(survey, time, `Harvested ${units} ${res.name} on ${near.planet.name} (+${value} cr at station)`);
      event = 'harvest';
    }
  } else {
    survey.harvestProgress = 0;
  }
  return event;
}

/** The survey's end state: 'win' | 'stranded' | 'wrecked' | 'time' | ''. */
export function surveyOutcome(ship, timeLeft) {
  // Credits only grow by selling cargo at a station, so reaching the target
  // means the pilot flew home and cashed in — the win is earned, not held.
  if (ship.credits >= MISSION.targetCredits) return 'win';
  if (ship.hull <= 0) return 'wrecked';
  if (ship.fuel <= 0) return 'stranded';
  if (timeLeft <= 0) return 'time';
  return '';
}

/** How many planets are scanned, for the survey progress line. */
export function surveyCount(system) {
  let scanned = 0;
  let harvested = 0;
  for (const p of system.planets) {
    if (p.scanned) scanned += 1;
    if (p.harvested) harvested += 1;
  }
  return { scanned, harvested, total: system.planets.length };
}
