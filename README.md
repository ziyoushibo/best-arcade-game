# SPORESTORM

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ziyoushibo/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ziyoushibo/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun)
[![Node.js](https://img.shields.io/badge/node-%3E%3D22-brightgreen)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

An original 2D canvas arcade arena shooter, built for the
[make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).
You fly a lone spore ship through a drifting storm of living spore sacs: blast the
big sacs and they split into fast small ones, grab the glowing cores they drop to
raise your combo multiplier, and survive wave after wave as the storm gets denser
and the sacs start spitting orbs back at you. Three hulls, one dash, no mercy.

Play it free on make.fun — [try SPORESTORM via my referral](https://make.fun/r/6vt704rw).

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No install, no network: every file the game loads lives under `game/`.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Fly the ship |
| Mouse | Aim |
| Hold click or Space | Fire |
| Shift | Dash (brief invulnerability, short cooldown) |
| R | Restart instantly |
| P / Esc | Pause |
| M | Mute the synthesised sound |

## Scoring

- Small sac: 50 points. Big sac: 100 points, and it splits into three small ones.
- Core pickup: 25 points × your combo multiplier (up to ×8). Pick up cores
  within 4 seconds of each other to keep the multiplier climbing; take a hit
  and it falls back to ×1.
- Every cleared wave raises the next wave's sac count and speed. Your best
  score is kept in the browser between visits.

## Files

- `game/` — the playable game as static files (`index.html` + ES modules under
  `src/`). All art is hand-drawn on canvas, all sound is synthesised with
  WebAudio; nothing is loaded from the network.
- `screenshots/` — four real renders of the game: title, mid-fight, a wave-5
  storm, and game over.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

## License

MIT. See [LICENSE](LICENSE).
