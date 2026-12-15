// === Скопируй ВСЁ, вставь в консоль браузера (F12 > Console) и нажми Enter ===
// Выбери этап игры в строке ниже: 'start' (начало), 'mid' (середина) или 'late' (конец)
const STAGE = 'mid';

(() => {
  const g = window.pixelFarm;
  const cfg = {
    start: { xp: 30,   coins: 95,    plots: 4,  gold: 0, blue: 0, myth: 0, bld: [],                                                  decor: [],                       quest: 1 },
    mid:   { xp: 8800, coins: 4.2e6, plots: 14, gold: 1, blue: 1, myth: 0, bld: ['coop','shop','apiary','scarecrow','mill'],          decor: ['flowers','bench','tree'], quest: 6 },
    late:  { xp: 5e9,  coins: 757.8e9, plots: 29, gold: 1, blue: 1, myth: 1, bld: ['wheel','coop','shop','castle','fountain','academy','mill','apiary','scarecrow','observatory','exchange','alchemist'],
             decor: ['bench','flowers','mailbox','birdhouse','lantern','flags','fountain','tree'], quest: 9 },
  }[STAGE];
  g.coins = 1e14; g.xp = cfg.xp; g.tutorialDone = true; g.guideToShop = null;
  if (g.guides) for (const k of Object.keys(g.guides)) g.guides[k] = true;
  g.questIndex = cfg.quest;
  const placed = new Set();
  const tryB = () => { for (const id of cfg.bld) { if (placed.has(id)) continue; try { g.startPlacingBuilding(id); const s = g.buildingSlots(); if (!s.length) { g.placing = false; continue; } g.placeBuilding(s[0].x, s[0].y); placed.add(id); } catch (e) { g.placing = false; } } g.placing = false; };
  let guard = 0;
  while (g.plots.length < cfg.plots && guard++ < 60) {
    for (let k = 0; k < 4 && g.plots.length < cfg.plots; k++) {
      g.startPlacing('regular'); const s = g.plotSlots(); if (!s.length) { guard = 99; break; }
      g.placePlot(s[0].x, s[0].y);
    }
    tryB();
  }
  g.coins = 1e14;
  if (STAGE === 'late') {
    g.buyDragon(); if (g.dragon) g.dragon.show = null;
    g.buyTower(); if (g.sTower) g.sTower.show = null;
    g.buyGate(); if (g.sGate) g.sGate.show = null;
  }
  for (const id of cfg.decor) g.buyDecor(id);
  g.placing = false;
  // Тип грядок по положению: верхние 2 ряда мифические, средние колонки золотые, правые улучшенные
  const ys = [...new Set(g.plots.map(p => p.y))].sort((a, b) => a - b);
  const xs = g.plots.map(p => p.x); const mn = Math.min(...xs), mx = Math.max(...xs);
  g.plots.forEach(p => {
    p.premium = false; p.upgraded = false; p.mythic = false;
    const f = (p.x - mn) / (mx - mn || 1);
    if (cfg.myth && ys.indexOf(p.y) < 2) p.mythic = true;
    else if (cfg.gold && f >= 0.34 && f < 0.67 && ys.indexOf(p.y) >= 1) p.premium = true;
    else if (cfg.blue && f >= 0.67 && ys.indexOf(p.y) >= 1) p.upgraded = true;
  });
  const REG = { start: ['wheat','carrot','tomato'], mid: ['carrot','tomato','corn','strawberry','watermelon','corn'], late: ['watermelon','strawberry','corn','watermelon','tomato','carrot'] }[STAGE];
  const CYC = { 1: ['pumpkin','grapes'], 2: STAGE === 'mid' ? ['apple','peach','dragon'] : ['pineapple','pear','dragon','peach','apple'], 3: ['galactic','star','phoenix'] };
  const cnt = { 0: 0, 1: 0, 2: 0, 3: 0 };
  g.plots.forEach((p, i) => {
    const t = g.plotTier(p);
    const list = t === 0 ? REG : CYC[t];
    p.crop = list[cnt[t]++ % list.length]; p.lastCrop = p.crop; p.state = 'growing'; p.ripeAt = 0; p.taps = 0;
    p.plantedAt = Date.now() - (i % 4 === 2 ? 2500 : 1e14);
  });
  g.coins = cfg.coins; g.selectedCrop = STAGE === 'start' ? 'carrot' : 'watermelon';
  g.updateUI(); g.resize(true);
  // золотые и мифические грядки сами собирают урожай, держим их спелыми
  setTimeout(() => g.plots.forEach(p => { if (p.state === 'ripe' && p.premium) p.ripeAt = Date.now() + 1e12; }), 400);
  return { stage: STAGE, plots: g.plots.length, buildings: [...placed], dragon: !!g.dragon, tower: !!g.sTower, gate: !!g.sGate };
})();