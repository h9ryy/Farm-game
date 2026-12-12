// Дополнения к игре: подключаются одной строкой в game.js (installExtras(PixelFarm)).
// 1) Новый вид роста для ананаса, драконьего плода, плода феникса и звёздного плода.
// 2) Вид зданий 2 и 3 уровня: свечение и искры (без флажков и надписей).
// 3) Перенос грядки или здания за 10% от цены (вкладка «Перенос» в магазине).
import { sound } from './audio.js';
import { addGrowArt } from './growart.js';
import { BUILDINGS, PLOT_COSTS, GOLDEN_COSTS, GOLDEN_UPGRADE_BASE, MYTHIC_COSTS, PLOT_UPGRADE_BASE } from './data.js';
import { t } from './i18n.js';

const BASE = 96; // размер грядки при рисовании (как в game.js)
const MOVE_SHARE = 0.1; // сколько стоит перенос от цены (0.1 = 10%)
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const MAX_SPAN = 8;

const avg = (list) => (Array.isArray(list) && list.length ? list.reduce((a, v) => a + v, 0) / list.length : Number(list) || 0);

// ======================= 1. ВИД РОСТА =======================
// Каждая функция рисует растение в трёх стадиях (st = 0, 1, 2). R(x, y, w, h, цвет) рисует прямоугольник,
// начало координат внизу по центру, вверх идут отрицательные y.
export const GROW_ART = {
  // Ананас растёт на земле: розетка острых листьев, а в середине плод с короной
  pineapple(R, st, sw) {
    const L = '#4cae4f';
    const D = '#2d7a38';
    if (st === 0) {
      R(-7, -4, 6, 3, D); R(2, -4, 6, 3, D); R(-4, -7, 3, 5, L); R(1, -8, 3, 6, L); R(-1, -9, 2, 9, L);
    } else if (st === 1) {
      R(-17, -3, 11, 3, L); R(6, -3, 11, 3, L); R(-13, -8, 8, 3, D); R(5, -8, 8, 3, D);
      R(-2, -17, 4, 17, L); R(-7, -15, 3, 13, D); R(4, -15, 3, 13, D);
      R(-3, -13, 6, 7, '#9ccc65'); R(-2, -12, 2, 2, '#d4e99a');
    } else {
      R(-17, -3, 11, 3, L); R(6, -3, 11, 3, L); R(-13, -8, 8, 3, D); R(5, -8, 8, 3, D);
      R(-7, -24, 14, 21, '#7a4400'); // контур плода
      R(-6, -23, 12, 19, '#f5b821');
      R(-5, -25, 10, 1, '#7a4400');
      R(-6, -23, 3, 19, '#ffd25a');
      R(3, -23, 3, 19, '#d18a00');
      [[-4, -20], [0, -20], [-2, -16], [2, -16], [-4, -12], [0, -12], [-2, -8], [2, -8]].forEach(([x, y]) => R(x, y, 2, 2, '#c4640f'));
      R(-1, -34 + sw, 2, 10, L); R(-4, -31, 2, 7, D); R(2, -31, 2, 7, D); R(-7, -28, 2, 5, L); R(5, -28, 2, 5, L);
      R(-1, -36 + sw, 2, 3, '#8be37a');
    }
  },

  // Драконий плод растёт на кактусе: зелёный столб с «руками» и розовыми плодами
  dragon(R, st) {
    const L = '#3fa34d';
    const D = '#2d7a38';
    const H = '#7bdc7d';
    if (st === 0) {
      R(-3, -9, 6, 9, L); R(-3, -9, 2, 9, H); R(2, -9, 1, 9, D); R(-5, -6, 2, 1, '#ffffff'); R(3, -4, 2, 1, '#ffffff');
    } else {
      R(-4, -27, 8, 27, L); R(-4, -27, 2, 27, H); R(2, -27, 2, 27, D);
      R(-13, -19, 9, 4, L); R(-13, -27, 4, 12, L); R(-13, -27, 1, 12, H);
      R(4, -13, 9, 4, L); R(9, -21, 4, 12, L); R(12, -21, 1, 12, D);
      [[-6, -22], [5, -18], [-6, -10], [3, -6], [-2, -3]].forEach(([x, y]) => R(x, y, 2, 1, '#ffffff'));
      if (st === 2) {
        [[-17, -35], [8, -29], [-3, -37]].forEach(([x, y]) => {
          R(x - 1, y - 1, 10, 11, '#6b0a3a');
          R(x, y, 8, 9, '#e0267a');
          R(x, y, 3, 9, '#ff5fa2');
          R(x + 5, y, 3, 9, '#b5155e');
          R(x + 1, y + 2, 2, 2, '#2fae4a'); R(x + 5, y + 5, 2, 2, '#2fae4a'); R(x + 3, y - 3, 2, 3, '#2fae4a');
        });
      }
    }
  },

  // Плод феникса растёт в языках пламени
  phoenix(R, st, sw, now) {
    const f = Math.sin(now / 120) > 0 ? 1 : 0;
    if (st === 0) {
      R(-1, -6, 2, 6, '#8b2a12'); R(-3, -10, 6, 5, '#ff7a1a'); R(-1, -13 - f, 2, 4, '#ffd23f');
    } else {
      R(-2, -10, 4, 10, '#8b2a12');
      R(-10, -15, 20, 8, '#e83a1c'); R(-7, -21, 14, 8, '#ff7a1a'); R(-4, -27 - f, 8, 8, '#ffd23f');
      R(-13 + sw, -19, 4, 7, '#ff7a1a'); R(9 - sw, -17, 4, 7, '#ff7a1a');
      R(-1, -31 - f, 2, 4, '#fff3a0');
      if (st === 2) {
        R(-7, -28, 14, 14, '#5c0a0e'); R(-6, -27, 12, 12, '#ff7a1a'); R(-4, -25, 8, 8, '#ffd23f'); R(-2, -23, 4, 4, '#ffffff');
        if (f) { R(-14, -32, 2, 2, '#ffd23f'); R(12, -30, 2, 2, '#ffd23f'); R(0, -38, 2, 2, '#ffffff'); }
        else { R(-12, -36, 2, 2, '#ffd23f'); R(11, -34, 2, 2, '#ffffff'); }
      }
    }
  },

  // Звёздный плод растёт кристальным цветком
  star(R, st, sw, now) {
    const tw = Math.sin(now / 220) > 0;
    if (st === 0) {
      R(-1, -7, 2, 7, '#7a5af0'); R(-5, -9, 4, 2, '#4cc9c0'); R(1, -10, 4, 2, '#4cc9c0');
    } else {
      R(-2, -19, 4, 19, '#4b2fb0');
      R(-13, -12, 11, 3, '#6f45d9'); R(2, -16, 11, 3, '#6f45d9'); R(-13, -12, 11, 1, '#9fe6ff');
      if (st === 1) {
        R(-1, -28, 2, 11, '#b79bff'); R(-5, -23, 10, 2, '#b79bff'); R(-1, -24, 2, 2, '#ffffff');
      } else {
        R(-6, -32, 12, 12, '#17135a'); R(-5, -31, 10, 10, '#6f45d9');
        R(-2, -40, 4, 9, '#b79bff'); R(-2, -22, 4, 6, '#b79bff'); R(-12, -28, 8, 4, '#b79bff'); R(4, -28, 8, 4, '#b79bff');
        R(-3, -29, 6, 6, '#fff3a0'); R(-1, -27, 2, 2, '#ffffff');
        if (tw) { R(10, -38, 2, 6, '#ffffff'); R(8, -36, 6, 2, '#ffffff'); }
      }
    }
  },
};

