// Everything the eye sees: sky, grass, beds, crops at four growth stages, the
// gardener with a watering can in hand, the HUD (coins, score, hearts, day and
// the season calendar), the seed and harvest toolbar, and the title, pause and
// game-over screens. It also answers hit-testing: which bed or toolbar button a
// point falls on. Drawing only — no rules live here.

import {
  BEDS, CROP_ORDER, CROPS, DAY_SECONDS, FIELD, FONT, HINTBAR, HUD, PALETTE,
  SEASON_DAYS, SEASONS, SEASON_ZH, TOOLBAR,
} from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const PACKET = { x: 24, y: 536, w: 150, h: 92, gap: 12 };
const CAN_BUTTON = { x: 684, y: 536, w: 150, h: 92 };
const BASKET = { x: 850, y: 536, w: 406, h: 92 };

export function bedRect(index) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: BEDS.x0 + col * (BEDS.width + BEDS.gapX),
    y: BEDS.y0 + row * (BEDS.height + BEDS.gapY),
    w: BEDS.width,
    h: BEDS.height,
  };
}

/** Which bed a point is over, or -1. */
export function plotAtPoint(x, y) {
  for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) {
    const r = bedRect(index);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return index;
  }
  return -1;
}

/** Which toolbar button a point hits: a seed packet, its buy corner, the
 *  watering-can tool, or nothing. */
