# STATUS — When the Mountain Calls: The ASCII Roguelike

Repo dir: `~/workspace/makefun/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/`
Bounty: `u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890` (pot $8, deadline 2026-12-16T13:00:00Z)
Built: 11 Dec 2026, local only. No GitHub repo created, no push, no bundle, no submit — that is the parent's job.

## What is built

An original ASCII roguelike, all game code written from scratch in this session:

- Seeded pass of 9 connected regions (3x3), one `@` adventurer, keyboard turns
  (arrows/WASD, `.` wait, `R` rest, `Q` potion, `E` ration, `T` torch, `B` shrine,
  `N` new run). Starts automatically on page open; demo/attract pilot after 6 idle
  seconds until any key is pressed.
- One quest per seed (relic / curse / beast) with a true clue naming the real
  region and landmark; quest target guarded by a boss-ish guardian.
- Gear gating: rope crosses chasms, ice axe climbs ice walls, torch lights the
  dark and scares wolves, lantern sees far in the cave. Potions and rations heal.
- Ordinary encounters stop the game and offer 4 real choices with costs on
  screen: fight / torch-or-ration / lure into a spike trap / retreat (lose 2
  turns). Wolves telegraph by circling one turn before lunging; rockfall in the
  scree warns with `!` for two turns before boulders fall.
- Two progression systems: XP levels (kills level up: +6 max HP, +1 damage) and
  shrine blessings (Vigor / Sharp Edge / Far Sight).
- Return journey: after the objective, the pass changes — rope-bridge collapses,
  rockfall blocks the trail through region 5, tarn water rises, wolf patrol
  shifts toward the trailhead. Walking home to the Trailhead wins; death ends
  the run with its cause and stats.
- HUD always visible: seed, region (n/9 + name), quest, clue, gear, HP bar,
  level/XP, turns, score, phase, message log, and the credits line
  ("All art drawn in ASCII by this entry; no external assets used").
- `?shot=start|play|end|return&seed=1` stages deterministic scenes; 4
  screenshots, all real renders of the game's own code in headless Chrome.

## Files

- `game/index.html`, `game/src/` (10 modules: random, config, quests, gear,
  world, combat, render, input, shots, main), `screenshots/` (4 JPEGs),
  `main.ts` (dossier writer, written fresh), `serve.ts`, `shots.json`,
  `vendor/makefun-game.ts` (kit, unchanged), `LICENSE` (MIT, kit),
  `README.md` (3 make.fun badges to the bounty page), `.makefun/owner.json`
  (wallet FhuQ1EuPsWqCUMJJs66VU3qAAV6RtSVBFPh8uoTkgSEA, no keys anywhere).

## Verification results

- Logic play-test (`/tmp/mountain-test.mjs`): **29/29 passed** — deterministic
  seeds 1 and 2, all 9 region centres reachable, quest target reachable, clue
  names the true region, chasm blocked without rope / crossable with rope,
  encounter opens on bump with 4 choices, torch scares a wolf off, return phase
  with 4 recorded pass changes and bridge collapsed, win by walking home
  (37 steps, score 210, turns 38), death with cause ("slain by a wolf"),
  all 4 shots stage correctly (play shot: encounter open at turn 3; end shot:
  death at turn 37, "slain by a guardian").
- Live drive via CDP: page boots with the clue announced; 5 real ArrowRight
  keypresses walk `@` into a wolf encounter.
- Dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` → **dossier.json
  written, exit 0, no refusal**. Two runs byte-identical. dossier.json
  1,096,601 bytes (< 1.5 MiB cap).
- Caps: game/ 11 files, 57,230 bytes (max 993 / 48 MiB); index.html 891 bytes
  (max 1 MiB); screenshots 1280x720 each, 180–217 KiB (max 256 KiB).
  No `http` references and no `eval`/`Function(` in game code.
- Screenshots visually checked: cover shows title + quest + clue + map + HUD;
  play shows the wolf encounter with all 4 choices and costs; end shows
  "THE MOUNTAIN KEEPS YOU / You died: slain by a guardian" with stats; return
  shows "THE PASS HAS CHANGED" banner, "DONE — walk home!", "RETURNING HOME",
  full gear, and the change list in the log.

## What remains for the parent

1. Create the GitHub repo (created after the competition opening) and push.
2. Bundle transcripts (this session + parent chain) and run
   `node cli/makefun.mjs check --kit . --repo <repo> --transcripts transcripts.tar.gz`.
3. Submit (repo + commit, or source bundle). Do NOT resubmit after acceptance.
4. Note for the transcript gate: main.ts was written fresh in this session;
   game code is all original; vendor/makefun-game.ts and serve.ts are kit files.
