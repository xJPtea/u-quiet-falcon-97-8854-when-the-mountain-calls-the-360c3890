// The seeded mountain pass: nine connected regions, the trail between them, the gear
// and foes scattered in it, and the pass changing behind you on the way home.
import { COLS, ROWS, SCORE_REGION, SCORE_WIN, TRAP_DAMAGE } from './config.js';
import { createRandom } from './random.js';
import { pickQuest, REGION_NAMES } from './quests.js';
import { canCross, emptyGear, gateReason } from './gear.js';
import {
  completeObjective, drinkPotion, eatRation, enemiesAct, openEncounter, rockfallTick,
} from './combat.js';

const REGION_W = 28;
const REGION_H = 11;
const REGION_X = [1, 30, 59];
const REGION_Y = [1, 13, 25];

const THEMES = ['meadow', 'pinewood', 'scree', 'tarn', 'cave', 'chasm', 'icefield', 'den', 'shrine'];

export function regionAt(x, y) {
  for (let r = 0; r < 9; r += 1) {
    const cx = r % 3;
    const cy = Math.floor(r / 3);
    if (x >= REGION_X[cx] && x < REGION_X[cx] + REGION_W && y >= REGION_Y[cy] && y < REGION_Y[cy] + REGION_H) return r;
  }
  return 0;
}

export function regionCenter(r) {
  const cx = r % 3;
  const cy = Math.floor(r / 3);
  return { x: REGION_X[cx] + Math.floor(REGION_W / 2), y: REGION_Y[cy] + Math.floor(REGION_H / 2) };
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const state = freshState(seed);
  const world = {
    state,
    rng,
    reset() {
      // Re-seed: the same seed must always rebuild the same pass.
      world.rng = createRandom(seed);
      const next = freshState(seed);
      Object.keys(state).forEach((k) => { delete state[k]; });
      Object.assign(state, next);
      buildPass(world);
    },
    tileAt(x, y) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
      return state.grid[y][x];
    },
    setTile(x, y, ch) {
      if (x >= 0 && y >= 0 && x < COLS && y < ROWS) state.grid[y][x] = ch;
    },
    isFloor(x, y) {
      const t = world.tileAt(x, y);
      return t !== '#' && t !== '^' && t !== 'T' && t !== 'C' && t !== 'I';
    },
    enemyAt(x, y) {
      return state.enemies.find((e) => e.x === x && e.y === y) ?? null;
    },
    itemAt(x, y) {
      return state.items.find((i) => i.x === x && i.y === y) ?? null;
    },
    /** BFS shortest path of steps from (x,y) to (tx,ty) through walkable tiles. */
    findPath(x, y, tx, ty) {
      const key = (a, b) => `${a},${b}`;
      const prev = new Map();
      const queue = [[x, y]];
      prev.set(key(x, y), null);
      while (queue.length > 0) {
        const [cx, cy] = queue.shift();
        if (cx === tx && cy === ty) {
          const path = [];
          let cur = key(tx, ty);
          while (cur !== key(x, y)) {
            const [px, py] = cur.split(',').map(Number);
            path.unshift([px, py]);
            cur = prev.get(cur);
          }
          return path;
        }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (prev.has(key(nx, ny))) continue;
          const t = world.tileAt(nx, ny);
          if (t === '#' || t === '^' || t === 'T') continue;
          if (!canCross(t, state.gear)) continue;
          prev.set(key(nx, ny), key(cx, cy));
          queue.push([nx, ny]);
        }
      }
      return null;
    },
    movePlayer(dx, dy) {
      return stepTurn(world, dx, dy);
    },
    waitTurn() {
      return stepTurn(world, 0, 0);
    },
    restTurn() {
      const s = state;
      if (s.encounter) return 'An enemy bars the way — no rest here.';
      if (s.player.hp >= s.player.maxHp) return 'Already at full health.';
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 2);
      s.turns += 2;
      enemiesAct(s, world);
      rockfallTick(s, world);
      s.log.push('You rest a while. +2 HP, 2 turns pass.');
      return 'Rested.';
    },
    drinkPotion() {
      const line = drinkPotion(state);
      state.log.push(line);
      return line;
    },
    eatRation() {
      const line = eatRation(state);
      state.log.push(line);
      return line;
    },
    lightTorch() {
      if (state.gear.torch <= 0) return 'No torch to light.';
      if (state.torchLit) return 'A torch is already burning.';
      state.gear.torch -= 1;
      state.torchLit = true;
      state.torchTurns = 40;
      state.log.push('You light a torch. The dark pulls back.');
      return 'Torch lit.';
    },
    useShrine(choiceIndex) {
      return useShrine(world, choiceIndex);
    },
  };
  buildPass(world);
  return world;
}

