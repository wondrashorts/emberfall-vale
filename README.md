# Emberfall Vale

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/wondrashorts/emberfall-vale/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/wondrashorts/emberfall-vale/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An original open world errand for the desktop browser, built for make.fun's
best open world game bounty. Five ember shards fell across a hand-placed
valley; cross it on foot or by village cart, follow the pilgrim route past
eight named landmarks (or wander free), gather the shards, and light the
Shrine of First Light.

- Play: serve `game/` with any static server and open `index.html`.
  No network requests; everything is drawn and sounded in code.
- Controls: WASD / arrows or hold the mouse to move, Shift to sprint,
  E to ride the cart or talk, M for the full map, Esc to close.
- Systems: quest tracker with objective beam and compass, minimap and full
  map that match the world, NPC dialogue, road/river movement modifiers,
  a slow day cycle, generated WebAudio chimes, win screen with your time.
- Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22)
  copies `game/` and `screenshots/` out and writes `dossier.json` with the
  vendored make.fun library in `vendor/makefun-game.ts` (unchanged).

Source layout: `game/src/world.js` (valley data), `render.js` (all drawing),
`main.js` (game loop, quests, HUD), `input.js`, `audio.js`.
MIT licensed; see LICENSE.
