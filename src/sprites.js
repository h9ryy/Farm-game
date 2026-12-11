// Пиксельные спрайты мифических плодов 24x24. Рисуются кодом, отдельные картинки не нужны.
const S = 24;

function px(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
}

// Закрашивает все пиксели, для которых test(x, y) истинно (координаты центра пикселя)
function fillShape(ctx, test, color) {
  ctx.fillStyle = color;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (test(x + 0.5, y + 0.5)) ctx.fillRect(x, y, 1, 1);
    }
  }
}

const disc = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

function sparkle(ctx, x, y, color) {
  px(ctx, x, y, color);
  px(ctx, x - 1, y, color);
  px(ctx, x + 1, y, color);
  px(ctx, x, y - 1, color);
  px(ctx, x, y + 1, color);
}

// Золотое яблоко
function drawApple(ctx) {
  // форма яблока: две округлые доли и низ, сверху ямка
  const lobes = (r) => (x, y) => disc(9.8, 13.2, r)(x, y) || disc(14.2, 13.2, r)(x, y) || disc(12, 15.2, r - 0.4)(x, y);
  const body = lobes(6.6);
  fillShape(ctx, disc(12, 13.5, 11.5), 'rgba(255, 224, 102, 0.28)'); // сияние
  fillShape(ctx, lobes(7.7), '#7a4a00'); // контур
  fillShape(ctx, body, '#f2b600'); // тело
  fillShape(ctx, (x, y) => body(x, y) && (x - 13.5) ** 2 + (y - 15.5) ** 2 > 7 ** 2, '#d18a00'); // тень
  fillShape(ctx, disc(8.8, 10.8, 2.9), '#ffe066'); // свет
  fillShape(ctx, disc(8.1, 10.1, 1.4), '#fffbe0'); // блик
  fillShape(ctx, disc(12, 6.9, 1.9), '#7a4a00'); // ямка сверху
  // черенок и лист
  [[12, 3], [12, 4], [12, 5]].forEach(([x, y]) => px(ctx, x, y, '#6b3d12'));
  [[13, 3], [14, 2], [15, 2], [16, 3], [15, 4], [14, 4]].forEach(([x, y]) => px(ctx, x, y, '#3fa34d'));
  px(ctx, 14, 3, '#2d7a38');
  sparkle(ctx, 3, 5, '#ffffff');
  sparkle(ctx, 20, 9, '#fff3a0');
  px(ctx, 19, 20, '#ffffff');
}

// Персик бессмертия
function drawPeach(ctx) {
  const cx = 12;
  const cy = 14;
  const body = disc(cx, cy, 7.4);
  fillShape(ctx, disc(cx, cy, 11.3), 'rgba(255, 213, 74, 0.25)'); // золотое сияние
  fillShape(ctx, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    return d >= 10.2 && d <= 11.2;
  }, 'rgba(255, 213, 74, 0.75)'); // золотое кольцо
  fillShape(ctx, disc(cx, cy, 8.4), '#a8484f'); // контур
  fillShape(ctx, body, '#ffb48a'); // тело
  fillShape(ctx, (x, y) => body(x, y) && (x - 15) ** 2 + (y - 16) ** 2 < 7.2 ** 2, '#ff7f8e'); // румянец
  fillShape(ctx, (x, y) => body(x, y) && (x - 16.5) ** 2 + (y - 17.5) ** 2 < 3.6 ** 2, '#f2606f');
  fillShape(ctx, disc(8.6, 11, 2.8), '#ffd8b8'); // свет
  fillShape(ctx, disc(8, 10.4, 1.3), '#fff0e0'); // блик
  for (let y = 8; y <= 20; y++) {
    const x = 12 + (y > 14 ? 1 : 0);
    if (body(x + 0.5, y + 0.5)) px(ctx, x, y, '#e5646f'); // складка
  }
  [[12, 5], [12, 6]].forEach(([x, y]) => px(ctx, x, y, '#6b3d12'));
  [[11, 5], [10, 4], [9, 4], [8, 5], [9, 6], [10, 6]].forEach(([x, y]) => px(ctx, x, y, '#3fa34d'));
  [[13, 4], [14, 3], [15, 3], [16, 4], [15, 5], [14, 5]].forEach(([x, y]) => px(ctx, x, y, '#4cc25c'));
  sparkle(ctx, 4, 6, '#ffffff');
  sparkle(ctx, 20, 11, '#fff3a0');
  px(ctx, 18, 21, '#ffffff');
}

