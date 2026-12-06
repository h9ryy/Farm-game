// Секретное здание «Гора дракона» (после Космического колеса, 20 миллиардов).
// Подключается одной строкой в game.js: installDragon(PixelFarm).
// Гора растёт сбоку фона, на вершине сидит грозный дракон. Раз в ~45 секунд он взлетает над полем:
// тапни по нему и получи монеты и опыт. Уровни 1-3 усиливают награду, как у других зданий.
import { sound } from './audio.js';
import { CROPS, SECRET_BUILDING, BUILDING_SETTINGS, BUILDING_LEVEL_MAX, BUILDING_LEVEL_COSTS } from './data.js';
import { drawPerched, drawFlying, drawMountain, iconMystery, iconRevealed } from './dragonart.js';

const EMOJI_FONT = "'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
const FLY_SECONDS = 12;     // сколько дракон летает над полем (всё это время его можно поймать)
const HOME_SECONDS = 2.2;   // после поимки улетает обратно на гору
const SHOW = { rumble: 0, riseFrom: 0.5, riseTo: 3.7, swoop: 4.2, land: 6.0, end: 10.8 }; // секунды раскрытия

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

// ---------- Размеры и место горы на экране ----------
// pd — размер «пикселя» рисунка в экранных пикселях (на телефоне 1, на большом экране 2-3)
function geom(w, h, horizon, top, gy, tile) {
  const pd = tile >= 130 ? 3 : tile >= 70 ? 2 : 1;
  const land = w >= h;
  const mwPx = land ? clamp(w * 0.19, 110, 380) : clamp(w * 0.3, 110, 160);
  const cw = Math.round(mwPx / pd);
  const baseY = land ? Math.round(horizon + (h - horizon) * 0.6) : Math.round(Math.min(horizon + (h - horizon) * 0.25, gy + 8));
  let ch = Math.round(cw * 0.85);
  ch = Math.max(26, Math.min(ch, Math.floor((baseY - top - 66 * pd) / pd)));
  return { pd, land, cw, ch, x: -Math.round(0.08 * cw * pd), baseY, top, mw: cw * pd, mh: ch * pd };
}

const frameCache = {};
function frame(kind, lvl, a, b) {
  const key = `${kind}${lvl}:${a}:${b}`;
  if (!frameCache[key]) frameCache[key] = kind === 'p' ? drawPerched(lvl, a, b) : drawFlying(lvl, a, b);
  return frameCache[key];
}

// Язык пламени изо рта (квадратиками, мерцает)
function flame(ctx, x, y, dir, size, now, power = 1) {
  const cols = ['#fff3a0', '#ffd23f', '#ff9a1f', '#e8431c', '#8a1f1f'];
  for (let i = 0; i < 9; i++) {
    const t = (now / 90 + i * 0.7) % 9;
    const dist = (i + 0.5) * size * 1.5 * power;
    const wob = Math.sin(now / 70 + i * 1.7) * size * (0.5 + i * 0.12);
    const s = Math.round(size * (1.2 + i * 0.28));
    ctx.fillStyle = cols[Math.min(cols.length - 1, Math.floor(i / 2))];
    ctx.globalAlpha = Math.max(0.25, 1 - i * 0.09) * (t > 8 ? 0.7 : 1);
    ctx.fillRect(Math.round(x + dir * dist - s / 2), Math.round(y + wob - s / 2), s, s);
  }
  ctx.globalAlpha = 1;
}

