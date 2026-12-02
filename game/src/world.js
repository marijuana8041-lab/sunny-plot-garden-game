// The garden's rules and state, with no drawing and no browser in it: the beds,
// the crops growing in them, water, weeds and pests, the seed and harvest
// inventories, coins, hearts, days and seasons. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react without the
// world knowing about screens. Actions (plant, water, harvest, pullWeed,
// shooPest, buySeed) are the same calls the player's clicks and the screenshot
// autopilot both use. Nothing here allocates after createWorld returns.

import {
  BEDS, CROPS, CROP_ORDER, CURRENT_SEASON, DAY_SECONDS, DRY_LIMIT,
  MOISTURE_DRAIN, PEST_CHANCE, SEASON_DAYS, START_COINS, START_HEARTS,
  START_SEEDS, WEATHER, WEED_CHANCE,
} from './config.js';

export const EVENT_HARVEST = 1;
export const EVENT_WITHER = 2;
export const EVENT_DAY = 4;
export const EVENT_OVER = 8;
export const EVENT_PEST = 16;

export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

function makePlot() {
  return { crop: null, weed: false, moisture: 0 };
}

function rollWeather(random) {
  let roll = random();
  let acc = 0;
  for (const key of Object.keys(WEATHER)) {
    acc += WEATHER[key].weight;
    if (roll <= acc) return key;
  }
  return 'sunny';
}

