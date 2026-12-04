// main.js — Halcyon Drift: the game loop, camera, collisions, docking and
// the state machine (title → playing → paused / complete / stranded).

import { buildWorld, nearestPlanet, nextObjective } from './world.js';
import { newShip, stepShip, clampToWorld, drawShip, SHIP } from './ship.js';
import { createInput, thrustVector, wasPressed, endFrame } from './input.js';
import { newSurvey, stepScan, logDiscovery, computeScore, SCAN_RANGE } from './scan.js';
import {
  drawBackground, drawStar, drawPlanet, drawAsteroids, drawStation,
  drawRoute, drawMinimap,
} from './render.js';
import { drawHud, drawLog, drawActionPrompt, drawLowFuel, drawScreen } from './hud.js';
import {
  createAudio, ensureAudio, playTone, playScanTick, playDiscovery,
  playThud, playRefuel, playAlarm, setThrustHum,
} from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const SEED = Number(params.get('seed') || 20261204);

const view = { w: 1280, h: 720 };
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.floor(view.w * dpr);
  canvas.height = Math.floor(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const input = createInput(canvas);
const audio = createAudio();

let world;
let ship;
let survey;
let screen;           // 'title' | 'playing' | 'paused' | 'complete' | 'stranded'
let strandedReason = '';
let target = null;    // planet the player clicked, for the route line
let camera = { x: 0, y: 0 };
let lastTick = 0;
let lastAlarm = 0;
let docked = false;
let refuelLogged = false;

/** Start (or restart) the whole survey from scratch. */
function startGame() {
  world = buildWorld(SEED);
  ship = newShip(world);
  survey = newSurvey();
  screen = 'title';
  strandedReason = '';
  target = null;
  docked = false;
  refuelLogged = false;
  const shot = params.get('shot');
  if (shot) {
    screen = applyShot(shot, world, ship, survey);
    survey.startedAt = 0;
  }
  centreCamera();
}

function centreCamera() {
  camera.x = Math.max(0, Math.min(world.width - view.w, ship.x - view.w / 2));
  camera.y = Math.max(0, Math.min(world.height - view.h, ship.y - view.h / 2));
}

/** Announce a discovery to screen readers. */
function announce(text) {
  statusEl.textContent = text;
}

/** Move the camera smoothly toward the ship. */
function followCamera(dt) {
  const tx = Math.max(0, Math.min(world.width - view.w, ship.x - view.w / 2));
  const ty = Math.max(0, Math.min(world.height - view.h, ship.y - view.h / 2));
  const k = 1 - Math.exp(-4 * dt);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
}

/** Asteroids orbit the star; a hit costs hull and bounces the ship off. */
function stepAsteroids(dt, now) {
  for (const a of world.asteroids) {
    const dx = a.x - world.center.x;
    const dy = a.y - world.center.y;
    const r = Math.hypot(dx, dy) || 1;
    let ang = Math.atan2(dy, dx);
    ang += (14 / r) * dt; // slow orbital drift
    a.x = world.center.x + Math.cos(ang) * r;
    a.y = world.center.y + Math.sin(ang) * r;
    a.angle += a.spin * dt;

    const gap = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (gap < a.radius + 16 && now > ship.invulnerableUntil) {
      ship.hull = Math.max(0, ship.hull - 12);
      ship.invulnerableUntil = now + 1.5;
      // Bounce away from the rock.
      const nx = (ship.x - a.x) / (gap || 1);
      const ny = (ship.y - a.y) / (gap || 1);
      ship.vx = nx * 220;
      ship.vy = ny * 220;
      playThud(audio);
      logDiscovery(survey, `Asteroid strike — hull down to ${Math.ceil(ship.hull)}.`, 'warn');
      announce(`Asteroid strike. Hull ${Math.ceil(ship.hull)}.`);
    }
  }
}

/** Docking at Beacon Halcyon: hold E inside the dock ring to refuel. */
function stepDock(dt, scanning) {
  const d = Math.hypot(ship.x - world.station.x, ship.y - world.station.y);
  const inDock = d < world.station.dockRange;
  if (inDock && scanning && ship.fuel < SHIP.maxFuel) {
    docked = true;
    ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + 22 * dt);
    if (ship.fuel >= SHIP.maxFuel && !refuelLogged) {
      refuelLogged = true;
      playRefuel(audio);
      logDiscovery(survey, 'Docked at Beacon Halcyon — tanks refilled to 100.', 'info');
      announce('Docked at Beacon Halcyon. Tanks refilled.');
    }
  } else {
    docked = false;
    if (!inDock) refuelLogged = false;
  }
  return inDock;
}

