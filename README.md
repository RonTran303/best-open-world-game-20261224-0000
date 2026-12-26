# best-open-world-game-20261224-0000

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/RonTran303/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/RonTran303/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

LANTERNVALE — Roads of Light: your lantern light is the map, and roads only exist where you have carried light. Wander a hand-drawn open world of 8 regions (Emberfall Vale, Mistwood, Sunspire Steppe, Frostmere, Glassdune, Coralmarsh, Ashen Hollow, Starfall Highlands), each with its own palette, trees and weather, and light the 8 Great Lanterns so the vale's roads join into one map. The world holds 24 named landmarks (towns, a windmill, shrines, ruins, an observatory, a forge, a dock, a sunken chapel), 36 errands in a quest journal with map markers and a gold route line, 48 named townsfolk with spoken lines, 120 ember shards hidden off the lit roads, and 3 ways to travel — on foot, by mule-drawn lantern cart on land, and by reed boat on the river and lake. A five-minute day/night cycle and 4 weathers (clear, rain, mist, emberfall) change the light as you explore; the minimap and the full lantern map (M) only show ground your lantern has shone on, roads ink in stretch by stretch as you walk them, a ribbon of lantern light trails on the ground behind you marking the road your light has made, and progress (trail included) saves to localStorage. All art is drawn in canvas code (layered trees, roofed houses with lit windows, animated river, snow-capped shoulders, detailed carts and boats, cloaked townsfolk) and all sound is synthesized with WebAudio; no assets, no network.

## Run it

```sh
node serve.ts --port 8099
```

Then open http://localhost:8099. WASD / arrows walk (Shift runs), mouse click walks to a point, E talks / accepts errands / wakes lanterns, F mounts or leaves a cart or boat, M opens the lantern map, J the errand journal, H help, P pause, N sound. `main.ts` (Node 22, standard library only) hands the entry in: it copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with `buildDossier` from the vendored `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=8hgvyzyf&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