function freshState(seed) {
  return {
    seed,
    grid: [],
    regions: [],
    player: { x: 3, y: 3, hp: 30, maxHp: 30 },
    trailhead: { x: 3, y: 3 },
    enemies: [],
    items: [],
    traps: [],
    warnings: [],
    shrines: [],
    quest: null,
    questTarget: null,
    gear: emptyGear(),
    xp: 0,
    level: 1,
    blessings: [],
    turns: 0,
    score: 0,
    visited: new Set([0]),
    region: 0,
    phase: 'out', // out | return | won | dead
    encounter: null,
    log: ['The mountain calls. Walk the pass, find your quest, come home.'],
    changes: [],
    torchLit: false,
    torchTurns: 0,
    shrineUsed: new Set(),
    causeOfDeath: '',
    showTitle: true,
  };
}

/** Carve the nine regions, the trails between them, and scatter gear, foes and shrines. */
function buildPass(world) {
  const { state, rng } = world;
  const grid = [];
  for (let y = 0; y < ROWS; y += 1) {
    grid.push(new Array(COLS).fill('#'));
  }
  state.grid = grid;
  // Region floors with themes.
  const themes = rng.shuffle(THEMES.slice());
  for (let r = 0; r < 9; r += 1) {
    const cx = r % 3;
    const cy = Math.floor(r / 3);
    const x0 = REGION_X[cx];
    const y0 = REGION_Y[cy];
    const theme = themes[r];
    state.regions.push({ id: r, name: REGION_NAMES[r], theme, x: x0, y: y0, w: REGION_W, h: REGION_H });
    for (let y = y0; y < y0 + REGION_H; y += 1) {
      for (let x = x0; x < x0 + REGION_W; x += 1) {
        grid[y][x] = theme === 'cave' ? ',' : '.';
      }
    }
    // Scatter: rocks, pines, scree, pools.
    const scatter = rng.range(14, 22);
    for (let i = 0; i < scatter; i += 1) {
      const x = x0 + 1 + rng.int(REGION_W - 2);
      const y = y0 + 1 + rng.int(REGION_H - 2);
      if (theme === 'pinewood') grid[y][x] = 'T';
      else if (theme === 'scree') grid[y][x] = rng.chance(0.5) ? ',' : '^';
      else if (theme === 'tarn') grid[y][x] = rng.chance(0.5) ? '~' : '.';
      else grid[y][x] = rng.pick(['#', '^', ',', '.']);
    }
    if (theme === 'tarn') {
      const px = x0 + 6 + rng.int(12);
      const py = y0 + 3 + rng.int(5);
      for (let y = py; y < py + 3; y += 1) for (let x = px; x < px + 5; x += 1) grid[y][x] = '~';
    }
    if (theme === 'chasm') {
      const cx2 = x0 + 8 + rng.int(8);
      for (let y = y0; y < y0 + REGION_H; y += 1) grid[y][cx2] = 'C';
      // A rope-bridge crosses it; the bridge is the only way over without a rope.
      const by = y0 + 2 + rng.int(REGION_H - 4);
      grid[by][cx2] = '=';
      state.bridge = { x: cx2, y: by };
    }
    if (theme === 'icefield') {
      const ix = x0 + 6 + rng.int(10);
      for (let y = y0; y < y0 + REGION_H; y += 1) grid[y][ix] = 'I';
    }
  }
  // Trails: carve L-shaped corridors between neighbouring region centres.
  const links = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [1, 4], [2, 5], [3, 6], [4, 7], [5, 8]];
  for (const [a, b] of links) {
    const pa = regionCenter(a);
    const pb = regionCenter(b);
    carveCorridor(grid, pa, pb);
  }
  // The quest: kind, target region, clue.
  state.quest = pickQuest(rng);
  const target = regionCenter(state.quest.targetRegion);
  state.questTarget = { x: target.x, y: target.y, char: state.quest.targetChar };
  grid[target.y][target.x] = state.quest.targetChar;
  // Guardian at the target.
  state.enemies.push({
    kind: 'guardian', name: state.quest.guardianName, x: target.x, y: target.y + 1, hp: 34, blinded: 0, circling: false,
  });
  // Gear caches: rope near the chasm, axe near the ice, torch and lantern spread out.
  placeItem(world, 'rope', 1 + rng.int(2));
  placeItem(world, 'axe', 3 + rng.int(2));
  placeItem(world, 'torch', rng.int(9));
  placeItem(world, 'torch', rng.int(9));
  placeItem(world, 'lantern', 4);
  placeItem(world, 'potion', rng.int(9));
  placeItem(world, 'potion', rng.int(9));
  placeItem(world, 'ration', rng.int(9));
  placeItem(world, 'ration', rng.int(9));
  // Clue stone near the trailhead.
  const clueSpot = { x: 8, y: 5 };
  grid[clueSpot.y][clueSpot.x] = '?';
  state.items.push({ kind: 'clue', x: clueSpot.x, y: clueSpot.y });
  // Shrines: one in the shrine region, one in a random region.
  const shrineRegion = state.regions.find((r) => r.theme === 'shrine') ?? state.regions[5];
  placeShrine(world, shrineRegion);
  placeShrine(world, state.regions[rng.int(9)]);
  // Wolves: a pack in the den region, two wanderers elsewhere.
  const den = state.regions.find((r) => r.theme === 'den') ?? state.regions[2];
  for (let i = 0; i < 3; i += 1) {
    const p = freeSpot(world, den);
    state.enemies.push({ kind: 'wolf', name: 'Grey Wolf', x: p.x, y: p.y, hp: 10, blinded: 0, circling: false });
  }
  for (let i = 0; i < 2; i += 1) {
    const p = freeSpot(world, state.regions[1 + rng.int(7)]);
    state.enemies.push({ kind: 'wolf', name: 'Grey Wolf', x: p.x, y: p.y, hp: 10, blinded: 0, circling: false });
  }
  // Raiders on the high trail.
  for (let i = 0; i < 2; i += 1) {
    const p = freeSpot(world, state.regions[5 + rng.int(3)]);
    state.enemies.push({ kind: 'raider', name: 'Trail Raider', x: p.x, y: p.y, hp: 16, blinded: 0, circling: false });
  }
  // Spike traps along the trails.
  for (let i = 0; i < 5; i += 1) {
    const r = state.regions[rng.int(9)];
    const p = freeSpot(world, r);
    state.traps.push({ x: p.x, y: p.y });
    grid[p.y][p.x] = 'x';
  }
  // Player at the trailhead.
  state.player.x = 3;
  state.player.y = 3;
  state.trailhead = { x: 3, y: 3 };
  state.log.push(state.quest.clue);
}

