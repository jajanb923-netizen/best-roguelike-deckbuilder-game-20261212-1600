# Lanternfall — Deck of the Drowned Bell

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jajanb923-netizen/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jajanb923-netizen/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder for the
[make.fun best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

The tide drowned the spire, and its bell still tolls below. You are **Wren**,
keeper of the last lantern, climbing **15 floors of branching rooms** with a
deck you build as you go — battles, elites, rest sites, a sunken market,
mystery events and treasure vaults, every road ending at **the Drowned Bell**.

## The run

- **Branching map** — choose your road each floor: fights for cards and gold,
  elites for relics, rests to heal or upgrade a card to its **+** version,
  shops to buy cards and remove the ones that dilute your draws.
- **Card combat** — 3 Energy a turn, a hand drawn from your deck, draw /
  discard / exhaust piles, Block that absorbs and fades, and a telegraphed
  **intent pill** over every foe: exactly what it will do next, so every turn
  is a plan. Damage numbers, particles, screen shake and synthesized sound
  make every hit land.
- **Plans that combine** — stack **Ember** and double it with Stoke the Fire,
  then Detonate; apply **Vulnerable** before multi-hit Riptide; turn Block
  into a weapon with Aegis Slam; chain draw and Energy; keep Powers like
  Everburning Wick and Second Lantern burning all combat.
- **36 cards, 12 relics, 4 potions, 11 foes** — Tide Moths, Salt Knights,
  Glass Eels, the Mimic Vault, the Storm Herald, and a two-phase boss that
  summons servants, charges a 26-damage toll, and rages when its bell cracks.
- Every run is seeded and different; death and victory both end with your
  run stats. A greedy-bot autotest (`?autotest=1`) plays whole runs headlessly:
  it reaches the boss on every tested seed and wins about half — a human who
  reads intents does better.

## Play

- **Mouse**: click a glowing room; click a card, then click a foe
- **1–9** play a card, **Space / E** end turn, **Esc** cancel / close
- **D** view deck, **M** view map, **H** help, **N** sound on/off
- **Enter** begin / new run

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files (canvas, ES modules,
WebAudio synthesis, all art drawn in code) and plays offline in a desktop
browser. The source is split by job — `cards.js` the card pool, `enemies.js`
foes and intents, `mapgen.js` the branching spire, `combat.js` the turn
engine, `render*.js` the painting, `events.js` mystery rooms, `main.js` the
state and input.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