addGrowArt(GROW_ART);

// ======================= 3. ПЕРЕНОС: ПРОВЕРКИ =======================
// Можно ли оставить ферму в таком виде: грядки связаны, каждое здание касается ровно одной грядки,
// ферма влезает в рамку, под калиткой нет здания
function layoutOk(game, plots, buildings, skipGate = false) {
  if (plots.length === 0) return false;
  const key = (x, y) => `${x},${y}`;
  const set = new Set(plots.map((p) => key(p.x, p.y)));
  const seen = new Set([key(plots[0].x, plots[0].y)]);
  const stack = [plots[0]];
  while (stack.length) {
    const c = stack.pop();
    DIRS.forEach(([dx, dy]) => {
      const k = key(c.x + dx, c.y + dy);
      if (set.has(k) && !seen.has(k)) {
        seen.add(k);
        stack.push({ x: c.x + dx, y: c.y + dy });
      }
    });
  }
  if (seen.size !== plots.length) return false;
  // Здание без грядки рядом не мешает переносу: после переноса оно само встанет на новое место (relocateBuildings)
  const cells = [...plots, ...buildings];
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  // Рамка не больше лимита; старая ферма больше лимита (7 рядов при лимите 6) остаётся, но не растёт
  const cur = [...game.plots, ...game.buildings];
  const curW = cur.length ? Math.max(...cur.map((c) => c.x)) - Math.min(...cur.map((c) => c.x)) + 1 : 0;
  const curH = cur.length ? Math.max(...cur.map((c) => c.y)) - Math.min(...cur.map((c) => c.y)) + 1 : 0;
  if (Math.max(...xs) - Math.min(...xs) + 1 > Math.max(game.spanW || MAX_SPAN, curW)) return false;
  if (Math.max(...ys) - Math.min(...ys) + 1 > Math.max(game.spanH || MAX_SPAN, curH)) return false;
  const maxRow = Math.max(...plots.map((c) => c.y));
  const meanX = plots.reduce((a, c) => a + c.x, 0) / plots.length;
  const gate = plots.filter((c) => c.y === maxRow).reduce((a, c) => (Math.abs(c.x - meanX) < Math.abs(a.x - meanX) ? c : a));
  if (!skipGate && buildings.some((b) => b.x === gate.x && b.y > maxRow)) return false;
  return true;
}

