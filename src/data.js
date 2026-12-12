import { t } from './i18n.js';
// crops, upgrades and balance configs
export const CROPS = {
  wheat: {
    id: 'wheat',
    name: t('Пшеница'),
    icon: '🌾',
    seedCost: 2,
    sellPrice: 5,
    growTime: 3, // seconds
    color: '#F4D03F',
    stages: 3,
    levelReq: 1,
  },
  carrot: {
    id: 'carrot',
    name: t('Морковь'),
    icon: '🥕',
    seedCost: 8,
    sellPrice: 18,
    growTime: 6,
    color: '#E67E22',
    stages: 3,
    levelReq: 2,
  },
  tomato: {
    id: 'tomato',
    name: t('Томат'),
    icon: '🍅',
    seedCost: 25,
    sellPrice: 55,
    growTime: 8,
    color: '#E74C3C',
    stages: 3,
    levelReq: 3,
  },
  corn: {
    id: 'corn',
    name: t('Кукуруза'),
    icon: '🌽',
    seedCost: 80,
    sellPrice: 180,
    growTime: 20,
    color: '#F1C40F',
    stages: 3,
    levelReq: 4,
  },
  strawberry: {
    id: 'strawberry',
    name: t('Клубника'),
    icon: '🍓',
    seedCost: 250,
    sellPrice: 580,
    growTime: 35,
    color: '#FF4757',
    stages: 3,
    levelReq: 5,
  },
  watermelon: {
    id: 'watermelon',
    name: t('Арбуз'),
    icon: '🍉',
    seedCost: 800,
    sellPrice: 1800,
    growTime: 40,
    color: '#2ED573',
    stages: 3,
    levelReq: 6,
  },
  pumpkin: {
    id: 'pumpkin',
    name: t('Тыква'),
    icon: '🎃',
    seedCost: 2000,
    sellPrice: 3500,
    growTime: 40,
    color: '#E67E22',
    stages: 3,
    levelReq: 7,
    tier: 1, // нужна улучшенная (синяя) грядка
  },
  grapes: {
    id: 'grapes',
    name: t('Виноград'),
    icon: '🍇',
    seedCost: 3500,
    sellPrice: 6000,
    growTime: 40,
    color: '#8E44AD',
    stages: 3,
    levelReq: 8,
    tier: 1,
  },
  apple: {
    id: 'apple',
    name: t('Золотое яблоко'),
    icon: '🍎',
    seedCost: 6000,
    sellPrice: 10300,
    growTime: 40,
    color: '#F1C40F',
    stages: 3,
    levelReq: 9,
    tier: 2, // золотые плоды: только на золотых грядках
  },
  peach: {
    id: 'peach',
    name: t('Персик бессмертия'),
    icon: '🍑',
    seedCost: 10000,
    sellPrice: 16900,
    growTime: 40,
    color: '#FF9F9F',
    stages: 3,
    levelReq: 10,
    tier: 2,
  },
  dragon: {
    id: 'dragon',
    name: t('Драконий плод'),
    icon: '🐲',
    seedCost: 18000,
    sellPrice: 29000,
    growTime: 40,
    color: '#E74C3C',
    stages: 3,
    levelReq: 11,
    tier: 2,
  }
};

// Золотая груша: 12 уровень, золотые грядки (цены черновые, подгоним симуляцией)
CROPS.pear = {
  id: 'pear',
  name: t('Золотая груша'),
  icon: '🍐',
  seedCost: 25000,
  sellPrice: 42000,
  growTime: 40,
  color: '#D4B83A',
  stages: 3,
  levelReq: 12,
  tier: 2,
};

// Золотой ананас: 14 уровень, золотые грядки
CROPS.pineapple = {
  id: 'pineapple',
  name: t('Золотой ананас'),
  icon: '🍍',
  seedCost: 40000,
  sellPrice: 72000,
  growTime: 40,
  color: '#F5B821',
  stages: 3,
  levelReq: 14,
  tier: 2,
};

// ---------- Мифические плоды: растут только на мифических грядках (tier 3) ----------

// Плод феникса: 16 уровень
CROPS.phoenix = {
  id: 'phoenix',
  name: t('Плод феникса'),
  icon: '🔥',
  seedCost: 90000,
  sellPrice: 220000,
  growTime: 40,
  color: '#FF7A1A',
  stages: 3,
  levelReq: 16,
  tier: 3,
};

// Звёздный плод: 19 уровень
CROPS.star = {
  id: 'star',
  name: t('Звёздный плод'),
  icon: '🌟',
  seedCost: 180000,
  sellPrice: 440000,
  growTime: 40,
  color: '#6F45D9',
  stages: 3,
  levelReq: 19,
  tier: 3,
};

