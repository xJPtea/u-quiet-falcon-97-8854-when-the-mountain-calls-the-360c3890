# When the Mountain Calls — The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/xJPtea/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/xJPtea/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser ASCII roguelike. One `@` adventurer crosses a seeded
mountain pass of **nine connected regions**, one keyboard turn at a time. Each seed
sets exactly one quest — recover a relic, break a curse, or drive out a beast — and a
**true clue** points the way. Gear found in the pass gates danger: a rope crosses
chasms, an ice axe climbs ice walls, torches light the dark and scare wolves, a
lantern sees far in the cave. On the way home the pass has **changed**: the bridge
has collapsed, a rockfall blocks the trail, the water has risen, the patrol has
shifted. Death ends the run, and the run reports its outcome.

## The tactical choice (the heart of the game)

Every ordinary encounter stops the game and offers four real choices, each with its
cost printed on screen:

1. **FIGHT** — trade blows; you hit harder as you level, it hits back.
2. **TORCH / RATION** — spend a scarce torch to scare a wolf (or blind the
   guardian), or offer a ration to a raider.
3. **LURE INTO TRAP** — whistle it onto a spike trap, if one is near.
4. **RETREAT** — give ground, lose two turns.

Wolves telegraph their lunge by circling for a turn first; rockfall in the scree
warns with `!` marks for two turns before the boulders come down. Two progression
systems run under it all: XP levels (kills level you up) and shrine blessings
(Vigor, Sharp Edge, Far Sight). A boss-ish guardian holds the quest target.

## Play

Serve it locally and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

Arrows / WASD move, `.` wait, `R` rest, `Q` drink a potion, `E` eat a ration,
`T` light a torch, `B` at a shrine for a blessing, `N` new run. No press-enter
gate: the game starts when the page opens, and a demo pilot takes over after six
idle seconds (attract mode) until any key is pressed.

`?seed=N` fixes the pass. `?shot=start|play|end|return&seed=1` stages the
screenshot scenes.

## Art

All art is drawn in ASCII by this entry; no external assets are used. The credits
line is shown in the game itself.

## Layout

- `game/src/random.js` — seeded PRNG
- `game/src/config.js` — tuning numbers and palette
- `game/src/quests.js` — the seed's one quest and its true clue
- `game/src/gear.js` — gear, gating rules, blessings
- `game/src/world.js` — the nine-region pass, turns, the changed return
- `game/src/combat.js` — encounters, enemy AI and telegraphs, XP levels
- `game/src/render.js` — canvas map, HUD, encounter and end screens
- `game/src/input.js` — keyboard input
- `game/src/shots.js` — deterministic screenshot scenes and the demo pilot
- `game/src/main.js` — boot and the game loop