function carveCorridor(grid, a, b) {
  let x = a.x;
  let y = a.y;
  while (x !== b.x) {
    grid[y][x] = '.';
    x += Math.sign(b.x - x);
  }
  while (y !== b.y) {
    grid[y][x] = '.';
    y += Math.sign(b.y - y);
  }
  grid[y][x] = '.';
}

function freeSpot(world, region) {
  const { state, rng } = world;
  for (let tries = 0; tries < 60; tries += 1) {
    const x = region.x + 1 + rng.int(region.w - 2);
    const y = region.y + 1 + rng.int(region.h - 2);
    const t = state.grid[y][x];
    if (t !== '.' && t !== ',') continue;
    if (world.enemyAt(x, y) || world.itemAt(x, y)) continue;
    if (x === 3 && y === 3) continue;
    return { x, y };
  }
  return { x: region.x + 2, y: region.y + 2 };
}

function placeItem(world, kind, regionId) {
  const region = world.state.regions[regionId];
  const p = freeSpot(world, region);
  const glyph = { rope: 'R', axe: 'X', torch: 'T', lantern: 'L', potion: '+', ration: 'o' }[kind];
  world.state.grid[p.y][p.x] = glyph;
  world.state.items.push({ kind, x: p.x, y: p.y });
}

function placeShrine(world, region) {
  const p = freeSpot(world, region);
  world.state.grid[p.y][p.x] = 'S';
  world.state.shrines.push({ x: p.x, y: p.y });
}

