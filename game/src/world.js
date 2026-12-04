// world.js — the Halcyon Reach: one star system, generated once per run from a
// seeded random stream so every load plays the same map and screenshots are stable.

/** Tiny deterministic PRNG (mulberry32) so the map is identical on every load. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The eight worlds of the Reach, in order of distance from the home star. */
export const PLANET_DEFS = [
  { key: 'vireo',    name: 'Vireo',    kind: 'Rocky world',   color: '#b98a5a', dark: '#6e4f30', radius: 46,  orbit: 520,  angle: 0.6,  scanTime: 2.2, yield: { data: 12, matter: 0,  fuel: 0 },  blurb: 'Basalt plains under a thin sky. Old impact craters hold survey data.' },
  { key: 'cinder',   name: 'Cinder',   kind: 'Volcanic world', color: '#e05a2e', dark: '#7a2a12', radius: 40,  orbit: 760,  angle: 2.4,  scanTime: 2.6, yield: { data: 10, matter: 6,  fuel: 0 },  blurb: 'Lava rivers glow through the dark side. Exotic matter condenses in the ash.' },
  { key: 'thalassa', name: 'Thalassa', kind: 'Ocean world',   color: '#3f8fd2', dark: '#1d4d7a', radius: 58,  orbit: 1010, angle: 4.1,  scanTime: 3.0, yield: { data: 16, matter: 0,  fuel: 8 },  blurb: 'One endless ocean. Something vast moves beneath the ice shelf.' },
  { key: 'mire',     name: 'Mire',     kind: 'Swamp world',   color: '#7da05a', dark: '#425c2a', radius: 44,  orbit: 1260, angle: 5.5,  scanTime: 2.8, yield: { data: 14, matter: 4,  fuel: 0 },  blurb: 'Methane marshes and drifting spores. The air itself hums with spores.' },
  { key: 'kestrel',  name: 'Kestrel',  kind: 'Gas giant',     color: '#d8b06a', dark: '#8a6a35', radius: 96,  orbit: 1580, angle: 1.2,  scanTime: 3.4, yield: { data: 18, matter: 10, fuel: 0 },  blurb: 'A banded giant with a storm older than the Reach. Matter rides its winds.' },
  { key: 'lumen',    name: 'Lumen',    kind: 'Ice world',     color: '#bfe8f2', dark: '#5f93a8', radius: 50,  orbit: 1900, angle: 3.3,  scanTime: 3.0, yield: { data: 12, matter: 0,  fuel: 30 }, blurb: 'Glaciers of frozen fuel. Crack the ice and the tanks fill themselves.' },
  { key: 'ossuary',  name: 'Ossuary',  kind: 'Dead world',    color: '#9a9aa8', dark: '#55555f', radius: 42,  orbit: 2210, angle: 5.0,  scanTime: 3.6, yield: { data: 20, matter: 8,  fuel: 0 },  blurb: 'A world that stopped. Ruins circle its equator like a broken crown.' },
  { key: 'pale',     name: 'The Pale', kind: 'Signal world',  color: '#c9a7e8', dark: '#6a4a8a', radius: 54,  orbit: 2560, angle: 0.2,  scanTime: 4.0, yield: { data: 25, matter: 15, fuel: 0 },  blurb: 'The signal lives here. Whatever sent it is still listening.' },
];

/** Build the whole system: star, station, planets, asteroid belts, starfield. */
export function buildWorld(seed) {
  const rand = seededRandom(seed);
  const center = { x: 2100, y: 1500 };
  const star = { x: center.x, y: center.y, radius: 150 };

  const planets = PLANET_DEFS.map((def) => ({
    ...def,
    x: center.x + Math.cos(def.angle) * def.orbit,
    y: center.y + Math.sin(def.angle) * def.orbit,
    surveyed: false,
    scanProgress: 0,
    // A slow drift around the star keeps the map alive without moving the mission.
    drift: 0.02 + rand() * 0.02,
    phase: def.angle,
  }));

  // Home station sits just off the star, between Vireo and the sun.
  const station = {
    name: 'Beacon Halcyon',
    x: center.x + Math.cos(0.6) * 330,
    y: center.y + Math.sin(0.6) * 330,
    radius: 26,
    dockRange: 120,
  };

  // Two asteroid belts: one inside Kestrel's orbit, one beyond The Pale.
  const asteroids = [];
  for (const belt of [{ orbit: 1420, count: 46 }, { orbit: 2760, count: 38 }]) {
    for (let i = 0; i < belt.count; i++) {
      const a = rand() * Math.PI * 2;
      const r = belt.orbit + (rand() - 0.5) * 130;
      asteroids.push({
        x: center.x + Math.cos(a) * r,
        y: center.y + Math.sin(a) * r,
        radius: 6 + rand() * 14,
        spin: (rand() - 0.5) * 1.4,
        angle: rand() * Math.PI * 2,
        vx: -Math.sin(a) * (8 + rand() * 6),
        vy: Math.cos(a) * (8 + rand() * 6),
      });
    }
  }

  // Background stars, fixed in world space so parallax reads as depth.
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: rand() * 4200,
      y: rand() * 3000,
      size: 0.6 + rand() * 1.8,
      twinkle: rand() * Math.PI * 2,
      warm: rand() < 0.25,
    });
  }
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rand() * 4200,
      y: rand() * 3000,
      radius: 260 + rand() * 420,
      hue: [265, 200, 320, 180][i % 4],
    });
  }

  return {
    width: 4200,
    height: 3000,
    center,
    star,
    station,
    planets,
    asteroids,
    stars,
    nebulae,
    seed,
  };
}

/** Distance from a point to the nearest planet, and which one. */
export function nearestPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, gap: bestD };
}

/** The farthest unsurveyed planet: the next place the map wants you to go. */
export function nextObjective(world) {
  const rest = world.planets.filter((p) => !p.surveyed);
  if (rest.length === 0) return null;
  return rest[rest.length - 1];
}
