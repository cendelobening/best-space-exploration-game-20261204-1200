// Every pixel of the game: the starfield, the sun, the orbiting planets, the
// stations, the asteroid belts, the ship with its engine flame, and the scan
// and harvest rings that answer the player's actions.
import { FIELD, PALETTE, RESOURCES, SHIP, SUN } from './config.js';

const particles = [];

/** A puff of engine exhaust at the ship's tail. */
export function puffExhaust(ship) {
  if (particles.length > 240) return;
  const back = ship.angle + Math.PI;
  particles.push({
    x: ship.x + Math.cos(back) * 16,
    y: ship.y + Math.sin(back) * 16,
    vx: Math.cos(back) * 60 - ship.vx * 0.2 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 60 - ship.vy * 0.2 + (Math.random() - 0.5) * 30,
    life: 0.55,
    max: 0.55,
    size: 2.5 + Math.random() * 2.5,
  });
}

/** A ring burst where a scan lands. */
export function burstScan(x, y, colour) {
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2;
    particles.push({
      x, y,
      vx: Math.cos(a) * 120,
      vy: Math.sin(a) * 120,
      life: 0.7, max: 0.7,
      size: 2,
      colour,
    });
  }
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawStars(ctx, system, time) {
  for (const layer of system.stars) {
    for (const s of layer.stars) {
      const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.twinkle);
      ctx.globalAlpha = tw * (0.35 + layer.depth * 0.6);
      ctx.fillStyle = s.r > 1.6 ? PALETTE.starBright : PALETTE.starDim;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx, time) {
  const pulse = 1 + Math.sin(time * 1.3) * 0.03;
  const glow = ctx.createRadialGradient(SUN.x, SUN.y, SUN.radius * 0.4, SUN.x, SUN.y, SUN.radius * 3.1);
  glow.addColorStop(0, 'rgba(255, 154, 60, 0.55)');
  glow.addColorStop(0.45, 'rgba(255, 154, 60, 0.16)');
  glow.addColorStop(1, 'rgba(255, 154, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.radius * 3.1, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(SUN.x - 10, SUN.y - 10, 4, SUN.x, SUN.y, SUN.radius * pulse);
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(0.6, PALETTE.sunCore);
  core.addColorStop(1, PALETTE.sunGlow);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 106, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.heatRadius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPlanet(ctx, p, time) {
  ctx.strokeStyle = 'rgba(139, 147, 163, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, p.orbit, 0, Math.PI * 2);
  ctx.stroke();
  if (p.ring) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(238, 241, 245, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.7, p.size * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const g = ctx.createRadialGradient(p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.15, p.x, p.y, p.size);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, p.colour);
  g.addColorStop(1, '#0a0d18');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.35)';
  for (const c of p.craters) {
    ctx.beginPath();
    ctx.arc(p.x + c.dx * p.size, p.y + c.dy * p.size, c.r * p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Survey state: an unscanned world shows a faint question mark; a scanned
  // one shows its resource colour; a harvested one is dimmed.
  ctx.font = 'bold 15px ' + 'system-ui, sans-serif';
  ctx.textAlign = 'center';
  if (!p.scanned) {
    ctx.fillStyle = 'rgba(238, 241, 245, 0.75)';
    ctx.fillText('?', p.x, p.y - p.size - 8);
  } else {
    const res = RESOURCES[p.resource];
    ctx.fillStyle = p.harvested ? 'rgba(139, 147, 163, 0.9)' : res.colour;
    ctx.fillText(p.harvested ? '✓ ' + p.name : p.name, p.x, p.y - p.size - 8);
  }
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(238, 241, 245, 0.6)';
  ctx.fillText(p.scanned ? RESOURCES[p.resource].name : 'unscanned', p.x, p.y + p.size + 14);
}

function drawStation(ctx, s, time) {
  const spin = time * 0.4;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.strokeStyle = '#7ee2a0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    const a = spin + (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.fillStyle = '#0d1526';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ee2a0';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('H', 0, 4);
  ctx.restore();
  ctx.fillStyle = 'rgba(238, 241, 245, 0.8)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.name + ' — refuel & sell', s.x, s.y + 42);
}

function drawAsteroids(ctx, system) {
  ctx.fillStyle = '#8d7d6b';
  ctx.strokeStyle = '#5d5247';
  ctx.lineWidth = 1;
  for (const a of system.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.beginPath();
    ctx.moveTo(a.points[0].x * a.size, a.points[0].y * a.size);
    for (let i = 1; i < a.points.length; i += 1) ctx.lineTo(a.points[i].x * a.size, a.points[i].y * a.size);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 13 + Math.sin(time * 42) * 5 + (ship.boosting ? 9 : 0);
    const grad = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-11, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.ship;
  ctx.strokeStyle = '#5f7d99';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-14, -15);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-14, 15);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.shipTrim;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(6, -3);
  ctx.lineTo(6, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath();
  ctx.arc(8, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRings(ctx, survey, ship) {
  if (survey.scanTarget) {
    const p = survey.scanTarget;
    ctx.strokeStyle = PALETTE.scanRing;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size + 12 + Math.sin(performance.now() / 180) * 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * survey.scanProgress);
    ctx.stroke();
    ctx.fillStyle = PALETTE.scanRing;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCANNING… ' + Math.round(survey.scanProgress * 100) + '%', p.x, p.y - p.size - 26);
  }
  if (survey.harvestTarget) {
    const p = survey.harvestTarget;
    ctx.strokeStyle = RESOURCES[p.resource].colour;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * survey.harvestProgress);
    ctx.stroke();
    ctx.fillStyle = RESOURCES[p.resource].colour;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARVESTING… ' + Math.round(survey.harvestProgress * 100) + '%', p.x, p.y - p.size - 26);
  }
  if (survey.scooping) {
    ctx.strokeStyle = 'rgba(255, 154, 60, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 26 + Math.sin(performance.now() / 120) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawWaypoint(ctx, waypoint, ship) {
  if (!waypoint) return;
  ctx.save();
  ctx.strokeStyle = PALETTE.waypoint;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(waypoint.x, waypoint.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(waypoint.x, waypoint.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(waypoint.x, waypoint.y - 16);
  ctx.lineTo(waypoint.x, waypoint.y + 16);
  ctx.moveTo(waypoint.x - 16, waypoint.y);
  ctx.lineTo(waypoint.x + 16, waypoint.y);
  ctx.stroke();
  ctx.restore();
  const d = Math.hypot(waypoint.x - ship.x, waypoint.y - ship.y);
  ctx.fillStyle = PALETTE.waypoint;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(d) + ' km', waypoint.x, waypoint.y + 28);
}

/** Draw one frame of the world. `view` carries ship, survey and waypoint. */
export function drawScene(ctx, system, ship, survey, waypoint, time, dt) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  stepParticles(dt);
  drawStars(ctx, system, time);
  drawSun(ctx, time);
  drawAsteroids(ctx, system);
  for (const s of system.stations) drawStation(ctx, s, time);
  for (const p of system.planets) drawPlanet(ctx, p, time);
  drawWaypoint(ctx, waypoint, ship);
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max) * 0.8;
    ctx.fillStyle = pt.colour || '#ffb347';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, ship, time);
  drawRings(ctx, survey, ship);
}