function update(dt, now) {
  survey.elapsed += dt;

  // The first key press or click unlocks audio (a user gesture is required
  // before the browser lets an AudioContext start).
  if (input.pressed.size > 0 || input.mouse.clicked) audio.unlocked = true;

  // Global keys, whatever the screen.
  if (wasPressed(input, 'm')) {
    audio.enabled = !audio.enabled;
    if (!audio.enabled) setThrustHum(audio, false);
  }
  if (wasPressed(input, 'r')) { startGame(); screen = 'playing'; return; }

  if (screen === 'title') {
    if (wasPressed(input, 'enter') || wasPressed(input, ' ') || input.mouse.clicked) {
      ensureAudio(audio);
      screen = 'playing';
      announce('Survey launched. Fly to a planet and hold E to scan it.');
    }
    return;
  }
  if (screen === 'paused') {
    if (wasPressed(input, 'p') || wasPressed(input, 'escape')) screen = 'playing';
    return;
  }
  if (screen !== 'playing') return;

  if (wasPressed(input, 'p') || wasPressed(input, 'escape')) { screen = 'paused'; return; }

  // Mouse: click a planet to set a course, click empty space to clear it.
  if (input.mouse.clicked) {
    ensureAudio(audio);
    const wx = input.mouse.x + camera.x;
    const wy = input.mouse.y + camera.y;
    let hit = null;
    for (const p of world.planets) {
      if (Math.hypot(p.x - wx, p.y - wy) < p.radius + 34) { hit = p; break; }
    }
    target = hit;
    if (hit) playTone(audio, 660, 0.08, 'sine', 0.06);
  }

  const thrust = thrustVector(input);
  const burning = stepShip(ship, thrust, dt);
  setThrustHum(audio, burning);
  clampToWorld(ship, world);
  followCamera(dt);
  stepAsteroids(dt, now);

  const scanning = input.keys.has('e') || input.mouse.down;
  const inDock = stepDock(dt, scanning);
  const near = nearestPlanet(world, ship.x, ship.y);
  const inScanRange = near.planet && !near.planet.surveyed && near.gap <= SCAN_RANGE;
  const done = stepScan(world, ship, survey, scanning && !inDock, dt);
  if (done) {
    playDiscovery(audio);
    announce(`${done.name} surveyed. ${done.blurb}`);
  }
  if (inScanRange && scanning) {
    const frac = near.planet.scanProgress;
    if (Math.floor(now * 6) !== lastTick) {
      lastTick = Math.floor(now * 6);
      playScanTick(audio, frac);
    }
  }

  // Low-fuel alarm, at most once every 4 seconds.
  if (ship.fuel < 20 && now - lastAlarm > 4) {
    lastAlarm = now;
    playAlarm(audio);
  }

  // Lose states: hull gone, or out of fuel and becalmed far from home.
  if (ship.hull <= 0) {
    survey.score = computeScore(survey, ship);
    strandedReason = 'The hull gave out in the dark between worlds.';
    screen = 'stranded';
    setThrustHum(audio, false);
    return;
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  const homeD = Math.hypot(ship.x - world.station.x, ship.y - world.station.y);
  if (ship.fuel <= 0 && speed < 6 && homeD > world.station.dockRange) {
    survey.score = computeScore(survey, ship);
    strandedReason = 'Out of fuel, drifting far from any help. The survey ends here.';
    screen = 'stranded';
    setThrustHum(audio, false);
    return;
  }

  // Win state: every world charted.
  if (survey.surveyed >= 8) {
    survey.score = computeScore(survey, ship);
    screen = 'complete';
    setThrustHum(audio, false);
    playDiscovery(audio);
    announce('Survey complete. All eight worlds charted.');
  }
}

function render(now) {
  drawBackground(ctx, world, camera, view, now);
  drawStar(ctx, world, camera, view);
  drawStation(ctx, world, camera, view, now);
  drawAsteroids(ctx, world, camera, view, now);
  const objective = nextObjective(world);
  for (const p of world.planets) {
    drawPlanet(ctx, p, camera, view, now, objective === p || target === p);
  }
  if (target && screen === 'playing') {
    drawRoute(ctx, ship.x, ship.y, target.x, target.y, camera);
  }
  drawShip(ctx, ship, now, camera);

  if (screen === 'playing' || screen === 'paused') {
    drawHud(ctx, ship, survey, objective, view, ship.fuel < 20);
    drawLog(ctx, survey, view);
    drawMinimap(ctx, world, ship, view);
    const near = nearestPlanet(world, ship.x, ship.y);
    const inDock = Math.hypot(ship.x - world.station.x, ship.y - world.station.y) < world.station.dockRange;
    if (inDock && ship.fuel < SHIP.maxFuel) {
      drawActionPrompt(ctx, view, 'DOCKED — hold E to refuel', ship.fuel / SHIP.maxFuel);
    } else if (near.planet && !near.planet.surveyed && near.gap <= SCAN_RANGE) {
      drawActionPrompt(ctx, view, `SCANNING ${near.planet.name.toUpperCase()} — hold E`, near.planet.scanProgress);
    }
    if (ship.fuel < 20 && screen === 'playing') drawLowFuel(ctx, view, now);
  }

  if (screen === 'title') drawScreen(ctx, view, 'title');
  else if (screen === 'paused') drawScreen(ctx, view, 'paused');
  else if (screen === 'complete') drawScreen(ctx, view, 'complete', { score: survey.score, survey, ship });
  else if (screen === 'stranded') drawScreen(ctx, view, 'stranded', { score: survey.score, survey, reason: strandedReason });
}

let lastTime = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  update(dt, now);
  render(now);
  endFrame(input);
  requestAnimationFrame(frame);
}

startGame();
requestAnimationFrame(frame);
