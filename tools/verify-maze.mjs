// verify-maze.mjs — headless: for many seeds and levels the key is
// reachable with the door locked, the exit is reachable once it is
// open, and walking the solution through the real rules wins.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = vm.createContext({ location: { search: '' }, console });
for (const f of ['seeded-rng', 'maze-gen', 'maze-rules']) {
  vm.runInContext(readFileSync(new URL('../game/src/' + f + '.js', import.meta.url), 'utf8'), ctx);
}
let failures = 0;
for (const seed of [1, 7, 42, 20261213, 999999]) {
  for (let level = 1; level <= 5; level++) {
    const m = ctx.buildMaze(seed, level);
    const locked = ctx.bfsDistances(m.walls, m.W, m.H, m.start, m.door);
    const keyOk = locked[m.key.y * m.W + m.key.x] >= 0;
    const open = ctx.bfsDistances(m.walls, m.W, m.H, m.start, null);
    const exitOk = open[m.exit.y * m.W + m.exit.x] === m.par;
    if (!keyOk || !exitOk) { failures++; console.log('FAIL', seed, level, { keyOk, exitOk }); }
  }
  // Full playthrough through the rules: key, then exit, five levels.
  const run = ctx.newRun(seed);
  let guard = 0;
  while (!run.finished && guard++ < 20000) {
    const m = run.maze;
    const target = m.key.taken ? m.exit : m.key;
    const path = ctx.solutionPath(m.walls, m.W, m.H, run.player, target);
    if (path.length < 2) break;
    ctx.tryMove(run, path[1].x - run.player.x, path[1].y - run.player.y);
  }
  console.log(seed, 'finished', Boolean(run.finished), 'steps', run.totalSteps, 'gems', run.totalGems);
  if (!run.finished) failures++;
}
console.log(failures === 0 ? 'VERIFY OK' : 'VERIFY FAILED ' + failures);
process.exitCode = failures === 0 ? 0 : 1;
