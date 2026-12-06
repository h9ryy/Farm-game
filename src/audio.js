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

class SoundManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.soft = null; // шина для тёплых звуков (срез верхов)
    this.bright = null; // шина для монет (чуть светлее)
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

      // Секунда белого шума: из неё делаем шелест земли и «тики» монет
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
    if (!this.ctx || !this.soft || this.voices >= 40) return false;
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

  // Одна монетка: короткий металлический звон (несколько негармоничных частот) и тихий «тик» в начале
  coin(base, gainVal, delay = 0) {
    if (!this.take(delay + 0.25)) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = 0.1 + Math.random() * 0.06;
      [[1, 1], [1.5, 0.45], [2.41, 0.2]].forEach(([k, a]) => {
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
    if (freq < 300) { // низкие звуки (взрывы салюта) делаем мягкими «пум»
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

  // Мягкий «пум» для салюта
  playBoom() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('boom', 120) || !this.take(0.5)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.tone('sine', 150, t0, 0.35, this.envelope(t0, 0.006, 0.24, 0.35, this.soft), 52);
      this.noise(t0, 0.28, 'lowpass', 420, 0.12, this.soft, 0.7);
    } catch (e) {}
  }

  // Рёв дракона: низкий гул с рычанием вниз и шумом дыхания (звучит редко, поэтому можно погромче)
  playRoar() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('roar', 600) || !this.take(1.2)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.tone('sawtooth', 130, t0, 1.1, this.envelope(t0, 0.08, 0.16, 1.1, this.soft), 55);
      this.tone('square', 66, t0 + 0.05, 1.0, this.envelope(t0 + 0.05, 0.1, 0.1, 1.0, this.soft), 38);
      this.noise(t0, 0.9, 'lowpass', 520, 0.2, this.soft, 0.8);
    } catch (e) {}
  }

  // Короткое рычание при взлёте дракона: тише и короче полного рёва
  playGrowl() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('growl', 400) || !this.take(0.6)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.tone('sawtooth', 150, t0, 0.5, this.envelope(t0, 0.05, 0.1, 0.5, this.soft), 70);
      this.tone('square', 75, t0 + 0.03, 0.45, this.envelope(t0 + 0.03, 0.06, 0.06, 0.45, this.soft), 45);
      this.noise(t0, 0.4, 'lowpass', 480, 0.12, this.soft, 0.8);
    } catch (e) {}
  }

  // Гул, когда поднимается гора: долгий низкий рокот
  playRumble() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('rumble', 600) || !this.take(1.6)) return;
    try {
      const t0 = this.ctx.currentTime;
      this.tone('sine', 62, t0, 1.8, this.envelope(t0, 0.3, 0.3, 1.8, this.soft), 34);
      this.noise(t0, 1.7, 'lowpass', 260, 0.22, this.soft, 0.7);
    } catch (e) {}
  }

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

  // Продажа: россыпь монет, в начале часто, потом реже
  playSell() {
    if (this.muted || this.paused) return;
    this.ensureContext();
    if (!this.ctx || !this.gate('sell', 90)) return;
    const n = 13;
    let t = 0;
    for (let i = 0; i < n; i++) {
      const base = 1500 + Math.random() * 800;
      const g = (0.043 + Math.random() * 0.017) * (1 - i / (n * 1.7));
      this.coin(base, g, t);
      t += 0.02 + Math.random() * 0.018 + i * 0.003;
    }
    this.pluck(261.63, 0.06, 0); // низкая нота: монеты падают в мешок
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