# emberfall-survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/duyntps38622/emberfall-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/duyntps38622/emberfall-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall: Frost & Fangs** — an original zero-network top-down survival game built for [make.fun](https://make.fun)'s `best-survival-game-20261130-2200` competition.

## Features
- **Day/Night & Weather Cycle (`game/src/world.js`):** Procedural frostfall and ash storm particles, dynamic night darkness with firelight & torchlight cutouts (`game/src/render.js`).
- **Gathering & Tactical Crafting (`game/src/player.js`, `game/src/crafting.js`):** Harvest Wood, Stone, Berries, and Hide to build Campfires (warmth + beast repel), Palisades (barricades), Torches, and Roasted Rations.
- **Distinct Threats (`game/src/threats.js`):** Timber Stalkers (fast pack wolves repelled by firelight) and Ash Brutes (armored chargers with telegraphed strikes).
- **Procedural Audio (`game/src/audio.js`):** Pure Web Audio API sound effects with zero external files.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>

