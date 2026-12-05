// Новые виды роста: галактический плод и три фруктовых дерева (яблоко, персик, груша).
// Подключается из extras.js: addGrowArt(GROW_ART).
// R(x, y, w, h, цвет) рисует прямоугольник, начало координат внизу по центру, вверх идут отрицательные y.
export function addGrowArt(GROW_ART) {
  // Галактический плод растёт вращающейся галактикой над кристаллом (не на дереве)
  GROW_ART.galactic = function (R, st, sw, now) {
    const rot = (now / 800) % (Math.PI * 2);
    const tw = (i, speed = 220) => Math.sin(now / speed + i * 1.7) > 0;
    // кристалл-основание
    R(-5, -6, 10, 6, '#1b0f4a');
    R(-4, -5, 8, 4, '#4b2fb0');
    R(-4, -5, 8, 1, '#9fb4ff');
    R(-2, -3, 2, 2, '#7efff5');
    if (st === 0) {
      // росток: маленькое светящееся «семя» и мерцающая звёздочка
      R(-2, -11, 4, 4, '#17135a');
      R(-1, -10, 2, 2, '#9fe6ff');
      if (tw(0)) { R(-1, -17 - sw, 2, 4, '#ffffff'); R(-2, -16 - sw, 4, 2, '#ffffff'); }
      return;
    }
    const cy = st === 1 ? -20 : -26;
    const rx = st === 1 ? 8 : 15;
    const ry = st === 1 ? 7 : 11;
    const disc = (a, b, col) => {
      for (let dy = -b; dy <= b; dy++) {
        const half = Math.floor(a * Math.sqrt(Math.max(0, 1 - (dy * dy) / (b * b))));
        if (half > 0) R(-half, cy + dy, half * 2, 1, col);
      }
    };
    disc(rx + 1, ry + 1, '#0d0a3a');
    disc(rx, ry, '#2a1f85');
    disc(Math.round(rx * 0.62), Math.round(ry * 0.62), '#4b2fb0');
    // рукава спирали вращаются
    const arms = st === 1 ? 2 : 3;
    const maxR = st === 1 ? 7 : 14;
    for (let k = 0; k < arms; k++) {
      for (let r = 2; r <= maxR; r++) {
        const a = rot + (k * Math.PI * 2) / arms + r * 0.42;
        const x = Math.round(Math.cos(a) * r);
        const y = cy + Math.round(Math.sin(a) * r * (ry / rx));
        R(x - 1, y - 1, 2, 2, r < maxR * 0.35 ? '#fff3a0' : r < maxR * 0.7 ? '#9fe6ff' : '#c9b8ff');
      }
    }
    R(-2, cy - 2, 4, 4, '#fff3a0');
    R(-1, cy - 1, 2, 2, '#ffffff');
    // искры летают по орбите
    const n = st === 1 ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const a = -rot * 1.5 + (i * Math.PI * 2) / n;
      R(Math.round(Math.cos(a) * (rx + 5)) - 1, cy + Math.round(Math.sin(a) * (ry + 3)) - 1, 2, 2, i % 2 ? '#ffffff' : '#7efff5');
    }
    if (st === 2) {
      [[-19, -39], [17, -37], [-18, -14], [19, -18]].forEach(([x, y], i) => { if (tw(i + 1, 260)) R(x, y, 2, 2, '#ffffff'); });
    }
  };

  // Золотое яблоко: круглая крона, яблоки со стебельком и листиком
  GROW_ART.apple = function (R, st, sw, now) {
    const L = '#3fa34d';
    const D = '#2d7a38';
    const H = '#7bd88f';
    const T = '#8d6e63';
    if (st === 0) {
      R(-1, -8, 3, 8, T); R(-6, -10, 5, 3, L); R(2, -11, 5, 3, L);
      return;
    }
    R(-2, -19, 4, 19, T); R(1, -19, 1, 19, '#6b4f43');
    R(-13, -31, 26, 13, L); R(-9, -35, 18, 5, L); R(-6, -37, 12, 3, H);
    R(-13, -21, 26, 3, D); R(-9, -33, 5, 2, H);
    if (st === 1) {
      [[-9, -27], [5, -25]].forEach(([x, y]) => { R(x, y, 4, 4, '#9ccc65'); R(x + 1, y + 1, 1, 1, '#d4e99a'); });
      return;
    }
    [[-11, -28], [4, -26], [-4, -35]].forEach(([x, y]) => {
      R(x - 1, y, 9, 7, '#7a4a00'); R(x, y - 1, 7, 9, '#7a4a00');
      R(x, y + 1, 7, 6, '#f2b600'); R(x + 1, y, 5, 8, '#f2b600');
      R(x + 1, y + 2, 2, 2, '#ffe066'); R(x + 5, y + 4, 1, 3, '#d18a00');
      R(x + 3, y - 3, 1, 3, '#6b3d12'); R(x + 4, y - 3, 3, 1, L);
    });
    if (Math.sin(now / 220) > 0) { R(11, -41, 2, 6, '#fff3a0'); R(9, -39, 6, 2, '#fff3a0'); }
  };

  // Персик бессмертия: широкая лёгкая крона, розовый цвет, потом персики с бороздкой
  GROW_ART.peach = function (R, st, sw, now) {
    const L = '#5fb85a';
    const D = '#3f8f45';
    const H = '#9be59a';
    const T = '#8d6e63';
    if (st === 0) {
      R(-1, -8, 3, 8, T); R(-6, -10, 5, 3, L); R(2, -11, 5, 3, L);
      return;
    }
    R(-2, -19, 4, 19, T);
    R(-16, -28, 32, 9, L); R(-12, -33, 24, 6, L); R(-8, -36, 16, 4, H);
    R(-16, -22, 32, 3, D);
    if (st === 1) {
      [[-13, -27], [-6, -34], [3, -30], [10, -25], [-1, -24], [13, -31]].forEach(([x, y]) => {
        R(x, y, 3, 3, '#ffb3c6'); R(x + 1, y + 1, 1, 1, '#fff0f4');
      });
      return;
    }
    [[-12, -28], [5, -27], [-4, -35]].forEach(([x, y]) => {
      R(x - 1, y, 9, 7, '#a8484f'); R(x, y - 1, 7, 9, '#a8484f');
      R(x, y, 7, 7, '#ffb48a'); R(x + 3, y + 2, 4, 5, '#ff7f8e');
      R(x + 3, y + 1, 1, 5, '#e5646f'); R(x + 1, y + 1, 2, 2, '#fff0e0');
      R(x + 3, y - 3, 3, 2, L);
    });
    if (Math.sin(now / 240) > 0) { R(-15, -40, 2, 5, '#ffd54a'); R(-17, -38, 6, 2, '#ffd54a'); }
  };

  // Золотая груша: высокая узкая крона и плоды грушевидной формы
  GROW_ART.pear = function (R, st, sw, now) {
    const L = '#4cae4f';
    const D = '#2d7a38';
    const H = '#8be37a';
    const T = '#8d6e63';
    if (st === 0) {
      R(-1, -9, 3, 9, T); R(-5, -11, 4, 3, L); R(2, -12, 5, 3, L);
      return;
    }
    R(-2, -21, 4, 21, T);
    R(-7, -25, 14, 6, L); R(-9, -31, 18, 7, L); R(-7, -36, 14, 6, L); R(-4, -40, 8, 5, H);
    R(5, -31, 3, 11, D);
    if (st === 1) {
      [[-8, -25], [3, -27]].forEach(([x, y]) => { R(x + 1, y, 2, 2, '#a5c94a'); R(x, y + 2, 4, 3, '#a5c94a'); });
      return;
    }
    [[-11, -23], [3, -27], [-4, -35]].forEach(([x, y]) => {
      R(x + 1, y - 1, 6, 6, '#5e5a0c'); R(x - 1, y + 2, 10, 8, '#5e5a0c');
      R(x + 2, y, 4, 4, '#d9d23a'); R(x, y + 3, 8, 6, '#d9d23a');
      R(x + 1, y + 4, 2, 2, '#f4ee7a'); R(x + 6, y + 6, 2, 3, '#a8a81c');
      R(x + 3, y - 3, 1, 2, '#6b3d12');
    });
    if (Math.sin(now / 200) > 0) { R(10, -40, 2, 6, '#fff3a0'); R(8, -38, 6, 2, '#fff3a0'); }
  };
}