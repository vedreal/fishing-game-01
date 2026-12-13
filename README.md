# Lanternwater

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/vedreal/fishing-game-01/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/vedreal/fishing-game-01/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

A complete original fishing game for the desktop browser: one lake, one
dock, a day that runs from first light to lantern dusk. Aim with the
mouse, charge and release to cast, read the nibbles, set the hook on
the plunge, then fight the fish on line tension — hold to reel, give
line when it surges, lean against the run. Every catch is counted,
paid in coins, and written into the journal and the day ledger.

## What is in the lake

- Three spots that fish differently: the Shallows, the Reed Bed and
  the Deep Drop, each with its own species, depth and cast band.
- Twelve original species with their own colours, patterns, hours and
  fight styles (darters, bulldogs, jumpers, spinners), from the Reed
  Minnow to the legendary Lanternfish that only rises at dusk.
- A dawn-to-dusk clock, four weathers, and feeding windows that make
  the hour and the sky matter as much as the cast.
- Mara's tackle shop: rods, lines, baits and lanterns that change the
  cast, the snap point, the bite rate and the dusk.
- Daily quests, a species journal with best weights, a day ledger
  showing exactly what the day was worth, and a save that persists.
- Synthesised WebAudio sound and ambience; no audio files, no network.
- Deterministic screenshot scenes (`?shot=cover|fight|catch|journal`)
  rendered from real game states at a fixed seed and clock.

## Play it

```sh
node serve.ts
# open http://localhost:8080/
```

Keyboard and mouse: hold Space or the mouse to charge a cast, release
to throw; click on the bite; hold to reel. `1/2/3` change spot, `B`
opens the shop, `L` the journal, `H` help, `P` pause, `M` mute.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
the vendored kit library. The game itself is static files under
`game/` with no build step and no network request.

MIT licensed. Built for the make.fun best fishing game bounty.
