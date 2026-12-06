// A simple autopilot the screenshot scenes use: it flies the real ship, with
// the real fuel and physics, toward a point, and brakes as it arrives. The
// scenes it stages are games really played, not posed pictures.
import { BELTS, SHIP, SUN } from './config.js';

/**
 * A steering wish toward (tx, ty) from the ship's state. Returns {x, y}
 * in [-1, 1] plus whether to boost. The pilot brakes inside `slowRadius`
 * and never asks for thrust it cannot afford. `hazards` (asteroids, when
 * given) bend the wish away from rocks straight ahead of the ship. Inside
 * an asteroid belt the pilot slows down and looks further ahead, because a
 * rock crossed at full speed is a rock hit.
 */
export function pilotSteer(ship, tx, ty, slowRadius = 120, hazards = null) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return { x: 0, y: 0, boost: false };
  // Desired velocity: full speed far away, easing to a stop up close.
  let want = Math.min(SHIP.maxSpeed * 0.85, dist * 1.4);
  const sunDist = Math.hypot(ship.x - SUN.x, ship.y - SUN.y);
  const inBelt = BELTS.some((b) => Math.abs(sunDist - b.orbit) < b.width + 35);
  if (inBelt) want = Math.min(want, 135);
  const vx = (dx / dist) * want;
  const vy = (dy / dist) * want;
  // Steer on the velocity error, so the ship's drift is corrected, not fought.
  let ex = vx - ship.vx;
  let ey = vy - ship.vy;
  if (hazards !== null) {
    // Dodge the nearest rock lying ahead: push sideways, away from it.
    const look = inBelt ? 180 : 110;
    let worst = null;
    let worstScore = 0;
    for (const a of hazards) {
      const ax = a.x - ship.x;
      const ay = a.y - ship.y;
      const ad = Math.hypot(ax, ay);
      if (ad > look || ad < 1) continue;
      const ahead = (ax * ship.vx + ay * ship.vy) / (ad * (Math.hypot(ship.vx, ship.vy) || 1) + 1e-9);
      if (ahead < 0.2) continue;
      const score = (look - ad) * ahead;
      if (score > worstScore) { worstScore = score; worst = a; }
    }
    if (worst !== null) {
      const away = Math.atan2(ship.y - worst.y, ship.x - worst.x);
      const strength = 300 * (worstScore / look);
      ex += Math.cos(away) * strength;
      ey += Math.sin(away) * strength;
    }
  }
  const emag = Math.hypot(ex, ey);
  if (emag < 12) return { x: 0, y: 0, boost: false };
  const boost = dist > 320 && ship.fuel > 30 && !inBelt;
  return { x: ex / emag, y: ey / emag, boost };
}

/** A waypoint a little outside a planet's scan ring, so the pilot parks in range. */
export function approachPoint(planet, fromX, fromY) {
  const dx = planet.x - fromX;
  const dy = planet.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  // 70 clears the planet's edge but stays inside the harvest ring (96),
  // so the pilot can scan (150) and then harvest without repositioning.
  const standOff = planet.size + 70;
  return { x: planet.x - (dx / d) * standOff, y: planet.y - (dy / d) * standOff };
}