// Галактический плод: 23 уровень
CROPS.galactic = {
  id: 'galactic',
  name: t('Галактический плод'),
  icon: '🌌',
  seedCost: 400000,
  sellPrice: 1000000,
  growTime: 40,
  color: '#4D9FFF',
  stages: 3,
  levelReq: 23,
  tier: 3,
};

// Стартовые грядки (поле 5x5, центр)
export const START_PLOTS = [
  { x: 2, y: 2 },
  { x: 3, y: 2 },
  { x: 2, y: 3 },
  { x: 3, y: 3 },
];

// Цены обычных грядок (по порядку покупки): до 12-й +300, дальше примерно ×1.4.
// Вместе с 4 стартовыми это 20 обычных грядок.
export const PLOT_COSTS = [
  200, 400, 600, 800, 1000, 1300, 1600, 1900, 2200, 2500, 3000, 3500,
  4000, 4800, 6700, 9400,
];

// Цены золотых грядок, которые покупаешь клеткой (до 10 штук)
export const GOLDEN_COSTS = [150000, 350000, 1000000, 1500000, 2000000, 3000000, 4000000, 5000000, 6500000, 8000000];

// GOLDEN_MAX больше не используется: лимиты золотых (10 купленных + 10 улучшенных) заданы в game.js
export const GOLDEN_MAX = 10;

// Улучшение синей грядки до золотой: цена каждого следующего улучшения по порядку (до 10 штук)
export const GOLDEN_UPGRADE_BASE = [1250000, 1500000, 1750000, 2000000, 2500000, 3000000, 3500000, 4000000, 4500000, 5000000];
export const GOLDEN_UPGRADE_MULT = 1.1; // после 10-го улучшения до золотой цена растёт на 10% за каждое следующее

// ---------- Мифические грядки (улучшение золотой, открывается на 15 уровне) ----------
export const MYTHIC_LEVEL = 15;
export const MYTHIC_MAX = 30;
// Сколько мифических грядок можно иметь по уровню: [уровень, всего грядок]
export const MYTHIC_CAPS = [[MYTHIC_LEVEL, 10], [23, 20], [25, 30]];
// Три десятка по одной кривой: первый до 500M, второй до 600M, третий до 700M
export const MYTHIC_COSTS = [
  60000000, 80000000, 100000000, 130000000, 170000000, 220000000, 300000000, 360000000, 430000000, 500000000,
  510000000, 520000000, 530000000, 540000000, 550000000, 560000000, 570000000, 580000000, 590000000, 600000000,
  610000000, 620000000, 630000000, 640000000, 650000000, 660000000, 670000000, 680000000, 690000000, 700000000,
];
// Бонус к скорости роста соседям от мифической грядки (золотая даёт NEIGHBOR_BONUS)
export const MYTHIC_NEIGHBOR_BONUS = 0.25;

// Улучшение обычной грядки (даёт сажать тыкву и виноград): цена растёт с каждой улучшенной
export const PLOT_UPGRADE_BASE = 20000;
export const PLOT_UPGRADE_MULT = 1.15; // каждое следующее улучшение дороже в 1.15 раза

// Бонус к скорости роста от каждой золотой грядки рядом (0.15 = +15%)
export const NEIGHBOR_BONUS = 0.15;

export const UPGRADES = {
  speed: {
    id: 'speed',
    name: t('Удобрения'),
    description: t('Культуры растут быстрее'),
    icon: '⚡',
    baseCost: 40,
    costMultiplier: 3.3,
    maxLevel: 10,
    effectPerLevel: 0.15, // +15% к скорости роста за уровень
  },
  value: {
    id: 'value',
    name: t('Селекция'),
    description: t('Урожай продаётся дороже'),
    icon: '💎',
    baseCost: 60,
    costMultiplier: 3.5,
    maxLevel: 10,
    effectPerLevel: 0.20, // +20% к цене продажи за уровень
  },
  wisdom: {
    id: 'wisdom',
    name: t('Мудрость'),
    description: t('Больше опыта за каждый сбор урожая'),
    icon: '📘',
    levelReq: 13, // в магазине появляется с этого уровня
    baseCost: 1500000,
    costMultiplier: 1.9,
    maxLevel: 10,
    effectPerLevel: 0.10, // +10% к опыту за уровень
  },
  autoHarvest: {
    id: 'autoHarvest',
    name: t('Автосбор'),
    description: t('Сам собирает созревший урожай'),
    icon: '🧺',
    baseCost: 150,
    costMultiplier: 3.6,
    maxLevel: 5,
    delays: [0, 8, 6, 4, 2, 1], // через сколько секунд после созревания собирает (индекс = уровень)
  }
};

// Все культуры растут быстрее на четверть (время × 0.75). Поменяй число, чтобы ускорить или замедлить всё сразу
export const GROW_SCALE = 0.75;