// Куда можно переставить грядку
export function plotMoveSlots(game, plot) {
  const others = game.plots.filter((p) => p !== plot);
  const occupied = new Set([...game.plots, ...game.buildings].map((c) => `${c.x},${c.y}`));
  const seen = new Set();
  const out = [];
  others.forEach((p) => {
    DIRS.forEach(([dx, dy]) => {
      const x = p.x + dx;
      const y = p.y + dy;
      const k = `${x},${y}`;
      if (occupied.has(k) || seen.has(k)) return;
      seen.add(k);
      // Рядом со зданием можно: оно переедет само, если ему есть куда (planBuildingMoves)
      const next = [...others, { x, y }];
      if (layoutOk(game, next, game.buildings, true) && game.planBuildingMoves(next, game.buildings) !== null) out.push({ x, y });
    });
  });
  return out;
}

// Куда можно переставить здание: на свободное место или поменяться местами с другим зданием (swap: true).
// Обмен нужен, когда вся ферма застроена и свободных клеток нет.
export function buildingMoveSlots(game, b) {
  const keep = game.buildings;
  game.buildings = keep.filter((q) => q !== b);
  let slots = [];
  try {
    slots = game.buildingSlots();
  } finally {
    game.buildings = keep;
  }
  const free = slots.filter((s) => !(s.x === b.x && s.y === b.y));
  const swaps = game.buildings.filter((q) => q !== b).map((q) => ({ x: q.x, y: q.y, swap: true }));
  return [...free, ...swaps];
}