// Драконий плод (питахайя в разрезе)
function drawDragon(ctx) {
  const cx = 12;
  const cy = 12;
  const skin = ell(cx, cy, 8.2, 9.2);
  const flesh = ell(cx, cy, 5.2, 6.4);
  // зелёные «языки пламени» по краю
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const bx = cx + dx * 8.6;
    const by = cy + dy * 9.6;
    for (let k = 0; k < 3; k++) {
      px(ctx, Math.round(bx + dx * (k + 0.5)), Math.round(by + dy * (k + 0.5)), k < 2 ? '#2fae4a' : '#8be37a');
    }
  }
  fillShape(ctx, ell(cx, cy, 9.2, 10.2), '#6b0a3a'); // контур
  fillShape(ctx, skin, '#e0267a'); // кожура
  fillShape(ctx, (x, y) => skin(x, y) && (x - cx) * 0.6 + (y - cy) * 0.8 > 4.6, '#b5155e'); // тень
  fillShape(ctx, flesh, '#fff7fb'); // мякоть
  [[10, 9], [13, 9], [11, 12], [14, 12], [9, 14], [12, 15], [15, 15], [11, 17], [13, 6]].forEach(([x, y]) => {
    if (flesh(x + 0.5, y + 0.5)) px(ctx, x, y, '#1b1b1b'); // семечки
  });
  [[5, 8], [5, 9], [6, 7]].forEach(([x, y]) => px(ctx, x, y, '#ff7fb5')); // блик на кожуре
  sparkle(ctx, 20, 3, '#ffffff');
}

// Золотая груша: два шара (низ и шейка), золотисто-зелёная, с листиком
function drawPear(ctx) {
  const parts = (r) => (x, y) => disc(12, 15.6, 6.4 + r)(x, y) || disc(12, 11.4, 4.9 + r)(x, y) || disc(12, 8.2, 3.3 + r)(x, y);
  const body = parts(0);
  fillShape(ctx, disc(12, 13.5, 11.5), 'rgba(255, 224, 102, 0.28)'); // сияние
  fillShape(ctx, parts(1.1), '#5e5a0c'); // контур
  fillShape(ctx, body, '#d9d23a'); // тело
  fillShape(ctx, (x, y) => body(x, y) && (x - 12) * 0.6 + (y - 14) * 0.8 > 4.4, '#a8a81c'); // тень справа снизу
  fillShape(ctx, disc(9.2, 14.6, 2.7), '#f4ee7a'); // свет
  fillShape(ctx, disc(8.6, 13.8, 1.3), '#fffde0'); // блик
  fillShape(ctx, disc(10.6, 7.6, 1.1), '#f4ee7a');
  // крапинки на кожуре
  [[14, 15], [12, 19], [15, 18], [11, 12], [13, 10]].forEach(([x, y]) => {
    if (body(x + 0.5, y + 0.5)) px(ctx, x, y, '#8c8a12');
  });
  // черенок и листик
  [[12, 4], [12, 3], [13, 2]].forEach(([x, y]) => px(ctx, x, y, '#6b3d12'));
  [[13, 3], [14, 2], [15, 2], [16, 3], [15, 4], [14, 4]].forEach(([x, y]) => px(ctx, x, y, '#3fa34d'));
  px(ctx, 14, 3, '#2d7a38');
  sparkle(ctx, 3, 5, '#ffffff');
  sparkle(ctx, 20, 10, '#fff3a0');
  px(ctx, 19, 21, '#ffffff');
}

