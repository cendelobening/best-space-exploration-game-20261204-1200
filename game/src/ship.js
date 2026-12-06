// The survey ship: position, velocity, fuel, hull and cargo, and the thrust
// physics that give it drift. Thrust points where the pilot steers; the ship
// keeps its velocity when the engines cut, so every route costs fuel.
import { FIELD, SHIP } from './config.js';

export function createShip() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height - 90,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    cargo: 0,
    cargoValue: 0,
    credits: 0,
    thrusting: false,
    boosting: false,
    flame: 0,
  };
}

/**
 * Steer the ship for one step. `steer` is {x, y} in [-1, 1] (a unit wish
 * direction) and `boost` asks for full burn. Returns the fuel burned.
 */
export function stepShip(ship, steer, boost, dt) {
  const mag = Math.hypot(steer.x, steer.y);
  ship.thrusting = mag > 0.05 && ship.fuel > 0;
  ship.boosting = ship.thrusting && boost && ship.fuel > 0;
  if (ship.thrusting) {
    const nx = steer.x / (mag || 1);
    const ny = steer.y / (mag || 1);
    const accel = ship.boosting ? SHIP.boostAccel : SHIP.accel;
    ship.vx += nx * accel * dt;
    ship.vy += ny * accel * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - (ship.boosting ? SHIP.boostDrain : SHIP.thrustDrain) * dt);
    ship.flame = Math.min(1, ship.flame + dt * 8);
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 6);
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The survey field has soft walls: the ship bounces back inside.
  if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

/** True when the ship has no fuel left to burn. */
export function isStranded(ship) {
  return ship.fuel <= 0;
}