// ---------- Здания (ставятся на поле рядом с грядками) ----------
// Порядок здесь = порядок в магазине
export const BUILDINGS = {
  coop: {
    id: 'coop',
    name: t('Курятник'),
    icon: '🐔',
    cost: 2000,
    levelReq: 3,
    desc: t('Несёт яйца: тапни по зданию и получи монеты'),
  },
  shop: {
    id: 'shop',
    name: t('Лавка'),
    icon: '🏪',
    cost: 28000,
    levelReq: 5,
    desc: t('Заказы покупателей: награда в 2 раза выше цены'),
  },
  apiary: {
    id: 'apiary',
    name: t('Пасека'),
    icon: '🐝',
    cost: 100000,
    levelReq: 6,
    desc: t('Пчела пролетает над полем: поймай её, и рост ускорится'),
  },
  scarecrow: {
    id: 'scarecrow',
    name: t('Пугало'),
    icon: '👨‍🌾',
    cost: 700000,
    levelReq: 7,
    desc: t('Шанс золотого урожая ×5 при каждом сборе'),
  },
  mill: {
    id: 'mill',
    name: t('Мельница'),
    icon: '🌾',
    cost: 3500000,
    levelReq: 11,
    desc: t('Каждый сбор урожая даёт на 50% больше опыта'),
  },
  
  // ---------- Здания позднего этапа ----------
  fountain: {
    id: 'fountain',
    name: t('Фонтан'),
    icon: '⛲',
    cost: 15000000,
    levelReq: 13,
    desc: t('Раз в 45 секунд появляется свиток: тапни по зданию и получи опыт'),
  },
  castle: {
    id: 'castle',
    name: t('Замок'),
    icon: '🏰',
    cost: 30000000,
    levelReq: 15,
    desc: t('Раз в минуту появляется сундук: тапни по замку и получи монеты'),
  },
  academy: {
    id: 'academy',
    name: t('Академия'),
    icon: '🎓',
    cost: 300000000,
    levelReq: 17,
    desc: t('Каждые 45 секунд включается на 10 секунд: рост культур ×2,5'),
  },
  observatory: {
    id: 'observatory',
    name: t('Обсерватория'),
    icon: '🔭',
    cost: 600000000,
    levelReq: 18,
    desc: t('Иногда падает звезда: поймай её и получи монеты и опыт'),
  },
  exchange: {
    id: 'exchange',
    name: t('Биржа'),
    icon: '📈',
    cost: 1000000000,
    levelReq: 20,
    desc: t('Весь урожай продаётся дороже на 33%'),
  },
  alchemist: {
    id: 'alchemist',
    name: t('Башня алхимика'),
    icon: '🧪',
    cost: 2000000000,
    levelReq: 22,
    desc: t('Раз в минуту на 15 секунд золотые и мифические грядки растут в 3 раза быстрее'),
  },
  wheel: {
    id: 'wheel',
    name: t('Космическое колесо'),
    icon: '🪐',
    cost: 5000000000,
    levelReq: 25,
    desc: t('Последняя цель игры! Раз в минуту салют и урожай ×2 на 20 секунд'),
  },
};

// ---------- Тайное здание (после Космического колеса) ----------
// В магазине карточка есть всегда, но под знаком вопроса: что внутри, игрок не знает.
// Купить можно, когда построено колесо (requires) и хватает денег. После покупки показываем раскрытие.
export const SECRET_BUILDING = {
  id: 'dragon',
  name: t('Гора дракона'),
  icon: '🐉',
  cost: 25000000000,
  requires: 'wheel',
  hiddenName: t('Тайна'),
  hiddenDesc: t('Никто не знает, что скрыто за этой ценой...'),
  desc: t('Раз в 45 секунд над полем пролетает дракон: поймай его и получи монеты и опыт'),
};

// Башня времени (после Горы дракона): тапни по ней, и все растущие посевы мгновенно созреют.
export const SECRET_TOWER = {
  id: 'tower',
  name: t('Башня времени'),
  icon: '⏳',
  cost: 50000000000,
  hiddenName: t('Тайна'),
  hiddenDesc: t('Говорят, там время идёт иначе...'),
  desc: t('Раз в 90 секунд тапни по башне: все растущие посевы мгновенно созревают'),
  interval: 90, // секунд между включениями
};

// Звёздные врата (после Башни времени): из врат в пруду выплывает космический кит и роняет звёзды.
export const SECRET_GATE = {
  id: 'gate',
  name: t('Звёздные врата'),
  icon: '🐋',
  cost: 200000000000,
  hiddenName: t('Тайна'),
  hiddenDesc: t('Дальше только звёзды...'),
  desc: t('Раз в 75 секунд из врат выплывает космический кит и роняет звёзды: лови их, получай монеты и опыт'),
  interval: 75,      // секунд между выходами кита
  flySeconds: 15,    // сколько кит плывёт над полем
  stars: 12,         // сколько звёзд он роняет
  starSeconds: 10,   // монеты за звезду = столько секунд твоего дохода (минимум 2 цены лучшей культуры)
  starHarvests: 8,   // опыт за звезду = опыт за столько сборов
  starLife: 8,       // сколько секунд звезда ждёт, пока её поймают
};

