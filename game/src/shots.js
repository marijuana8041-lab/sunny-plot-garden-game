// The screenshot scenes behind ?shot=start|play|rain|end. Each one plays the
// real rules forward from a fresh garden for a fixed stretch, steered by a
// simple autopilot (harvest what is ripe, water what is thirsty, pull weeds,
// shoo aphids, plant the cheapest seed it can afford in empty beds), so the
// frame is what a real game looks like and the same seed always gives the
// same frame. The end scene's pilot never waters, so its crops wither and
// its hearts run out — a real game over.

import { CROP_ORDER, CROPS, DAY_SECONDS, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 3;
const PLAY_SECONDS = DAY_SECONDS * 3 + 12;
const RAIN_SECONDS = DAY_SECONDS * 4 + 20;
const END_LIMIT_SECONDS = DAY_SECONDS * 7 + 5;
const SAMPLE = 1 / 30;

/** One round of chores: harvest, water (unless told not to), weed, shoo, plant. */
function autopilot(world, water) {
  const state = world.state;
  for (let index = 0; index < state.plots.length; index += 1) {
    const plot = state.plots[index];
    if (plot.crop && plot.crop.withered) world.clearWithered(index);
    else if (plot.weed) world.pullWeed(index);
    else if (plot.crop && plot.crop.pest) world.shooPest(index);
    else if (plot.crop && plot.crop.progress >= 1) world.harvest(index);
  }
  if (water) {
    for (let index = 0; index < state.plots.length; index += 1) {
      const plot = state.plots[index];
      if (plot.crop && !plot.crop.withered && plot.moisture < 60) world.water(index);
    }
  }
  // Spend the harvest coins on more seeds, cheapest first, so the beds refill,
  // keeping a few coins in hand.
  for (const kind of [...CROP_ORDER].sort((a, b) => CROPS[a].cost - CROPS[b].cost)) {
    while (state.seeds[kind] < 3 && state.coins - CROPS[kind].cost >= 6) world.buySeed(kind);
  }
  for (let index = 0; index < state.plots.length; index += 1) {
    const plot = state.plots[index];
    if (plot.crop || plot.weed) continue;
    // Cheapest seed in stock first, so the beds fill up early.
    for (const kind of [...CROP_ORDER].sort((a, b) => CROPS[a].cost - CROPS[b].cost)) {
      if (state.seeds[kind] > 0) {
        state.selectedCrop = kind;
        world.plant(index);
        break;
      }
    }
  }
}

/** Stage the opening scene: a few beds already growing, the title on top. */
function stageStart(world) {
  world.reset();
  const state = world.state;
  // Pre-plant a show garden: every crop at a different stage.
  const demo = [
    [0, 'carrot', 0.15], [1, 'tomato', 0.5], [2, 'pumpkin', 0.9],
    [3, 'sunflower', 1], [4, 'carrot', 1], [5, 'tomato', 0.2],
    [6, 'pumpkin', 0.4], [7, 'sunflower', 0.7], [8, 'carrot', 0.65],
    [9, 'tomato', 1], [12, 'sunflower', 0.35], [14, 'pumpkin', 1],
  ];
  for (const [index, kind, progress] of demo) {
    const plot = state.plots[index];
    plot.crop = { type: kind, progress, dryDays: 0, pest: false, withered: false };
    plot.moisture = 40 + (index % 3) * 30;
  }
  state.plots[10].weed = true;
  state.plots[13].crop = { type: 'tomato', progress: 0.5, dryDays: 0, pest: true, withered: false };
  state.plots[13].moisture = 30;
  state.coins = 34;
  state.score = 48;
  state.harvest = { carrot: 2, tomato: 1, pumpkin: 0, sunflower: 1 };
  state.harvested = 4;
  state.planted = 12;
  state.watered = 9;
  for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, true);
  return { screen: SCREEN_TITLE, best: 0 };
}

/** Play forward with the autopilot for a fixed stretch of game time. */
function playForward(world, seconds, water) {
  const limit = seconds / SAMPLE;
  for (let i = 0; i < limit; i += 1) {
    for (let s = 0; s < SAMPLE / STEP; s += 1) {
      world.step(STEP, false);
      if (world.state.over) return;
    }
    autopilot(world, water);
    if (world.state.over) return;
  }
}

/**
 * Set `world` to the named scene (start, play, rain or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'rain' && name !== 'end') return stageStart(world);
  world.reset();
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'rain') {
    world.state.weather = 'rain';
    for (const plot of world.state.plots) plot.moisture = 100;
    playForward(world, RAIN_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: three good days of tending, then neglect — the crops wither, the
  // hearts run out, and the season ends in a real game over.
  playForward(world, DAY_SECONDS * 3 + 10, true);
  if (!world.state.over) playForward(world, END_LIMIT_SECONDS, false);
  // If the season ended without the hearts running out, that is still over.
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
