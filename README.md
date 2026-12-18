[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/CoinRainStudio/ember-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/CoinRainStudio/ember-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# Ember Duel （烬火对决）

An original turn-based card duel for make.fun's
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000)
bounty. You face Cinder, an AI rival, across a tavern table. Both sides start at
30 HP; the first to 0 loses.

## How it plays

- **Mana grows each turn**: turn 1 gives 1 mana, turn 2 gives 2, up to 8.
- **Four suits, told by colour and shape**: Ember (flame, red) strikes, Tide
  (drop, blue) guards, Leaf (leaf, green) heals, Bolt (bolt, yellow) sparks.
- **Resonance**: two cards of the same suit in one turn give +2 power.
  A resonating Bolt card also draws a card.
- **The foe reads you**: Cinder takes lethal when it sees it, chains its own
  resonances, heals when low and guards when exposed.

Mouse or keyboard: click a card (or keys 1-5) to play it, Space ends your turn,
R starts a new duel, L switches English / 中文. A duel lasts 1-2 minutes.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder statically:

```sh
node serve.ts   # http://localhost:8080
```

No network requests, no build step: `game/` is plain static files.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — table size, suits, the 24-card pool, both languages
- `game/src/state.js` — decks, hands, turns, card resolution, win/loss rules
- `game/src/ai.js` — Cinder's decisions
- `game/src/render.js` — everything drawn on the canvas
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesized blips, no audio files
- `game/src/shots.js` — the `?shot=title|play|win|loss` screenshot scenes
- `game/src/main.js` — bootstrap and the game loop
- `screenshots/` — 4 real renders: title, mid-duel table, victory, defeat
- `main.ts` — the make.fun hand-in program (Node 22, standard library only)

## License

MIT — see [LICENSE](LICENSE).
