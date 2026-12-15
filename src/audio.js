// Web Audio API Synthesizer - 100% standalone, no external files needed!
// Звук собирается кодом. Принципы: плавное начало без щелчков, тёплые тембры, срез резких верхов,
// компрессор от пиков, все ноты из одной тональности (до мажор, пентатоника), чтобы звучало приятно вместе.

const PENTA = [0, 2, 4, 7, 9]; // до, ре, ми, соль, ля

// Ближайшая нота пентатоники (любая частота из игры превращается в приятную ноту)
function snapNote(freq) {
  const midi = 69 + 12 * Math.log2(freq / 440);
  const oct = Math.floor(midi / 12);
  let best = midi;
  let bestDist = 99;
  for (let o = oct - 1; o <= oct + 1; o++) {
    PENTA.forEach((s) => {
      const m = o * 12 + s;
      const d = Math.abs(m - midi);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    });
  }
  return 440 * Math.pow(2, (best - 69) / 12);
}

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

class SoundManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.soft = null; // шина для тёплых звуков (срез верхов)
    this.bright = null; // шина для монет и искр (чуть светлее)
    this.noiseBuf = null;
    this.muted = false;
    this.paused = false; // игра свёрнута или потеряла фокус: звука нет
    this.initialized = false;
    this.voices = 0; // сколько звуков играет прямо сейчас
    this.lastAny = -1e9;
    this.lastByKey = {};
  }

  init() {
    if (this.initialized) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();

      // Цепочка: шины (срез верхов) -> общая громкость -> компрессор -> выход
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.25;
      comp.connect(this.ctx.destination);
      const master = this.ctx.createGain();
      master.gain.value = 0.5;
      master.connect(comp);
      const soft = this.ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 2600;
      soft.Q.value = 0.4;
      soft.connect(master);
      const bright = this.ctx.createBiquadFilter();
      bright.type = 'lowpass';
      bright.frequency.value = 4800;
      bright.Q.value = 0.4;
      bright.connect(master);
      this.master = master;
      this.soft = soft;
      this.bright = bright;

      // Секунда белого шума: из неё делаем шелест, свист, треск и «тики» монет
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;

      this.initialized = true;
    } catch (e) {
      console.warn('AudioContext init error:', e);
    }
  }

  ensureContext() {
    if (this.paused) return;
    if (!this.initialized) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Вызывается, когда вкладку свернули или вернули
  setPaused(value) {
    this.paused = !!value;
    if (!this.ctx) return;
    try {
      if (this.paused) this.ctx.suspend();
      else if (!this.muted) this.ctx.resume();
    } catch (e) {}
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // ---------- Кирпичики ----------
  // Занимаем место под звук; false, если звуков уже слишком много
  take(seconds) {
    if (!this.ctx || !this.soft || this.voices >= 80) return false;
    this.voices += 1;
    setTimeout(() => { this.voices = Math.max(0, this.voices - 1); }, seconds * 1000 + 60);
    return true;
  }

  // Не даём одному и тому же звуку повторяться чаще, чем раз в minGap миллисекунд
  gate(key, minGap) {
    const now = performance.now();
    const last = this.lastByKey[key] === undefined ? -1e9 : this.lastByKey[key];
    if (now - last < minGap) return false;
    this.lastByKey[key] = now;
    return true;
  }

  // Можно ли сейчас играть: не выключен звук, не на паузе, контекст есть, не слишком часто
  ready(key, gap) {
    if (this.muted || this.paused) return false;
    this.ensureContext();
    if (!this.ctx || !this.soft) return false;
    return !key || this.gate(key, gap);
  }

  // Огибающая громкости: плавное начало, плавное затухание
  envelope(t0, attack, peak, len, dest) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    g.connect(dest);
    return g;
  }

  // Один тон; glide: до какой частоты плавно сдвинуть высоту
  tone(type, freq, t0, len, dest, glide = 0) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glide > 0) o.frequency.exponentialRampToValueAtTime(glide, t0 + len);
    o.connect(dest);
    o.start(t0);
    o.stop(t0 + len + 0.03);
    return o;
  }

  // Шум через фильтр: шелест, тик
  noise(t0, len, filterType, freq, peak, dest, q = 0.7) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = q;
    const env = this.envelope(t0, Math.min(0.004, len * 0.3), peak, len, dest);
    src.connect(f);
    f.connect(env);
    src.start(t0, Math.random() * 0.4);
    src.stop(t0 + len + 0.02);
  }

  // Шум, у которого фильтр плавно «ездит» от f0 к f1: свист, порыв ветра, нарастающий шорох
  sweep(t0, len, filterType, f0, f1, peak, dest, q = 1, attack = 0.02) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    f.frequency.exponentialRampToValueAtTime(f1, t0 + len);
    const env = this.envelope(t0, Math.min(attack, len * 0.8), peak, len, dest);
    src.connect(f);
    f.connect(env);
    src.start(t0, Math.random() * 0.4);
    src.stop(t0 + len + 0.02);
  }

  // Россыпь крошечных щелчков (треск искр, шорох камней, звон мелочи). Сначала часто, потом реже.
  crackle(t0, len, peak, dest, freq = 3500) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    const n = Math.max(4, Math.round(len * 40));
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const t = t0 + len * u * u + Math.random() * 0.004;
      const a = peak * (1 - u * 0.7) * (0.4 + Math.random() * 0.6);
      g.gain.setValueAtTime(a, t);
      g.gain.setTargetAtTime(0, t, 0.004);
    }
    src.start(t0, Math.random() * 0.4);
    src.stop(t0 + len + 0.1);
  }

  // ---------- Голоса ----------
  // Мягкий тон с тёплым обертоном (так звучит сбор урожая)
  voice(freq, type, dur, gainVal, delay = 0, glide = 0) {
    const len = Math.max(0.09, dur);
    if (!this.take(delay + len)) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const attack = Math.min(0.012, len * 0.3);
      const peak = Math.min(0.2, gainVal) * (freq > 1000 ? 0.65 : 1);
      const env = this.envelope(t0, attack, peak, len, this.soft);
      this.tone(type === 'square' || type === 'sawtooth' ? 'triangle' : type, freq, t0, len, env, glide);
      if (freq < 1200) {
        const over = this.ctx.createGain();
        over.gain.value = 0.16;
        over.connect(env);
        this.tone('sine', freq * 2, t0, len, over, glide ? glide * 2 : 0);
      }
    } catch (e) {}
  }

  // Щипок (как калимба или маримба): мягкий, быстро затухает
  pluck(freq, gainVal, delay = 0) {
    if (!this.take(delay + 0.5)) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const peak = Math.min(0.2, gainVal) * (freq > 1000 ? 0.65 : 1);
      this.tone('sine', freq, t0, 0.45, this.envelope(t0, 0.004, peak, 0.45, this.soft));
      this.tone('sine', freq * 4, t0, 0.09, this.envelope(t0, 0.002, peak * 0.3, 0.09, this.soft));
    } catch (e) {}
  }

  // Колокольчик: нежный звон с долгим послезвучием
  chime(freq, gainVal, delay = 0) {
    if (!this.take(delay + 1)) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const peak = Math.min(0.2, gainVal) * (freq > 1000 ? 0.65 : 1);
      [[1, 1], [2, 0.3], [3.01, 0.1]].forEach(([k, a]) => {
        const len = 0.95 / Math.sqrt(k);
        this.tone('sine', freq * k, t0, len, this.envelope(t0, 0.006, peak * a, len, this.soft));
      });
    } catch (e) {}
  }

  // Одна монетка: звонкий металлический «дзинь» (несколько негармоничных частот) и тихий «тик» в начале
  coin(base, gainVal, delay = 0) {
    if (!this.take(delay + 0.4)) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = 0.12 + Math.random() * 0.12;
      [[1, 1], [1.5, 0.5], [2.41, 0.25], [3.7, 0.1]].forEach(([k, a]) => {
        const l = k > 1 ? len * 0.7 : len;
        this.tone('sine', base * k, t0, l, this.envelope(t0, 0.001, gainVal * a, l, this.bright));
      });
      this.noise(t0, 0.012, 'bandpass', 4200, gainVal * 0.25, this.bright, 1.2);
    } catch (e) {}
  }

  // ---------- Что вызывает игра ----------
  // Общий вызов: playTone(частота, тип, длительность, громкость). Частота подгоняется под ноту пентатоники.
  playTone(freq, type = 'sine', duration = 0.1, gainVal = 0.15) {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx) return;
    if (freq < 300) { // низкие звуки (взрывы салюта) делаем мягкими «бух»
      this.playBoom();
      return;
    }
    const now = performance.now();
    if (now - this.lastAny < 30) return; // не больше одного звука в 30 мс
    const f = snapNote(freq);
    if (!this.gate('t' + Math.round(f), 140)) return; // одна и та же нота не чаще раза в 140 мс
    this.lastAny = now;
    this.pluck(f, gainVal * 0.7);
  }

  // Тихий звук автосбора: случайная нота из пентатоники (как перезвон ветра)
  playAuto() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('auto', 110)) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880];
    this.pluck(notes[Math.floor(Math.random() * notes.length)], 0.045);
  }

  // ---------- Салют ----------
  // Взрыв: глухой «бух», вспышка воздуха, потом затихающий треск искр и пара тонких огоньков
  playBoom() {
    if (!this.ready('boom', 120) || !this.take(1.2)) return;
    try {
      const t0 = this.ctx.currentTime;
      const f = rand(95, 135);
      this.tone('sine', f * 1.4, t0, 0.3, this.envelope(t0, 0.004, 0.26, 0.3, this.soft), 42);
      this.sweep(t0, 0.35, 'lowpass', 2600, 280, 0.15, this.soft, 0.8, 0.003);
      this.crackle(t0 + 0.1, 0.5, 0.06, this.bright, 3500);
      const hi = [1318.5, 1568, 1760, 2093];
      for (let i = 0; i < 2; i++) {
        const d = 0.12 + Math.random() * 0.35;
        this.tone('sine', pick(hi), t0 + d, 0.3, this.envelope(t0 + d, 0.004, 0.022, 0.3, this.bright));
      }
    } catch (e) {}
  }

  // Свист взлетающей ракеты (тихий, тонкий, поднимается вверх)
  playRocket() {
    if (!this.ready('rocket', 380) || !this.take(0.7)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.tone('sine', 700, t0, 0.5, this.envelope(t0, 0.05, 0.018, 0.5, this.bright), 2200);
      this.sweep(t0, 0.5, 'bandpass', 900, 3000, 0.03, this.bright, 6, 0.05);
    } catch (e) {}
  }

  // ---------- Дракон ----------
  // Кривая «перегруза»: добавляет хрип и зернистость, как у настоящего рёва
  grit(amount) {
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    const sh = this.ctx.createWaveShaper();
    sh.curve = curve;
    sh.oversample = '2x';
    return sh;
  }

  // Голос дракона: две хриплые пилы (высота сначала подскакивает, потом падает), сверху «рваная» громкость
  // из двух дрожаний, два «гласных» фильтра (а-о), шум для хрипа и низкий гул груди.
  dragonVoice(len, pitch, gainVal) {
    const c = this.ctx;
    const t0 = c.currentTime;
    const end = t0 + len;

    // общая громкость: рывок вверх, провисание, затухание
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gainVal, t0 + len * 0.08);
    env.gain.linearRampToValueAtTime(gainVal * 0.9, t0 + len * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    env.connect(this.soft);

    // «рваное» рычание: громкость дрожит с двумя разными частотами, поэтому звук неровный, как живой
    const trem = c.createGain();
    trem.gain.value = 0.62;
    [[17, 0.2], [29 + rand(-3, 3), 0.16]].forEach(([hz, depth]) => {
      const lfo = c.createOscillator();
      lfo.frequency.value = hz;
      const d = c.createGain();
      d.gain.value = depth;
      lfo.connect(d);
      d.connect(trem.gain);
      lfo.start(t0);
      lfo.stop(end + 0.05);
    });
    trem.connect(env);

    // голос: пилы + квадрат на октаву ниже; высота подпрыгивает вверх, потом падает
    const src = c.createGain();
    src.gain.value = 0.55;
    [[1, 'sawtooth', 1], [1.018, 'sawtooth', 0.8], [0.5, 'square', 0.35]].forEach(([k, type, a]) => {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(pitch * k * 0.85, t0);
      o.frequency.exponentialRampToValueAtTime(pitch * k * 1.15, t0 + len * 0.18);
      o.frequency.exponentialRampToValueAtTime(pitch * k * 0.55, end);
      const g = c.createGain();
      g.gain.value = a;
      o.connect(g);
      g.connect(src);
      o.start(t0);
      o.stop(end + 0.05);
    });
    const grit = this.grit(3.5);
    src.connect(grit);

    // тело: низкие гармоники
    const body = c.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 520;
    const bodyGain = c.createGain();
    bodyGain.gain.value = 0.8;
    grit.connect(body);
    body.connect(bodyGain);
    bodyGain.connect(trem);

    // две «гласные»: полосы частот ездят от «а» к «о» и назад
    [[1, 700, 450, 1.7], [2, 1300, 850, 1.4]].forEach(([n, f0, f1, level]) => {
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 2.6;
      f.frequency.setValueAtTime(f0 * 0.6, t0);
      f.frequency.exponentialRampToValueAtTime(f0, t0 + len * 0.3);
      f.frequency.exponentialRampToValueAtTime(f1, end);
      const fg = c.createGain();
      fg.gain.value = level * (n === 1 ? 0.55 : 0.28);
      grit.connect(f);
      f.connect(fg);
      fg.connect(trem);
    });

    // хрип: полосовой шум, который тоже рвётся вместе с голосом
    const ns = c.createBufferSource();
    ns.buffer = this.noiseBuf;
    ns.loop = true;
    const nf = c.createBiquadFilter();
    nf.type = 'bandpass';
    nf.Q.value = 0.9;
    nf.frequency.setValueAtTime(900, t0);
    nf.frequency.exponentialRampToValueAtTime(1700, t0 + len * 0.3);
    nf.frequency.exponentialRampToValueAtTime(600, end);
    const ng = c.createGain();
    ng.gain.value = 0.26;
    ns.connect(nf);
    nf.connect(ng);
    ng.connect(trem);
    ns.start(t0, Math.random() * 0.4);
    ns.stop(end + 0.05);

    // грудь: низкий синус, который тоже падает
    const sub = c.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(pitch * 0.55, t0);
    sub.frequency.exponentialRampToValueAtTime(pitch * 0.3, end);
    const sg = c.createGain();
    sg.gain.value = 0.5;
    sub.connect(sg);
    sg.connect(env);
    sub.start(t0);
    sub.stop(end + 0.05);
  }

  // Рёв дракона: хриплый крик, потом выдох с шипением
  playRoar() {
    if (!this.ready('roar', 600) || !this.take(1.7)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.dragonVoice(1.15, 120, 0.2);
      // выдох: шипящий шум в конце рёва
      this.sweep(t0 + 0.55, 0.9, 'bandpass', 3200, 1400, 0.05, this.soft, 0.9, 0.25);
      // низкий удар в начале
      this.tone('sine', 90, t0, 0.35, this.envelope(t0, 0.01, 0.12, 0.35, this.soft), 45);
    } catch (e) {}
  }

  // Взлёт дракона: короткий рык и взмахи крыльев (низкие «вух»)
  playGrowl() {
    if (!this.ready('growl', 400) || !this.take(1)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.dragonVoice(0.55, 145, 0.13);
      [0.05, 0.3, 0.55].forEach((d) => this.sweep(t0 + d, 0.28, 'lowpass', 500, 160, 0.09, this.soft, 0.8, 0.07));
    } catch (e) {}
  }

  // Гул, когда поднимается здание: низкий шорох, глубокий тон и сыплющиеся камни
  playRumble() {
    if (!this.ready('rumble', 600) || !this.take(2)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.sweep(t0, 1.9, 'lowpass', 260, 120, 0.2, this.soft, 0.7, 0.3);
      this.tone('sine', 70, t0, 1.9, this.envelope(t0, 0.3, 0.1, 1.9, this.soft), 45);
      this.crackle(t0 + 0.3, 1.3, 0.035, this.soft, 1200);
    } catch (e) {}
  }

  // ---------- Башня времени ----------
  // Удар колокола: гул, основной тон и несколько негармоничных обертонов, как у настоящего колокола.
  // Чётные удары ниже, нечётные выше («бом-дон»).
  playBell(i = 0) {
    if (!this.ready(null) || !this.take(1.8)) return;
    try {
      const t0 = this.ctx.currentTime;
      const f = i % 2 ? 261.63 : 196;
      const peak = 0.08;
      [[0.5, 0.5, 1.7], [1, 1, 1.6], [1.2, 0.45, 1.2], [1.5, 0.3, 1.0], [2, 0.35, 0.8], [2.5, 0.15, 0.5], [4, 0.08, 0.3]].forEach(([k, a, len]) => {
        this.tone('sine', f * k, t0, len, this.envelope(t0, 0.003, peak * a, len, this.soft));
      });
      this.noise(t0, 0.02, 'bandpass', 1800, peak * 0.4, this.soft, 1);
    } catch (e) {}
  }

  // «Перемотка времени»: тиканье часов всё быстрее, потом взлёт арпеджио вверх и тихий звон
  playWarp() {
    if (!this.ready('warp', 300) || !this.take(2.2)) return;
    try {
      const t0 = this.ctx.currentTime;
      let t = 0;
      let gap = 0.11;
      for (let i = 0; i < 16; i++) {
        this.noise(t0 + t, 0.025, 'bandpass', i % 2 ? 2400 : 3000, 0.1, this.bright, 2);
        this.tone('sine', i % 2 ? 900 : 1200, t0 + t, 0.04, this.envelope(t0 + t, 0.002, 0.03, 0.04, this.soft));
        t += gap;
        gap = Math.max(0.025, gap * 0.82);
      }
      const up = [523.25, 659.25, 783.99, 880, 1046.5, 1318.5, 1568, 1760, 2093];
      up.forEach((f, i) => {
        const d = t0 + t - 0.05 + i * 0.045;
        this.tone('sine', f, d, 0.35, this.envelope(d, 0.004, 0.05, 0.35, this.soft));
      });
      this.sweep(t0 + 0.25, 0.8, 'bandpass', 600, 5000, 0.05, this.bright, 2, 0.4);
      const e = t0 + t + 0.4;
      this.tone('sine', 1046.5, e, 0.9, this.envelope(e, 0.01, 0.05, 0.9, this.soft));
      this.tone('sine', 1568, e, 0.9, this.envelope(e, 0.01, 0.035, 0.9, this.soft));
    } catch (e) {}
  }

  // ---------- Звёздные врата ----------
  // Открытие портала: мерцающий «пад» из нескольких нот, нарастающий шелест воздуха, искры сверху
  playPortal() {
    if (!this.ready('portal', 500) || !this.take(4)) return;
    try {
      const t0 = this.ctx.currentTime;
      [[261.63, 0.05], [392, 0.04], [523.25, 0.04], [659.25, 0.025]].forEach(([f, p]) => {
        [0.996, 1.004].forEach((k) => {
          this.tone('sine', f * k, t0, 2.8, this.envelope(t0, 0.9, p, 2.8, this.soft));
        });
      });
      this.sweep(t0, 1.6, 'bandpass', 300, 3500, 0.06, this.bright, 1.5, 1.0);
      this.tone('sine', 130, t0 + 0.8, 1.5, this.envelope(t0 + 0.8, 0.6, 0.1, 1.5, this.soft), 196);
      const sparks = [1046.5, 1318.5, 1568, 1760, 2093, 2637];
      for (let i = 0; i < 8; i++) this.pluck(pick(sparks), 0.035, 0.4 + i * 0.18 + Math.random() * 0.1);
    } catch (e) {}
  }

  // Простор «под водой»: длинное эхо из затухающего шума (создаём один раз)
  reverb() {
    if (this._rev) return this._rev;
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * 3.2);
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    const conv = c.createConvolver();
    conv.buffer = ir;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1600;
    const wet = c.createGain();
    wet.gain.value = 0.9;
    conv.connect(lp);
    lp.connect(wet);
    wet.connect(this.master);
    this._rev = conv;
    return conv;
  }

  // Один зов кита: плавный подъём до пика и спуск, дрожание высоты, гармоники и эхо.
  // f0 → f1 (в пике, на 40% длины) → f2 (в конце)
  whaleCall(f0, f1, f2, len, gainVal, delay = 0) {
    const c = this.ctx;
    const t0 = c.currentTime + delay;
    const end = t0 + len;
    const bus = c.createGain();
    bus.gain.setValueAtTime(0.0001, t0);
    bus.gain.linearRampToValueAtTime(gainVal, t0 + len * 0.32);
    bus.gain.linearRampToValueAtTime(gainVal * 0.7, t0 + len * 0.7);
    bus.gain.exponentialRampToValueAtTime(0.0001, end);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(700, t0);
    lp.frequency.linearRampToValueAtTime(1700, t0 + len * 0.4);
    lp.frequency.linearRampToValueAtTime(600, end);
    lp.Q.value = 0.7;
    bus.connect(lp);
    lp.connect(this.soft);
    const send = c.createGain();
    send.gain.value = 0.85;
    lp.connect(send);
    send.connect(this.reverb());
    // медленное дрожание высоты, чуть быстрее к пику
    const lfo = c.createOscillator();
    lfo.frequency.setValueAtTime(3.6, t0);
    lfo.frequency.linearRampToValueAtTime(6, t0 + len * 0.4);
    lfo.frequency.linearRampToValueAtTime(3.2, end);
    lfo.start(t0);
    lfo.stop(end + 0.05);
    [[1, 1, 'sine'], [2, 0.5, 'sine'], [3, 0.22, 'sine'], [4, 0.09, 'triangle'], [0.5, 0.35, 'sine']].forEach(([k, a, type]) => {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0 * k, t0);
      o.frequency.exponentialRampToValueAtTime(f1 * k, t0 + len * 0.4);
      o.frequency.exponentialRampToValueAtTime(f2 * k, end);
      const vib = c.createGain();
      vib.gain.value = f1 * k * 0.012;
      lfo.connect(vib);
      vib.connect(o.frequency);
      const g = c.createGain();
      g.gain.value = a;
      o.connect(g);
      g.connect(bus);
      o.start(t0);
      o.stop(end + 0.05);
    });
  }

  // Песня кита: щелчки, потом три зова: низкий подъём, высокий «вопрос», глубокий ответ
  playWhale() {
    if (!this.ready('whale', 900) || !this.take(6.2)) return;
    try {
      const t0 = this.ctx.currentTime;
      // щелчки китов: всё чаще, как эхолокация
      let t = 0;
      let gap = 0.16;
      for (let i = 0; i < 7; i++) {
        this.noise(t0 + t, 0.03, 'bandpass', 2400, 0.05, this.soft, 6);
        this.tone('sine', 900, t0 + t, 0.03, this.envelope(t0 + t, 0.002, 0.02, 0.03, this.soft), 500);
        t += gap;
        gap *= 0.78;
      }
      this.whaleCall(130, 260, 175, 2.6, 0.09, 0.7);   // низкий подъём и спуск
      this.whaleCall(240, 440, 330, 2.0, 0.06, 2.0);    // высокий «вопрос»
      this.whaleCall(110, 175, 82, 2.8, 0.085, 3.3);    // глубокий ответ вниз
    } catch (e) {}
  }

  // Звезда поймана: стеклянный «динь», выше от звезды к звезде, и искорка
  playStar(k = 0) {
    if (!this.ready('star', 50)) return;
    try {
      const notes = [784, 880, 1046.5, 1174.66, 1318.5, 1568, 1760, 2093];
      const f = notes[k % notes.length];
      this.pluck(f, 0.1);
      this.pluck(f * 2, 0.04, 0.05);
      this.coin(2200 + Math.random() * 500, 0.04, 0.03);
    } catch (e) {}
  }

  // ---------- Остальное ----------
  // Посадка семени: мягкий глухой «туп» и шорох земли
  playPlant() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('plant', 60) || !this.take(0.2)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.tone('sine', 190, t0, 0.12, this.envelope(t0, 0.004, 0.32, 0.12, this.soft), 65);
      this.noise(t0, 0.08, 'lowpass', 650, 0.2, this.soft, 0.7);
    } catch (e) {}
  }

  // Вода: несколько пузырьков
  playWater() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('water', 80)) return;
    [0, 0.07, 0.14].forEach((d) => {
      if (!this.take(d + 0.1)) return;
      try {
        const t0 = this.ctx.currentTime + d;
        const f = 320 + Math.random() * 160;
        this.tone('sine', f, t0, 0.08, this.envelope(t0, 0.004, 0.13, 0.08, this.soft), f * 1.9);
      } catch (e) {}
    });
  }

  // Сбор урожая: арпеджио до-ми-соль (этот звук тебе понравился, не менялся)
  playHarvest() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('harvest', 70)) return;
    [523.25, 659.25, 783.99].forEach((freq, i) => this.voice(freq, 'sine', 0.22, 0.11, i * 0.06));
  }

  // Продажа: монеты сыплются в мешок. Сначала плотный звон, потом реже, поверх шелест металла,
  // в конце глухой «туп» мешка и яркий «дзинь».
  playSell() {
    if (!this.ready('sell', 90)) return;
    try {
      const t0 = this.ctx.currentTime;
      const n = 30;
      let t = 0;
      for (let i = 0; i < n; i++) {
        const base = 1700 + Math.random() * 1900;
        const g = (0.04 + Math.random() * 0.02) * (1 - i / (n * 1.5));
        this.coin(base, g, t);
        if (i % 6 === 2) this.coin(base * 1.25, g * 0.7, t + 0.015); // иногда две монетки сразу
        t += 0.018 + Math.random() * 0.02 + (i / n) * 0.025;
      }
      if (this.take(1.4)) this.sweep(t0, 1.1, 'bandpass', 6500, 3500, 0.05, this.bright, 1.5, 0.05);
      if (this.take(t + 0.5)) {
        const e = t0 + t + 0.05;
        this.tone('sine', 160, e, 0.15, this.envelope(e, 0.004, 0.2, 0.15, this.soft), 70);
      }
      this.pluck(1046.5, 0.07, t + 0.08);
      this.pluck(1568, 0.05, t + 0.14);
    } catch (e) {}
  }

  // Новое достижение (уровень, постройка, цель): мягкие колокольчики вверх
  playUnlock() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('unlock', 120)) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => this.chime(freq, 0.056, i * 0.09));
  }

  // Нажатие кнопки: короткий мягкий «пузырёк»
  playClick() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('click', 40) || !this.take(0.1)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.tone('sine', 440, t0, 0.07, this.envelope(t0, 0.003, 0.14, 0.07, this.soft), 780);
    } catch (e) {}
  }
}

export const sound = new SoundManager();