export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) plots.push(makePlot());

  const state = {
    plots,
    seeds: { ...START_SEEDS },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 },
    coins: START_COINS,
    score: 0,
    hearts: START_HEARTS,
    day: 1,
    season: CURRENT_SEASON,
    dayTime: 0,
    weather: 'sunny',
    selectedCrop: 'carrot',
    selectedTool: TOOL_WATER,
    over: false,
    planted: 0,
    harvested: 0,
    watered: 0,
    message: '',
    messageTime: 0,
  };

  function say(text) {
    state.message = text;
    state.messageTime = 4;
  }

  function reset() {
    for (const plot of plots) {
      plot.crop = null;
      plot.weed = false;
      plot.moisture = 0;
    }
    state.seeds = { ...START_SEEDS };
    state.harvest = { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 };
    state.coins = START_COINS;
    state.score = 0;
    state.hearts = START_HEARTS;
    state.day = 1;
    state.season = CURRENT_SEASON;
    state.dayTime = 0;
    state.weather = rollWeather(random);
    if (state.weather === 'rain') {
      for (const plot of plots) plot.moisture = 100;
    }
    state.selectedCrop = 'carrot';
    state.selectedTool = TOOL_WATER;
    state.over = false;
    state.planted = 0;
    state.harvested = 0;
    state.watered = 0;
    state.message = '';
    state.messageTime = 0;
  }

  /** Plant the selected seed in an empty, weed-free bed. */
  function plant(index) {
    const plot = plots[index];
    if (!plot || plot.crop || plot.weed) return false;
    const crop = state.selectedCrop;
    if (state.seeds[crop] <= 0) {
      say(`No ${CROPS[crop].zh} seeds left — buy more below!`);
      return false;
    }
    state.seeds[crop] -= 1;
    plot.crop = { type: crop, progress: 0, dryDays: 0, pest: false, withered: false };
    plot.moisture = 0;
    state.planted += 1;
    return true;
  }

  /** Water a bed: fills its moisture. A crop with water grows at day-end. */
  function water(index) {
    const plot = plots[index];
    if (!plot || !plot.crop || plot.crop.withered) return false;
    if (plot.moisture >= 100) return false;
    plot.moisture = 100;
    state.watered += 1;
    return true;
  }

  /** Pick a ripe crop: coins and score rise, the harvest basket fills. */
  function harvest(index) {
    const plot = plots[index];
    if (!plot || !plot.crop || plot.crop.withered) return false;
    const crop = plot.crop;
    if (crop.progress < 1) return false;
    const def = CROPS[crop.type];
    state.coins += def.sell;
    state.score += def.sell;
    state.harvest[crop.type] += 1;
    state.harvested += 1;
    plot.crop = null;
    plot.moisture = 0;
    return true;
  }

  /** Pull a weed so the bed can be planted again. */
  function pullWeed(index) {
    const plot = plots[index];
    if (!plot || !plot.weed) return false;
    plot.weed = false;
    return true;
  }

  /** Shoo the aphids off a crop before they eat a stage of growth. */
  function shooPest(index) {
    const plot = plots[index];
    if (!plot || !plot.crop || !plot.crop.pest) return false;
    plot.crop.pest = false;
    return true;
  }

  /** Clear a withered crop from its bed. */
  function clearWithered(index) {
    const plot = plots[index];
    if (!plot || !plot.crop || !plot.crop.withered) return false;
    plot.crop = null;
    plot.moisture = 0;
    return true;
  }

  /** Buy one seed of a kind, if the coins cover it. */
  function buySeed(kind) {
    const def = CROPS[kind];
    if (!def) return false;
    if (state.coins < def.cost) {
      say(`Not enough coins for ${def.zh} seeds (${def.cost} coins).`);
      return false;
    }
    state.coins -= def.cost;
    state.seeds[kind] += 1;
    state.selectedCrop = kind;
    return true;
  }

  function loseHeart(why) {
    state.hearts -= 1;
    say(why);
    if (state.hearts <= 0) {
      state.over = true;
      return EVENT_OVER;
    }
    return 0;
  }

  /** What one day-end does: crops grow if watered, dry beds count against them,
   *  pests eat a stage, and new weeds and pests move in. */
  function endDay() {
    let events = EVENT_DAY;
    for (const plot of plots) {
      const crop = plot.crop;
      if (crop && !crop.withered) {
        if (plot.moisture > 0) {
          crop.progress = Math.min(1, crop.progress + 1 / CROPS[crop.type].days);
          crop.dryDays = 0;
        } else {
          crop.dryDays += 1;
          if (crop.dryDays >= DRY_LIMIT) {
            crop.withered = true;
            events |= EVENT_WITHER;
            events |= loseHeart(`A ${CROPS[crop.type].zh} withered from thirst!`);
          }
        }
        plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRAIN);
        if (crop.pest && !crop.withered) {
          crop.progress = Math.max(0, crop.progress - 1 / CROPS[crop.type].days);
          crop.pest = false;
          events |= EVENT_PEST;
        }
      }
    }
    if (state.over) return events;
    // New weeds on empty beds, pests on growing crops.
    for (const plot of plots) {
      if (!plot.crop && !plot.weed && random() < WEED_CHANCE) plot.weed = true;
    }
    for (const plot of plots) {
      const crop = plot.crop;
      if (crop && !crop.withered && crop.progress > 0 && crop.progress < 1 && random() < PEST_CHANCE) {
        crop.pest = true;
      }
    }
    state.day += 1;
    if (state.day > SEASON_DAYS) {
      state.over = true;
      return events | EVENT_OVER;
    }
    state.dayTime = 0;
    state.weather = rollWeather(random);
    if (state.weather === 'rain') {
      for (const plot of plots) plot.moisture = 100;
      say('Rain! Every bed is watered for free.');
    }
    return events;
  }

  /**
   * One fixed step. The day clock runs; at its end the garden grows a day.
   * With `harmless` set (the title screen's backdrop) the clock still runs
   * but nothing withers and no heart is lost.
   */
  function step(dt, harmless) {
    if (state.over) return 0;
    let events = 0;
    state.dayTime += dt;
    if (state.messageTime > 0) state.messageTime = Math.max(0, state.messageTime - dt);
    if (state.dayTime >= DAY_SECONDS) {
      if (harmless) {
        state.dayTime = 0;
        return EVENT_DAY;
      }
      events |= endDay();
    }
    return events;
  }

  reset();
  return {
    state, reset, step,
    plant, water, harvest, pullWeed, shooPest, clearWithered, buySeed,
  };
}