/** One keyboard turn: move (or wait), pick things up, then the world answers. */
function stepTurn(world, dx, dy) {
  const s = world.state;
  if (s.phase === 'dead' || s.phase === 'won') return 'The run is over.';
  if (s.encounter) return 'Choose in the encounter first: keys 1-4.';
  s.showTitle = false;
  if (dx !== 0 || dy !== 0) {
    const nx = s.player.x + dx;
    const ny = s.player.y + dy;
    const enemy = world.enemyAt(nx, ny);
    if (enemy) {
      openEncounter(s, enemy);
      return `A ${enemy.kind} bars the way!`;
    }
    const tile = world.tileAt(nx, ny);
    if (tile === '#' || tile === '^' || tile === 'T') return 'Rock blocks the way.';
    if (!canCross(tile, s.gear)) {
      s.log.push(gateReason(tile));
      return gateReason(tile);
    }
    s.player.x = nx;
    s.player.y = ny;
    // Stepping on a spike trap hurts.
    if (tile === 'x') {
      s.player.hp -= TRAP_DAMAGE;
      s.traps = s.traps.filter((t) => !(t.x === nx && t.y === ny));
      world.setTile(nx, ny, '.');
      s.log.push(`A spike trap snaps shut underfoot (-${TRAP_DAMAGE} HP).`);
      if (s.player.hp <= 0) {
        s.player.hp = 0;
        s.phase = 'dead';
        s.causeOfDeath = 'killed by a spike trap';
        return 'The trap ends the run.';
      }
    }
    pickUp(world);
    // Quest target reached?
    if (s.questTarget && nx === s.questTarget.x && ny === s.questTarget.y && !s.quest.done) {
      completeObjective(s);
      changePass(world);
    }
    // Home again after the quest?
    if (s.phase === 'return' && nx === s.trailhead.x && ny === s.trailhead.y) {
      s.phase = 'won';
      s.score += SCORE_WIN;
      s.log.push('You walk home under the mountain’s shadow. The run is won.');
      return 'Home. The run is won.';
    }
  }
  s.turns += 1;
  if (s.torchLit) {
    s.torchTurns -= 1;
    if (s.torchTurns <= 0) {
      s.torchLit = false;
      s.log.push('Your torch gutters out.');
    }
  }
  const region = regionAt(s.player.x, s.player.y);
  if (region !== s.region) {
    s.region = region;
    if (!s.visited.has(region)) {
      s.visited.add(region);
      s.score += SCORE_REGION;
      s.log.push(`Region ${region + 1}: ${REGION_NAMES[region]}. (+${SCORE_REGION})`);
    }
  }
  enemiesAct(s, world);
  rockfallTick(s, world);
  return 'Turn taken.';
}

function pickUp(world) {
  const s = world.state;
  const item = world.itemAt(s.player.x, s.player.y);
  if (!item) return;
  if (item.kind === 'clue') {
    s.log.push(`CLUE STONE: ${s.quest.clue}`);
    world.setTile(item.x, item.y, '.');
    world.state.items = world.state.items.filter((i) => i !== item);
    return;
  }
  const names = { rope: 'Rope', axe: 'Ice Axe', torch: 'Torch', lantern: 'Lantern', potion: 'Potion', ration: 'Ration' };
  s.gear[item.kind] = (s.gear[item.kind] ?? 0) + 1;
  s.log.push(`Picked up: ${names[item.kind]}.`);
  world.setTile(item.x, item.y, '.');
  world.state.items = world.state.items.filter((i) => i !== item);
}

