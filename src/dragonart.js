// Рисунки для секретного здания «Гора дракона»: гора, грозный дракон и значки магазина.
// Всё рисуется кодом по пикселям (внешних картинок нет). Здесь только рисование, логика в dragon.js.

// ---------- Маленький «пиксельный холст» ----------
// grid.set(x, y, цвет) ставит один пиксель, toCanvas() превращает всё в обычный холст.
function makeGrid(w, h) {
  const px = new Array(w * h).fill(null);
  return {
    w,
    h,
    px,
    set(x, y, col) {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = col;
    },
    get(x, y) {
      return x >= 0 && y >= 0 && x < w && y < h ? px[y * w + x] : null;
    },
    rect(x, y, rw, rh, col) {
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, col);
    },
    toCanvas() {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const col = px[y * w + x];
          if (col) {
            g.fillStyle = col;
            g.fillRect(x, y, 1, 1);
          }
        }
      }
      return c;
    },
  };
}

function inPoly(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Закрашивает многоугольник. Сверху светлая полоска, снизу тёмная, по краю тёмный контур: получается «пиксель-арт».
function part(grid, pts, c) {
  const { w, h } = grid;
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  pts.forEach(([x, y]) => {
    x0 = Math.min(x0, Math.floor(x)); x1 = Math.max(x1, Math.ceil(x));
    y0 = Math.min(y0, Math.floor(y)); y1 = Math.max(y1, Math.ceil(y));
  });
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w - 1, x1); y1 = Math.min(h - 1, y1);
  const mask = new Uint8Array(w * h);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inPoly(pts, x + 0.5, y + 0.5)) mask[y * w + x] = 1;
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!at(x, y)) continue;
      let col = c.base;
      if (!at(x, y - 2) || (!at(x - 1, y - 1) && !at(x - 2, y))) col = c.hi || c.base;
      else if (!at(x, y + 2) || !at(x + 2, y + 1)) col = c.lo || c.base;
      if (!c.noEdge && (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1))) col = c.edge;
      grid.set(x, y, col);
    }
  }
}

