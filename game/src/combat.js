// Encounters and the fight around them: the tactical choice in an ordinary meeting,
// enemy telegraphs, XP levels, and the boss-ish guardian. Every function here takes
// the world state and mutates it, so world.js stays the only place that owns the map.
import {
  FIGHT_DAMAGE, GUARDIAN_DAMAGE, GUARDIAN_HP, POTION_HEAL, RATION_HEAL,
  RAIDER_DAMAGE, RAIDER_HP, SCORE_KILL, SCORE_OBJECTIVE, TRAP_DAMAGE,
  WOLF_DAMAGE, WOLF_HP, XP_LEVELS,
} from './config.js';

export function playerDamage(state) {
  let dmg = FIGHT_DAMAGE;
  if (state.blessings.includes('edge')) dmg += 2;
  dmg += Math.max(0, state.level - 1);
  return dmg;
}

export function enemyStats(enemy) {
  if (enemy.kind === 'guardian') return { hp: GUARDIAN_HP, dmg: GUARDIAN_DAMAGE };
  if (enemy.kind === 'raider') return { hp: RAIDER_HP, dmg: RAIDER_DAMAGE };
  return { hp: WOLF_HP, dmg: WOLF_DAMAGE };
}

/** The four choices an encounter offers, each with its cost shown on screen. */
export function encounterOptions(state, enemy) {
  const trapNear = state.traps.some((t) => Math.abs(t.x - enemy.x) + Math.abs(t.y - enemy.y) <= 2);
  const options = [
    { key: '1', label: 'FIGHT', cost: `you hit ${playerDamage(state)}, it hits ${enemyStats(enemy).dmg}`, ok: true },
  ];
  if (enemy.kind === 'wolf') {
    options.push({ key: '2', label: 'TORCH — scare it off', cost: state.gear.torch > 0 ? 'spend 1 torch, no damage' : 'NO TORCH LEFT', ok: state.gear.torch > 0 });
  } else if (enemy.kind === 'guardian') {
    options.push({ key: '2', label: 'TORCH — blind it', cost: state.gear.torch > 0 ? 'spend 1 torch, it misses 2 turns' : 'NO TORCH LEFT', ok: state.gear.torch > 0 });
  } else {
    options.push({ key: '2', label: 'OFFER RATION', cost: state.gear.ration > 0 ? 'spend 1 ration, it walks away' : 'NO RATION LEFT', ok: state.gear.ration > 0 });
  }
  options.push({
    key: '3', label: 'LURE INTO TRAP', cost: trapNear ? 'it steps on a spike trap (-9 HP)' : 'NO TRAP NEARBY',
    ok: trapNear,
  });
  options.push({ key: '4', label: 'RETREAT', cost: 'step back, lose 2 turns', ok: true });
  return options;
}

