// Boot and the one loop: the game starts the moment the page opens — no press-enter
// gate — and after six idle seconds a demo pilot takes over (attract mode) until any
// key is pressed. Turns are keyboard turns: one keypress, one turn, then the world
// answers. ?seed=N fixes the pass. ?shot=start|play|end|return (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { createWorld } from './world.js';
import { createInput, ACTION_NEW } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { resolveEncounter } from './combat.js';
import { stageShot, demoStep } from './shots.js';

const IDLE_MS = 6000;
const DEMO_MS = 450;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let world = createWorld(seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(window);
  let screen = SCREEN_PLAY;
  let lastInputAt = performance.now();
  let demoAt = 0;
  let shrinePrompt = false;

  function newRun(newSeed) {
    world = createWorld(newSeed);
    screen = SCREEN_PLAY;
    shrinePrompt = false;
    announce(`New run. Seed ${newSeed}. ${world.state.quest.clue}`);
  }

  function handleKeys() {
    const actions = input.takeActions();
    if (actions & ACTION_NEW) {
      newRun(Math.floor(Math.random() * 4294967296));
      return;
    }
    for (const code of input.takeKeys()) {
      lastInputAt = performance.now();
      const s = world.state;
      if (screen === SCREEN_OVER) continue;
      if (shrinePrompt && ['Digit1', 'Digit2', 'Digit3'].includes(code)) {
        const line = world.useShrine(Number(code.slice(-1)) - 1);
        announce(line);
        shrinePrompt = false;
        continue;
      }
      if (s.encounter && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) {
        const line = resolveEncounter(s, code.slice(-1));
        s.log.push(line);
        announce(line);
        if (s.phase === 'dead') screen = SCREEN_OVER;
        continue;
      }
      if (code === 'KeyR') {
        announce(world.restTurn());
      } else if (code === 'KeyQ') {
        announce(world.drinkPotion());
      } else if (code === 'KeyE') {
        announce(world.eatRation());
      } else if (code === 'KeyT') {
        announce(world.lightTorch());
      } else if (code === 'KeyB') {
        const onShrine = s.shrines.some((sh) => sh.x === s.player.x && sh.y === s.player.y);
        if (onShrine) {
          shrinePrompt = true;
          announce('The shrine offers a blessing: 1 Vigor (+8 HP), 2 Sharp Edge (+2 damage), 3 Far Sight (+light, see traps).');
        } else {
          announce('No shrine here.');
        }
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleKeys();
    const s = world.state;
    if (s.phase === 'dead' || s.phase === 'won') screen = SCREEN_OVER;
    if (screen === SCREEN_PLAY) {
      const move = input.takeMove();
      if (move) {
        lastInputAt = now;
        const line = move[0] === 0 && move[1] === 0 ? world.waitTurn() : world.movePlayer(move[0], move[1]);
        if (line) announce(line);
      } else if (now - lastInputAt > IDLE_MS && now - demoAt > DEMO_MS) {
        // Attract mode: the demo pilot plays until a key is pressed.
        demoAt = now;
        demoStep(world);
      }
    }
    renderer.draw(s, screen);
  }

  announce(`When the Mountain Calls. Seed ${seed}. ${world.state.quest.clue} Move with arrows or WASD.`);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
