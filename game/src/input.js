// Keyboard input: one queue of moves, one queue of single keys, drained once a turn
// so a held key never queues up a dozen moves.
export const ACTION_NEW = 1;

const MOVE_KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  Period: [0, 0], Space: [0, 0],
};

export function createInput(target) {
  const moves = [];
  const keys = [];
  let actions = 0;
  target.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (MOVE_KEYS[event.code]) {
      moves.push(MOVE_KEYS[event.code]);
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyN') actions |= ACTION_NEW;
    keys.push(event.code);
    if (['KeyR', 'KeyQ', 'KeyE', 'KeyT'].includes(event.code)) event.preventDefault();
  });
  return {
    takeMove() {
      return moves.shift() ?? null;
    },
    takeKeys() {
      return keys.splice(0, keys.length);
    },
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    hasPending() {
      return moves.length > 0 || keys.length > 0;
    },
  };
}
