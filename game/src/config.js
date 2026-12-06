// Starfall Survey — every tuning number, name and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Mission length in seconds and the credit target that wins the run. */
export const MISSION = { seconds: 300, targetCredits: 600 };

export const SHIP = {
  radius: 14,
  accel: 260,
  boostAccel: 520,
  maxSpeed: 330,
  drag: 0.12,
  fuelMax: 100,
  thrustDrain: 5.5,
  boostDrain: 11,
  hullMax: 100,
  dockRadius: 78,
};

export const SCAN = { range: 150, seconds: 1.2 };
export const HARVEST = { range: 96, seconds: 2.5 };
export const SUN = { x: 640, y: 360, radius: 54, heatRadius: 128, scoopRadius: 132 };

/** Fuel price in credits per unit at a station, and the hydrogen scoop rate near the sun. */
export const FUEL_PRICE = 0.5;
export const SCOOP_RATE = 9;
export const SUN_HEAT_DPS = 4;

export const ASTEROID = { count: 26, minRadius: 7, maxRadius: 20, hullDamage: 10 };

/** What each planet can hold. Richness multiplies the harvest yield. */
export const RESOURCES = {
  ice: { name: 'Water Ice', unit: 8, colour: '#9fd8ff' },
  iron: { name: 'Iron Ore', unit: 12, colour: '#c9a37e' },
  titanium: { name: 'Titanium', unit: 22, colour: '#d7dde8' },
  helium: { name: 'Helium-3', unit: 35, colour: '#ffe08a' },
  xenocrystal: { name: 'Xenocrystal', unit: 60, colour: '#c58cff' },
};

/** The seven survey targets, inner to outer. Orbit radius grows, richness grows with it. */
export const PLANETS = [
  { name: 'Vesta Minor', resource: 'ice', richness: 1, orbit: 120, size: 17, colour: '#7fb2d9', speed: 0.055 },
  { name: 'Ferrum', resource: 'iron', richness: 2, orbit: 168, size: 20, colour: '#b98a5e', speed: -0.045 },
  { name: 'Thalassa', resource: 'ice', richness: 2, orbit: 216, size: 24, colour: '#5ec8e8', speed: 0.038 },
  { name: 'Kestrel Rock', resource: 'titanium', richness: 3, orbit: 268, size: 21, colour: '#aab4c8', speed: -0.031 },
  { name: 'Aurora Veil', resource: 'helium', richness: 3, orbit: 322, size: 28, colour: '#ffd76a', speed: 0.026, ring: true },
  { name: 'Nyx Deep', resource: 'xenocrystal', richness: 4, orbit: 378, size: 26, colour: '#9d6ee8', speed: -0.021 },
  { name: 'Terminus', resource: 'xenocrystal', richness: 5, orbit: 436, size: 30, colour: '#e06ec8', speed: 0.017, ring: true },
];

export const STATIONS = [
  { name: 'Helix Gate', x: 640, y: 150 },
  { name: 'Wayfarer Rest', x: 640, y: 585 },
];

/** Two asteroid belts sit between the inner and outer planets. */
export const BELTS = [
  { inner: 235, outer: 250 },
  { inner: 345, outer: 362 },
];

export const PALETTE = {
  backdrop: '#05070f',
  starDim: '#8b93a3',
  starBright: '#eef1f5',
  sunCore: '#ffd76a',
  sunGlow: '#ff9a3c',
  panel: '#0d1526',
  panelEdge: '#233150',
  text: '#eef1f5',
  muted: '#8b93a3',
  good: '#7ee2a0',
  warn: '#ffd76a',
  bad: '#ff6b5e',
  fuel: '#4fc3f7',
  hull: '#7ee2a0',
  credit: '#ffd76a',
  ship: '#dfe8ff',
  shipTrim: '#ff9a3c',
  scanRing: '#4fc3f7',
  waypoint: '#ffd76a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-survey.best';
