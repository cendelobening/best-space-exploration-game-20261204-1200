// Starfall Survey — the browser wiring: the canvas, the HUD, the screens and
// the frame loop. The rules live in game.js; this file only shows them and
// turns keys and clicks into the held inputs the simulation reads.
import { FIELD, MISSION, STEP } from './config.js';
import { WORLD_SEED } from './system.js';
import { createGame, resetGame, stepGame, targetShare } from './game.js';
import { drawScene, puffExhaust, burstScan } from './draw.js';
import { createInput, steerVector, wantsBoost, wantsScan, wantsHarvest, consumePress, endFrame } from './input.js';
import { playSound, setMuted, isMuted } from './audio.js';
import { gameForPage } from './shots.js';
import { surveyCount } from './scan.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const els = {
  credits: $('credits'), fuel: $('fuel'), fuelbar: $('fuelbar').firstElementChild,
  hull: $('hull'), hullbar: $('hullbar').firstElementChild,
  cargo: $('cargo'), cargovalue: $('cargovalue'), clock: $('clock'),
  target: $('target'), targetbar: $('targetbar').firstElementChild,
  loglist: $('loglist'), surveycount: $('surveycount'),
  flash: $('flash'), objective: $('objective'), screen: $('screen'), screencard: $('screencard'),
  status: $('status'),
};

const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || '');
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : WORLD_SEED;
const { game, staged } = gameForPage(seed);

let lastSound = '';
let lastScanDone = false;

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function renderHud() {
  const ship = game.ship;
  els.credits.textContent = Math.floor(ship.credits);
  els.fuel.textContent = Math.floor(ship.fuel);
  els.fuelbar.style.width = `${Math.max(0, ship.fuel)}%`;
  els.hull.textContent = Math.floor(ship.hull);
  els.hullbar.style.width = `${Math.max(0, ship.hull)}%`;
  els.cargo.textContent = ship.cargo;
  els.cargovalue.textContent = ship.cargoValue;
  els.clock.textContent = fmtClock(game.timeLeft);
  els.target.textContent = `${Math.floor(ship.credits)} / ${MISSION.targetCredits}`;
  els.targetbar.style.width = `${targetShare(game) * 100}%`;
  const counts = surveyCount(game.system);
  els.surveycount.textContent = `Surveyed ${counts.scanned}/${counts.total} worlds · harvested ${counts.harvested}`;
  const items = game.survey.log.map((e) => `<li><span class="t">${e.at}</span>${e.text}</li>`).join('');
  if (els.loglist.dataset.rendered !== items) {
    els.loglist.innerHTML = items;
    els.loglist.dataset.rendered = items;
  }
  if (game.survey.message && game.time < game.survey.messageUntil) {
    els.flash.style.display = 'block';
    els.flash.textContent = game.survey.message;
  } else {
    els.flash.style.display = 'none';
  }
  const next = game.system.planets.find((p) => !p.scanned) || game.system.planets.find((p) => !p.harvested);
  els.objective.innerHTML = next
    ? `Objective: reach <b>${next.name}</b> — ${next.scanned ? 'hold Q to harvest' : 'hold E to scan'} · sell cargo at a station · <b>${MISSION.targetCredits} cr</b> before the clock ends`
    : `Objective: sell your cargo at a station to reach <b>${MISSION.targetCredits} cr</b>`;
}