// Золотой ананас: овальное тело с ромбиками и зелёная корона
function drawPineapple(ctx) {
  const body = ell(12, 15.2, 5.8, 7.4);
  fillShape(ctx, disc(12, 14, 11.5), 'rgba(255, 224, 102, 0.28)'); // сияние
  fillShape(ctx, ell(12, 15.2, 6.9, 8.5), '#7a4400'); // контур
  fillShape(ctx, body, '#f5b821'); // тело
  fillShape(ctx, (x, y) => body(x, y) && (x - 14) ** 2 + (y - 17) ** 2 > 6.4 ** 2, '#d18a00'); // тень
  // ромбики: тёмная сетка и светлые точки в клетках
  for (let y = 8; y < 24; y++) {
    for (let x = 6; x < 18; x++) {
      if (!body(x + 0.5, y + 0.5)) continue;
      if ((x + y) % 4 === 0) px(ctx, x, y, '#c4640f');
      else if ((x - y + 40) % 4 === 0) px(ctx, x, y, '#e0900f');
    }
  }
  fillShape(ctx, disc(9.6, 13.4, 2.1), '#ffe58a'); // свет
  px(ctx, 9, 12, '#fffbe0');
  // корона: зелёные листья веером
  const L = '#3fa34d';
  const D = '#2d7a38';
  const K = '#1e5a28';
  [[12, 1], [12, 2], [12, 3], [12, 4], [12, 5], [12, 6],
    [11, 3], [11, 4], [11, 5], [13, 3], [13, 4], [13, 5],
    [10, 5], [10, 6], [14, 5], [14, 6]].forEach(([x, y]) => px(ctx, x, y, L));
  [[9, 3], [9, 4], [9, 5], [8, 3], [15, 3], [15, 4], [15, 5], [16, 3],
    [10, 4], [14, 4], [11, 2], [13, 2]].forEach(([x, y]) => px(ctx, x, y, D));
  [[12, 7], [11, 6], [13, 6], [9, 6], [15, 6], [10, 7], [14, 7]].forEach(([x, y]) => px(ctx, x, y, K));
  px(ctx, 12, 2, '#8be37a');
  px(ctx, 11, 4, '#8be37a');
  sparkle(ctx, 3, 8, '#ffffff');
  sparkle(ctx, 20, 12, '#fff3a0');
  px(ctx, 19, 21, '#ffffff');
}

// Плод феникса: рисуется по сетке 24x24 (каждая буква это цвет, точка это пусто)
const PHOENIX_PALETTE = {
  h: 'rgba(255, 140, 40, 0.28)', K: '#5c0a0e', R: '#be161c', r: '#e83a1c', O: '#ff7a1a', o: '#ffaa3c',
  Y: '#ffd23f', y: '#fff3a0', W: '#ffffff', G: '#f2b600', g: '#a86a00',
};
const PHOENIX_ROWS = [
  '........................',
  '...........OW...y.......',
  '........Y.hOyh..........',
  '.......hOhhOyOhOh....W..',
  '..Y..hhOhhhOyOhhOhh.....',
  '....hhrYhhhYyYhhYrhh....',
  '...hhhOYhhhYyYhhYOhhh...',
  '..hhhhOYrhOGGGhrYOhYhh..',
  '..hhWhrYOKgGGGgOYrhhhh..',
  '.hhyhyhKKOOOOOOKKhyhyhh.',
  '.hhYYYKKOOYYYYOOKKYYYhh.',
  'yYYhOKKoWoYyyYYOOKKOhYYy',
  'hhOOOKOoWoyyyyYYOOKOOOYh',
  'hyOOKKrrooyyyyYYrrKKOOhh',
  'yYOOKrrrYYyyyyYYrrrKOOYy',
  'hhhhKrrrYYyyyyYYrrrKhhhh',
  '.hhhKrrrrYYyyYYrrrrKhhh.',
  '.hhhKKRRRYYYYYYRRRKKhhh.',
  '.hhhhKRRRRYYYYRRRRKhhhh.',
  '..hhhKKRRRRRRRRRRKKhhh..',
  '..hhhhKRRRRRRRRRRKhhhh..',
  '...hhYhKKRRRRRRKKhhWh...',
  '....hhhhKKKKKKKKhhhh....',
  '.....hhhhhhhhhhhhhh.....',
];

// Отрисовка плода феникса
function drawPhoenix(ctx) {
  PHOENIX_ROWS.forEach((row, y) => {
    for (let x = 0; x < S; x++) {
      const c = PHOENIX_PALETTE[row[x]];
      if (c) px(ctx, x, y, c);
    }
  });
}

