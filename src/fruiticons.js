// Плоды рисуем их пиксельными спрайтами везде, где раньше был смайлик (🔥 вместо плода феникса и так далее):
// всплывающие надписи «+25», летящие к счётчику значки, плашка заказа над лавкой.
// Подключается одной строкой в game.js: installFruitIcons(PixelFarm).
import { CROPS } from './data.js';

export function installFruitIcons(PF) {
  const P = PF.prototype;

  // Какие плоды имеют свой спрайт: смайлик → спрайт
  const iconMap = (game) => {
    if (game._fruitIconMap) return game._fruitIconMap;
    const list = [];
    Object.values(CROPS).forEach((c) => {
      const spr = game.sprites && game.sprites[c.id];
      if (spr && c.icon !== '🌾') list.push({ icon: c.icon, spr });
    });
    if (list.length > 0) game._fruitIconMap = list;
    return list;
  };

  // Картинка плода для HTML (окна и подсказки): спрайт или обычный смайлик
  const urls = {};
  P.iconHtml = function (id) {
    const c = CROPS[id];
    const spr = this.sprites && this.sprites[id];
    if (!c) return '';
    if (!spr || c.icon === '🌾') return c.icon;
    if (!urls[id]) urls[id] = spr.toDataURL();
    return `<img src="${urls[id]}" alt="" style="width:1.2em;height:1.2em;vertical-align:-0.2em;image-rendering:pixelated">`;
  };

  // Любой ctx.fillText с таким смайликом внутри рисует на его месте спрайт плода
  const patch = (game) => {
    const ctx = game.ctx;
    if (ctx.__fruitIcons) return;
    ctx.__fruitIcons = true;
    const orig = ctx.fillText.bind(ctx);
    ctx.fillText = function (text, x, y, maxWidth) {
      if (typeof text !== 'string') return orig(text, x, y, maxWidth);
      const list = iconMap(game);
      if (list.length === 0 || /^🌟×/.test(text)) return orig(text, x, y, maxWidth); // 🌟× это золотое яйцо, не плод
      // разбиваем строку на куски: текст и значки плодов
      const parts = [];
      let rest = text;
      while (rest.length > 0) {
        let at = -1;
        let hit = null;
        list.forEach((it) => {
          const i = rest.indexOf(it.icon);
          if (i >= 0 && (at < 0 || i < at)) { at = i; hit = it; }
        });
        if (!hit) { parts.push({ s: rest }); break; }
        if (at > 0) parts.push({ s: rest.slice(0, at) });
        parts.push({ spr: hit.spr, icon: hit.icon });
        rest = rest.slice(at + hit.icon.length);
      }
      if (!parts.some((p) => p.spr)) return orig(text, x, y, maxWidth);
      const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
      const size = m ? parseFloat(m[1]) : 16;
      let total = 0;
      parts.forEach((p) => {
        p.w = p.spr ? Math.max(ctx.measureText(p.icon).width, size * 1.1) : ctx.measureText(p.s).width;
        total += p.w;
      });
      const align = ctx.textAlign;
      let cx = align === 'center' ? x - total / 2 : align === 'right' || align === 'end' ? x - total : x;
      const shadow = ctx.fillStyle === '#000000'; // тёмная копия надписи для тени: спрайт не рисуем
      const base = ctx.textBaseline;
      ctx.textAlign = 'left';
      parts.forEach((p) => {
        if (p.spr) {
          if (!shadow) {
            const sz = Math.round(p.w);
            const top = base === 'middle' ? y - sz / 2 : base === 'top' || base === 'hanging' ? y : y - sz * 0.88;
            const smooth = ctx.imageSmoothingEnabled;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(p.spr, Math.round(cx), Math.round(top), sz, sz);
            ctx.imageSmoothingEnabled = smooth;
          }
        } else {
          orig(p.s, cx, y);
        }
        cx += p.w;
      });
      ctx.textAlign = align;
    };
  };

  const baseRender = P.render;
  P.render = function () {
    patch(this);
    return baseRender.call(this);
  };
}