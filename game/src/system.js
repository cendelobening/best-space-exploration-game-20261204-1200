// Builds the star system: the sun, the seven survey planets on their orbits,
// the two refuel stations and the drifting asteroids of the two belts.
// Everything is placed from the seed, so the same seed builds the same system.
import { ASTEROID, BELTS, FIELD, PLANETS, STATIONS, SUN } from './config.js';
import { makeRng, range } from './rng.js';

export const WORLD_SEED = 20261204;

/** A planet with its orbit, current angle and survey state. */
function makePlanet(spec, index, rng) {
  return {
    index,
    name: spec.name,
    resource: spec.resource,
    richness: spec.richness,
    orbit: spec.orbit,
    size: spec.size,
    colour: spec.colour,
    speed: spec.speed,
    ring: spec.ring === true,
    angle: rng() * Math.PI * 2,
    x: 0,
    y: 0,
    scanned: false,
    harvested: false,
    craters: Array.from({ length: 5 }, () => ({
      dx: range(rng, -0.55, 0.55),
      dy: range(rng, -0.55, 0.55),
      r: range(rng, 0.12, 0.26),
    })),
  };
}

function makeAsteroid(rng) {
  const belt = BELTS[Math.floor(rng() * BELTS.length)];
  const angle = rng() * Math.PI * 2;
  const radius = range(rng, belt.inner, belt.outer);
  const speed = range(rng, 0.008, 0.02) * (rng() < 0.5 ? -1 : 1);
  return {
    angle,
    radius,
    size: range(rng, ASTEROID.minRadius, ASTEROID.maxRadius),
    speed,
    spin: range(rng, -0.6, 0.6),
    rot: rng() * Math.PI * 2,
    x: 0,
    y: 0,
    points: Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return { x: Math.cos(a) * range(rng, 0.7, 1.15), y: Math.sin(a) * range(rng, 0.7, 1.15) };
    }),
  };
}

/** Three layers of background stars, far to near, for a parallax drift. */
function makeStars(rng) {
  const layers = [];
  const counts = [90, 60, 34];
  for (let layer = 0; layer < 3; layer += 1) {
    const stars = [];
    for (let i = 0; i < counts[layer]; i += 1) {
      stars.push({
        x: rng() * FIELD.width,
        y: rng() * FIELD.height,
        r: 0.6 + layer * 0.55 + rng() * 0.7,
        twinkle: rng() * Math.PI * 2,
      });
    }
    layers.push({ depth: 0.15 + layer * 0.25, stars });
  }
  return layers;
}

/** A fresh system. Call step() on it to advance orbits and asteroids. */
export function createSystem(seed = WORLD_SEED) {
  const rng = makeRng(seed);
  const system = {
    seed,
    time: 0,
    planets: PLANETS.map((spec, i) => makePlanet(spec, i, rng)),
    stations: STATIONS.map((s) => ({ ...s })),
    asteroids: Array.from({ length: ASTEROID.count }, () => makeAsteroid(rng)),
    stars: makeStars(rng),
  };
  placeBodies(system);
  return system;
}

function placeBodies(system) {
  for (const p of system.planets) {
    p.x = SUN.x + Math.cos(p.angle) * p.orbit;
    p.y = SUN.y + Math.sin(p.angle) * p.orbit;
  }
  for (const a of system.asteroids) {
    a.x = SUN.x + Math.cos(a.angle) * a.radius;
    a.y = SUN.y + Math.sin(a.angle) * a.radius;
  }
}

/** Advance every orbit and asteroid by dt seconds. */
export function stepSystem(system, dt) {
  system.time += dt;
  for (const p of system.planets) p.angle += p.speed * dt;
  for (const a of system.asteroids) {
    a.angle += a.speed * dt;
    a.rot += a.spin * dt;
  }
  placeBodies(system);
}

/** The planet nearest to a point, with its distance. */
export function nearestPlanet(system, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of system.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.size;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, distance: bestD };
}

/** The station nearest to a point, with its distance. */
export function nearestStation(system, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of system.stations) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return { station: best, distance: bestD };
}
