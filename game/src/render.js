// render.js — everything the camera sees: nebulae, starfield, star, planets,
// asteroids, station, route lines and the minimap.

import { SCAN_RANGE } from './scan.js';

/** Draw the deep background: nebula washes and twinkling stars. */
export function drawBackground(ctx, world, cam, view, now) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, view.w, view.h);

  for (const n of world.nebulae) {
    const sx = n.x - cam.x;
    const sy = n.y - cam.y;
    if (sx < -n.radius || sx > view.w + n.radius || sy < -n.radius || sy > view.h + n.radius) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.radius);
    g.addColorStop(0, `hsla(${n.hue}, 70%, 32%, 0.16)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - n.radius, sy - n.radius, n.radius * 2, n.radius * 2);
  }

  for (const s of world.stars) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < 0 || sx > view.w || sy < 0 || sy > view.h) continue;
    const tw = 0.55 + 0.45 * Math.sin(now * 1.6 + s.twinkle);
    ctx.fillStyle = s.warm
      ? `rgba(255, 225, 180, ${(0.85 * tw).toFixed(3)})`
      : `rgba(210, 230, 255, ${(0.85 * tw).toFixed(3)})`;
    ctx.fillRect(sx, sy, s.size, s.size);
  }
}

/** The home star: a bright core with a warm halo. */
export function drawStar(ctx, world, cam, view) {
  const sx = world.star.x - cam.x;
  const sy = world.star.y - cam.y;
  const r = world.star.radius;
  if (sx < -r * 3 || sx > view.w + r * 3 || sy < -r * 3 || sy > view.h + r * 3) return;
  const halo = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 3);
  halo.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
  halo.addColorStop(0.4, 'rgba(255, 140, 50, 0.14)');
  halo.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - r * 3, sy - r * 3, r * 6, r * 6);
  const core = ctx.createRadialGradient(sx - r * 0.2, sy - r * 0.2, 0, sx, sy, r);
  core.addColorStop(0, '#fff7d6');
  core.addColorStop(0.6, '#ffd166');
  core.addColorStop(1, '#ff7b2e');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
}

/** One planet: sphere shading, bands or craters by kind, name tag, scan ring. */
export function drawPlanet(ctx, p, cam, view, now, isTarget) {
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  const r = p.radius;
  if (sx < -r - 200 || sx > view.w + r + 200 || sy < -r - 200 || sy > view.h + r + 200) return;

  // Orbit guide, faint, so the map reads as a system.
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(2100 - cam.x, 1500 - cam.y, p.orbit, 0, Math.PI * 2);
  ctx.stroke();

  const shade = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.4, r * 0.1, sx, sy, r);
  shade.addColorStop(0, p.color);
  shade.addColorStop(1, p.dark);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface detail by kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  if (p.kind === 'Gas giant') {
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(sx - r, sy + i * r * 0.32 - r * 0.08, r * 2, r * 0.16);
    }
    ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sx + r * 0.3, sy + r * 0.25, r * 0.34, r * 0.16, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'Ocean world') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(sx - r * 0.2, sy - r * 0.5, r * 0.5, r * 0.18, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(sx + r * 0.35, sy + r * 0.45, r * 0.4, r * 0.14, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rocky / volcanic / ice / dead: craters.
    for (let i = 0; i < 5; i++) {
      const a = (i * 2.399) % (Math.PI * 2);
      const d = r * 0.45;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.8, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Terminator: the night side.
  const night = ctx.createLinearGradient(sx - r, sy - r, sx + r, sy + r);
  night.addColorStop(0, 'rgba(0,0,0,0)');
  night.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = night;
  ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.restore();

  // Atmosphere rim.
  ctx.strokeStyle = p.surveyed ? 'rgba(140, 255, 170, 0.55)' : 'rgba(180, 220, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, r + 1.5, 0, Math.PI * 2);
  ctx.stroke();

  // Scan ring while a scan is in progress, and the scan-range halo.
  if (p.scanProgress > 0 && !p.surveyed) {
    ctx.strokeStyle = 'rgba(127, 231, 255, 0.35)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(sx, sy, r + SCAN_RANGE, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7fe7ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, r + 10, -Math.PI / 2, -Math.PI / 2 + p.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
  if (p.surveyed) {
    ctx.fillStyle = '#8cffb0';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', sx, sy - r - 26);
  }

  // Name tag.
  ctx.fillStyle = isTarget ? '#ffd166' : '#dfe9f5';
  ctx.font = (isTarget ? 'bold 14px' : '13px') + ' monospace';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), sx, sy - r - 10);
  ctx.fillStyle = 'rgba(190, 205, 225, 0.75)';
  ctx.font = '11px monospace';
  ctx.fillText(p.kind, sx, sy + r + 16);
}

/** Asteroids: grey tumbling rocks, drifting slowly around the star. */
export function drawAsteroids(ctx, world, cam, view, now) {
  for (const a of world.asteroids) {
    const sx = a.x - cam.x;
    const sy = a.y - cam.y;
    if (sx < -40 || sx > view.w + 40 || sy < -40 || sy > view.h + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.angle + now * a.spin * 0.1);
    ctx.fillStyle = '#8d8d99';
    ctx.strokeStyle = '#5c5c66';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const rr = a.radius * (0.75 + ((i * 37) % 10) / 40);
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/** The home station: a ring with docking lights and a refuel beacon. */
export function drawStation(ctx, world, cam, view, now) {
  const s = world.station;
  const sx = s.x - cam.x;
  const sy = s.y - cam.y;
  if (sx < -160 || sx > view.w + 160 || sy < -160 || sy > view.h + 160) return;
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.25)';
  ctx.setLineDash([4, 10]);
  ctx.beginPath();
  ctx.arc(sx, sy, s.dockRange, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(now * 0.15);
  ctx.strokeStyle = '#cfe3f2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1b2b40';
  ctx.beginPath();
  ctx.arc(0, 0, s.radius - 6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#7fe7ff' : '#ffb347';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * s.radius, Math.sin(a) * s.radius, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BEACON HALCYON', sx, sy - s.radius - 12);
  ctx.fillStyle = 'rgba(190, 205, 225, 0.75)';
  ctx.font = '11px monospace';
  ctx.fillText('home station · refuel here', sx, sy + s.radius + 16);
}

/** A dashed route line from the ship to its clicked target planet. */
export function drawRoute(ctx, fromX, fromY, toX, toY, cam) {
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.6)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fromX - cam.x, fromY - cam.y);
  ctx.lineTo(toX - cam.x, toY - cam.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(toX - cam.x, toY - cam.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

/** The minimap: the whole Reach in one corner, with ship, planets and station. */
export function drawMinimap(ctx, world, ship, view) {
  const w = 190;
  const h = 135;
  const x0 = view.w - w - 14;
  const y0 = 14;
  const sx = w / world.width;
  const sy = h / world.height;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x0 + world.star.x * sx, y0 + world.star.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? '#8cffb0' : p.color;
    ctx.beginPath();
    ctx.arc(x0 + p.x * sx, y0 + p.y * sy, p.surveyed ? 3 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(x0 + world.station.x * sx - 2, y0 + world.station.y * sy - 2, 4, 4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + ship.x * sx, y0 + ship.y * sy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(x0 + ship.x * sx, y0 + ship.y * sy, 5.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(190, 205, 225, 0.8)';
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('THE REACH', x0 + 4, y0 + h - 6);
}