// ======================= УСТАНОВКА В ИГРУ =======================
export function installExtras(PF) {
  const P = PF.prototype;

  // ---------- 1. Новый вид роста ----------
  const baseGrowth = P.drawGrowth;
  P.drawGrowth = function (crop, progress, cx, cy, now) {
    const art = GROW_ART[crop.id];
    if (!art) return baseGrowth.call(this, crop, progress, cx, cy, now);
    const ctx = this.ctx;
    const st = progress < 0.34 ? 0 : progress < 0.67 ? 1 : 2;
    const bx = Math.round(cx);
    const by = Math.round(cy) + 17;
    const sw = Math.round(Math.sin(now / 450 + bx * 0.1));
    const R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(1.3, 1.3);
    R(-9, -1, 18, 3, 'rgba(0,0,0,0.25)');
    art(R, st, sw, now);
    ctx.restore();
  };

  // ---------- 2. Вид зданий по уровню: только искры (флажок убран) ----------
  P.drawLevelFront = function (lvl, now) {
    if (lvl < 2) return;
    const ctx = this.ctx;
    const gold = lvl >= 3;
    const n = gold ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const tw = 0.5 + 0.5 * Math.sin(now / 240 + i * 2.1);
      const a = now / 1400 + (i * Math.PI * 2) / n;
      const x = Math.round(48 + Math.cos(a) * 40);
      const y = Math.round(50 + Math.sin(a) * 34);
      ctx.globalAlpha = 0.35 + 0.65 * tw;
      ctx.fillStyle = gold ? '#fff3a0' : '#ffffff';
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    }
    ctx.globalAlpha = 1;
  };

  // ---------- 3. Перенос грядок и зданий ----------
  // Цена грядки по типу (в игре цена зависит от порядка покупки, поэтому берём среднюю)
  P.plotPrice = function (plot) {
    let price = avg(PLOT_COSTS);
    if (plot.conv) price += PLOT_UPGRADE_BASE + avg(GOLDEN_UPGRADE_BASE);
    else if (plot.premium) price = avg(GOLDEN_COSTS);
    else if (plot.upgraded) price += PLOT_UPGRADE_BASE;
    if (plot.mythic) price += avg(MYTHIC_COSTS);
    return price;
  };
  P.plotMoveCost = function (plot) {
    return Math.max(1, Math.round(this.plotPrice(plot) * MOVE_SHARE));
  };
  P.buildingMoveCost = function (id) {
    return Math.max(1, Math.round(BUILDINGS[id].cost * MOVE_SHARE));
  };

  P.startMove = function (what) {
    sound.ensureContext();
    const W = this.cw;
    const H = this.ch;
    if (what === 'plot') {
      const movable = new Set(this.plots.filter((p) => plotMoveSlots(this, p).length > 0));
      if (movable.size === 0) {
        sound.playClick();
        this.addFloatingText(W / 2, H / 2, t('НЕКУДА ПЕРЕСТАВЛЯТЬ'), '#ffde59', 12);
        return;
      }
      sound.playClick();
      this.closeShop();
      this.moving = { kind: 'plot', stage: 'pick', movable };
      this.placing = false;
      this.upgrading = 'move';
    } else if (what.startsWith('b:')) {
      const id = what.slice(2);
      const b = this.getBuilding(id);
      if (!b) return;
      const cost = this.buildingMoveCost(id);
      const slots = buildingMoveSlots(this, b);
      if (this.coins < cost || slots.length === 0) {
        sound.playClick();
        return;
      }
      sound.playClick();
      this.closeShop();
      this.moving = { kind: 'building', stage: 'place', building: b, cost, slots };
      this.placing = 'move';
      this.upgrading = false;
    } else {
      return;
    }
    this.updateUI();
    this.resize();
  };

  // Выбрана грядка для переноса
  P.pickMovePlot = function (plot) {
    const m = this.moving;
    if (!m || m.stage !== 'pick') return;
    const { px, py } = this.plotPos(plot);
    const cx = px + this.tile / 2;
    const cy = py + this.tile / 2;
    if (!m.movable.has(plot)) {
      sound.playClick();
      this.addFloatingText(cx, cy, t('НЕКУДА'), '#ffde59', 10);
      return;
    }
    const cost = this.plotMoveCost(plot);
    if (this.coins < cost) {
      sound.playClick();
      this.addFloatingText(cx, cy, t('НЕТ МОНЕТ!'), '#ff4d4d');
      return;
    }
    sound.playClick();
    m.plot = plot;
    m.cost = cost;
    m.slots = plotMoveSlots(this, plot);
    m.stage = 'place';
    this.upgrading = false;
    this.placing = 'move';
    this.updateUI();
    this.resize();
  };

  // Выбрано новое место
  P.finishMove = function (x, y) {
    const m = this.moving;
    if (!m || m.stage !== 'place' || !m.slots.some((s) => s.x === x && s.y === y)) return;
    if (this.coins < m.cost) {
      this.addFloatingText(this.cw / 2, this.ch / 2, t('НЕТ МОНЕТ!'), '#ff4d4d', 14);
      this.moving = null;
      this.placing = false;
      this.updateUI();
      this.resize();
      return;
    }
    this.coins -= m.cost;
    const obj = m.kind === 'plot' ? m.plot : m.building;
    // Здание ставят на клетку другого здания: они меняются местами (обе клетки уже подходят зданиям)
    const other = m.kind === 'building' ? this.buildings.find((q) => q !== m.building && q.x === x && q.y === y) : null;
    if (other) {
      other.x = obj.x;
      other.y = obj.y;
    }
    obj.x = x;
    obj.y = y;
    // Перенесли грядку, рядом с которой стояло здание: здание само переезжает к ближайшей подходящей грядке
    let moved = [];
    if (m.kind === 'plot') {
      moved = this.moveBuildingsForPlan();
      this.relocateBuildings();
    }
    this.moving = null;
    this.placing = false;
    this.upgrading = false;
    this._shopKey = '';
    this.resize();
    const { px, py } = this.plotPos(obj);
    this.addFloatingText(px + this.tile / 2, py + this.tile / 2, t('ПЕРЕСТАВЛЕНО!'), '#7bed9f');
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    if (other) {
      const o = this.plotPos(other);
      this.addFloatingText(o.px + this.tile / 2, o.py + this.tile / 2, t('ПЕРЕСТАВЛЕНО!'), '#7bed9f');
    }
    this.showMovedBuildings(moved);
    this.buzz(30);
    sound.playUnlock();
    this.updateUI();
    this.resize();
    this.saveGame();
  };

  // Во время переноса: подсвеченные клетки, выбор грядки и отмена
  const baseSlots = P.currentSlots;
  P.currentSlots = function () {
    if (this.moving) return this.moving.stage === 'place' ? this.moving.slots : [];
    return baseSlots.call(this);
  };

  const basePlace = P.placePlot;
  P.placePlot = function (x, y) {
    if (this.moving) return this.finishMove(x, y);
    return basePlace.call(this, x, y);
  };

  // Выбор грядки идёт через режим «улучшения» (клик по грядке вызывает canUpgrade и upgradePlot)
  const baseCanUpgrade = P.canUpgrade;
  P.canUpgrade = function (plot) {
    if (this.moving && this.moving.stage === 'pick') return true;
    return baseCanUpgrade.call(this, plot);
  };
  const baseUpgradePlot = P.upgradePlot;
  P.upgradePlot = function (plot) {
    if (this.moving) return this.pickMovePlot(plot);
    return baseUpgradePlot.call(this, plot);
  };

  const baseCancel = P.cancelPlacing;
  P.cancelPlacing = function () {
    this.moving = null;
    return baseCancel.call(this);
  };

  const baseUpdateUI = P.updateUI;
  P.updateUI = function () {
    baseUpdateUI.call(this);
    const m = this.moving;
    if (!m) return;
    const el = document.getElementById('placeText');
    if (!el) return;
    if (m.stage === 'pick') {
      el.textContent = t('Выбери грядку, которую переставить (10% от цены)');
    } else if (m.kind === 'plot') {
      el.textContent = t('Выбери новое место для грядки (💰{0})', this.fmtNum(m.cost));
    } else {
      const d = BUILDINGS[m.building.id];
      el.textContent = t('Выбери новое место: {0} {1} (💰{2})', d.icon, d.name, this.fmtNum(m.cost));
    }
  };

  const baseDrawPlot = P.drawPlot;
  P.drawPlot = function (plot, hovered) {
    const m = this.moving;
    if (!m) return baseDrawPlot.call(this, plot, hovered);
    // обычную подсветку улучшения на время переноса выключаем
    const up = this.upgrading;
    this.upgrading = false;
    baseDrawPlot.call(this, plot, hovered);
    this.upgrading = up;
    const ctx = this.ctx;
    const now = Date.now();
    if (m.stage === 'pick') {
      if (m.movable.has(plot)) {
        ctx.strokeStyle = `rgba(123, 237, 159, ${0.55 + 0.45 * Math.sin(now / 250)})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, BASE - 4, BASE - 4);
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, BASE, BASE);
      }
    } else if (m.kind === 'plot' && m.plot === plot) {
      ctx.strokeStyle = `rgba(255, 243, 176, ${0.55 + 0.45 * Math.sin(now / 200)})`;
      ctx.lineWidth = 5;
      ctx.strokeRect(2, 2, BASE - 4, BASE - 4);
    }
  };

  // ---------- Магазин: вкладка «Перенос» ----------
  const baseBuy = P.buyUpgrade;
  P.buyUpgrade = function (id) {
    if (typeof id === 'string' && id.startsWith('mv:')) return this.startMove(id.slice(3));
    return baseBuy.call(this, id);
  };

  const baseRenderShop = P.renderShop;
  P.renderShop = function () {
    const modal = document.getElementById('shopModal');
    if (modal.classList.contains('hidden')) return;
    // открыли магазин, пока шёл перенос: переносим отмену
    if (this.moving) {
      this.moving = null;
      this.placing = false;
      this.upgrading = false;
      const banner = document.getElementById('placeBanner');
      if (banner) banner.style.display = 'none';
    }
    const tab = this._shopTab || 'plots';
    if (tab !== 'move') {
      baseRenderShop.call(this);
      const tabs = document.querySelector('#upgradeList .shop-tabs');
      if (tabs && !tabs.querySelector('[data-tab="move"]')) {
        const btn = document.createElement('button');
        btn.className = 'shop-tab';
        btn.dataset.tab = 'move';
        btn.textContent = t('Перенос');
        tabs.appendChild(btn);
      }
      return;
    }

    const key = 'move' + JSON.stringify([this.coins, this.plots.map((p) => `${p.x},${p.y}`).join(';'), this.buildings.map((b) => `${b.id},${b.x},${b.y},${b.lvl || 1}`).join(';')]);
    if (key === this._shopKey) return;
    this._shopKey = key;

    const card = (icon, name, desc, info, id, can, off, label, extra = '') => `
          <div class="up-card ${extra}">
            <div class="up-icon">${icon}</div>
            <div class="up-body">
              <div class="up-name">${name}</div>
              <div class="up-desc">${desc}</div>
              <div class="up-lvl">${info}</div>
            </div>
            <button class="pixel-btn up-buy ${can ? 'can' : ''}" data-up="${id}" ${off ? 'disabled' : ''}>${label}</button>
          </div>`;

    const movableCount = this.plots.filter((p) => plotMoveSlots(this, p).length > 0).length;
    let html = `<div class="shop-title">${t('ГРЯДКИ')}</div>` +
      card(this.shopIcon('plot'), t('Переставить грядку'), t('Выбери грядку и новое место. Перенос стоит 10% от цены грядки'),
        t('Можно переставить: {0} из {1}', movableCount, this.plots.length),
        'mv:plot', movableCount > 0, movableCount === 0, movableCount > 0 ? t('ВЫБРАТЬ') : t('НЕКУДА'));

    html += `<div class="shop-title">${t('ЗДАНИЯ')}</div>`;
    if (this.buildings.length === 0) {
      html += `<div class="up-desc">${t('Зданий пока нет')}</div>`;
    }
    this.buildings.forEach((b) => {
      const def = BUILDINGS[b.id];
      const lvl = b.lvl || 1;
      const iconKey = lvl > 1 ? `b:${b.id}:${lvl}` : 'b:' + b.id;
      if (!this.shopIcons[iconKey]) this.shopIcons[iconKey] = this.buildingIcon(b.id, lvl);
      const cost = this.buildingMoveCost(b.id);
      const hasSlots = buildingMoveSlots(this, b).length > 0;
      const can = hasSlots && this.coins >= cost;
      html += card(this.shopIcon(iconKey), def.name, t('Переставить или поменять местами с другим зданием за 10% от цены'),
        t('Уровень {0}', lvl), 'mv:b:' + b.id, can, !hasSlots, hasSlots ? '💰' + this.fmtNum(cost) : t('НЕТ МЕСТА'), lvl > 1 ? 'built tier' + lvl : 'built');
    });

    const tabs = [['plots', this.shopIcon('plot', 'tab-ico') + ' ' + t('Грядки')], ['buildings', this.shopIcon('b:coop', 'tab-ico') + ' ' + t('Здания')], ['upgrades', this.shopIcon('speed', 'tab-ico') + ' ' + t('Улучшения')], ['decor', this.shopIcon('d:flowers', 'tab-ico') + ' ' + t('Декор')], ['move', t('Перенос')]];
    const tabsHtml = '<div class="shop-tabs">' + tabs.map(([id, label]) =>
      `<button class="shop-tab ${tab === id ? 'active' : ''}" data-tab="${id}">${label}</button>`).join('') + '</div>';
    document.getElementById('upgradeList').innerHTML = tabsHtml + html;
  };
}