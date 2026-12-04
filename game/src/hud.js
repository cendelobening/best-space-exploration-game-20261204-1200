// hud.js — the cockpit readouts: fuel and hull bars, resource figures, the
// discovery log, the objective line, and the title / pause / end screens.

import { clockText, routeFuelCost } from './scan.js';

/** One labelled bar (fuel, hull): label, fill fraction, colour, value text. */
function drawBar(ctx, x, y, w, label, frac, color, valueText) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(x, y, w, 22);
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.4)';
  ctx.strokeRect(x, y, w, 22);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + 15);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + 15);
}

/** Top-left readouts plus the objective line under them. */
export function drawHud(ctx, ship, survey, objective, view, lowFuel) {
  const x = 14;
  let y = 14;
  drawBar(ctx, x, y, 250, 'FUEL', ship.fuel / 100, lowFuel ? '#ff5a4e' : '#ffb347', `${Math.ceil(ship.fuel)} / 100`);
  y += 28;
  drawBar(ctx, x, y, 250, 'HULL', ship.hull / 100, ship.hull < 30 ? '#ff5a4e' : '#7fe7ff', `${Math.ceil(ship.hull)} / 100`);
  y += 30;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(x, y, 250, 64);
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.4)';
  ctx.strokeRect(x, y, 250, 64);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`◆ DATA        ${survey.data}`, x + 10, y + 20);
  ctx.fillStyle = '#c9a7e8';
  ctx.fillText(`◆ EXOTIC MATTER  ${survey.matter}`, x + 10, y + 40);
  ctx.fillStyle = '#8cffb0';
  ctx.fillText(`◆ WORLDS SURVEYED  ${survey.surveyed} / 8`, x + 10, y + 58);

  // Objective line: the next world and what the trip there costs.
  const oy = y + 76;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  const line = objective
    ? `NEXT: ${objective.name} — ${objective.kind} · route ≈ ${routeFuelCost(ship, objective)} fuel`
    : 'ALL WORLDS SURVEYED — return to Beacon Halcyon';
  ctx.font = '12px monospace';
  const lw = ctx.measureText(line).width + 20;
  ctx.fillRect(x, oy, lw, 22);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
  ctx.strokeRect(x, oy, lw, 22);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(line, x + 10, oy + 15);

  // Mission clock, bottom-left.
  ctx.fillStyle = 'rgba(223, 233, 245, 0.85)';
  ctx.font = '12px monospace';
  ctx.fillText(`MISSION TIME ${clockText(survey.elapsed)}`, x, view.h - 14);
}

/** The discovery log: a right-side panel with the newest finds on top. */
export function drawLog(ctx, survey, view) {
  const w = 300;
  const h = Math.min(320, 34 + survey.log.length * 0 + 190);
  const x = view.w - w - 14;
  const y = 164;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.4)';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 12, y + 20);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.4)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 28);
  ctx.lineTo(x + w - 12, y + 28);
  ctx.stroke();

  const entries = survey.log.slice(0, 5);
  if (entries.length === 0) {
    ctx.fillStyle = 'rgba(190, 205, 225, 0.7)';
    ctx.font = '12px monospace';
    ctx.fillText('No discoveries yet.', x + 12, y + 52);
    ctx.fillText('Fly to a planet and hold E', x + 12, y + 70);
    ctx.fillText('to scan it.', x + 12, y + 88);
  }
  let ly = y + 50;
  for (const e of entries) {
    ctx.fillStyle = e.kind === 'discovery' ? '#8cffb0' : e.kind === 'warn' ? '#ff9d5c' : '#dfe9f5';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`[${clockText(e.time)}]`, x + 12, ly);
    ctx.font = '11px monospace';
    ctx.fillStyle = '#dfe9f5';
    wrapText(ctx, e.text, x + 62, ly, w - 74, 13);
    ly += 28;
  }
  ctx.fillStyle = 'rgba(190, 205, 225, 0.7)';
  ctx.font = '11px monospace';
  ctx.fillText('WASD / arrows — thrust · E — scan / dock', x + 12, y + h - 24);
  ctx.fillText('Click a planet — set course · P — pause', x + 12, y + h - 10);
}

