// Every tuning number, colour and layout measure for Sunny Plot in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds in one garden day; a season lasts SEASON_DAYS days. */
export const DAY_SECONDS = 45;
export const SEASON_DAYS = 7;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_ZH = ['春天', '夏天', '秋天', '冬天'];
export const CURRENT_SEASON = 0; // Spring

export const START_COINS = 20;
export const START_HEARTS = 3;

/** Crops: what a seed costs, what a harvest sells for, and how many watered
 *  day-ends it needs to grow up. Stage shown is progress through those days. */
export const CROPS = {
  carrot:    { name: 'Carrot',    zh: '胡萝卜', cost: 2, sell: 6,  days: 2, leaf: '#3f9e4d', fruit: '#ff7a3c' },
  tomato:    { name: 'Tomato',    zh: '番茄',   cost: 4, sell: 12, days: 3, leaf: '#2f8f3e', fruit: '#e33e2b' },
  pumpkin:   { name: 'Pumpkin',   zh: '南瓜',   cost: 6, sell: 20, days: 4, leaf: '#2e7d32', fruit: '#ff8c1a' },
  sunflower: { name: 'Sunflower', zh: '向日葵', cost: 3, sell: 9,  days: 2, leaf: '#3d9950', fruit: '#ffd21f' },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower'];

export const START_SEEDS = { carrot: 3, tomato: 2, pumpkin: 1, sunflower: 2 };

/** Moisture 0..100. Watering fills it; each day-end drains MOISTURE_DRAIN.
 *  A crop left dry for DRY_LIMIT day-ends withers and costs a heart. */
export const MOISTURE_DRAIN = 34;
export const DRY_LIMIT = 2;

/** Day-end chances, rolled with the seeded random. */
export const WEED_CHANCE = 0.3;
export const PEST_CHANCE = 0.22;

/** Weather rolled at the start of each day. Rain waters every bed for free. */
export const WEATHER = {
  sunny:  { zh: '晴天', icon: '☀', weight: 0.6 },
  cloudy: { zh: '多云', icon: '☁', weight: 0.25 },
  rain:   { zh: '下雨', icon: '🌧', weight: 0.15 },
};

/** Garden beds: 6 columns x 3 rows of soil. */
export const BEDS = {
  cols: 6,
  rows: 3,
  width: 168,
  height: 128,
  gapX: 16,
  gapY: 16,
  x0: 96,
  y0: 84,
};

/** Top HUD bar and bottom toolbar, in logical pixels. */
export const HUD = { height: 64 };
export const TOOLBAR = { y: 520, height: 122 };
export const HINTBAR = { y: 652, height: 52 };

export const PALETTE = {
  skyTop: '#8ec9ee',
  skyBottom: '#dff3ff',
  grass: '#7cc46a',
  grassDark: '#68b455',
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilWet: '#4a2f1a',
  furrow: '#7d5a38',
  panel: '#fff8e7',
  panelEdge: '#d9c08a',
  text: '#3a2a18',
  muted: '#8a7a5f',
  coin: '#f2b705',
  heart: '#e5534b',
  water: '#3fa7e0',
  weed: '#4c8a3f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunny-plot.best';
