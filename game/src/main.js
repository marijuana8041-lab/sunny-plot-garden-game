// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over.
//
// Clicking a bed acts on it: a weed is pulled, an aphid shooed, a withered crop
// cleared, a ripe crop harvested, an empty bed planted with the selected seed,
// a growing crop watered with the can. The toolbar picks seeds (1-4), buys
// more with the + corner, or picks the watering can (W).
//
// ?seed=N fixes the weather, weeds and pests. ?shot=start|play|rain|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, CROP_ORDER, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HARVEST, EVENT_OVER, EVENT_WITHER } from './world.js';
import {
  ACTION_CONFIRM, ACTION_PAUSE, ACTION_SEED_1, ACTION_SEED_2,
  ACTION_SEED_3, ACTION_SEED_4, ACTION_WATER_TOOL, createInput,
} from './input.js';
import {
  createRenderer, plotAtPoint, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_TITLE, toolbarAtPoint,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, {
      time: 3,
      hoverPlot: -1,
      focusPlot: 7,
      wateringPlot: -1,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let hoverPlot = -1;
  let focusPlot = 7;
  let wateringPlot = -1;
  let wateringUntil = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    hoverPlot = -1;
    focusPlot = 7;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest before the season ends.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Season over. Final score ${world.state.score}. Best ${best}.`);
  }

  /** What one click on a bed does, top priority first. */
  function actOnBed(index) {
    const plot = world.state.plots[index];
    focusPlot = index;
    if (plot.weed) {
      world.pullWeed(index);
      announce('Weed pulled.');
      return;
    }
    if (plot.crop && plot.crop.withered) {
      world.clearWithered(index);
      announce('Withered crop cleared.');
      return;
    }
    if (plot.crop && plot.crop.pest) {
      world.shooPest(index);
      announce('Aphids shooed away!');
      return;
    }
    if (plot.crop && plot.crop.progress >= 1) {
      const before = world.state.score;
      if (world.harvest(index)) announce(`Harvested! +${world.state.score - before} coins.`);
      return;
    }
    if (!plot.crop) {
      if (world.state.selectedTool === 'water') {
        announce('Nothing to water here — pick a seed and plant it first.');
        return;
      }
      if (world.plant(index)) announce(`Planted ${world.state.selectedCrop}. Water it!`);
      return;
    }
    // A growing crop: water it, whatever tool is picked.
    if (world.water(index)) {
      wateringPlot = index;
      wateringUntil = performance.now() + 600;
      announce('Watered.');
    } else {
      announce('This bed is already soaked.');
    }
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        continue;
      }
      if (screen !== SCREEN_PLAY) continue;
      const tool = toolbarAtPoint(click.x, click.y);
      if (tool) {
        if (tool.kind === 'seed') {
          world.state.selectedCrop = tool.crop;
          world.state.selectedTool = tool.crop;
        } else if (tool.kind === 'buy') {
          world.buySeed(tool.crop);
        } else if (tool.kind === 'tool') {
          world.state.selectedTool = 'water';
        }
        continue;
      }
      const plot = plotAtPoint(click.x, click.y);
      if (plot >= 0) actOnBed(plot);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_WATER_TOOL) world.state.selectedTool = 'water';
    const seedFlags = [ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4];
    for (let i = 0; i < seedFlags.length; i += 1) {
      if (actions & seedFlags[i]) {
        world.state.selectedCrop = CROP_ORDER[i];
        world.state.selectedTool = CROP_ORDER[i];
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, true);
      return;
    }
    const events = world.step(STEP, false);
    if (events & EVENT_HARVEST) announce('Harvested!');
    if (events & EVENT_WITHER) announce('A crop withered from thirst!');
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClicks();
    const hover = input.hover();
    hoverPlot = plotAtPoint(hover.x, hover.y);
    if (wateringPlot >= 0 && now > wateringUntil) wateringPlot = -1;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, {
      time: now / 1000,
      hoverPlot,
      focusPlot,
      wateringPlot,
    });
  }

  // Leaving the tab pauses a running game rather than letting a day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunny Plot. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