/** Wrap a log line to the panel width, up to two lines. */
function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (lines >= 2) return;
      line = word;
    } else {
      line = test;
    }
  }
  if (lines < 2 && line) ctx.fillText(line, x, y + lines * lineH);
}

/** Centre-screen prompt shown while a scan or a dock is in progress. */
export function drawActionPrompt(ctx, view, text, frac) {
  const w = 340;
  const x = (view.w - w) / 2;
  const y = view.h - 110;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.8)';
  ctx.fillRect(x, y, w, 46);
  ctx.strokeStyle = '#7fe7ff';
  ctx.strokeRect(x, y, w, 46);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, view.w / 2, y + 18);
  ctx.fillStyle = '#222f45';
  ctx.fillRect(x + 20, y + 28, w - 40, 8);
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(x + 20, y + 28, (w - 40) * Math.min(1, Math.max(0, frac)), 8);
}

/** Low-fuel warning flashing at the bottom centre. */
export function drawLowFuel(ctx, view, now) {
  if (Math.floor(now * 2) % 2 === 0) return;
  ctx.fillStyle = '#ff5a4e';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ LOW FUEL — reach Beacon Halcyon or Lumen ⚠', view.w / 2, view.h - 130);
}

/** Full-screen overlay: title, pause, mission complete, stranded. */
export function drawScreen(ctx, view, kind, data) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.72)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  const cx = view.w / 2;
  if (kind === 'title') {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px monospace';
    ctx.fillText('HALCYON DRIFT', cx, view.h * 0.3);
    ctx.fillStyle = '#7fe7ff';
    ctx.font = '16px monospace';
    ctx.fillText('a survey of the eight worlds of the Reach', cx, view.h * 0.3 + 34);
    ctx.fillStyle = '#dfe9f5';
    ctx.font = '14px monospace';
    const lines = [
      'You are the survey ship SV Halcyon. Eight worlds wait out there,',
      'and the Pale Signal at the far edge is still transmitting.',
      '',
      'Scan every world to complete the survey. Thrust burns fuel —',
      'plan your routes, refuel at Beacon Halcyon or mine ice on Lumen,',
      'and mind the asteroid belts: they eat hull.',
      '',
      'WASD / arrows — thrust      E — scan / dock      Click — set course',
      'P — pause      R — restart      M — sound on / off',
      '',
      'Press ENTER or click to launch',
    ];
    lines.forEach((line, i) => ctx.fillText(line, cx, view.h * 0.42 + i * 22));
  } else if (kind === 'paused') {
    ctx.fillStyle = '#dfe9f5';
    ctx.font = 'bold 40px monospace';
    ctx.fillText('PAUSED', cx, view.h * 0.42);
    ctx.font = '15px monospace';
    ctx.fillText('Press P to resume · R to restart the survey', cx, view.h * 0.42 + 34);
  } else if (kind === 'complete') {
    ctx.fillStyle = '#8cffb0';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('SURVEY COMPLETE', cx, view.h * 0.34);
    ctx.fillStyle = '#dfe9f5';
    ctx.font = '16px monospace';
    ctx.fillText(`The Pale Signal answered. All eight worlds are charted.`, cx, view.h * 0.34 + 36);
    ctx.fillText(`SCORE ${data.score}   ·   DATA ${data.survey.data}   ·   EXOTIC MATTER ${data.survey.matter}`, cx, view.h * 0.34 + 66);
    ctx.fillText(`MISSION TIME ${clockText(data.survey.elapsed)}   ·   FUEL LEFT ${Math.ceil(data.ship.fuel)}`, cx, view.h * 0.34 + 92);
    ctx.font = '14px monospace';
    ctx.fillText('Press R to fly the survey again', cx, view.h * 0.34 + 130);
  } else if (kind === 'stranded') {
    ctx.fillStyle = '#ff5a4e';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('STRANDED', cx, view.h * 0.34);
    ctx.fillStyle = '#dfe9f5';
    ctx.font = '16px monospace';
    ctx.fillText(data.reason, cx, view.h * 0.34 + 36);
    ctx.fillText(`Worlds surveyed: ${data.survey.surveyed} / 8   ·   SCORE ${data.score}`, cx, view.h * 0.34 + 66);
    ctx.font = '14px monospace';
    ctx.fillText('Press R to try the survey again', cx, view.h * 0.34 + 104);
  }
}
