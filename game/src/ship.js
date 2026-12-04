// ship.js — the survey ship SV Halcyon: thrust, drift, hull and fuel.

export const SHIP = {
  maxFuel: 100,
  maxHull: 100,
  thrust: 260,      // acceleration, world units per second squared
  drag: 0.55,       // gentle drag so drift decays instead of sliding forever
  maxSpeed: 340,
  burnPerSecond: 5.5, // fuel burned while any thruster fires
};

/** A fresh ship, parked beside the home station. */
export function newShip(world) {
  return {
    x: world.station.x + 70,
    y: world.station.y + 40,
    vx: 0,
    vy: 0,
    angle: -0.6,      // nose direction, radians
    fuel: SHIP.maxFuel,
    hull: SHIP.maxHull,
    thrusting: false,
    trail: [],        // recent positions for the engine-flame trail
    invulnerableUntil: 0,
  };
}

/**
 * Step the ship one frame. `thrust` is {x, y} in [-1, 1] from input; `dt` is
 * seconds. Returns true while a thruster is actually burning.
 */
export function stepShip(ship, thrust, dt) {
  const mag = Math.hypot(thrust.x, thrust.y);
  let burning = false;
  if (mag > 0.05 && ship.fuel > 0) {
    const nx = thrust.x / Math.max(mag, 1);
    const ny = thrust.y / Math.max(mag, 1);
    ship.vx += nx * SHIP.thrust * dt;
    ship.vy += ny * SHIP.thrust * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - SHIP.burnPerSecond * dt);
    burning = true;
  }
  // Drag and speed cap keep the drift readable instead of runaway.
  const damp = Math.exp(-SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.thrusting = burning;

  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
  return burning;
}

/** Keep the ship inside the Reach; the edge pushes back softly. */
export function clampToWorld(ship, world) {
  const m = 60;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > world.width - m) { ship.x = world.width - m; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > world.height - m) { ship.y = world.height - m; ship.vy = -Math.abs(ship.vy) * 0.4; }
}

/** Draw the ship: a slim survey hull with a lit cockpit and an engine flame. */
export function drawShip(ctx, ship, now, cam) {
  ctx.save();
  ctx.translate(ship.x - cam.x, ship.y - cam.y);

  // Engine trail: fading dots behind the hull.
  for (let i = 0; i < ship.trail.length; i++) {
    const t = ship.trail[i];
    const fade = i / ship.trail.length;
    ctx.fillStyle = `rgba(120, 200, 255, ${(fade * 0.25).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(t.x - ship.x, t.y - ship.y, 2 + fade * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(now * 40) * 5;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a dart with swept wings, pale blue-grey with a warm stripe.
  ctx.fillStyle = '#cfe3f2';
  ctx.strokeStyle = '#5f7d99';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-14, -16);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-14, 16);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(6, -3);
  ctx.lineTo(6, 3);
  ctx.closePath();
  ctx.fill();
  // Cockpit glass.
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath();
  ctx.arc(8, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
