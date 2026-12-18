# dao-of-heaven

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/GAD2412/dao-of-heaven/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/GAD2412/dao-of-heaven/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

DAO OF HEAVEN — Five Elements, Ten Thousand Paths: an original Eastern-cultivation tactical card duel. Three shared spirit veins follow the Wu Xing cycles, Yin and Yang alternate into Harmony, and cultivators break through realms. Six sects, 61 cards in nine categories, a deckbuilder, a tutorial duel and an eight-encounter campaign. Offline static page; seeded and deterministic.

## Run it

```sh
node serve.ts --port 8123   # then open http://localhost:8123/
node --test tests/rules.test.mjs
```

## What is inside

- `game/src/engine/` — rules: Wu Xing table, statuses, vein reactions, combat, round flow, encounter conditions.
- `game/src/ai/ai.js` — the opponent. It plans on a view with your hand and hidden talismans removed.
- `game/src/data/` — cards, sect decks, campaign, synergy tags. `game/src/ui/` — screens, battle table, procedural SVG art, synthesized sound.
- `tests/` — unit tests, seeded AI tournaments, per-card statistics, campaign simulation.

---

<sub>Entered on [make.fun](https://make.fun/?ref=REFERRAL_CODE_PENDING&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
