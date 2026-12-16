# MIDNIGHT DINER

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/kimikuman12/midnight-diner/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/kimikuman12/midnight-diner/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

**The twist:** the same night-train car is shown twice — before the tunnel
and after the blackout. While the lights were dead, the dark swapped things:
dishes changed places, the moon changed phase, clock hands wandered, scarves
changed colour. Spot every swap before dawn.

## What's inside (all implemented, counts exact)

- **12 named train cars** — Dining, Sleeper, Mail, Observatory, Tea Salon,
  Library, Bakery, Greenhouse, Casino, Aquarium, Post Office, Conductor Cab —
  each with its own palette, trim and sign.
- **96 named dishes and objects** that can swap, vanish or change colour,
  from the Ember Teapot and Cherry Gateau to the Wicker Picnic Hamper.
- **48 named passengers** (Mabel the Cat, Professor Hoot, Bruno the Bear…)
  who ride in every scene, big-faced and watching you work.
- **144 seeded scenes** — 12 cars × 12 nights, stable and replayable.
- **5–12 differences per scene** drawn from **14 change types**: lamp
  repainted, clock hands moved, moon phase swapped, curtain recoloured,
  picture replaced, dish swapped, dish vanished, cup recoloured, scarf
  swapped, plant bloomed, bag stripe changed, hat appeared, shooting star
  added, tablecloth repatterned.
- **5 modes** — Classic, Tunnel Timer (90 seconds to dawn), No Hints,
  Precision (3 misses end the ride), Marathon (chained scenes, 240 seconds).
- **12 ranks** from Platform Sweeper to Gold Whistle, earned by total finds
  and kept between visits.
- **Firefly hints** that drift to something the dark touched, score and
  streak bonuses, miss penalties, win/lose screens.

## Play

Open `game/index.html` in any browser — one self-contained file, no
libraries, no network, no external assets. Click a difference in either
panel; found swaps are ringed with a green tick in both.

## Screenshots

Rendered by `render-shots.mjs` (Node standard library only): the same scene
language as the game, rasterised at 2× with an authored 5×7 bitmap font and
box-downsampled, PNG-encoded with zlib. Poster rules applied: twin panels,
one big face, ringed finds, a pointing arrow mid-find, one giant counter,
and a bottom caption banner — FIND 9 BEFORE DAWN!

## Entry

`node main.ts` copies `game/` and `screenshots/` to the output directory
(`/output`, or `MAKEFUN_OUTPUT_DIR`, or a local `out/`) and writes
`dossier.json` with the vendored make.fun library in `vendor/`.
