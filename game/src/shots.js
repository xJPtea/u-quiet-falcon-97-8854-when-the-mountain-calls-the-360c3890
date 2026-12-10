// The screenshot scenes behind ?shot=start|play|end|return. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot that walks toward
// the quest target and answers encounters, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { resolveEncounter } from './combat.js';
import { stageReturn } from './world.js';

const MAX_PLAY_TURNS = 220;
const MAX_END_TURNS = 900;

/** The autopilot's next move: toward the quest target, or home on the return leg. */
function autopilotMove(world) {
  const s = world.state;
  if (s.encounter) {
    // Reckless pilot: always fights, never spends a torch or retreats.
    resolveEncounter(s, '1');
    s.log.push('You fight on.');
    return;
  }
  const goal = s.phase === 'return'
    ? s.trailhead
    : (s.questTarget ?? { x: 3, y: 3 });
  const path = world.findPath(s.player.x, s.player.y, goal.x, goal.y);
  if (!path || path.length === 0) {
    world.waitTurn();
    return;
  }
  const [nx, ny] = path[0];
  world.movePlayer(nx - s.player.x, ny - s.player.y);
}

/** One demo step for attract mode: the same autopilot the shots use. */
export function demoStep(world) {
  autopilotMove(world);
}

/** Walk the autopilot until `stop` says so, or the turn cap is hit. */
function runAutopilot(world, maxTurns, stop) {
  for (let i = 0; i < maxTurns; i += 1) {
    if (world.state.phase === 'dead' || world.state.phase === 'won') break;
    autopilotMove(world);
    if (stop && stop(world.state)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the cover — title, quest, clue and the whole pass. play: a mid-game
 * ordinary encounter with its choices open. end: the run's outcome. return:
 * the changed pass on the way home.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'play') {
    runAutopilot(world, MAX_PLAY_TURNS, (st) => st.encounter !== null);
    if (!s.encounter) {
      // No meeting on the trail: walk until one opens, a little further out.
      runAutopilot(world, MAX_PLAY_TURNS, (st) => st.encounter !== null);
    }
    s.showTitle = false;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    runAutopilot(world, MAX_END_TURNS, null);
    s.showTitle = false;
    return { screen: world.state.phase === 'dead' || world.state.phase === 'won' ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'return') {
    stageReturn(world);
    return { screen: SCREEN_PLAY };
  }
  // start (and any unknown name): the cover.
  s.showTitle = true;
  return { screen: SCREEN_TITLE };
}
