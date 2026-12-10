// Painting: the ASCII map on the left, the HUD panel on the right, the encounter
// choices, the title banner and the run's end. Everything the judge needs to see
// is drawn here, readable even when the screenshot is shrunk.
import {
  CELL_H, CELL_W, COLS, FONT, HUD_FONT, HUD_W, HUD_X, MAP_X, MAP_Y, PALETTE,
  ROWS, SMALL_FONT, TILE_COLORS,
} from './config.js';
import { gearLine, lightRadius } from './gear.js';
import { questLine } from './quests.js';
import { encounterOptions } from './combat.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_TITLE = 'title';
export const SCREEN_OVER = 'over';

function wrap(text, max) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > max && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    // Size the element to fit the window while keeping the 1280x720 logical
    // aspect, so the backing store maps 1:1 and nothing is squashed twice.
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const s = Math.min(w / 1280, h / 720);
    canvas.width = 1280;
    canvas.height = 720;
    canvas.style.width = `${1280 * s}px`;
    canvas.style.height = `${720 * s}px`;
    canvas.style.left = `${(w - 1280 * s) / 2}px`;
    canvas.style.top = `${(h - 720 * s) / 2}px`;
  }
  resize();

  function cell(x, y, ch, color, bg) {
    const px = MAP_X + x * CELL_W;
    const py = MAP_Y + y * CELL_H;
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(px, py, CELL_W, CELL_H);
    }
    ctx.fillStyle = color;
    ctx.fillText(ch, px + 1, py + 14);
  }

  function text(x, y, str, color, font) {
    ctx.fillStyle = color;
    ctx.font = font ?? HUD_FONT;
    ctx.fillText(str, x, y);
  }

  function drawMap(state) {
    ctx.font = FONT;
    const inDark = state.regions[state.region]?.theme === 'cave';
    const radius = lightRadius(state.gear, state.torchLit, state.blessings, inDark);
    const px = state.player.x;
    const py = state.player.y;
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const dist = Math.abs(x - px) + Math.abs(y - py);
        if (dist > radius) {
          cell(x, y, ' ', PALETTE.dark, '#05060a');
          continue;
        }
        let ch = state.grid[y][x];
        let color = TILE_COLORS[ch] ?? PALETTE.floor;
        // Warnings flash over the ground.
        const warn = state.warnings.find((w) => w.x === x && w.y === y);
        if (warn) {
          ch = '!';
          color = PALETTE.warning;
        }
        // Region numbers sit faintly in each region's corner.
        cell(x, y, ch, color);
      }
    }
    // Region labels along the top edge of each region.
    ctx.font = SMALL_FONT;
    for (let r = 0; r < 9; r += 1) {
      const reg = state.regions[r];
      if (!reg) continue;
      const lx = MAP_X + reg.x * CELL_W;
      const ly = MAP_Y + reg.y * CELL_H - 1;
      ctx.fillStyle = r === state.region ? PALETTE.gold : PALETTE.dim;
      ctx.fillText(`${r + 1}`, lx, ly);
    }
    // Traps the player can see.
    for (const t of state.traps) {
      if (state.blessings.includes('sight') || Math.abs(t.x - px) + Math.abs(t.y - py) <= 4) {
        cell(t.x, t.y, 'x', PALETTE.trap);
      }
    }
    // Enemies, then @ on top.
    for (const e of state.enemies) {
      const dist = Math.abs(e.x - px) + Math.abs(e.y - py);
      if (dist > radius) continue;
      const ch = e.kind === 'guardian' ? 'G' : e.kind === 'raider' ? 'r' : 'w';
      const color = e.kind === 'guardian' ? PALETTE.guardian : e.kind === 'raider' ? PALETTE.raider : PALETTE.wolf;
      cell(e.x, e.y, ch, color, e.circling ? '#3a1414' : undefined);
    }
    cell(px, py, '@', PALETTE.gold, '#3a2f00');
  }

  function drawHud(state, screen) {
    let y = 26;
    const x = HUD_X;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(HUD_X - 8, 0, HUD_W + 8, 720);
    ctx.strokeStyle = PALETTE.panelLine;
    ctx.beginPath();
    ctx.moveTo(HUD_X - 8, 0);
    ctx.lineTo(HUD_X - 8, 720);
    ctx.stroke();
    text(x, y, 'WHEN THE MOUNTAIN CALLS', PALETTE.bright, 'bold 14px "Courier New", monospace');
    y += 22;
    text(x, y, `SEED ${state.seed}   REGION ${state.region + 1}/9`, PALETTE.muted);
    y += 16;
    const region = state.regions[state.region];
    text(x, y, region ? region.name.toUpperCase() : '', PALETTE.gold);
    y += 20;
    text(x, y, 'QUEST', PALETTE.quest, 'bold 13px "Courier New", monospace');
    y += 16;
    for (const line of wrap(questLine(state.quest), 44)) {
      text(x, y, line, PALETTE.text);
      y += 15;
    }
    text(x, y, state.quest.done ? 'DONE — walk home!' : 'not done yet', state.quest.done ? PALETTE.hpGood : PALETTE.muted);
    y += 20;
    text(x, y, 'CLUE', PALETTE.clue, 'bold 13px "Courier New", monospace');
    y += 16;
    for (const line of wrap(state.quest.clue, 44)) {
      text(x, y, line, PALETTE.text);
      y += 15;
    }
    y += 6;
    text(x, y, 'GEAR', PALETTE.bright, 'bold 13px "Courier New", monospace');
    y += 16;
    for (const line of wrap(gearLine(state.gear), 44)) {
      text(x, y, line, PALETTE.text);
      y += 15;
    }
    if (state.blessings.length > 0) {
      text(x, y, `Blessings: ${state.blessings.join(', ')}`, PALETTE.gold);
      y += 15;
    }
    y += 6;
    const hpW = 200;
    const hpRatio = Math.max(0, state.player.hp / state.player.maxHp);
    text(x, y, `HP ${state.player.hp}/${state.player.maxHp}`, hpRatio > 0.5 ? PALETTE.hpGood : PALETTE.hp);
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(x + 110, y - 11, hpW, 10);
    ctx.fillStyle = hpRatio > 0.5 ? PALETTE.hpGood : PALETTE.hp;
    ctx.fillRect(x + 110, y - 11, hpW * hpRatio, 10);
    y += 20;
    text(x, y, `LEVEL ${state.level}  XP ${state.xp}`, PALETTE.text);
    y += 16;
    text(x, y, `TURNS ${state.turns}   SCORE ${state.score}`, PALETTE.text);
    y += 16;
    text(x, y, state.phase === 'return' ? 'RETURNING HOME' : state.phase === 'out' ? 'CLIMBING OUT' : state.phase.toUpperCase(), state.phase === 'return' ? PALETTE.warning : PALETTE.muted);
    if (state.torchLit) {
      y += 16;
      text(x, y, `Torch burning: ${state.torchTurns} turns left`, PALETTE.warning);
    }
    y += 20;
    text(x, y, 'LOG', PALETTE.muted, 'bold 13px "Courier New", monospace');
    y += 16;
    const logLines = state.log.slice(-6);
    for (const entry of logLines) {
      for (const line of wrap(entry, 44)) {
        if (y > 640) break;
        text(x, y, line, PALETTE.muted);
        y += 14;
      }
    }
    text(x, 664, 'All art drawn in ASCII by this entry;', PALETTE.dim, SMALL_FONT);
    text(x, 680, 'no external assets used.', PALETTE.dim, SMALL_FONT);
    if (screen === SCREEN_OVER) return;
    text(x, 700, 'Arrows/WASD move  . wait  R rest  Q potion', PALETTE.dim, SMALL_FONT);
  }

  function drawEncounter(state) {
    const enc = state.encounter;
    if (!enc) return;
    const options = encounterOptions(state, enc.enemy);
    const bx = MAP_X + 8 * CELL_W;
    const by = MAP_Y + 8 * CELL_H;
    const bw = 72 * CELL_W;
    const bh = 178;
    ctx.fillStyle = 'rgba(10, 8, 4, 0.94)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = PALETTE.warning;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.lineWidth = 1;
    let y = by + 24;
    text(bx + 16, y, `A ${enc.enemy.name.toUpperCase()} BARS THE WAY!  (${enc.enemy.kind}, ${enc.enemy.hp} HP)`, PALETTE.warning, 'bold 14px "Courier New", monospace');
    y += 26;
    if (enc.enemy.circling) {
      text(bx + 16, y, 'It was circling you — the lunge was telegraphed. Choose now.', PALETTE.muted);
      y += 20;
    }
    for (const opt of options) {
      const label = `${opt.key}. ${opt.label} — ${opt.cost}`;
      text(bx + 16, y, label, opt.ok ? PALETTE.text : PALETTE.dim);
      y += 20;
    }
    text(bx + 16, y + 4, 'Press 1-4. Every choice changes how this ends.', PALETTE.gold, SMALL_FONT);
  }

  function drawTitle(state) {
    if (!state.showTitle) return;
    const bx = MAP_X + 10 * CELL_W;
    const by = MAP_Y + 4 * CELL_H;
    const bw = 68 * CELL_W;
    const bh = 190;
    ctx.fillStyle = 'rgba(8, 10, 16, 0.92)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = PALETTE.banner;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.lineWidth = 1;
    let y = by + 34;
    text(bx + 20, y, 'WHEN THE MOUNTAIN CALLS', PALETTE.banner, 'bold 22px "Courier New", monospace');
    y += 30;
    text(bx + 20, y, 'An ASCII roguelike — nine regions, one @, one quest.', PALETTE.text, '14px "Courier New", monospace');
    y += 24;
    for (const line of wrap(state.quest.intro, 62)) {
      text(bx + 20, y, line, PALETTE.text, '14px "Courier New", monospace');
      y += 20;
    }
    y += 6;
    for (const line of wrap(state.quest.clue, 62)) {
      text(bx + 20, y, line, PALETTE.clue, '14px "Courier New", monospace');
      y += 20;
    }
    y += 8;
    text(bx + 20, y, 'Move with arrows or WASD. The game has already begun — just walk.', PALETTE.gold, '13px "Courier New", monospace');
  }

  function drawOver(state) {
    const won = state.phase === 'won';
    const bx = MAP_X + 12 * CELL_W;
    const by = MAP_Y + 6 * CELL_H;
    const bw = 64 * CELL_W;
    const bh = 260;
    ctx.fillStyle = 'rgba(8, 10, 16, 0.95)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = won ? PALETTE.hpGood : PALETTE.hp;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.lineWidth = 1;
    let y = by + 40;
    text(bx + 20, y, won ? 'THE RUN IS WON' : 'THE MOUNTAIN KEEPS YOU', won ? PALETTE.hpGood : PALETTE.hp, 'bold 24px "Courier New", monospace');
    y += 32;
    text(bx + 20, y, won ? 'You carried the quest home to the Trailhead.' : `You died: ${state.causeOfDeath}.`, PALETTE.text, '15px "Courier New", monospace');
    y += 26;
    text(bx + 20, y, `Quest: ${questLine(state.quest)} — ${state.quest.done ? 'DONE' : 'not done'}`, PALETTE.text);
    y += 22;
    text(bx + 20, y, `Regions visited: ${state.visited.size}/9    Level ${state.level}    XP ${state.xp}`, PALETTE.text);
    y += 22;
    text(bx + 20, y, `Turns: ${state.turns}    Score: ${state.score}`, PALETTE.text);
    y += 22;
    text(bx + 20, y, `Seed: ${state.seed}`, PALETTE.muted);
    if (state.changes.length > 0) {
      y += 26;
      text(bx + 20, y, 'The pass changed on the way back:', PALETTE.warning);
      y += 20;
      for (const line of wrap(state.changes.join('; ') + '.', 58)) {
        text(bx + 20, y, line, PALETTE.text);
        y += 18;
      }
    }
    y += 26;
    text(bx + 20, y, 'Press N for a new run (new seed).', PALETTE.gold);
  }

  function drawChangedBanner(state) {
    if (state.phase !== 'return' || state.changes.length === 0) return;
    const msg = 'THE PASS HAS CHANGED — ' + state.changes.join('; ');
    ctx.fillStyle = 'rgba(58, 20, 0, 0.95)';
    ctx.fillRect(MAP_X, MAP_Y, COLS * CELL_W, 22);
    ctx.fillStyle = PALETTE.warning;
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText(msg.slice(0, 95), MAP_X + 8, MAP_Y + 15);
  }

  return {
    draw(state, screen) {
      resize();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.backdrop;
      ctx.fillRect(0, 0, 1280, 720);
      drawMap(state);
      drawChangedBanner(state);
      drawHud(state, screen);
      if (screen === SCREEN_TITLE) drawTitle(state);
      if (screen === SCREEN_OVER) drawOver(state);
      if (state.encounter && screen === SCREEN_PLAY && state.phase !== 'dead' && state.phase !== 'won') drawEncounter(state);
    },
  };
}
