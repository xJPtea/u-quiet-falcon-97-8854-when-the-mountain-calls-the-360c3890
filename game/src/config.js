// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const COLS = 88;
export const ROWS = 38;
export const CELL_W = 10;
export const CELL_H = 18;
export const MAP_X = 4;
export const MAP_Y = 4;
export const HUD_X = 900;
export const HUD_W = 376;
export const FONT = '16px "Courier New", monospace';
export const HUD_FONT = '13px "Courier New", monospace';
export const SMALL_FONT = '12px "Courier New", monospace';

export const PLAYER_START_HP = 30;
export const XP_LEVELS = [0, 20, 50, 90, 140, 200];
export const FIGHT_DAMAGE = 4;
export const WOLF_HP = 10;
export const WOLF_DAMAGE = 4;
export const RAIDER_HP = 16;
export const RAIDER_DAMAGE = 6;
export const GUARDIAN_HP = 34;
export const GUARDIAN_DAMAGE = 8;
export const TRAP_DAMAGE = 9;
export const ROCKFALL_DAMAGE = 7;
export const POTION_HEAL = 10;
export const RATION_HEAL = 4;
export const TORCH_LIGHT_TURNS = 40;
export const SCORE_REGION = 10;
export const SCORE_KILL = 25;
export const SCORE_OBJECTIVE = 50;
export const SCORE_WIN = 100;

export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#141821',
  panelLine: '#2a3040',
  text: '#d7dce3',
  bright: '#f5f7fa',
  muted: '#8b93a3',
  dim: '#5b6472',
  gold: '#ffd54a',
  hp: '#e5534b',
  hpGood: '#4caf50',
  quest: '#7dd3fc',
  clue: '#f0abfc',
  floor: '#9aa3ad',
  trail: '#c9d1d9',
  rock: '#6b7280',
  pine: '#4caf50',
  water: '#3b82f6',
  scree: '#a1887f',
  chasm: '#1a1d26',
  ice: '#a5f3fc',
  wolf: '#ef5350',
  raider: '#ff9800',
  guardian: '#e040fb',
  shrine: '#ffd54a',
  gear: '#4fc3f7',
  trap: '#ff7043',
  warning: '#ffeb3b',
  banner: '#ffd54a',
  dark: '#000000',
};

export const TILE_COLORS = {
  '.': PALETTE.floor,
  ',': PALETTE.scree,
  '#': PALETTE.rock,
  '^': PALETTE.rock,
  'T': PALETTE.pine,
  '~': PALETTE.water,
  'C': PALETTE.chasm,
  'I': PALETTE.ice,
  '=': PALETTE.gold,
  'S': PALETTE.shrine,
  'x': PALETTE.trap,
  '!': PALETTE.warning,
  '%': PALETTE.quest,
  'A': PALETTE.quest,
  '?': PALETTE.clue,
};