// Звёздный плод: тёмно-фиолетовый шар с галактикой и звёздами
const STAR_PALETTE = {
  h: 'rgba(150, 120, 255, 0.28)', K: '#0a0a30', V: '#6f45d9', v: '#4b2fb0', U: '#2a1f85', I: '#17135a',
  L: '#b79bff', W: '#ffffff', c: '#9fe6ff', G: '#f2b600', g: '#a86a00', T: '#4cc9c0',
};
const STAR_ROWS = [
  '........................',
  '........................',
  '........hhhhhhhh..W.....',
  '...W..hhhhhGGghhhh......',
  '..WWWhhhhTThGhTThhh.....',
  '...WhhhhThhTGTchThhhc...',
  '...hhhhhKTTKGKTThhhccc..',
  '..hhhhhKVVVVVVVVKhhhch..',
  '..hhhhKVVVVVVVVcVKhhhh..',
  '.hhhhKVcccVVVVVVVVKhhhh.',
  '.hhhKvLcWcvvvvvvLvvKhhh.',
  '.hhhKvLcccLLLLLLWLvKhhh.',
  'hhhhKvLvvvLvvvvLLvvKhhWh',
  'hhWhKLvvvLvvWvvvLvvKhhhh',
  'hhhhKLUUULLWWWUUULWKhhhh',
  '.hhhKULUUcLUWLUUULUKhhh.',
  '.hhhKULUUUULLUUULUUKhhh.',
  '.hhhKUULUUUUUUUULWUKhWh.',
  '..hhcKIWLIIIIIILIIKhWWW.',
  '..hcccKILLLLcLLIIKhhhW..',
  '...hchhKIIIIIIIIKhhhh...',
  '....hhhhKKKKKKKKhhhh....',
  '.....hhhhhhhhhhhhhh.....',
  '......hhhhhhhhhhhh......',
];

function drawStar(ctx) {
  STAR_ROWS.forEach((row, y) => {
    for (let x = 0; x < S; x++) {
      const c = STAR_PALETTE[row[x]];
      if (c) px(ctx, x, y, c);
    }
  });
}


// Галактический плод: тёмно-синий шар со спиральной галактикой
function drawGalactic(ctx) {
  const cx = 12;
  const cy = 12;
  const body = disc(cx, cy, 8.6);
  fillShape(ctx, disc(cx, cy, 11.5), 'rgba(120, 200, 255, 0.25)'); // сияние
  fillShape(ctx, disc(cx, cy, 9.6), '#0a0a3a'); // контур
  fillShape(ctx, body, '#1c2a9a'); // тело
  fillShape(ctx, (x, y) => body(x, y) && (x - 14.5) ** 2 + (y - 15) ** 2 > 7.5 ** 2, '#101a6a'); // тень справа снизу
  fillShape(ctx, disc(cx - 0.5, cy - 0.5, 5.8), '#3f6fe0'); // светлая середина
  // два спиральных рукава
  for (let k = 0; k < 2; k++) {
    for (let r = 2; r <= 8; r += 0.5) {
      const a = 0.4 + k * Math.PI + r * 0.5;
      const x = Math.round(cx + Math.cos(a) * r);
      const y = Math.round(cy + Math.sin(a) * r * 0.75);
      if (!body(x + 0.5, y + 0.5)) continue;
      const col = r < 3.5 ? '#fff3a0' : r < 6 ? '#9fe6ff' : '#c9b8ff';
      px(ctx, x, y, col);
      if (r > 3 && r < 7) px(ctx, x, y + 1, col);
    }
  }
  // ядро
  fillShape(ctx, disc(cx, cy, 1.9), '#fff3a0');
  fillShape(ctx, disc(cx, cy, 0.9), '#ffffff');
  // звёзды внутри шара
  [[7, 8], [17, 8], [16, 17], [8, 16], [12, 5], [12, 19]].forEach(([x, y]) => px(ctx, x, y, '#ffffff'));
  px(ctx, 6, 12, '#7efff5');
  px(ctx, 18, 12, '#7efff5');
  // блик на шаре
  [[7, 6], [8, 5], [9, 4]].forEach(([x, y]) => px(ctx, x, y, '#c9e4ff'));
  // искры снаружи
  sparkle(ctx, 3, 4, '#ffffff');
  sparkle(ctx, 21, 19, '#9fe6ff');
  px(ctx, 20, 4, '#ffffff');
}

const DRAW = { apple: drawApple, peach: drawPeach, dragon: drawDragon, pear: drawPear, pineapple: drawPineapple, phoenix: drawPhoenix, star: drawStar, galactic: drawGalactic };

// Ключи культур (id из data.js), для которых есть красивый спрайт
export const FRUIT_SPRITE_IDS = Object.keys(DRAW);

// Возвращает canvas 24x24 со спрайтом или null, если рисовать нечем
export function makeFruitSprite(id) {
  const draw = DRAW[id];
  if (!draw || typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  draw(ctx);
  return c;
}