// boot-maze.js — keyboard and mouse wiring, the ticking clock, and
// ?shot= scenes that stage real run states through the same rules
// (walking the solution path, filling the map) for screenshots.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let run = newRun(seedFromQuery());
log(run, 'Seed ' + run.seed + '. The exit is the farthest cell by path — find the key first.');

function walkSolution(fraction) {
  const m = run.maze;
  const path = solutionPath(m.walls, m.W, m.H, run.player, m.key.taken ? m.exit : m.key);
  const steps = Math.floor(path.length * fraction);
  for (let i = 1; i <= steps && i < path.length; i++) {
    tryMove(run, path[i].x - run.player.x, path[i].y - run.player.y);
  }
}

function stageShot(name) {
  if (name === 'cover') {
    walkSolution(0.55);
  } else if (name === 'play') {
    walkSolution(1); // all the way to the key
    const m = run.maze;
    const path = solutionPath(m.walls, m.W, m.H, run.player, m.exit);
    for (let i = 1; i < Math.floor(path.length * 0.45); i++) {
      tryMove(run, path[i].x - run.player.x, path[i].y - run.player.y);
    }
  } else if (name === 'map') {
    startLevel(run, 3);
    run.totalSteps = 412; run.totalGems = 9;
    run.startedAt = Date.now() - 214000;
    walkSolution(0.9);
    const m = run.maze;
    const path = solutionPath(m.walls, m.W, m.H, run.player, m.exit);
    for (let i = 1; i < Math.floor(path.length * 0.3); i++) {
      tryMove(run, path[i].x - run.player.x, path[i].y - run.player.y);
    }
  } else if (name === 'end') {
    run.level = 5;
    run.totalSteps = 1187; run.totalGems = 31;
    run.startedAt = Date.now() - 542000;
    run.finished = { at: Date.now() };
    log(run, 'The labyrinth lets you go. Five levels, one lantern.');
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

function draw() {
  drawMaze(ctx, run);
  const status = document.getElementById('status');
  if (status) status.textContent = run.log[run.log.length - 1] || '';
}
draw();
if (shot) requestAnimationFrame(() => { draw(); window.__shotReady = true; });

// The clock ticks and click-to-walk steps play out smoothly.
setInterval(() => {
  if (run.pathQueue.length) {
    const [dx, dy] = run.pathQueue.shift();
    tryMove(run, dx, dy);
  }
  draw();
}, 90);

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};
addEventListener('keydown', (event) => {
  const k = event.key;
  if (k === 'n' || k === 'N') { run = newRun(Math.floor(Math.random() * 900000000) + 1); draw(); return; }
  if (k === 'r' || k === 'R') { run = newRun(run.seed); draw(); return; }
  if (MOVES[k]) {
    event.preventDefault();
    run.pathQueue = [];
    tryMove(run, MOVES[k][0], MOVES[k][1]);
    draw();
  }
});
canvas.addEventListener('click', (event) => {
  if (!run.view) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = 1200 / rect.width, scaleY = 750 / rect.height;
  const px = (event.clientX - rect.left) * scaleX;
  const py = (event.clientY - rect.top) * scaleY;
  const tx = Math.floor((px - run.view.mx) / run.view.cell);
  const ty = Math.floor((py - run.view.my) / run.view.cell);
  queuePathTo(run, tx, ty);
});
