# ember-dash

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zenryumaken/ember-dash/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zenryumaken/ember-dash/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Ember Dash** — an original neon arcade arena game: pilot a comet in a 1280×720 starfield, catch gold embers, dodge pink void spikes, dash with Space. Combo multiplier ×1–×5, risk/reward gold embers worth 5×, escalating waves (orbiters from wave 3, homing chasers from wave 4), wave-clear bonuses, shield/magnet/slow-mo power-ups, WebAudio synth SFX. Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 — arrows/WASD or mouse to steer, Space to dash (and to start), P to pause, M to mute.

## Build

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory and writes `dossier.json`. The game is plain HTML/CSS/JS canvas, no server or backend, no network.

---

<sub>Entered on [make.fun](https://make.fun/?ref=eeggzeyh&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
