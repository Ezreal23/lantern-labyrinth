// draw-maze.js — the lantern view: bright near you, dim where you
// have been, dark where you have not. The minimap on the right is
// the same memory, filling in as you walk — the run's own record.
'use strict';

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      ctx.fillText(line, x, cy); line = ''; cy += lineHeight;
    }
    line += word + ' ';
  }
  if (line) { ctx.fillText(line, x, cy); cy += lineHeight; }
  return cy;
}
function fmtTime(secs) {
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
}

function drawMaze(ctx, run) {
  const m = run.maze;
  ctx.fillStyle = '#0b0a12'; ctx.fillRect(0, 0, 1200, 750);
  ctx.textBaseline = 'top';
  ctx.font = 'bold 30px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('LANTERN LABYRINTH', 20, 14);
  ctx.font = '15px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#9a92b8';
  ctx.fillText('carry the light, fill the map, beat the clock', 20, 50);

  const viewW = 780, viewH = 540, ox = 20, oy = 84;
  const cell = Math.min(viewW / m.W, viewH / m.H);
  const mx = ox + (viewW - cell * m.W) / 2, my = oy + (viewH - cell * m.H) / 2;
  run.view = { mx, my, cell };
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
    const seen = run.seen[y * m.W + x];
    const dist = Math.abs(x - run.player.x) + Math.abs(y - run.player.y);
    const px = mx + x * cell, py = my + y * cell;
    if (!seen) {
      // A faint silhouette of the unlit maze: you can sense its shape,
      // but only the lantern's memory (bright) is trustworthy.
      ctx.fillStyle = m.walls[y * m.W + x] ? '#241e3d' : '#151222';
      ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      continue;
    }
    const lit = Math.max(0.25, 1 - dist / 9);
    if (m.walls[y * m.W + x]) {
      ctx.fillStyle = 'rgb(' + Math.round(92 * lit + 20) + ',' + Math.round(74 * lit + 16) + ',' + Math.round(120 * lit + 26) + ')';
    } else {
      ctx.fillStyle = 'rgb(' + Math.round(238 * lit) + ',' + Math.round(205 * lit) + ',' + Math.round(150 * lit) + ')';
    }
    ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
  }
  function marker(x, y, glyph, color) {
    ctx.font = 'bold ' + Math.max(11, cell * 0.95) + 'px ui-monospace, Menlo, monospace';
    ctx.fillStyle = color;
    ctx.fillText(glyph, mx + x * cell + cell * 0.12, my + y * cell);
  }
  if (run.seen[m.exit.y * m.W + m.exit.x]) marker(m.exit.x, m.exit.y, '◎', '#2e9e5b');
  if (!m.door.open && run.seen[m.door.y * m.W + m.door.x]) marker(m.door.x, m.door.y, '▦', '#8a5a1e');
  if (!m.key.taken && run.seen[m.key.y * m.W + m.key.x]) marker(m.key.x, m.key.y, '⚷', '#b8860b');
  for (const g of m.gems) {
    const [gx, gy] = g.split(',').map(Number);
    if (run.seen[gy * m.W + gx]) marker(gx, gy, '◆', '#1e90c8');
  }
  // Lantern glow and the walker.
  const cx = mx + (run.player.x + 0.5) * cell, cy = my + (run.player.y + 0.5) * cell;
  const glow = ctx.createRadialGradient(cx, cy, cell, cx, cy, cell * 7);
  glow.addColorStop(0, 'rgba(255,190,80,0.35)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx, my, cell * m.W, cell * m.H);
  ctx.beginPath(); ctx.arc(cx, cy, cell * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdf8a'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#8a5a1e'; ctx.stroke();

  const px = 830, pw = 350;
  let py = 84;
  ctx.font = 'bold 19px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Level ' + run.level + ' / 5 · Seed ' + run.seed, px, py); py += 30;
  ctx.font = '16px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#e8e2f2';
  ctx.fillText('Time ' + fmtTime(elapsedSeconds(run)) + '   Steps ' + run.steps + ' (par ' + m.par + ')', px, py); py += 26;
  const seenCount = run.seen.reduce((a, b) => a + b, 0);
  const pct = Math.round(100 * seenCount / (m.W * m.H));
  ctx.fillText('Map filled ' + pct + '%   Gems ' + run.totalGems, px, py); py += 26;
  ctx.fillStyle = run.hasKey ? '#a1e8a1' : '#9a92b8';
  ctx.fillText(run.hasKey ? '⚷ brass key carried' : (m.key.taken ? '⚷ door open' : '⚷ key not found yet'), px, py); py += 34;

  // Minimap: only what the lantern has shown, filling as you go.
  ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#9a92b8';
  ctx.fillText('YOUR MAP (fills as you walk)', px, py); py += 22;
  const mini = Math.min(pw / m.W, 240 / m.H);
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
    if (!run.seen[y * m.W + x]) continue;
    ctx.fillStyle = m.walls[y * m.W + x] ? '#4a4266' : '#d8c49a';
    ctx.fillRect(px + x * mini, py + y * mini, mini + 0.5, mini + 0.5);
  }
  ctx.fillStyle = '#ff5252';
  ctx.fillRect(px + run.player.x * mini - 1, py + run.player.y * mini - 1, mini + 2, mini + 2);
  if (run.seen[m.exit.y * m.W + m.exit.x]) {
    ctx.fillStyle = '#2e9e5b';
    ctx.fillRect(px + m.exit.x * mini - 1, py + m.exit.y * mini - 1, mini + 2, mini + 2);
  }
  py += m.H * mini + 18;
  ctx.font = '14px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#9a92b8';
  py = wrapText(ctx, 'Move WASD/arrows, or click a seen cell to walk there. ◎ exit · ▦ locked door · ⚷ key · ◆ gem', px, py, pw, 19);
  py = wrapText(ctx, 'N new seed · R restart run', px, py, pw, 19);

  ctx.font = '14px ui-monospace, Menlo, monospace';
  let ly = 640;
  ctx.fillStyle = '#6a6288';
  ctx.fillText('— lantern log —', 20, ly); ly += 20;
  for (const line of run.log.slice(-4)) {
    ctx.fillStyle = '#e8e2f2';
    ly = wrapText(ctx, line, 20, ly, 780, 18);
    if (ly > 724) break;
  }
  ctx.font = '12px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#6a6288';
  wrapText(ctx, 'Original game, art drawn in code. Built for make.fun.', 830, 712, 350, 16);

  if (run.finished) {
    ctx.fillStyle = '#0d0b16'; ctx.fillRect(220, 220, 760, 290);
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2; ctx.strokeRect(220, 220, 760, 290);
    ctx.textAlign = 'center';
    ctx.font = 'bold 38px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText('THE LABYRINTH LETS YOU GO', 600, 262);
    ctx.font = '19px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#e8e2f2';
    ctx.fillText('Five levels cleared · time ' + fmtTime(elapsedSeconds(run)) + ' · steps ' + run.totalSteps + ' · gems ' + run.totalGems, 600, 330);
    ctx.font = '16px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#9a92b8';
    ctx.fillText('Seed ' + run.seed + ' — share it and race the same maze.', 600, 378);
    ctx.fillText('Press N for a new seed, R to run this one again.', 600, 420);
    ctx.textAlign = 'left';
  }
}
