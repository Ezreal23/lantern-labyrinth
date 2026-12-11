# Lantern Labyrinth

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Ezreal23/lantern-labyrinth/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Ezreal23/lantern-labyrinth/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Carry a lantern through five seeded mazes. The light reveals a radius
around you, the minimap fills in as you walk, and the clock and step
counter (against par) never stop judging. Each maze hides a brass key
before the locked door it opens, gems that reward detours, and an exit
placed at the farthest cell by true path distance. Mazes are
recursive-backtracker with braided loops, so a wrong turn costs time,
not the run. A faint silhouette shows the unlit maze's shape; only
where the lantern has been is bright and trustworthy.

## Play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) — offline, no build step. `?seed=N` races a
specific labyrinth.

- Move: WASD / arrows, or click a seen cell to pathfind there
- `N` new seed · `R` restart run

## Structure

- `game/src/seeded-rng.js` — mazes as a pure function of (seed, level)
- `game/src/maze-gen.js` — generation, key/door/gem placement, BFS
- `game/src/maze-rules.js` — movement, lantern reveal, click-to-walk
- `game/src/draw-maze.js` — lantern view, filling minimap, HUD
- `game/src/boot-maze.js` — input, clock, screenshot scenes
- `main.ts` — hands the game in with the vendored make.fun library
- `tools/verify-maze.mjs` — headless reachability + full playthroughs

Original game, art drawn in code; no external assets. Verified
headlessly: five seeds × five levels, key reachable with the door
locked, exit at par distance, full playthroughs through the real
rules all finish.