function useShrine(world, choiceIndex) {
  const s = world.state;
  const shrine = s.shrines.find((sh) => sh.x === s.player.x && sh.y === s.player.y);
  if (!shrine) return 'No shrine here.';
  if (s.shrineUsed.has(`${shrine.x},${shrine.y}`)) return 'This shrine has already blessed you.';
  const blessings = [
    { id: 'vigor', apply() { s.player.maxHp += 8; s.player.hp = Math.min(s.player.maxHp, s.player.hp + 8); } },
    { id: 'edge', apply() {} },
    { id: 'sight', apply() {} },
  ];
  const pick = blessings[choiceIndex];
  if (!pick) return 'Choose a blessing: 1 Vigor, 2 Sharp Edge, 3 Far Sight.';
  pick.apply();
  s.blessings.push(pick.id);
  s.shrineUsed.add(`${shrine.x},${shrine.y}`);
  s.log.push(`The shrine blesses you: ${pick.id}.`);
  return `Blessed: ${pick.id}.`;
}

/**
 * The pass changes on the way back: the bridge is gone, a rockfall blocks a trail,
 * the water has risen, and the patrol has shifted toward the trailhead.
 */
function changePass(world) {
  const s = world.state;
  s.phase = 'return';
  const changes = [];
  if (s.bridge) {
    world.setTile(s.bridge.x, s.bridge.y, 'C');
    changes.push('the rope-bridge has collapsed into the chasm');
  }
  // Rockfall blocks a corridor near the middle of the pass.
  const mid = regionCenter(4);
  let blocked = 0;
  for (let i = 0; i < 6 && blocked < 4; i += 1) {
    const x = mid.x - 3 + i;
    if (world.tileAt(x, mid.y) === '.') {
      world.setTile(x, mid.y, '#');
      blocked += 1;
    }
  }
  if (blocked > 0) changes.push(`a rockfall blocks the trail through region 5`);
  // Water rises around every pool.
  let risen = 0;
  for (let y = 1; y < ROWS - 1; y += 1) {
    for (let x = 1; x < COLS - 1; x += 1) {
      if (s.grid[y][x] === '~') {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (s.grid[ny][nx] === '.' && risen < 8) {
            s.grid[ny][nx] = '~';
            risen += 1;
          }
        }
      }
    }
  }
  if (risen > 0) changes.push('the tarn water has risen over the trail');
  // Patrol shifts: surviving wolves gather near the trailhead path.
  const moved = s.enemies.filter((e) => e.kind === 'wolf');
  moved.forEach((w, i) => {
    w.x = 12 + i * 3;
    w.y = 8 + (i % 2) * 4;
  });
  if (moved.length > 0) changes.push('the wolf patrol has shifted toward the trailhead');
  s.changes = changes;
  s.log.push(`THE PASS HAS CHANGED: ${changes.join('; ')}.`);
}

/** Stage the return-journey scene for a screenshot, using the real quest flow. */
export function stageReturn(world) {
  const s = world.state;
  s.gear.rope = 1;
  s.gear.axe = 1;
  s.gear.torch = 2;
  s.gear.lantern = 1;
  s.gear.potion = 2;
  // Walk @ to the quest target through the real movement code, then head home a little.
  const target = s.questTarget;
  const path = world.findPath(s.player.x, s.player.y, target.x, target.y);
  if (path) {
    for (const [px, py] of path) {
      if (s.phase === 'return') break;
      s.player.x = px;
      s.player.y = py;
      if (px === target.x && py === target.y) {
        completeObjective(s);
        changePass(world);
      }
    }
  }
  // A few steps back toward home so the changed pass is visible behind @.
  const home = world.findPath(s.player.x, s.player.y, s.trailhead.x, s.trailhead.y);
  if (home) {
    for (let i = 0; i < Math.min(8, home.length); i += 1) {
      const [px, py] = home[i];
      s.player.x = px;
      s.player.y = py;
      s.turns += 1;
    }
  }
  s.showTitle = false;
}