export function toolbarAtPoint(x, y) {
  if (y >= PACKET.y && y < PACKET.y + PACKET.h) {
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const px = PACKET.x + i * (PACKET.w + PACKET.gap);
      if (x >= px && x < px + PACKET.w) {
        if (x >= px + PACKET.w - 30 && y < PACKET.y + 30) return { kind: 'buy', crop: CROP_ORDER[i] };
        return { kind: 'seed', crop: CROP_ORDER[i] };
      }
    }
    if (x >= CAN_BUTTON.x && x < CAN_BUTTON.x + CAN_BUTTON.w) return { kind: 'tool', tool: 'water' };
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A crop at growth stage 0..3, drawn at the centre of its bed. */
function drawCrop(ctx, type, stage, cx, baseY, s, time) {
  const def = CROPS[type];
  const sway = Math.sin(time * 2 + cx * 0.05) * 2;
  if (stage === 0) {
    ctx.fillStyle = def.fruit;
    for (const [dx, dy] of [[-14, -2], [0, 2], [14, -2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 8 + dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 18 * s);
    ctx.stroke();
    leaf(ctx, cx, baseY - 14 * s, 16 * s, -0.7, def.leaf);
    leaf(ctx, cx, baseY - 16 * s, 16 * s, 0.5, def.leaf);
    return;
  }
  if (type === 'carrot') {
    leaf(ctx, cx - 6, baseY - 22 * s, 26 * s, -0.9 + sway * 0.01, def.leaf);
    leaf(ctx, cx + 4, baseY - 24 * s, 28 * s, -0.2, def.leaf);
    leaf(ctx, cx + 12, baseY - 20 * s, 24 * s, 0.7, def.leaf);
    if (stage === 3) {
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 10, baseY - 6);
      ctx.lineTo(cx + 10, baseY - 6);
      ctx.lineTo(cx + 4, baseY + 8);
      ctx.lineTo(cx - 4, baseY + 8);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (type === 'tomato') {
    ctx.fillStyle = def.leaf;
    ellipse(ctx, cx - 12, baseY - 16 * s, 16, 12);
    ellipse(ctx, cx + 12, baseY - 18 * s, 16, 12);
    ellipse(ctx, cx, baseY - 26 * s, 18, 13);
    ctx.fillStyle = stage === 3 ? def.fruit : '#7fae62';
    for (const [dx, dy] of [[-12, -8], [10, -12], [0, -2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (type === 'pumpkin') {
    ctx.fillStyle = def.leaf;
    ellipse(ctx, cx - 20, baseY - 12 * s, 20, 10);
    ellipse(ctx, cx + 18, baseY - 14 * s, 20, 10);
    ellipse(ctx, cx, baseY - 22 * s, 22, 11);
    if (stage === 3) {
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 10, 26, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d96f00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 28);
      ctx.lineTo(cx, baseY + 8);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#8fae4e';
      ctx.beginPath();
      ctx.arc(cx + 8, baseY - 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // sunflower
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - 30 * s, cx + sway, baseY - 52 * s);
  ctx.stroke();
  leaf(ctx, cx, baseY - 24 * s, 20 * s, -0.8, def.leaf);
  leaf(ctx, cx, baseY - 34 * s, 20 * s, 0.6, def.leaf);
  const hx = cx + sway;
  const hy = baseY - 56 * s;
  const r = stage === 3 ? 20 : 11;
  ctx.fillStyle = '#ffd21f';
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(hx + Math.cos(a) * r, hy + Math.sin(a) * r, 7, 4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.arc(hx, hy, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeed(ctx, cx, baseY, time) {
  const sway = Math.sin(time * 3 + cx) * 2;
  ctx.strokeStyle = PALETTE.weed;
  ctx.lineWidth = 3;
  for (const [dx, len] of [[-12, 26], [0, 32], [12, 24]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, baseY);
    ctx.quadraticCurveTo(cx + dx + sway, baseY - len * 0.6, cx + dx * 1.6, baseY - len);
    ctx.stroke();
  }
}

function drawPest(ctx, cx, y, time) {
  const bob = Math.sin(time * 5 + cx) * 2;
  ctx.fillStyle = '#3a2a18';
  for (const [dx, dy] of [[-10, 0], [2, -6], [10, 2]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, y + dy + bob, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('!', cx + 22, y - 6);
}

function drawWateringCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.fillStyle = '#3fa7e0';
  roundRect(ctx, -16, -12, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2b7fb8';
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.lineTo(34, -16);
  ctx.lineTo(34, -10);
  ctx.lineTo(18, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b7fb8';
  ctx.fillRect(32, -20, 8, 8);
  ctx.strokeStyle = '#2b7fb8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 0, 9, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

/** The gardener, standing on the grass with the watering can in hand. */
function drawGardener(ctx, x, y, watering, time) {
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, x, y + 2, 30, 7);
  // boots
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 14, y - 12, 11, 12);
  ctx.fillRect(x + 3, y - 12, 11, 12);
  // overalls
  ctx.fillStyle = '#4a7ec2';
  roundRect(ctx, x - 16, y - 46, 32, 36, 8);
  ctx.fill();
  // shirt
  ctx.fillStyle = '#e2574c';
  ctx.fillRect(x - 16, y - 46, 32, 12);
  // head
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 56, 13, 0, Math.PI * 2);
  ctx.fill();
  // straw hat
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(x, y - 62, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 64, 12, Math.PI, 0);
  ctx.fill();
  // arm + watering can in hand
  const tilt = watering ? -0.5 : -0.15;
  drawWateringCan(ctx, x + 26, y - 34, 1, tilt);
  if (watering) {
    ctx.fillStyle = '#7cc7f0';
    const n = 5;
    for (let i = 0; i < n; i += 1) {
      const t = ((time * 2 + i / n) % 1);
      ctx.beginPath();
      ctx.arc(x + 52 + t * 26, y - 22 + t * 46, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCalendar(ctx, state) {
  const cellW = 17;
  const cellH = 20;
  const gap = 3;
  const x0 = 268;
  const y0 = 26;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (let s = 0; s < 4; s += 1) {
    const gx = x0 + s * (7 * (cellW + gap) + 16);
    const current = s === state.season;
    ctx.font = (current ? 'bold 12px ' : '11px ') + FONT;
    ctx.fillStyle = current ? PALETTE.text : PALETTE.muted;
    ctx.fillText(`${SEASONS[s]} ${SEASON_ZH[s]}`, gx, 18);
    for (let d = 0; d < 7; d += 1) {
      const cx = gx + d * (cellW + gap);
      const dayNum = d + 1;
      const isToday = current && dayNum === state.day;
      const isPast = current && dayNum < state.day;
      ctx.fillStyle = isToday ? '#f2b705' : isPast ? '#8fce7e' : current ? '#fff' : '#e8e0cc';
      ctx.strokeStyle = isToday ? '#8a6d00' : '#c9b98d';
      ctx.lineWidth = isToday ? 2 : 1;
      roundRect(ctx, cx, y0, cellW, cellH, 4);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 10px ' + FONT;
      ctx.fillStyle = isToday ? '#3a2a18' : '#6b5a3a';
      ctx.textAlign = 'center';
      ctx.fillText(String(dayNum), cx + cellW / 2, y0 + 14);
      ctx.textAlign = 'left';
    }
  }
  ctx.font = '11px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Season calendar · 季节日历', x0, 60);
}

function drawBed(ctx, state, index, time, hovered) {
  const r = bedRect(index);
  const plot = state.plots[index];
  // soil
  ctx.fillStyle = plot.moisture > 50 ? PALETTE.soilWet : PALETTE.soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  if (hovered) {
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
    ctx.stroke();
  }
  // furrows
  ctx.strokeStyle = PALETTE.furrow;
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 18;
  if (plot.crop) {
    const crop = plot.crop;
    if (crop.withered) {
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.quadraticCurveTo(cx - 8, baseY - 14, cx - 16, baseY - 10);
      ctx.moveTo(cx, baseY);
      ctx.quadraticCurveTo(cx + 8, baseY - 12, cx + 16, baseY - 8);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('withered · 枯萎了', cx, r.y + 20);
      ctx.textAlign = 'left';
    } else {
      const stage = crop.progress >= 1 ? 3 : crop.progress >= 0.66 ? 2 : crop.progress >= 0.33 ? 1 : 0;
      drawCrop(ctx, crop.type, stage, cx, baseY, 1, time);
      if (crop.pest) drawPest(ctx, cx, r.y + 26, time);
      if (crop.progress >= 1) {
        ctx.fillStyle = '#f2b705';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('✓ ripe! 点击收获', cx, r.y + 18);
        ctx.textAlign = 'left';
      }
    }
  }
  if (plot.weed) drawWeed(ctx, cx + 34, baseY, time);
  // moisture bar
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, r.x + 10, r.y + r.h - 10, r.w - 20, 6, 3);
  ctx.fill();
  if (plot.moisture > 0) {
    ctx.fillStyle = PALETTE.water;
    roundRect(ctx, r.x + 10, r.y + r.h - 10, (r.w - 20) * (plot.moisture / 100), 6, 3);
    ctx.fill();
  }
}

function drawToolbar(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, TOOLBAR.y, FIELD.width - 24, TOOLBAR.height, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 12, TOOLBAR.y, FIELD.width - 24, TOOLBAR.height, 14);
  ctx.stroke();

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('Seeds · 种子', PACKET.x, PACKET.y - 6);

  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const kind = CROP_ORDER[i];
    const def = CROPS[kind];
    const px = PACKET.x + i * (PACKET.w + PACKET.gap);
    const selected = state.selectedCrop === kind && state.selectedTool !== 'water';
    ctx.fillStyle = selected ? '#fff3c4' : '#fff';
    ctx.strokeStyle = selected ? '#f2b705' : '#d9c08a';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, px, PACKET.y, PACKET.w, PACKET.h, 10);
    ctx.fill();
    ctx.stroke();
    // mini crop icon
    drawCrop(ctx, kind, 3, px + 24, PACKET.y + 66, 0.45, 0);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText(`${def.zh} · ${def.name}`, px + 10, PACKET.y + 22);
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = state.seeds[kind] > 0 ? PALETTE.text : '#c0392b';
    ctx.fillText(`have ×${state.seeds[kind]}`, px + 58, PACKET.y + 54);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${def.cost} 🪙 · sells ${def.sell}`, px + 58, PACKET.y + 74);
    // buy corner
    ctx.fillStyle = state.coins >= def.cost ? '#3f9e4d' : '#b0a58c';
    roundRect(ctx, px + PACKET.w - 30, PACKET.y, 30, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('+', px + PACKET.w - 15, PACKET.y + 22);
    ctx.textAlign = 'left';
  }

  // watering can tool
  const selected = state.selectedTool === 'water';
  ctx.fillStyle = selected ? '#d8ecff' : '#fff';
  ctx.strokeStyle = selected ? '#3fa7e0' : '#d9c08a';
  ctx.lineWidth = selected ? 3 : 1.5;
  roundRect(ctx, CAN_BUTTON.x, CAN_BUTTON.y, CAN_BUTTON.w, CAN_BUTTON.h, 10);
  ctx.fill();
  ctx.stroke();
  drawWateringCan(ctx, CAN_BUTTON.x + 62, CAN_BUTTON.y + 42, 1.15, -0.2);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px ' + FONT;
  ctx.fillText('Watering can', CAN_BUTTON.x + 12, CAN_BUTTON.y + 72);
  ctx.font = '12px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('水壶 · press W', CAN_BUTTON.x + 12, CAN_BUTTON.y + 88);

  // harvest basket
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#d9c08a';
  ctx.lineWidth = 1.5;
  roundRect(ctx, BASKET.x, BASKET.y, BASKET.w, BASKET.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px ' + FONT;
  ctx.fillText('🧺 Harvest basket · 收获篮', BASKET.x + 12, BASKET.y + 24);
  ctx.font = '13px ' + FONT;
  let bx = BASKET.x + 12;
  for (const kind of CROP_ORDER) {
    const def = CROPS[kind];
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${def.zh} ×${state.harvest[kind]}`, bx, BASKET.y + 50);
    bx += 92;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Total harvested: ${state.harvested} · planted: ${state.planted} · watered: ${state.watered}`, BASKET.x + 12, BASKET.y + 74);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';

  function draw(state, screen, best, view) {
    const time = view.time;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, 300);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // sun
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1180, 60, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ellipse(ctx, 180, 46, 46, 14);
    ellipse(ctx, 560, 34, 56, 15);
    ellipse(ctx, 900, 52, 44, 12);
    // grass
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, HUD.height, FIELD.width, FIELD.height - HUD.height);
    ctx.fillStyle = PALETTE.grassDark;
    for (let x = 0; x < FIELD.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, 700);
      ctx.lineTo(x + 8, 690);
      ctx.lineTo(x + 16, 700);
      ctx.fill();
    }
    // rain
    if (state.weather === 'rain' && screen !== SCREEN_TITLE) {
      ctx.strokeStyle = 'rgba(120,170,220,0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 42; i += 1) {
        const x = (i * 97 + time * 160) % FIELD.width;
        const y = (i * 53 + time * 520) % FIELD.height;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 14);
        ctx.stroke();
      }
    }
    // beds
    for (let index = 0; index < state.plots.length; index += 1) {
      drawBed(ctx, state, index, time, view.hoverPlot === index);
    }
    // gardener beside the hovered (or last used) bed, watering can in hand
    const gPlot = view.hoverPlot >= 0 ? view.hoverPlot : view.focusPlot;
    if (gPlot >= 0 && screen !== SCREEN_OVER) {
      const r = bedRect(gPlot);
      const watering = view.wateringPlot === gPlot;
      drawGardener(ctx, r.x - 34, r.y + r.h - 6, watering, time);
    }
    // HUD panel
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, HUD.height);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, HUD.height - 3, FIELD.width, 3);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('☀ Sunny Plot', 16, 30);
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('阳光小菜园 · grow, water, harvest!', 16, 50);
    drawCalendar(ctx, state);
    // weather + day
    const weatherIcon = state.weather === 'rain' ? '🌧' : state.weather === 'cloudy' ? '☁' : '☀';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'right';
    ctx.fillText(`${weatherIcon} Day ${state.day}/${SEASON_DAYS}`, 1010, 26);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    roundRect(ctx, 872, 34, 138, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#f2b705';
    roundRect(ctx, 872, 34, 138 * (state.dayTime / DAY_SECONDS), 8, 4);
    ctx.fill();
    // coins, score, hearts
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillText(`🪙 ${state.coins}`, 1264, 26);
    ctx.fillText(`⭐ Score ${state.score}`, 1264, 48);
    ctx.textAlign = 'left';
    let hx = 1030;
    ctx.font = '18px ' + FONT;
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < state.hearts ? PALETTE.heart : '#d8cfc0';
      ctx.fillText('♥', hx, 48);
      hx += 22;
    }
    ctx.textAlign = 'left';
    drawToolbar(ctx, state);
    // hint bar + message
    ctx.fillStyle = 'rgba(58,42,24,0.75)';
    roundRect(ctx, 12, HINTBAR.y, FIELD.width - 24, HINTBAR.height, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '14px ' + FONT;
    const hint = 'Click a bed to plant · water · harvest — click weeds & aphids to clear them · 1-4 seeds · W watering can · P pause';
    ctx.fillText(state.message && state.messageTime > 0 ? state.message : hint, 28, HINTBAR.y + 31);

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(30,50,20,0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, 340, 150, 600, 400, 18);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 3;
      roundRect(ctx, 340, 150, 600, 400, 18);
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.font = 'bold 44px ' + FONT;
      ctx.fillText('☀ Sunny Plot', 640, 225);
      ctx.font = 'bold 20px ' + FONT;
      ctx.fillText('阳光小菜园 — a gardening game', 640, 262);
      ctx.font = '16px ' + FONT;
      ctx.fillStyle = '#5a4a30';
      ctx.fillText('Plant seeds in the beds, water them, and harvest', 640, 310);
      ctx.fillText('before the season ends. Mind the weeds, aphids', 640, 336);
      ctx.fillText('and thirsty crops — you have 3 hearts and 7 days.', 640, 362);
      ctx.fillText('Rain waters every bed for free. Good harvest!', 640, 388);
      ctx.font = 'bold 20px ' + FONT;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('Click or press Space to start', 640, 448);
      if (best > 0) {
        ctx.font = '16px ' + FONT;
        ctx.fillStyle = PALETTE.muted;
        ctx.fillText(`Best score: ${best}`, 640, 486);
      }
      ctx.textAlign = 'left';
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(30,50,20,0.5)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 40px ' + FONT;
      ctx.fillText('Paused · 休息一下', 640, 350);
      ctx.font = '18px ' + FONT;
      ctx.fillText('Press P or Space to keep gardening', 640, 390);
      ctx.textAlign = 'left';
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(30,50,20,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, 340, 130, 600, 440, 18);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 3;
      roundRect(ctx, 340, 130, 600, 440, 18);
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.font = 'bold 40px ' + FONT;
      ctx.fillText(state.day > SEASON_DAYS ? 'Season Over! 丰收季结束' : 'Garden Over · 菜园谢幕', 640, 205);
      ctx.font = 'bold 26px ' + FONT;
      ctx.fillText(`Final score: ${state.score}  ⭐`, 640, 265);
      ctx.font = '18px ' + FONT;
      ctx.fillStyle = '#5a4a30';
      ctx.fillText(`Coins earned: ${state.score}  ·  Days played: ${Math.min(state.day, SEASON_DAYS)} / ${SEASON_DAYS}`, 640, 310);
      let bx = 640 - 160;
      for (const kind of CROP_ORDER) {
        ctx.fillText(`${CROPS[kind].zh} ×${state.harvest[kind]}`, bx, 350);
        bx += 85;
      }
      ctx.fillText(`Planted ${state.planted} · watered ${state.watered} · harvested ${state.harvested}`, 640, 390);
      ctx.font = 'bold 18px ' + FONT;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(`Best score: ${Math.max(best, state.score)}`, 640, 440);
      ctx.font = '20px ' + FONT;
      ctx.fillText('Press Space to play again', 640, 490);
      ctx.textAlign = 'left';
    }
  }

  return { draw };
}