function line(grid, x0, y0, x1, y1, col, thick = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  for (;;) {
    for (let j = 0; j < thick; j++) for (let i = 0; i < thick; i++) grid.set(x0 + i, y0 + j, col);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ======================= ДРАКОН =======================
// Цвета по уровню здания: 1 красный, 2 багровый с золотыми рогами, 3 тёмный с золотом и огнём
const PALS = {
  1: {
    body: { base: '#d1362b', hi: '#f2674f', lo: '#9c1f26', edge: '#34090f' },
    belly: { base: '#f3c969', hi: '#ffe39a', lo: '#d29a3a', edge: '#34090f' },
    wing: { base: '#8a1f3d', hi: '#b8335c', lo: '#5a1229', edge: '#34090f' },
    horn: '#efe3c4', hornLo: '#b9a77f', spike: '#f3c969', eye: '#ffe14a', claw: '#f4efe0', bone: '#3a0c16',
  },
  2: {
    body: { base: '#b3202f', hi: '#e04a54', lo: '#7d1220', edge: '#2a060d' },
    belly: { base: '#ffd23f', hi: '#fff0a0', lo: '#d9a21f', edge: '#2a060d' },
    wing: { base: '#6e1a4a', hi: '#a03470', lo: '#44102e', edge: '#2a060d' },
    horn: '#ffd23f', hornLo: '#d9a21f', spike: '#ffd23f', eye: '#ffffff', claw: '#fff0a0', bone: '#2a060d',
  },
  3: {
    body: { base: '#8f1428', hi: '#c93a4c', lo: '#5c0a1a', edge: '#1d0409' },
    belly: { base: '#ffd23f', hi: '#fff6b8', lo: '#e0a41c', edge: '#1d0409' },
    wing: { base: '#4c1170', hi: '#7a2fa6', lo: '#2f0a47', edge: '#1d0409' },
    horn: '#fff3a0', hornLo: '#ffd23f', spike: '#ff9a1f', eye: '#7ffcff', claw: '#fff6b8', bone: '#1d0409',
  },
};

// Перепонка крыла: плечо S, запястье Wr, кончики пальцев tips (с «зубчиками» между ними)
function wing(g, S, Wr, tips, pal, far) {
  const pts = [S, Wr, tips[0]];
  for (let i = 1; i < tips.length; i++) {
    const a = tips[i - 1];
    const b = tips[i];
    const mx = (a[0] + b[0]) / 2 + (S[0] - (a[0] + b[0]) / 2) * 0.22;
    const my = (a[1] + b[1]) / 2 + (S[1] - (a[1] + b[1]) / 2) * 0.22;
    pts.push([mx, my], b);
  }
  const col = far ? { base: pal.wing.lo, hi: pal.wing.base, lo: pal.wing.lo, edge: pal.wing.edge } : pal.wing;
  part(g, pts, col);
  const bone = far ? pal.wing.edge : pal.bone;
  line(g, S[0], S[1], Wr[0], Wr[1], bone, 2);
  tips.forEach((t) => line(g, Wr[0], Wr[1], t[0], t[1], bone, 1));
  g.rect(Math.round(Wr[0]) - 1, Math.round(Wr[1]) - 2, 3, 3, pal.horn); // коготь на «локте»
}

// Голова грозного дракона: рога, прищуренный глаз, оскал с зубами.
// (hx, hy) — верхний левый угол головы, jaw — на сколько опущена нижняя челюсть
function head(g, hx, hy, pal, jaw) {
  const T = (pts) => pts.map(([x, y]) => [x + hx, y + hy]);
  // рога сзади
  part(g, T([[4, 3], [-6, -1], [-12, -7], [-4, -3], [6, -1]]), { base: pal.horn, hi: '#ffffff', lo: pal.hornLo, edge: pal.body.edge });
  part(g, T([[2, 6], [-8, 5], [-15, 3], [-6, 2], [4, 3]]), { base: pal.hornLo, hi: pal.horn, lo: pal.hornLo, edge: pal.body.edge });
  // нижняя челюсть
  part(g, T([[7, 12 + jaw], [19, 12 + jaw], [25, 13 + jaw], [26, 15 + jaw], [18, 17 + jaw], [8, 17 + jaw]]), pal.body);
  // пасть
  g.rect(hx + 9, hy + 10, 17, 3 + jaw, '#2a0509');
  if (jaw > 0) g.rect(hx + 12, hy + 12 + Math.min(jaw, 2), 11, 1, '#ff5a3c'); // язык
  // верхняя часть головы и морда
  part(g, T([[0, 6], [6, 0], [17, 0], [25, 5], [27, 9], [20, 10], [10, 11], [2, 11]]), pal.body);
  // зубы
  [11, 15, 19, 23].forEach((x, i) => g.rect(hx + x, hy + 10, 2, 2 + (i % 2), '#ffffff'));
  [13, 17, 21].forEach((x) => g.rect(hx + x, hy + 11 + jaw, 2, 2, '#f4efe0'));
  // нос и ноздря
  g.rect(hx + 24, hy + 6, 2, 2, pal.body.edge);
  // глаз: жёлтый, а над ним тёмная сердитая бровь, сползающая к носу
  g.rect(hx + 11, hy + 4, 4, 3, pal.eye);
  g.rect(hx + 13, hy + 5, 2, 2, '#1a0306');
  line(g, hx + 8, hy + 2, hx + 16, hy + 5, pal.body.edge, 2);
  g.rect(hx + 17, hy + 1, 2, 2, pal.body.lo);
  g.rect(hx + 20, hy + 2, 3, 1, pal.body.hi);
}

// Шипы вдоль спины: список [x, y]
function spikes(g, list, pal, s = 1) {
  list.forEach(([x, y]) => {
    g.rect(x, y, 2 * s, 3 * s, pal.spike);
    g.rect(x, y, 1 * s, 3 * s, '#fff3c0');
    g.rect(x, y + 3 * s, 2 * s, 1, pal.body.edge);
  });
}

function claws(g, list, pal) {
  list.forEach(([x, y]) => {
    g.rect(x, y, 1, 3, pal.claw);
    g.rect(x, y + 3, 1, 1, pal.body.edge);
  });
}

// ----- Дракон сидит на вершине. wingPose: 0 крылья подняты, 1 раскрыты шире. jaw: 0 пасть чуть приоткрыта, 3 рычит.
export function drawPerched(lvl, wingPose = 0, jaw = 1) {
  const pal = PALS[lvl] || PALS[1];
  const g = makeGrid(88, 74);
  const dx = 6;
  const dy = 10;
  const T = (pts) => pts.map(([x, y]) => [x + dx, y + dy]);
  // дальнее крыло
  if (wingPose === 0) wing(g, [dx + 40, dy + 32], [dx + 40, dy + 4], T([[26, 2], [28, 16], [34, 28], [40, 32]]).map((p) => [p[0] - 6, p[1]]), pal, true);
  else wing(g, [dx + 40, dy + 32], [dx + 46, dy - 2], T([[30, -2], [31, 14], [37, 28], [42, 32]]).map((p) => [p[0] - 6, p[1]]), pal, true);
  // хвост (сзади на скале, кончик шипом)
  part(g, T([[26, 46], [18, 49], [10, 54], [6, 58], [4, 62], [9, 62], [13, 60], [19, 58], [27, 57]]), pal.body);
  part(g, T([[4, 59], [0, 56], [-1, 63], [6, 63]]), { base: pal.horn, hi: '#ffffff', lo: pal.hornLo, edge: pal.body.edge });
  // задняя лапа
  part(g, T([[22, 44], [33, 42], [37, 52], [36, 60], [22, 60], [20, 53]]), pal.body);
  part(g, T([[19, 58], [38, 58], [40, 62], [17, 62]]), pal.body);
  claws(g, [[dx + 17, dy + 62], [dx + 21, dy + 62], [dx + 25, dy + 62]], pal);
  // туловище и светлое брюхо
  part(g, T([[25, 36], [34, 30], [46, 30], [55, 35], [57, 44], [53, 54], [43, 59], [30, 59], [23, 52], [21, 43]]), pal.body);
  part(g, T([[47, 36], [54, 40], [53, 50], [46, 57], [41, 58], [45, 48]]), pal.belly);
  [[44, 42], [45, 47], [43, 52]].forEach(([x, y]) => g.rect(dx + x, dy + y, 8, 1, pal.belly.lo));
  // шея, плавно поднимается вперёд
  part(g, T([[43, 36], [48, 27], [50, 18], [50, 11], [59, 9], [60, 18], [59, 28], [58, 38], [54, 46]]), pal.body);
  part(g, T([[55, 22], [59, 20], [59, 30], [57, 38], [54, 40]]), pal.belly);
  // передняя лапа
  part(g, T([[45, 45], [54, 45], [56, 54], [58, 60], [47, 60], [45, 53]]), pal.body);
  part(g, T([[45, 58], [60, 58], [62, 62], [44, 62]]), pal.body);
  claws(g, [[dx + 46, dy + 62], [dx + 50, dy + 62], [dx + 54, dy + 62], [dx + 58, dy + 62]], pal);
  // ближнее крыло (большое, поднято над спиной)
  if (wingPose === 0) wing(g, [dx + 36, dy + 36], [dx + 24, dy + 6], T([[4, 10], [4, 26], [12, 38], [24, 44]]), pal, false);
  else wing(g, [dx + 36, dy + 36], [dx + 20, dy - 2], T([[-4, 2], [-2, 22], [8, 38], [22, 46]]), pal, false);
  // шипы на спине и шее
  spikes(g, [[dx + 33, dy + 25], [dx + 40, dy + 25], [dx + 47, dy + 28], [dx + 47, dy + 18], [dx + 50, dy + 10], [dx + 28, dy + 32], [dx + 22, dy + 40]], pal);
  head(g, dx + 48, dy + 3, pal, jaw);
  return g.toCanvas();
}

// ----- Дракон летит (смотрит вправо). phase 0 крылья вверх, 1 середина, 2 вниз
export function drawFlying(lvl, phase = 0, jaw = 1) {
  const pal = PALS[lvl] || PALS[1];
  const g = makeGrid(104, 90);
  const dx = 2;
  const dy = 20;
  const T = (pts) => pts.map(([x, y]) => [x + dx, y + dy]);
  const wings = {
    0: { Wr: [34, -14], tips: [[10, -18], [14, -4], [24, 6], [38, 8]], far: { Wr: [42, -12], tips: [[24, -16], [28, -2], [36, 6], [44, 8]] } },
    1: { Wr: [28, 8], tips: [[2, 4], [4, 18], [16, 26], [34, 24]], far: { Wr: [36, 6], tips: [[18, 0], [20, 14], [30, 22], [42, 24]] } },
    2: { Wr: [26, 38], tips: [[0, 52], [10, 64], [26, 62], [42, 44]], far: { Wr: [36, 36], tips: [[16, 52], [28, 56], [40, 50], [48, 36]] } },
  }[phase];
  const S = [dx + 46, dy + 18];
  wing(g, [S[0] + 4, S[1] - 2], [dx + wings.far.Wr[0] + 6, dy + wings.far.Wr[1]], T(wings.far.tips).map((p) => [p[0] + 6, p[1]]), pal, true);
  // хвост
  part(g, T([[34, 24], [22, 26], [12, 30], [4, 28], [0, 22], [-1, 31], [6, 36], [18, 36], [30, 33]]), pal.body);
  part(g, T([[2, 26], [-2, 20], [0, 31], [-1, 33], [6, 30]]), { base: pal.horn, hi: '#ffffff', lo: pal.hornLo, edge: pal.body.edge, noEdge: false });
  // задняя лапа поджата
  part(g, T([[36, 32], [44, 32], [46, 40], [42, 42], [36, 38]]), pal.body);
  claws(g, [[dx + 39, dy + 41], [dx + 42, dy + 42], [dx + 45, dy + 41]], pal);
  // туловище
  part(g, T([[30, 22], [38, 16], [52, 16], [62, 20], [64, 28], [58, 34], [46, 36], [34, 34], [28, 28]]), pal.body);
  part(g, T([[44, 30], [56, 29], [62, 26], [60, 33], [50, 36], [42, 35]]), pal.belly);
  // шея вперёд и вверх
  part(g, T([[56, 24], [60, 14], [66, 6], [74, 3], [78, 8], [72, 16], [66, 26], [60, 32]]), pal.body);
  // передняя лапа вытянута вперёд
  part(g, T([[52, 30], [60, 30], [68, 36], [66, 39], [56, 36]]), pal.body);
  claws(g, [[dx + 67, dy + 38], [dx + 69, dy + 37], [dx + 70, dy + 35]], pal);
  // ближнее крыло
  wing(g, S, [dx + wings.Wr[0], dy + wings.Wr[1]], T(wings.tips), pal, false);
  spikes(g, [[dx + 36, dy + 12], [dx + 43, dy + 12], [dx + 50, dy + 13], [dx + 58, dy + 14], [dx + 66, dy + 5], [dx + 18, dy + 21], [dx + 10, dy + 24]], pal);
  head(g, dx + 72, dy - 7, pal, jaw);
  return g.toCanvas();
}

// ======================= ГОРА =======================
// cw x ch — размер в «пикселях» рисунка. Гора слева обрезана краем экрана, справа спускается к траве.
// Вершина: узкая площадка между двух каменных зубцов («трон»), на ней сидит дракон.
// Возвращает холст, точку площадки perch и трещины с лавой (для мерцания).
export function drawMountain(cw, ch, seed = 7) {
  const g = makeGrid(cw, ch);
  const rnd = mulberry(seed);
  const peakX = Math.round(cw * 0.42);
  const hw = Math.max(8, Math.round(cw * 0.115)); // половина ширины площадки
  const T0 = Math.round(ch * 0.05) + 12;         // высота площадки сверху (место под зубцы)
  // дрожание: небольшие уступы на склонах
  const jit = [];
  let j = 0;
  for (let x = 0; x < cw; x++) {
    if (x % 5 === 0) j = Math.round((rnd() - 0.5) * 3);
    jit.push(j);
  }
  const top = new Array(cw);
  for (let x = 0; x < cw; x++) {
    const d = x - peakX;
    let f;
    if (Math.abs(d) <= hw) f = 1;
    else if (d < 0) {
      const u = (-d - hw) / Math.max(1, peakX - hw);            // 0 у площадки, 1 у левого края
      f = 1 - 0.74 * Math.pow(u, 0.85) - 0.05 * Math.floor(u * 6) / 6; // склон со ступенями
    } else {
      const v = (d - hw) / Math.max(1, cw - peakX - hw);         // 0 у площадки, 1 у правого края
      f = 0.97 * Math.pow(1 - v, 1.05) - 0.08 * Math.floor(v * 7) / 7;
      f += 0.17 * Math.exp(-Math.pow((v - 0.58) / 0.13, 2));     // второй пик справа
    }
    f = Math.max(0.04, Math.min(1, f));
    const area = Math.abs(d) <= hw;
    top[x] = Math.round(T0 + (ch - T0) * (1 - f) + (area ? 0 : jit[x]));
  }
  // зубцы-«рога» по краям площадки: левый выше, правый ниже
  const spire = (cx, wBase, hgt) => {
    for (let k = -wBase; k <= wBase; k++) {
      const x = cx + k;
      if (x < 0 || x >= cw) continue;
      const t = Math.round(T0 - hgt * (1 - Math.abs(k) / (wBase + 0.5)) + (rnd() < 0.3 ? 1 : 0));
      top[x] = Math.min(top[x], t);
    }
  };
  spire(peakX - hw - 1, 5, 14);
  spire(peakX - hw - 8, 4, 8);
  spire(peakX + hw + 1, 4, 10);
  spire(peakX + hw + 7, 3, 5);
  // трещины с лавой: от площадки вниз
  const cracks = [];
  for (let k = 0; k < 4; k++) {
    let x = Math.round(peakX + (k - 1.5) * hw * 0.9 + (rnd() - 0.5) * 3);
    let y = top[Math.max(0, Math.min(cw - 1, x))] + 4;
    const len = Math.round(ch * (0.2 + rnd() * 0.28));
    for (let i = 0; i < len; i++) {
      cracks.push([x, y]);
      y += 1;
      if (rnd() < 0.55) x += rnd() < 0.7 ? (x >= peakX ? 1 : -1) : (x >= peakX ? -1 : 1); // трещина идёт вдоль склона
    }
  }
  const crackSet = new Set(cracks.map(([x, y]) => `${x},${y}`));
  const near = (x, y) => {
    for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) if (crackSet.has(`${x + a},${y + b}`)) return true;
    return false;
  };
  // палитра породы: от тёмной к светлой, холодный сине-фиолетовый камень
  const pal = ['#241d38', '#322a4c', '#463c63', '#5f5481', '#7d72a3', '#a398c6', '#c9c1e3'];
  for (let x = 0; x < cw; x++) {
    for (let y = top[x]; y < ch; y++) {
      const depth = y - top[x];
      const slope = top[Math.max(0, x - 2)] - top[Math.min(cw - 1, x + 2)]; // >0: поднимается вправо (левый склон, на свету)
      let ti = 3;
      if (slope > 3) ti = 4;
      else if (slope > 0) ti = 3;
      else if (slope < -3) ti = 1;
      else ti = 2;
      // каменные грани: наклонные полосы чередуют светлые и тёмные плоскости
      const band = Math.floor((x * 0.9 + y * 0.55 + Math.sin(y / 9) * 3) / 10);
      const face = [0, 1, -1][((band % 3) + 3) % 3];
      ti += face;
      // кромка сверху светлая
      if (depth < 1) ti = 6;
      else if (depth < 3) ti = Math.max(ti, 5);
      // слои породы
      if (depth > 10 && Math.floor((y + Math.sin(x / 6) * 2) / 7) % 3 === 0) ti -= 1;
      const sp = rnd();
      if (sp < 0.05) ti -= 1;
      else if (sp > 0.96) ti += 1;
      if (y > ch - 6) ti -= 1;
      ti = Math.max(0, Math.min(6, ti));
      let col = pal[ti];
      if (near(x, y) && !crackSet.has(`${x},${y}`)) col = ti > 3 ? '#9a5a58' : '#63303a'; // тёплый отсвет лавы
      g.set(x, y, col);
    }
  }
  // тёмный контур по верху
  for (let x = 0; x < cw; x++) {
    g.set(x, top[x] - 1, '#150f26');
    if (x > 0 && top[x] - top[x - 1] > 1) for (let y = top[x - 1]; y < top[x]; y++) g.set(x - 1, y, '#150f26');
    if (x > 0 && top[x - 1] - top[x] > 1) for (let y = top[x]; y < top[x - 1]; y++) g.set(x, y, '#150f26');
  }
  // лава в трещинах
  cracks.forEach(([x, y], i) => {
    if (y >= ch - 3) return;
    g.set(x, y, i % 4 === 0 ? '#ffe27a' : '#ff8a1f');
    g.set(x + 1, y, '#b8380f');
  });
  // валуны на площадке и по краям, чтобы вершина смотрелась естественно
  const py = top[peakX];
  [[-hw + 2, 5], [hw - 6, 4], [hw - 2, 3]].forEach(([dx, s]) => {
    const bx = peakX + dx;
    g.rect(bx, py - s + 1, s + 3, s, '#6a5f8c');
    g.rect(bx + 1, py - s, s + 1, 1, '#a398c6');
    g.rect(bx, py - 1, s + 3, 1, '#2b2342');
  });
  // сосны на нижних склонах
  const pine = (x, y) => {
    g.rect(x, y - 3, 1, 3, '#4a2f18');
    g.rect(x - 1, y - 5, 3, 2, '#1f6b3d');
    g.rect(x - 2, y - 7, 5, 2, '#2a8a4a');
    g.rect(x - 1, y - 9, 3, 2, '#2a8a4a');
    g.rect(x, y - 11, 1, 2, '#46b36a');
    g.rect(x - 2, y - 7, 1, 1, '#46b36a');
  };
  for (let i = 0; i < Math.round(cw / 12); i++) {
    const x = Math.round(cw * (0.12 + rnd() * 0.84));
    const y = Math.min(ch - 3, Math.max(top[x] + 8, Math.round(ch * (0.72 + rnd() * 0.2))));
    if (y > top[x] + 6) pine(x, y);
  }
  // дымка у подножия: полупрозрачная голубоватая плёнка «сеткой»
  for (let y = ch - 16; y < ch - 3; y++) {
    for (let x = 0; x < cw; x++) {
      if (g.get(x, y) && (x + y) % 2 === 0 && rnd() < (y - (ch - 16)) / 18) g.set(x, y, '#7f93b8');
    }
  }
  // трава у подножия, кусты, камни
  for (let x = 0; x < cw; x++) {
    const gh = 3 + Math.round(rnd() * 2) + (x > cw * 0.78 ? Math.round((x - cw * 0.78) * 0.22) : 0);
    for (let y = ch - gh; y < ch; y++) {
      if (g.get(x, y) !== null || y >= top[x]) g.set(x, y, y === ch - gh ? '#8fd68a' : y < ch - 1 ? '#4cae4f' : '#3a8f45');
    }
  }
  for (let i = 0; i < Math.round(cw / 14); i++) {
    const x = Math.round(rnd() * (cw - 8)) + 2;
    const y = ch - 4;
    if (rnd() < 0.6) { g.rect(x, y - 4, 7, 4, '#3f9a45'); g.rect(x + 1, y - 5, 5, 2, '#58c05c'); g.set(x + 2, y - 3, '#e74c3c'); }
    else { g.rect(x, y - 3, 6, 3, '#8a8f98'); g.rect(x + 1, y - 4, 4, 1, '#c9ced6'); }
  }
  // череп и кости на склоне
  const sx = Math.round(cw * 0.8);
  const sy = Math.max(top[Math.min(cw - 1, sx)] + 4, ch - 26);
  g.rect(sx, sy, 6, 5, '#efe3c4'); g.rect(sx + 1, sy + 5, 4, 2, '#efe3c4');
  g.rect(sx + 1, sy + 1, 1, 2, '#1b1530'); g.rect(sx + 4, sy + 1, 1, 2, '#1b1530'); g.set(sx + 3, sy + 3, '#1b1530');
  g.rect(sx - 4, sy + 6, 5, 1, '#efe3c4'); g.rect(sx + 7, sy + 7, 4, 1, '#efe3c4');
  const perch = { x: peakX, y: top[peakX] };
  return { canvas: g.toCanvas(), perch, top, cracks: cracks.filter(([, y]) => y < ch - 3) };
}

// ======================= ЗНАЧКИ МАГАЗИНА =======================
const GLYPH_Q = [
  '.#####.',
  '##...##',
  '##...##',
  '....##.',
  '...##..',
  '...##..',
  '.......',
  '...##..',
  '...##..',
];

// Значок «тайна»: тёмная гора и золотой знак вопроса
export function iconMystery() {
  const g = makeGrid(48, 48);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) g.set(x, y, y < 16 ? '#2a1f52' : y < 32 ? '#352867' : '#40307a');
  const rnd = mulberry(5);
  for (let i = 0; i < 14; i++) g.set(Math.floor(rnd() * 48), Math.floor(rnd() * 24), '#c9bcff');
  for (let x = 0; x < 48; x++) {
    const hgt = 22 - Math.abs(x - 26) * 0.55 + Math.sin(x / 3) * 1.2;
    for (let y = Math.round(48 - hgt - 6); y < 48; y++) g.set(x, y, x < 26 ? '#1d1538' : '#150f2a');
  }
  GLYPH_Q.forEach((row, j) => {
    for (let i = 0; i < 7; i++) if (row[i] === '#') {
      g.rect(14 + i * 3 + 2, 6 + j * 3 + 2, 3, 3, '#3a2a00');
      g.rect(14 + i * 3, 6 + j * 3, 3, 3, j < 3 ? '#fff3a0' : '#ffd23f');
    }
  });
  return g.toCanvas();
}

// Значок открытой горы: гора и дракон на вершине
export function iconRevealed(lvl) {
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#9ad7ff';
  c.fillRect(0, 0, S, S);
  c.fillStyle = '#c9ecff';
  c.fillRect(0, 36, S, 28);
  const m = drawMountain(56, 28, 7);
  const k = S / 56;
  const my = S - Math.round(28 * k);
  c.drawImage(m.canvas, 0, my, S, Math.round(28 * k));
  const p = drawPerched(lvl, 0, 1);
  const dk = 0.46;
  const w = Math.round(p.width * dk);
  const h = Math.round(p.height * dk);
  c.drawImage(p, Math.round(m.perch.x * k - w * 0.5), my + Math.round(m.perch.y * k) - Math.round(h * 0.93), w, h);
  return cv;
}