function showScreen(kind) {
  const ship = game.ship;
  const counts = surveyCount(game.system);
  if (kind === 'title') {
    els.screencard.innerHTML = `<h1>STARFALL SURVEY</h1>
      <p>Seven worlds orbit the star Helix. You fly the survey ship <b>SV Halcyon</b> with one tank of fuel and five minutes on the clock: scan the worlds, harvest what they hold, sell the cargo at a station, and bank <b>${MISSION.targetCredits} credits</b> before time runs out. The outer worlds pay best — and cost the most fuel to reach.</p>
      <p class="keys"><b>WASD / arrows</b> thrust &nbsp;·&nbsp; <b>Shift</b> boost &nbsp;·&nbsp; <b>E</b> scan &nbsp;·&nbsp; <b>Q</b> harvest / scoop &nbsp;·&nbsp; <b>click</b> set a waypoint &nbsp;·&nbsp; <b>M</b> mute</p>
      <p>Press <b>Enter</b> or click to launch.</p>`;
  } else if (kind === 'win') {
    els.screencard.innerHTML = `<h1>SURVEY COMPLETE</h1>
      <p>The hold is full, the log is rich, and the Helix system is mapped. You banked <b>${Math.floor(ship.credits)} credits</b> with ${counts.scanned} worlds surveyed and ${counts.harvested} harvested, in ${fmtClock(MISSION.seconds - game.timeLeft)} of flight time.</p>
      <p>Press <b>R</b> to fly again.</p>`;
  } else if (kind === 'over') {
    const why = game.outcome === 'stranded'
      ? 'Out of fuel, adrift between the worlds.'
      : game.outcome === 'wrecked'
        ? 'The hull gave out under the beating it took.'
        : 'The mission clock ran out before the target was banked.';
    els.screencard.innerHTML = `<h1>MISSION OVER</h1>
      <p>${why}</p>
      <p>You banked <b>${Math.floor(ship.credits)} credits</b> of the ${MISSION.targetCredits} target, surveyed ${counts.scanned} worlds and harvested ${counts.harvested}.</p>
      <p>Press <b>R</b> to try another route.</p>`;
  }
  els.screen.style.display = kind === 'play' ? 'none' : 'flex';
  els.status.textContent = els.screencard.textContent;
}

function heldInput() {
  return {
    steer: steerVector(input),
    boost: wantsBoost(input),
    scan: wantsScan(input),
    harvest: wantsHarvest(input),
  };
}

let last = performance.now();
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (staged !== null) {
    // A staged screenshot scene: draw it once and hold the frame still.
    drawScene(ctx, game.system, game.ship, game.survey, game.waypoint, game.time, 0);
    renderHud();
    showScreen(staged.screen === 'title' ? 'title' : staged.screen === 'win' ? 'win' : staged.screen === 'over' ? 'over' : 'play');
    return;
  }

  if (game.screen === 'title') {
    if (consumePress(input, 'start') || input.clicked) {
      game.screen = 'play';
      input.clicked = false;
    }
    drawScene(ctx, game.system, game.ship, game.survey, game.waypoint, game.time, dt);
    showScreen('title');
    endFrame(input);
    return;
  }
  if (game.screen === 'win' || game.screen === 'over') {
    if (consumePress(input, 'restart')) {
      resetGame(game);
      showScreen('play');
    }
    drawScene(ctx, game.system, game.ship, game.survey, game.waypoint, game.time, dt);
    showScreen(game.screen);
    endFrame(input);
    return;
  }

  if (consumePress(input, 'mute')) setMuted(!isMuted());
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    const held = heldInput();
    const event = stepGame(game, held, STEP);
    if (event !== '') {
      if (event === 'scanDone' && game.survey.scanTarget) burstScan(game.survey.scanTarget.x, game.survey.scanTarget.y, '#4fc3f7');
      if (event !== lastSound || event === 'scanDone' || event === 'harvest') playSound(event);
      lastSound = event;
    }
    if (game.ship.thrusting) puffExhaust(game.ship);
    if (game.survey.scanTarget && !lastScanDone) lastScanDone = true;
    if (!game.survey.scanTarget) lastScanDone = false;
  }
  drawScene(ctx, game.system, game.ship, game.survey, input.waypoint, game.time, dt);
  game.waypoint = input.waypoint;
  renderHud();
  showScreen('play');
  endFrame(input);
}

input.onFirstGesture = () => {
  if (game.screen === 'title') game.screen = 'play';
};
renderHud();
showScreen(staged !== null && staged.screen === 'title' ? 'title' : 'play');
requestAnimationFrame(frame);
