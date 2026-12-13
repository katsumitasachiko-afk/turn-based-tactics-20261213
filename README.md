# turn-based-tactics-20261213

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/katsumitasachiko-afk/turn-based-tactics-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/katsumitasachiko-afk/turn-based-tactics-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics — Siege of the Ninth Bell.** A complete turn-based
tactics game in the browser: six ember guards, five classes, terrain that
matters (cinderwood cover, bell hills, slag canals, burning ember vents),
damage forecasts with counterattacks, a Cinder Host AI that focus-fires your
wounded, and a three-map campaign ending in the seizure of the Ninth Bell.

Play: serve `game/` with any static HTTP server and open `index.html`.
Mouse or WASD/arrows + Enter; Tab cycles guards, E ends the turn, H is help.

Hand-in: `node main.ts` copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` via the
kit's `buildDossier` in `vendor/makefun-game.ts`.