export function installDragon(PF) {
  const P = PF.prototype;

  // ---------- Сила дракона по уровню ----------
  const baseBpow = P.bpow;
  P.bpow = function (id) {
    if (id === 'dragon') return 1 + BUILDING_SETTINGS.levelPower * ((this.dragon ? this.dragon.lvl : 1) - 1);
    return baseBpow.call(this, id);
  };

  // ---------- Сохранение ----------
  P.dragonSave = function () {
    return this.dragon ? { lvl: this.dragon.lvl } : null;
  };
  P.restoreDragon = function (saved) {
    if (saved && saved.dragon && Number.isInteger(saved.dragon.lvl)) {
      this.dragon = { lvl: clamp(saved.dragon.lvl, 1, BUILDING_LEVEL_MAX), t: BUILDING_SETTINGS.dragonInterval - 12, fly: null, show: null };
    }
  };

  // ---------- Место на экране: слева резервируем полосу под гору ----------
  const baseResize = P.resize;
  P.resize = function (snap) {
    const wrap = this.canvas.parentElement;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    this._dragonLeft = this.dragon && w >= h ? Math.round(clamp(w * 0.19, 110, 380) * 0.8) : 0;
    return baseResize.call(this, snap);
  };

  // Вызывается из resize(): запоминает геометрию горы и сообщает фону, где деревья рисовать нельзя
  P.dragonBlock = function (w, h, horizon, top, gy, tile) {
    if (!this.dragon) {
      this._dg = null;
      return [];
    }
    const g = geom(w, h, horizon, top, gy, tile);
    this._dg = g;
    return [{ x: g.x, y: g.baseY - g.mh - 70 * g.pd, w: g.mw, h: g.mh + 70 * g.pd }];
  };

  const mountainOf = (g) => {
    const key = `${g.cw}x${g.ch}`;
    if (!P._dm || P._dm.key !== key) P._dm = { key, m: drawMountain(g.cw, g.ch, 7) };
    return P._dm.m;
  };

  // Где стоят ноги дракона на вершине (экранные координаты)
  const perchPoint = (g, rise) => {
    const m = mountainOf(g);
    return { x: g.x + m.perch.x * g.pd, y: g.baseY - g.mh + m.perch.y * g.pd + (1 - rise) * (g.mh + 10) };
  };

  // ---------- Покупка и улучшение ----------
  P.secretUnlocked = function () {
    return this.hasBuilding(SECRET_BUILDING.requires);
  };

  P.buyDragon = function () {
    if (this.dragon || !this.secretUnlocked() || this.coins < SECRET_BUILDING.cost) {
      sound.playClick();
      return;
    }
    this.coins -= SECRET_BUILDING.cost;
    this.dragon = { lvl: 1, t: 0, fly: null, show: { t: 0, rumbled: false, landed: false } };
    this._shopKey = '';
    this.closeShop();
    this.buzz(60);
    this.updateUI();
    this.resize(true);
    this.saveGame();
  };

  P.upgradeDragon = function () {
    const d = this.dragon;
    if (!d || d.lvl >= BUILDING_LEVEL_MAX) return;
    const cost = Math.round(SECRET_BUILDING.cost * BUILDING_LEVEL_COSTS[d.lvl - 1]);
    if (this.coins < cost) {
      sound.playClick();
      return;
    }
    this.coins -= cost;
    d.lvl += 1;
    d.up = 1.6;
    this._shopKey = '';
    sound.playRoar();
    sound.playUnlock();
    this.buzz(40);
    const g = this._dg;
    if (g) {
      const pp = perchPoint(g, 1);
      this.addFloatingText(pp.x, pp.y - 60 * g.pd, `ДРАКОН: УР.${d.lvl}!`, '#ffd23f', 11);
      for (let i = 0; i < 3; i++) this.spawnHarvestParticles(pp.x + (i - 1) * 24, pp.y - 40 * g.pd);
    }
    this.updateUI();
    this.saveGame();
  };

  const baseBuy = P.buyUpgrade;
  P.buyUpgrade = function (id) {
    if (id === 'sx:buy') return this.buyDragon();
    if (id === 'sx:up') return this.upgradeDragon();
    return baseBuy.call(this, id);
  };

  // ---------- Магазин: карточка тайны (есть всегда, до покупки под знаком вопроса) ----------
  const baseRenderShop = P.renderShop;
  P.renderShop = function () {
    baseRenderShop.call(this);
    const modal = document.getElementById('shopModal');
    if (modal.classList.contains('hidden') || (this._shopTab || 'plots') !== 'buildings') return;
    const list = document.getElementById('upgradeList');
    if (!list || list.querySelector('.secret-card')) return;
    const S = SECRET_BUILDING;
    const d = this.dragon;
    this.shopIcons = this.shopIcons || {};
    let html;
    if (!d) {
      if (!this.shopIcons['sx:q']) this.shopIcons['sx:q'] = iconMystery().toDataURL();
      const open = this.secretUnlocked();
      const can = open && this.coins >= S.cost;
      html = this.secretCard(this.shopIcon('sx:q'), S.hiddenName + ' ???', S.hiddenDesc,
        open ? 'Тайна ждёт тебя' : 'Откроется после последнего здания', 'sx:buy', can, !can, '💰' + this.fmtNum(S.cost), 'secret-card' + (open ? '' : ' locked'));
    } else {
      const lvl = d.lvl;
      const k = 'sx:d' + lvl;
      if (!this.shopIcons[k]) this.shopIcons[k] = iconRevealed(lvl).toDataURL();
      const maxed = lvl >= BUILDING_LEVEL_MAX;
      const cost = maxed ? 0 : Math.round(S.cost * BUILDING_LEVEL_COSTS[lvl - 1]);
      const can = !maxed && this.coins >= cost;
      const power = String(+this.bpow('dragon').toFixed(2)).replace('.', ',');
      const stars = Array.from({ length: BUILDING_LEVEL_MAX }, (_, i) => `<span class="star${i < lvl ? ' on' : ''}">★</span>`).join('');
      html = this.secretCard(this.shopIcon(k), S.name, S.desc, `${stars} Уровень ${lvl} из ${BUILDING_LEVEL_MAX}, сила ×${power}`,
        'sx:up', can, maxed || !can, maxed ? 'МАКС' : '⬆💰' + this.fmtNum(cost), 'secret-card built tier' + lvl);
    }
    list.insertAdjacentHTML('beforeend', '<div class="shop-title">СЕКРЕТ</div>' + html);
  };

  P.secretCard = function (icon, name, desc, info, id, can, off, label, extra) {
    return `
          <div class="up-card ${extra}">
            <div class="up-icon">${icon}</div>
            <div class="up-body">
              <div class="up-name">${name}</div>
              <div class="up-desc">${desc}</div>
              <div class="up-lvl">${info}</div>
            </div>
            <button class="pixel-btn up-buy ${can ? 'can' : ''}" data-up="${id}" ${off ? 'disabled' : ''}>${label}</button>
          </div>`;
  };

  // ---------- Тап по дракону ----------
  const baseSetupInputs = P.setupInputs;
  P.setupInputs = function () {
    const cv = this.canvas;
    // наш обработчик первым: если попали в дракона, остальные тапы не срабатывают
    cv.addEventListener('pointerdown', (e) => {
      if (!this.dragon || this.placing || this.upgrading || this.moving) return;
      const r = cv.getBoundingClientRect();
      if (this.dragonTap(e.clientX - r.left, e.clientY - r.top)) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    });
    baseSetupInputs.call(this);
  };

  P.dragonTap = function (mx, my) {
    const d = this.dragon;
    const g = this._dg;
    if (!d || !g) return false;
    const f = d.fly;
    if (f && !f.caught && !d.show) {
      const rad = Math.max(54, 50 * g.pd) * Math.max(1, this.uiScale || 1);
      if (Math.hypot(mx - f.x, my - f.y) < rad) {
        this.catchDragon();
        return true;
      }
    }
    // Дракон на горе: можно «подразнить», он зарычит (награды нет; только если рядом с горой нет фермы)
    if (!f && !d.show && g.land) {
      const pp = perchPoint(g, 1);
      if (Math.abs(mx - pp.x) < 44 * g.pd && my > pp.y - 72 * g.pd && my < pp.y + 4) {
        if (!d.pokeAt || Date.now() - d.pokeAt > 2500) {
          d.pokeAt = Date.now();
          sound.playRoar();
          this.buzz(20);
        }
        return true;
      }
    }
    return false;
  };

  P.catchDragon = function () {
    const d = this.dragon;
    const f = d.fly;
    const S = BUILDING_SETTINGS;
    const p = this.bpow('dragon');
    const coins = Math.round(Math.max(3 * this.priceOf(CROPS.wheat), this.incomePerSec() * S.dragonSeconds) * p);
    const xp = Math.round(this.xpPerHarvest() * S.dragonHarvests * p);
    const before = this.level;
    this.coins += coins;
    this.stats.earned += coins;
    this.xp += xp;
    sound.playRoar();
    sound.playUnlock();
    this.buzz(40);
    this.addFloatingText(f.x, f.y, `ДРАКОН! +💰${this.fmtNum(coins)}`, '#ffd23f', 11);
    this.addFloatingText(f.x, f.y + 22, `+${this.fmtNum(xp)} ОПЫТА`, '#9fe6ff', 10);
    for (let i = 0; i < 3; i++) this.spawnHarvestParticles(f.x + (i - 1) * 20, f.y);
    this.flyItem(f.x, f.y, '💰', 'coinsVal', 6);
    f.caught = true;
    f.home = { t: 0, x0: f.x, y0: f.y };
    this.checkLevelUp(before);
    this.updateUI();
  };

  // ---------- Время: полёты и показ раскрытия ----------
  const baseUpdateBuildings = P.updateBuildings;
  P.updateBuildings = function (dt) {
    baseUpdateBuildings.call(this, dt);
    this.updateDragon(Math.min(dt, 1));
  };

  P.updateDragon = function (step) {
    const d = this.dragon;
    const g = this._dg;
    if (!d || !g) return;
    if (d.up > 0) d.up -= step;
    const sx = perchPoint(g, 1);
    const flyY = sx.y - 30 * g.pd;

    // Показ при покупке: гул, гора растёт, дракон прилетает и садится, рёв и салют
    if (d.show) {
      const s = d.show;
      s.t += step;
      if (!s.rumbled) {
        s.rumbled = true;
        sound.playRumble();
      }
      const shake = s.t < SHOW.riseTo + 0.3 ? 4 * (1 - s.t / (SHOW.riseTo + 0.6)) : 0;
      this.canvas.style.transform = shake > 0.2 ? `translate(${Math.round((Math.random() - 0.5) * 2 * shake)}px, ${Math.round((Math.random() - 0.5) * 2 * shake)}px)` : '';
      if (s.t >= SHOW.swoop && s.t < SHOW.land) {
        const u = (s.t - SHOW.swoop) / (SHOW.land - SHOW.swoop);
        const e = ease(u);
        s.x = -120 + (sx.x + 120) * e;
        s.y = g.top + 30 + (flyY - g.top - 30) * (u * u) - Math.sin(u * Math.PI) * 40 + Math.sin(s.t * 6) * 5;
      }
      if (s.t >= SHOW.land && !s.landed) {
        s.landed = true;
        sound.playRoar();
        sound.playUnlock();
        this.startFireworks(5, 0.22);
        this.buzz(80);
      }
      if (s.t >= SHOW.end) {
        d.show = null;
        d.t = BUILDING_SETTINGS.dragonInterval - 15;
        this.canvas.style.transform = '';
      }
      return;
    }

    if (!d.fly) {
      d.t += step;
      if (d.t >= BUILDING_SETTINGS.dragonInterval) {
        d.t = 0;
        d.fly = { t: 0, caught: false, home: null, x: sx.x, y: flyY, dir: 1, rnd: Math.random() * 6 };
        sound.playGrowl(); // небольшое рычание при взлёте
      }
      return;
    }

    const f = d.fly;
    if (f.caught) {
      f.home.t += step;
      const u = clamp(f.home.t / HOME_SECONDS, 0, 1);
      const e = ease(u);
      f.dir = sx.x >= f.x ? 1 : -1;
      f.x = f.home.x0 + (sx.x - f.home.x0) * e;
      f.y = f.home.y0 + (flyY - f.home.y0) * e - Math.sin(u * Math.PI) * 24;
      if (u >= 1) d.fly = null;
      return;
    }
    f.t += step;
    const u = f.t / FLY_SECONDS;
    if (u >= 1) {
      d.fly = null;
      return;
    }
    const W = this.cw;
    let far = Math.min(W - 70, W * 0.86);
    if (this.sideLayout()) {
      // телефон лёжа: справа панель семян, дракон над ней не летает
      const sb = document.getElementById('seedBar').getBoundingClientRect();
      far = Math.min(far, sb.left - this.canvas.getBoundingClientRect().left - 50 * g.pd);
    }
    const yMid = g.top + (flyY - g.top) * 0.45;
    const out = Math.sin(Math.PI * u);
    const wave = Math.sin(u * Math.PI * 4 + f.rnd) * (flyY - g.top) * 0.12;
    const px = f.x;
    f.x = sx.x + (far - sx.x) * out;
    f.y = Math.max(g.top + 46 * g.pd, flyY + (yMid - flyY) * out + wave * out); // не залетает под верхнюю панель
    f.dir = f.x >= px ? 1 : -1;
  };

  // ---------- Рисование ----------
  // Гора и сидящий дракон: фон, позади фермы
  const baseDrawBackground = P.drawBackground;
  P.drawBackground = function () {
    baseDrawBackground.call(this);
    const d = this.dragon;
    const g = this._dg;
    if (!d || !g) return;
    const ctx = this.ctx;
    const now = Date.now();
    const m = mountainOf(g);
    const s = d.show;
    const rise = s ? ease((s.t - SHOW.riseFrom) / (SHOW.riseTo - SHOW.riseFrom)) : 1;
    if (rise <= 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // гора растёт из земли: ниже линии основания ничего не рисуем
    ctx.beginPath();
    ctx.rect(0, 0, this.cw, g.baseY);
    ctx.clip();
    ctx.drawImage(m.canvas, g.x, g.baseY - g.mh + Math.round((1 - rise) * (g.mh + 10)), g.mw, g.mh);
    ctx.restore();
    // пыль и камни у основания, пока гора растёт
    if (s && rise < 1) {
      ctx.save();
      for (let i = 0; i < 14; i++) {
        const t = (now / 500 + i * 0.37) % 1;
        const x = g.x + g.mw * (0.1 + 0.8 * ((i * 0.618) % 1));
        const y = g.baseY - 4 - t * 40 * g.pd;
        const sz = Math.round((4 + (i % 3) * 3) * g.pd * (1 - t * 0.4));
        ctx.globalAlpha = (1 - t) * 0.7;
        ctx.fillStyle = i % 2 ? '#d9cdb0' : '#b8ab8a';
        ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
      }
      ctx.restore();
    }
    // лава в трещинах мерцает
    const pp = perchPoint(g, rise);
    ctx.save();
    const oy = g.baseY - g.mh + Math.round((1 - rise) * (g.mh + 10));
    m.cracks.forEach(([cx, cy], i) => {
      const a = 0.25 + 0.35 * Math.sin(now / 400 + i * 0.4);
      if (a <= 0.1 || oy + cy * g.pd > g.baseY) return;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(g.x + cx * g.pd, oy + cy * g.pd, g.pd, g.pd);
    });
    ctx.restore();
    // дракон на вершине (когда не летает и не прилетает)
    if (d.fly || (s && !s.landed)) return;
    const t = now / 1000;
    const flapping = t % 10 < 1.5;
    const roaring = t % 10 > 5 && t % 10 < 6.4;
    const wing = flapping ? Math.floor(t * 3) % 2 : 0;
    const jaw = roaring ? 3 : 1;
    const spr = frame('p', d.lvl, wing, jaw);
    const dx = Math.round(pp.x - 40 * g.pd);
    const dy = Math.round(pp.y - 71 * g.pd);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, dx, dy, spr.width * g.pd, spr.height * g.pd);
    if (roaring) flame(ctx, dx + 82 * g.pd, dy + 26 * g.pd, 1, 2 * g.pd, now);
    if (d.lvl >= 2) {
      // искры вокруг: у 3 уровня их больше и они золотые
      const n = d.lvl >= 3 ? 8 : 4;
      for (let i = 0; i < n; i++) {
        const a = now / 1300 + (i * Math.PI * 2) / n;
        const tw = 0.5 + 0.5 * Math.sin(now / 200 + i * 2);
        ctx.globalAlpha = 0.3 + 0.7 * tw;
        ctx.fillStyle = d.lvl >= 3 ? '#fff3a0' : '#ffffff';
        const sx = Math.round(dx + 44 * g.pd + Math.cos(a) * 46 * g.pd);
        const sy = Math.round(dy + 36 * g.pd + Math.sin(a) * 34 * g.pd);
        ctx.fillRect(sx - g.pd, sy, 3 * g.pd, g.pd);
        ctx.fillRect(sx, sy - g.pd, g.pd, 3 * g.pd);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  // Летящий дракон и надпись раскрытия: поверх всего
  const baseRender = P.render;
  P.render = function () {
    baseRender.call(this);
    const d = this.dragon;
    const g = this._dg;
    if (!d || !g) return;
    const ctx = this.ctx;
    const now = Date.now();
    let fx = null;
    let fy = 0;
    let dir = 1;
    if (d.show && d.show.t >= SHOW.swoop && d.show.t < SHOW.land) {
      fx = d.show.x;
      fy = d.show.y;
    } else if (d.fly) {
      fx = d.fly.x;
      fy = d.fly.y;
      dir = d.fly.dir;
    }
    if (fx !== null) {
      const ph = [0, 1, 2, 1][Math.floor(now / (d.fly && d.fly.caught ? 90 : 130)) % 4];
      const breath = d.fly && !d.fly.caught && ((now % 4200) < 900 || d.fly.t < 1.2); // пасть открыта при взлёте и временами в полёте
      const spr = frame('f', d.lvl, ph, breath ? 3 : 1);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(fx), Math.round(fy));
      // тень на траве даёт ощущение высоты
      ctx.scale(dir, 1);
      ctx.drawImage(spr, -52 * g.pd, -42 * g.pd, spr.width * g.pd, spr.height * g.pd);
      if (breath) flame(ctx, 98 * g.pd - 52 * g.pd, 25 * g.pd - 42 * g.pd, 1, 2 * g.pd, now);
      ctx.restore();
      // подсказка «лови»: мерцающая рамка вокруг дракона, пока его можно поймать
      if (d.fly && !d.fly.caught && !d.show) {
        const a = 0.35 + 0.35 * Math.sin(now / 180);
        const r = Math.max(54, 50 * g.pd);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#ffd23f';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(Math.round(fx), Math.round(fy), r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (d.show) this.drawDragonBanner(d.show.t);
  };

  P.drawDragonBanner = function (t) {
    const ctx = this.ctx;
    const W = this.cw;
    const H = this.ch;
    // лёгкое затемнение на время показа
    const dim = Math.min(1, t / 0.6, (SHOW.end - t) / 1.2);
    if (dim > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(20, 8, 40, ${0.32 * dim})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    const t0 = SHOW.land - 0.2;
    if (t < t0 || t > SHOW.end - 0.4) return;
    const k = t - t0;
    const fade = Math.min(1, k / 0.3, (SHOW.end - 0.4 - t) / 0.7);
    const grow = 0.6 + 0.4 * Math.min(1, k / 0.5);
    const fs = Math.max(14, Math.min(40, W / 20)) * grow * (1 + 0.03 * Math.sin(k * 6));
    const cx = W / 2;
    const cy = H * 0.34;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = (s, y, size, color, shadow) => {
      ctx.font = `${Math.round(size)}px 'Press Start 2P', ${EMOJI_FONT}`;
      ctx.fillStyle = shadow;
      ctx.fillText(s, Math.round(cx) + Math.max(2, size / 10), Math.round(y) + Math.max(2, size / 10));
      ctx.fillStyle = color;
      ctx.fillText(s, Math.round(cx), Math.round(y));
    };
    text('ТАЙНА РАСКРЫТА!', cy, fs, '#ffd23f', '#5a1000');
    text('ГОРА ДРАКОНА', cy + fs * 1.4, fs * 0.8, '#ff7a5a', '#2a0509');
    text('Лови дракона, когда он взлетит!', cy + fs * 2.4, Math.max(8, fs * 0.3), '#ffffff', '#000000');
    ctx.restore();
  };
}