// Улучшение зданий: сколько уровней и цена каждого следующего (в ценах самого здания: 2-й уровень ×2, 3-й ×5)
export const BUILDING_LEVEL_MAX = 3;
export const BUILDING_LEVEL_COSTS = [2, 5];

export const BUILDING_SETTINGS = {
  castleInterval: 60,   // секунд до нового сундука
  castleSeconds: 8,     // награда сундука = столько секунд твоего дохода
  fountainInterval: 45, // пауза между включениями Академии (рост культур)
  fountainDuration: 10, // сколько секунд работает Академия
  fountainMult: 2.5,    // во сколько раз быстрее растут культуры
  wheelInterval: 60,    // пауза между салютами
  wheelDuration: 20,    // сколько секунд действует бонус
  wheelMult: 2,         // урожай за сбор ×2
  eggInterval: 17,   // секунд до нового яйца
  eggSeconds: 3,     // награда за яйцо = столько секунд твоего дохода (за последнюю минуту)
  goldenEggBonus: 5000, // золотое яйцо: бонус, бывает один раз за игру
  goldenEggWithin: 10,  // золотое яйцо попадётся среди первых N яиц
  eggMax: 3,         // сколько яиц копится
  orderInterval: 25, // секунд до нового заказа в лавке
  orderMax: 2,       // сколько заказов одновременно
  orderPool: 3,      // заказы берутся из N лучших культур, которые ты можешь вырастить
  orderQtyMin: 3,    // сколько штук в заказе: от
  orderQtyMax: 5,    // ... до
  orderBonus: 2,     // награда за заказ = цена урожая × это число
  beeInterval: 20,   // секунд между пчёлами
  beeBoost: 5,       // на сколько секунд ускоряет рост при поимке
  goldenChance: 0.0625, // шанс золотого урожая на 1 уровне (6,25%); на 3 уровне 12,5%, это примерно +50% к выручке
  millXp: 0.5,        // +50% опыта за каждый сбор
  barnBonus: 0.1,    // +10% к цене продажи
  levelPower: 0.5,   // каждый уровень здания усиливает его эффект на +50% (уровень 3 = ×2)
  academyInterval: 45,  // секунд до нового свитка у Фонтана
  academyHarvests: 25,  // (Фонтан) награда свитка = опыт за столько сборов лучшей культуры
  observatoryInterval: 50, // секунд между падающими звёздами
  starSeconds: 20,      // монеты за звезду = столько секунд твоего дохода
  starHarvests: 10,     // опыт за звезду = опыт за столько сборов
  exchangeBonus: 0.33,   // биржа: +30% к цене продажи
  alchemistInterval: 60, // пауза между включениями башни алхимика
  alchemistDuration: 15, // сколько секунд она работает
  alchemistMult: 3,      // во сколько раз быстрее растут золотые и мифические грядки
  dragonInterval: 45,    // секунд между полётами дракона
  dragonSeconds: 30,     // монеты за дракона = столько секунд твоего дохода (минимум 3 цены лучшей культуры)
  dragonHarvests: 40,    // опыт за дракона = опыт за столько сборов
};
// Декор: только красота (опыта и монет не даёт), ставится сам по карте. Цена примерно в 15 раз ниже здания того же уровня.
export const DECOR = [
  { id: 'bench',     name: t('Скамейка'),        desc: t('Присесть и посмотреть на грядки'),         levelReq: 5,  cost: 2000 },
  { id: 'flowers',   name: t('Клумба'),          desc: t('Цветы всех цветов радуги'),                levelReq: 6,  cost: 6000 },
  { id: 'mailbox',   name: t('Почтовый ящик'),   desc: t('Для писем от соседей-фермеров'),           levelReq: 7,  cost: 45000 },
  { id: 'birdhouse', name: t('Скворечник'),      desc: t('В нём живёт маленькая птичка'),            levelReq: 9,  cost: 100000 },
  { id: 'lantern',   name: t('Фонарь'),          desc: t('Тёплый огонёк у фермы'),                   levelReq: 11, cost: 230000 },
  { id: 'flags',     name: t('Гирлянда флажков'), desc: t('Праздник каждый день'),                   levelReq: 13, cost: 1000000 },
  { id: 'fountain',  name: t('Фонтанчик'),       desc: t('Журчит и блестит на солнце'),              levelReq: 15, cost: 2000000 },
  { id: 'tree',      name: t('Ёлочка'),          desc: t('С огоньками, как в праздник'),             levelReq: 17, cost: 20000000 },
];