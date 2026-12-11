// maze-gen.js — recursive-backtracker mazes with braided loops, so
// there is always a choice of route. Keys sit before the doors they
// open, gems reward detours, and the exit is the farthest cell from
// the start by true path distance, never just far on the page.
'use strict';

function buildMaze(seed, level) {
  const rng = makeRng(seed * 1000 + level * 77);
  const cols = Math.min(15 + level * 4, 39);
  const rows = Math.min(11 + level * 3, 27);
  const W = cols * 2 + 1, H = rows * 2 + 1;
  const walls = new Uint8Array(W * H).fill(1);
  const idx = (x, y) => y * W + x;
  const stack = [[0, 0]];
  walls[idx(1, 1)] = 0;
  const seenCells = new Set(['0,0']);
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seenCells.has(nx + ',' + ny)) options.push([nx, ny, dx, dy]);
    }
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, dx, dy] = options[rng.int(options.length)];
    walls[idx(cx * 2 + 1 + dx, cy * 2 + 1 + dy)] = 0;
    walls[idx(nx * 2 + 1, ny * 2 + 1)] = 0;
    seenCells.add(nx + ',' + ny);
    stack.push([nx, ny]);
  }
  // Braid: knock out some dead-end walls so loops give route choices
  // and a wrong turn costs time, not the whole run.
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (walls[idx(x, y)] && rng.chance(0.06)) {
      const horiz = !walls[idx(x - 1, y)] && !walls[idx(x + 1, y)];
      const vert = !walls[idx(x, y - 1)] && !walls[idx(x, y + 1)];
      if (horiz !== vert) walls[idx(x, y)] = 0;
    }
  }
  const start = { x: 1, y: 1 };
  const dist = bfsDistances(walls, W, H, start, null);
  let exit = start, best = -1;
  for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) {
    if (dist[idx(x, y)] > best) { best = dist[idx(x, y)]; exit = { x, y }; }
  }
  const openCells = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!walls[idx(x, y)] && dist[idx(x, y)] > 6) openCells.push({ x, y, d: dist[idx(x, y)] });
  }
  rng.shuffle(openCells);
  const gems = new Set(openCells.slice(0, 6 + level * 2).map((c) => c.x + ',' + c.y));
  // One locked door on the solution path's last third, its key placed
  // in the first half: the maze asks you to explore before it lets
  // you finish, and the minimap shows where you have not been.
  const path = solutionPath(walls, W, H, start, exit);
  const doorAt = path[Math.floor(path.length * 0.72)];
  const keyCell = openCells.find((c) => c.d > 8 && c.d < best * 0.5 && !(c.x === doorAt.x && c.y === doorAt.y))
    || openCells[0];
  return {
    seed, level, W, H, walls, start, exit, gems,
    door: { x: doorAt.x, y: doorAt.y, open: false },
    key: { x: keyCell.x, y: keyCell.y, taken: false },
    par: best,
  };
}

function bfsDistances(walls, W, H, from, blocked) {
  const dist = new Int32Array(W * H).fill(-1);
  const queue = [from.y * W + from.x];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], x = cur % W, y = Math.floor(cur / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const ni = ny * W + nx;
      if (dist[ni] !== -1 || walls[ni]) continue;
      if (blocked && blocked.x === nx && blocked.y === ny) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

function solutionPath(walls, W, H, from, to) {
  const dist = bfsDistances(walls, W, H, to, null);
  const path = [{ x: from.x, y: from.y }];
  let { x, y } = from;
  while (!(x === to.x && y === to.y)) {
    let moved = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && dist[ny * W + nx] === dist[y * W + x] - 1) {
        x = nx; y = ny; path.push({ x, y }); moved = true; break;
      }
    }
    if (!moved) break;
  }
  return path;
}
