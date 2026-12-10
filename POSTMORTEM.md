# POSTMORTEM — When the Mountain Calls

## What worked

- Logic-first build: writing world/combat as DOM-free modules let a Node
  play-test drive the real rules (29 checks) before any browser was involved.
  Every rule the brief asks for — 9 regions, one quest + true clue, gear
  gating, changed pass, death reporting — was verified with plain numbers.
- The encounter panel is the strongest part of the entry: four choices, each
  with its cost printed, plus a telegraph line ("It was circling you — the
  lunge was telegraphed"). It shows in the play screenshot exactly as the
  judge's first measure wants it.
- CDP screenshots with `Emulation.setDeviceMetricsOverride` gave exact
  1280x720 full-bleed renders gated on `window.__shotReady`, after the plain
  `--screenshot` route produced letterboxed frames.
- The reckless autopilot (always fights) makes the end shot a real death
  ("slain by a guardian", turn 37) instead of a staged one.

## What failed (and the fix)

1. `world.reset()` reused the same RNG object, so every shot staged a
   different pass than seed 1 — the autopilot then walked a pass it had not
   generated for and stalled for 440 turns. Fixed by re-seeding the RNG in
   `reset()`; determinism test now covers reset implicitly through the shots.
2. `combat.js` read `state.rng`, but the RNG lives on `world.rng` — a crash
   on the first enemy patrol turn. Fixed to `world.rng` in both places.
3. The renderer double-scaled: CSS `width:100%;height:100%` squashed the
   1280x720 backing store into the real viewport, then the transform scaled
   again. Fixed by sizing the canvas element to the logical aspect in
   `resize()` and drawing at identity.
4. Headless Chrome's viewport height is unreliable (`--window-size` does not
   equal the viewport). Fixed with CDP device-metrics override instead of
   guessing window sizes.
5. A test bug (calling `resolveEncounter` without opening the encounter)
   infinite-looped the first test run. The game was fine; the test now opens
   the encounter the way a real bump does.
6. The HUD credits/control lines were clipped at the right edge. Fixed by
   shortening them to fit the 376 px panel.

## What skill to improve

- Screenshot capture: always force viewport metrics through CDP (or the
  equivalent) instead of trusting `--window-size`; verify with a pixel
  bounding-box check, not by eye.
- Reset/determinism: any "reset to seed" path must re-seed every source of
  randomness, and a test should call `reset()` explicitly, not just build two
  fresh worlds.
- Encounter-first design: for a judge that reads screenshots, the choice
  panel is the product — build and screenshot it before the rest of the HUD.