/** Resolve one encounter choice. Returns a log line for the HUD. */
export function resolveEncounter(state, choiceKey) {
  const enc = state.encounter;
  if (!enc) return 'No encounter.';
  const enemy = enc.enemy;
  const options = encounterOptions(state, enemy);
  const option = options.find((o) => o.key === choiceKey);
  if (!option || !option.ok) return 'That choice is not open. Pick another.';
  const stats = enemyStats(enemy);
  if (option.key === '1') {
    enemy.hp -= playerDamage(state);
    let line = `You strike the ${enemy.kind} for ${playerDamage(state)}.`;
    if (enemy.hp <= 0) {
      removeEnemy(state, enemy);
      state.encounter = null;
      gainXp(state, enemy.kind === 'guardian' ? 40 : enemy.kind === 'raider' ? 15 : 10);
      state.score += SCORE_KILL;
      return `${line} It falls. +${enemy.kind === 'guardian' ? 40 : enemy.kind === 'raider' ? 15 : 10} XP.`;
    }
    if (enemy.blinded > 0) {
      enemy.blinded -= 1;
      return `${line} It is blinded and misses.`;
    }
    state.player.hp -= stats.dmg;
    line += ` It bites back for ${stats.dmg}.`;
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      state.phase = 'dead';
      state.causeOfDeath = `slain by a ${enemy.kind}`;
    }
    return line;
  }
  if (option.key === '2') {
    if (enemy.kind === 'wolf') {
      state.gear.torch -= 1;
      removeEnemy(state, enemy);
      state.encounter = null;
      return 'The torch flares. The wolf yelps and flees into the pines.';
    }
    if (enemy.kind === 'guardian') {
      state.gear.torch -= 1;
      enemy.blinded = 2;
      state.encounter = null;
      return 'The torch flares in its eyes. The guardian reels, blinded for 2 turns.';
    }
    state.gear.ration -= 1;
    removeEnemy(state, enemy);
    state.encounter = null;
    return 'You toss a ration. The raider snatches it and melts into the rocks.';
  }
  if (option.key === '3') {
    const trap = state.traps.find((t) => Math.abs(t.x - enemy.x) + Math.abs(t.y - enemy.y) <= 2);
    enemy.x = trap.x;
    enemy.y = trap.y;
    enemy.hp -= TRAP_DAMAGE;
    state.traps = state.traps.filter((t) => t !== trap);
    let line = `You whistle. The ${enemy.kind} lunges onto the spike trap (-${TRAP_DAMAGE}).`;
    if (enemy.hp <= 0) {
      removeEnemy(state, enemy);
      state.encounter = null;
      gainXp(state, enemy.kind === 'guardian' ? 40 : 10);
      state.score += SCORE_KILL;
      line += ' It dies on the spikes.';
    } else {
      state.encounter = null;
    }
    return line;
  }
  // Retreat: step away from the enemy, lose two turns.
  const dx = Math.sign(state.player.x - enemy.x);
  const dy = Math.sign(state.player.y - enemy.y);
  const nx = state.player.x + (dx !== 0 ? dx : 0);
  const ny = state.player.y + (dy !== 0 ? dy : 1);
  if (state.grid[ny] && state.grid[ny][nx] && '. ,~='.includes(state.grid[ny][nx])) {
    state.player.x = nx;
    state.player.y = ny;
  }
  state.turns += 1;
  state.encounter = null;
  return 'You give ground and slip away. Two turns lost.';
}

export function removeEnemy(state, enemy) {
  state.enemies = state.enemies.filter((e) => e !== enemy);
}

export function gainXp(state, amount) {
  state.xp += amount;
  while (state.level < XP_LEVELS.length - 1 && state.xp >= XP_LEVELS[state.level]) {
    state.level += 1;
    state.player.maxHp += 6;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
    state.log.push(`LEVEL ${state.level}! +6 max HP, +1 damage.`);
  }
}

export function drinkPotion(state) {
  if (state.gear.potion <= 0) return 'No potion left.';
  if (state.player.hp >= state.player.maxHp) return 'Already at full health.';
  state.gear.potion -= 1;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + POTION_HEAL);
  return `You drink a potion. +${POTION_HEAL} HP.`;
}

export function eatRation(state) {
  if (state.gear.ration <= 0) return 'No ration left.';
  if (state.player.hp >= state.player.maxHp) return 'Already at full health.';
  state.gear.ration -= 1;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + RATION_HEAL);
  return `You eat a ration. +${RATION_HEAL} HP.`;
}

/**
 * One enemy turn. Wolves circle and close in when @ is near (their telegraph: they
 * gather at range 2 and lunge next turn); raiders patrol; the guardian holds its ground
 * until @ comes within 4 tiles. An enemy stepping next to @ opens an encounter.
 */
export function enemiesAct(state, world) {
  for (const enemy of state.enemies.slice()) {
    if (state.phase === 'dead' || state.phase === 'won') break;
    const dist = Math.abs(enemy.x - state.player.x) + Math.abs(enemy.y - state.player.y);
    if (enemy.kind === 'guardian') {
      if (dist > 4) continue;
      if (dist <= 1) {
        openEncounter(state, enemy);
        continue;
      }
      stepToward(state, world, enemy, state.player.x, state.player.y);
      continue;
    }
    const sense = enemy.kind === 'wolf' ? 7 : 5;
    if (dist > sense) {
      // Patrol: drift one step along the trail.
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const d = dirs[world.rng.int(4)];
      const nx = enemy.x + d[0];
      const ny = enemy.y + d[1];
      if (world.isFloor(nx, ny) && !world.enemyAt(nx, ny) && !(nx === state.player.x && ny === state.player.y)) {
        enemy.x = nx;
        enemy.y = ny;
      }
      continue;
    }
    if (dist === 2 && enemy.kind === 'wolf') {
      // Telegraph: the pack circles, one turn to act before it lunges.
      enemy.circling = true;
      state.log.push('The wolf pack circles — it lunges next turn!');
      continue;
    }
    if (dist <= 1) {
      openEncounter(state, enemy);
      continue;
    }
    enemy.circling = false;
    stepToward(state, world, enemy, state.player.x, state.player.y);
  }
}

function stepToward(state, world, enemy, tx, ty) {
  const options = [];
  const dx = Math.sign(tx - enemy.x);
  const dy = Math.sign(ty - enemy.y);
  if (dx !== 0) options.push([dx, 0]);
  if (dy !== 0) options.push([0, dy]);
  if (dx !== 0) options.push([0, dy === 0 ? 1 : dy]);
  if (dy !== 0) options.push([dx === 0 ? 1 : dx, 0]);
  for (const [sx, sy] of options) {
    const nx = enemy.x + sx;
    const ny = enemy.y + sy;
    if (!world.isFloor(nx, ny) || world.enemyAt(nx, ny)) continue;
    if (nx === state.player.x && ny === state.player.y) continue;
    enemy.x = nx;
    enemy.y = ny;
    return;
  }
}

export function openEncounter(state, enemy) {
  state.encounter = { enemy, kind: enemy.kind };
  state.log.push(`A ${enemy.kind} bars the way! Choose: 1 fight, 2 torch/ration, 3 lure, 4 retreat.`);
}

/**
 * Rockfall telegraph: in the scree region, warning marks (!) appear for two turns,
 * then rocks fall on those tiles. Standing on one when it falls hurts.
 */
export function rockfallTick(state, world) {
  if (state.phase === 'dead' || state.phase === 'won') return;
  // Age existing warnings.
  for (const mark of state.warnings.slice()) {
    mark.turns -= 1;
    if (mark.turns <= 0) {
      state.warnings = state.warnings.filter((m) => m !== mark);
      world.setTile(mark.x, mark.y, '#');
      if (state.player.x === mark.x && state.player.y === mark.y) {
        state.player.hp -= ROCKFALL_DAMAGE;
        state.log.push(`Rockfall! A boulder crashes down on you (-${ROCKFALL_DAMAGE} HP).`);
        if (state.player.hp <= 0) {
          state.player.hp = 0;
          state.phase = 'dead';
          state.causeOfDeath = 'crushed by a rockfall';
        }
      } else {
        state.log.push('Rockfall crashes down in the scree.');
      }
    }
  }
  // Fresh warnings now and then, only while @ is in the scree region.
  if (state.region === 3 && world.rng.chance(0.12) && state.warnings.length < 3) {
    const x = state.player.x + world.rng.range(-4, 4);
    const y = state.player.y + world.rng.range(-3, 3);
    if (world.isFloor(x, y) && !(x === state.player.x && y === state.player.y)) {
      state.warnings.push({ x, y, turns: 2 });
      state.log.push('Cracks spider the slope above — rockfall coming! Move!');
    }
  }
}

/** The quest target is reached: relic taken, curse broken, or beast driven out. */
export function completeObjective(state) {
  state.quest.done = true;
  state.score += SCORE_OBJECTIVE;
  state.log.push(`QUEST DONE: ${state.quest.verb}. Now walk home to the Trailhead!`);
}
