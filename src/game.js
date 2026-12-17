import { sound } from './audio.js';
import { sdk } from './sdk.js';
import { installExtras } from './extras.js';
import { installFruitIcons } from './fruiticons.js';
import { makeFruitSprite, FRUIT_SPRITE_IDS } from './sprites.js';
import { CROPS, START_PLOTS, PLOT_COSTS, GOLDEN_COSTS, GOLDEN_UPGRADE_BASE, GOLDEN_UPGRADE_MULT, MYTHIC_LEVEL, MYTHIC_MAX, MYTHIC_CAPS, MYTHIC_COSTS, MYTHIC_NEIGHBOR_BONUS, BUILDING_LEVEL_MAX, BUILDING_LEVEL_COSTS, PLOT_UPGRADE_BASE, PLOT_UPGRADE_MULT, NEIGHBOR_BONUS, GROW_SCALE, BUILDINGS, BUILDING_SETTINGS, UPGRADES, SECRET_BUILDING, SECRET_TOWER, SECRET_GATE, DECOR } from './data.js';
import { t, decimal, lang, saveLang } from './i18n.js';
// В некоторых функциях ниже есть своя локальная переменная t (башня, дракон), там перевод вызываем как tr(), иначе будет ошибка
const tr = t;

// Опыт, нужный для каждого уровня (индекс = уровень)
// Опыт за сбор зависит от времени роста культуры (см. xpOf). Нужно для каждого уровня (индекс = уровень)
const LEVEL_XP = [0, 0, 8, 24, 48, 104, 200, 480, 1270, 2150, 3200, 4300, 5600, 6800, 8100, 9500,
  13250, 17750, 23750, 31250, 40250, 50750, 62750, 77750, 94250, 115250];
// Уровни без нового плода или здания: на них игрок получает сундук монет
const LEVEL_CHESTS = [21, 24];
const MAX_LEVEL = LEVEL_XP.length - 1;
// Перед выпуском игры поставь false: отключит служебные адреса ?reset и ?win
const DEV_TOOLS = false;
const AD_BONUS_SECONDS = 60; // длительность бонуса за рекламу (x2 доход + автосбор)
const FULLSCREEN_AD_INTERVAL = 8 * 60;
const MAX_SPAN = 8;   // ферму можно строить в любую сторону, но рамка вокруг всего не больше 8x8 клеток
const COORD_LIMIT = 30; // защита от «битых» координат в сохранении
const BASE = 96;      // базовый размер грядки при рисовании (дальше масштабируется)
const SAVE_VERSION = 3;
const MAX_DPR = 2;   // на телефонах рисуем в 1x–2x разрешении экрана (3 даст чуть чётче, но тяжелее для слабых телефонов)
const GROW_TAP_MAX = 2; // сколько раз за один рост тап по ростку приносит монету
const EMOJI_FONT = "'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";

// Золотые грядки: два отдельных лимита.
// Можно КУПИТЬ клеткой до 10 золотых и ещё УЛУЧШИТЬ до золотых до 10 синих (обычных) грядок.
// Итого на поле: 20 обычных (из них до 10 золотых по улучшению) + до 10 купленных золотых = 30 грядок.
const GOLDEN_BOUGHT_MAX = 10;
const GOLDEN_CONV_MAX = 10;
// Если в data.js цен золотых грядок меньше 10, недостающие берутся отсюда (поменяй цифры как нужно)
const GOLDEN_EXTRA_COSTS = [5000000, 7000000, 9500000, 13000000, 18000000];
const GOLDEN_PRICES = GOLDEN_COSTS.length >= GOLDEN_BOUGHT_MAX
  ? GOLDEN_COSTS
  : [...GOLDEN_COSTS, ...GOLDEN_EXTRA_COSTS].slice(0, GOLDEN_BOUGHT_MAX);

// Быстрые цели идут по порядку. stat: harvested, earned, upgrades, plots (накопительно за всё время)
// или текущее состояние: level, buildings, golden, mill, late. target: сколько нужно, reward: монеты.
const QUESTS = [
  { stat: 'plots', target: 1, reward: 150, text: t('Купи 1 грядку') },
  { stat: 'harvested', target: 30, reward: 200, text: t('Собери 30 урожаев') },
  { stat: 'earned', target: 500, reward: 300, text: t('Заработай 500 монет') },
  { stat: 'plots', target: 3, reward: 500, text: t('Купи 3 грядки') },
  { stat: 'upgrades', target: 1, reward: 400, text: t('Купи первое улучшение') },
  { stat: 'harvested', target: 100, reward: 800, text: t('Собери 100 урожаев') },
  { stat: 'earned', target: 3000, reward: 1200, text: t('Заработай 3000 монет') },
  { stat: 'plots', target: 6, reward: 2000, text: t('Купи 6 грядок') },
  { stat: 'buildings', target: 1, reward: 2500, text: t('Построй первое здание') },
  { stat: 'level', target: 6, reward: 4000, text: t('Достигни 6 уровня') },
  { stat: 'harvested', target: 250, reward: 5000, text: t('Собери 250 урожаев') },
  { stat: 'earned', target: 25000, reward: 8000, text: t('Заработай 25000 монет') },
  { stat: 'upgrades', target: 5, reward: 12000, text: t('Купи 5 улучшений') },
  { stat: 'plots', target: 12, reward: 18000, text: t('Купи 12 грядок') },
  { stat: 'level', target: 9, reward: 35000, text: t('Достигни 9 уровня') },
  { stat: 'earned', target: 250000, reward: 60000, text: t('Заработай 250 тысяч монет') },
  { stat: 'buildings', target: 3, reward: 100000, text: t('Построй 3 здания') },
  { stat: 'golden', target: 1, reward: 250000, text: t('Получи золотую грядку') },
  { stat: 'earned', target: 3000000, reward: 500000, text: t('Заработай 3 млн монет') },
  { stat: 'mill', target: 1, reward: 1000000, text: t('Построй мельницу') },
  { stat: 'earned', target: 20000000, reward: 3000000, text: t('Заработай 20 млн монет') },
  { stat: 'late', target: 1, reward: 5000000, text: t('Построй замок, фонтан или колесо') },
  { stat: 'earned', target: 100000000, reward: 6000000, text: t('Заработай 100 млн монет') },
  { stat: 'mythic', target: 1, reward: 20000000, text: t('Получи мифическую грядку') },
  { stat: 'level', target: 20, reward: 30000000, text: t('Достигни 20 уровня') },
  { stat: 'earned', target: 1000000000, reward: 60000000, text: t('Заработай 1 млрд монет') },
  { stat: 'mythic', target: 5, reward: 150000000, text: t('Получи 5 мифических грядок') },
  { stat: 'earned', target: 5000000000, reward: 300000000, text: t('Заработай 5 млрд монет') },
  { stat: 'level', target: 25, reward: 500000000, text: t('Достигни 25 уровня') },
  { stat: 'mythic', target: 10, reward: 1000000000, text: t('Получи 10 мифических грядок') },
];


// Детерминированный генератор случайных чисел: фон каждый раз рисуется одинаково
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Как выглядит растущая культура: kind задаёт форму, цвета свои у каждой
const GROWTH = {
  wheat: { kind: 'stalk', leaf: '#52b788', dark: '#2d6a4f', fruit: '#f6e05e' },
  carrot: { kind: 'root', leaf: '#4cc25c', dark: '#2d8a3a', fruit: '#f08a1c' },
  tomato: { kind: 'bush', leaf: '#4cae4f', dark: '#2d7a38', fruit: '#e74c3c' },
  corn: { kind: 'tall', leaf: '#6fcf5a', dark: '#3f9a3a', fruit: '#f1c40f' },
  strawberry: { kind: 'low', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#ff4757' },
  watermelon: { kind: 'vine', leaf: '#2f9e44', dark: '#1f6b30', fruit: '#3ec96b', stripe: '#1f8a3f', light: '#9af5b3' },
  pumpkin: { kind: 'vine', leaf: '#4cae4f', dark: '#2d7a38', fruit: '#f08a1c', stripe: '#c4640f', light: '#ffc266' },
  grapes: { kind: 'grape', leaf: '#5fb85a', dark: '#2f7a38', fruit: '#8e44ad', light: '#c58be0' },
  apple: { kind: 'magic', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#f2b600' },
  peach: { kind: 'magic', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#ff8fa0' },
  dragon: { kind: 'magic', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#e0267a' },
  phoenix: { kind: 'magic', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#ff7a1a' },
  star: { kind: 'magic', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#6f45d9' },
  pear: { kind: 'magic', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#e8c33a' },
  pineapple: { kind: 'magic', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#f5a623' },
  galactic: { kind: 'magic', leaf: '#3fa34d', dark: '#2d7a38', fruit: '#4d9fff' },
};

// Свечение вокруг созревших мифических плодов: цвет сияния и искр
const AURA = {
  galactic: { inner: '120, 200, 255', outer: '60, 40, 200', sparks: ['#9fe6ff', '#ffffff'] },
  phoenix: { inner: '255, 170, 40', outer: '255, 90, 20', sparks: ['#ffd23f', '#ffffff'] },
  star: { inner: '160, 130, 255', outer: '60, 40, 200', sparks: ['#c9b8ff', '#ffffff'] },
};

// Пиксельные спрайты зданий 32x32: каждая буква это цвет, точка это пусто
const BUILDING_PAL = {"x": "rgba(0,0,0,0.22)", "k": "#2e1a0e", "w": "#c8844a", "W": "#e0a766", "d": "#8a5a2b", "D": "#5a3818", "r": "#d9442e", "R": "#a82a1c", "q": "#ff7a5c", "h": "#ffffff", "g": "#e6e6e0", "G": "#b8b8b0", "s": "#a8adb5", "S": "#7c828c", "t": "#d0d4da", "T": "#555b66", "b": "#3b8fe0", "B": "#2468b0", "c": "#7cc4ff", "C": "#d6f0ff", "y": "#ffd23f", "Y": "#e0a81c", "z": "#fff3a0", "o": "#f08a1c", "O": "#c4640f", "n": "#4cae4f", "N": "#2d7a38", "m": "#8be0a0", "a": "#e8c872", "A": "#b89440", "e": "#e8c98a", "E": "#c9a05a", "p": "#8e44ad", "i": "#ff8fa3", "K": "#1a1a1a", "u": "#6b4423"};
const BUILDING_ART = {
  coop: [
    '................................',
    '................................',
    '................................',
    '................................',
    '.............kkkkkkk............',
    '...........kkqRRRRRRk...........',
    '.........kkqrrrrrrrrrkk.........',
    '.......kkqRRRRRRRRRRRRRkk.......',
    '......kqrrrrrrrrrrrrrrrrrk......',
    '....kkqRRRRRRRRRRRRRRRRRRRkk....',
    '..kkqrrrrrrrrrrrrrrrrrrrrrrrkk..',
    '.kqRRRRRRRRRRRRRRRRRRRRRRRRRRRk.',
    'kqrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk',
    'kRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRk',
    'krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk',
    'kkRRRRRRRRRRRRRRRRRRRRRRRRRRRRkk',
    '..kkkkkwwdwwdwwdwwdwwdwwwkkkkk..',
    '......kwwdwwdwDDDDdwwdwwwk......',
    '......kwwydydDDDDDDwwdwwwk......',
    '......kwwddddDDDDDDwwdwwwk.kk...',
    '......kwwydydDDKKDDwwdwwwkkrrk..',
    '......kwwdwwdDKKKKDwwdwwwkhrhk..',
    '...kkkkwwdwwdDKKKKDwwdgghhhhKok.',
    '..kaaaawwdwwdDKKKKDwwdgghhhhkk..',
    '.kaaaaAawdwwdDKKKKDwwdhhhhhhk...',
    '.kaAaaaawdwwdDKKKKDwwdhhoohhk...',
    '.kaaaAaaSSSSSDKKKKDSSSShoohk....',
    '.kaaaaaaTTTTTddddddTTTTTookx....',
    '..kkkkkkkkkkkkkkkkkkkkkkkkxxx...',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxx...',
    '.......xxxxxxxxxxxxxxxxxx.......',
    '................................',
  ],
  shop: [
    '................................',
    '................................',
    '................................',
    '................................',
    '...kkkkkkkkkkkkkkkkkkkkkkkkk....',
    '..kRRRRRRRRRRRRRRRRRRRRRRRRRkk..',
    '..krrrhhhrrrhhhrrrhhhrrrhhhrrrk.',
    '..krrrhhhrrrhhhrrrhhhrrrhhhrrrk.',
    '..krrrhhhrrrhhhrrrhhhrrrhhhrrrk.',
    '..krrrhhhrrrhhhrrrhhhrrrhhhrrrk.',
    '..krrrhhhrrrhhhrrrhhhrrrhhhrrrk.',
    '..krrrhhhrrrhhhrrrhhhrrrhhhrrrk.',
    '...krkkhkkrkkhDkrkDhkkrkkhkkrk..',
    '....kddWWWWWAADAAADAWWWWWddkk...',
    '....kddWWWrWaaaYYaaaWWWWnddk....',
    '....krhrrhrraaaYzaaamnnmnndk....',
    '....krrrrrrraaaaaaaannnnnndk....',
    '....krrrrrrrooooooonnnnnnndk....',
    '....kddddddddddddddddddddddk....',
    '...kWWWWWWWWWWWWWWWWWWWWWWWWk...',
    '...kWWWWWWWWWWWWWWWWWWWWWWWWk...',
    '...kwwwwwwdwwwwwwwwwwdwwwwwwk...',
    '...kwwwwwwdwwwwwwwwwwdwwwwwwk...',
    '...kwwwwwwdwwwwwwwwwwdwwwwwwk...',
    '...kwwwwwwdwwwwwwwwwwdwwwwwwk...',
    '...kwwwwwwdwwwwwwwwwwdwwwwwwk...',
    '...kDDDDDDDDDDDDDDDDDDDDDDDDk...',
    '..kTTTTTTTTTTTTTTTTTTTTTTTTTTk..',
    '..xkkkkkkkkkkkkkkkkkkkkkkkkkkx..',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxx...',
    '......xxxxxxxxxxxxxxxxxxxx......',
    '................................',
  ],
  apiary: [
    '................................',
    '................................',
    '................................',
    '................................',
    '...........k.k..................',
    '..........kCkCk.................',
    '..........kyKyk.................',
    '.....kkkkkkyyyk.k.k.............',
    '....kddddddddk.kCkCk..k.k.......',
    '...kkddddddddkkkyKyk.kCkCk......',
    '..kWWWWWWWWWWWWkyyykkkyKykk.k...',
    '..kddddddddddddkkkkdddyyydCkCk..',
    '..kddddddddddddk.kkdddddddyKyk..',
    '...kzzzzzzzzzzk.kWWWWWWWWWyyyk..',
    '...kyyyyyyyyyyk.kddddddddddddk..',
    '...kyyyyyyyyyyk.kddddddddddddk..',
    '...kyyyyyyyyyyk..kzzzzzzzzzzk...',
    '...kOOOOOOOOOOk..kyyyyyyyyyyk...',
    '...kyyyyyyyyyyk..kyyyyyyyyyyk...',
    '...kYYYYYYYYYYk..kyyyyyyyyyyk...',
    '...kYYYYYYYYYYk..kOOOOOOOOOOk...',
    '...kYYYKKKKYYYk..kyyyyyyyyyyk...',
    '...kOOOOOOOOOOk..kYYYYYYYYYYk...',
    '....kDDkkkkDDk...kYYYYYYYYYYk...',
    '....kDDk..kDDk...kYYYKKKKYYYk...',
    '..k.kDDk..kDDkkk.kOOOOOOOOOOk.k.',
    '.kik.kk..xxkkkypkxkDDkkkkDDk.kik',
    '.knkxxxxxxxxxknnkxkDDkxxkDDk.knk',
    '.kNkxxxxxxxxxkNNkxkDDkxxkDDkxkNk',
    '..kxxxxxxxxxxxkkxxxkkxxxxkkxx.k.',
    '.......xxxxxxxxxxxxxxxxxx.......',
    '................................',
  ],
  scarecrow: [
    '................................',
    '............kkkkkkkk............',
    '...........kzzzzzzzzk...........',
    '...........kaaaaaaaak...........',
    '........kkkkaaaaaaaakkkk........',
    '.......kddddrrrrrrrrddddk.......',
    '.......kddddddddddddddddk.......',
    '........kkkddddddddddkkk........',
    '...........keeeeeeeek...........',
    '...........keeKeeeKek...........',
    '...........keeKKeKKek...........',
    '...kkkk....kEEKEEEKEk...........',
    '..koKKKk....keKKKKKk......k.k...',
    '.kaKKKKKkkkkkkeeeekkkkkkkkakak..',
    '.kaaaWWWWWWWWWWWWWWWWWWWWWaaak..',
    '.kaaadddddddddddddddddddddaaak..',
    '.kaaakkkkkkBBBBBBBBBBkkkkkaaak..',
    '..kak.....kBBBBBBBBBBk....kak...',
    '...k......kbbbbBBbyyyk.....k....',
    '..........kbbbbBBbyYyk..........',
    '..........kBBBBBBByyyk..........',
    '..........kbbbbBBbbbbk..........',
    '..........kbrrrBBbbbbk..........',
    '..........kbrRrBBbbbbk..........',
    '..........kbrrrBBbbbbk..........',
    '..........kaaaaaaaaaak..........',
    '..........kaaaaaaaaaak..........',
    '......xxxxxkakaWdkakakxxxx......',
    '.....xxxxxxxkxkkkxkxkxxxxxx.....',
    '......xxxxxxxxxxxxxxxxxxxx......',
    '.........xxxxxxxxxxxxxx.........',
    '................................',
  ],
  mill: [
    '................................',
    '................................',
    '................................',
    '...............kk...............',
    '..............kqrk..............',
    '.............kqRRRk.............',
    '............kqrrrrrk............',
    '...........kqRRRRRRRk...........',
    '..........kqrrrrrrrrrk..........',
    '.........kqRRRRDDRRRRRk.........',
    '........kqrrrrDyyDrrrrrk........',
    '.......kqRRRRRRDDRRRRRRRk.......',
    '........kkEgggEgggEgGGkk........',
    '.........kggggggggggGGk.........',
    '.........kggggggggggGGk.........',
    '........kggECCgEgggCCGGk........',
    '........kgggccgggggccGGk........',
    '........kgggccgggggccGGk........',
    '.......kEgggEgggEgggEgGGk.......',
    '.......kgggggggDDDggggGGk.......',
    '.......kggggggDDDDDgggGGk.......',
    '.......kggEgggDDDDDgggEGGk......',
    '......kgggggggDDDDDggggGGk......',
    '......kgggggggDDDDDggggGGk......',
    '......kEgggEggDDDDDEgggEGk......',
    '.....kggggggggDDDDDgggggGGk.....',
    '.....kgggggggddddddgggggGGk.....',
    '....kSSSSSSSSSSSSSSSSSSSSSSk....',
    '...xxkkkkkkkkkkkkkkkkkkkkkkxx...',
    '...xxxxxxxxxxxxxxxxxxxxxxxxxx...',
    '......xxxxxxxxxxxxxxxxxxxx......',
    '................................',
  ],
  castle: [
    '....kDrrrk................kDrrrk',
    '....kDrrrk................kDrrrk',
    '...kbDkkk................kbDkkk.',
    '..kBBBBk................kBBBBk..',
    '..kbbbbk................kbbbbk..',
    '.kBBBBBBk..............kBBBBBBk.',
    'kbbbbbbbbk............kbbbbbbbbk',
    'kBBBBBBBBk............kBBBBBBBBk',
    'bbbbbbbbbbk..........kbbbbbbbbbb',
    'kBBBBBBBBk..kk..kk..kkkBBBBBBBBk',
    '.ktttttSttkkttkkttkkttkktttttSk.',
    '.kssssssttkkttkkttkkttkkssssssk.',
    '.ktttttStttttttttttttttttttttSk.',
    '.kttKKtStttttttyytttttttttKKtSk.',
    '.kttKKtSssssssszzsssssssttKKtSk.',
    '.kssKKssssSSSsSyysSSSsSSssKKssk.',
    '.kttKKtSsssKKsDDDDsKKsssttKKtSk.',
    '.ktttttSsssKKDSDSDSKKssstttttSk.',
    '.ktttttSsssKKDSDSDSKKssstttttSk.',
    '.kssssssSSSsSDSDSDSsSSSsssssssk.',
    '.ktttttSsssssDSDSDSssssstttttSk.',
    '.ktttttSsssssSSSSSSssssstttttSk.',
    '.ktttttSsssssDSDSDSssssstttttSk.',
    '.kssssssssSSSDSDSDSSSsSSssssssk.',
    '.ktttttSsssssSSSSSSssssstttttSk.',
    '.ktttttSsssssDSDSDSssssstttttSk.',
    '.ktttttSsssssDSDSDSssssstttttSk.',
    'kTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTk',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.',
    '.....xxxxxxxxxxxxxxxxxxxxxx.....',
    '................................',
  ],
  fountain: [
    '................................',
    '................................',
    '................................',
    '...............kk...............',
    '..............kyyk..............',
    '.............kyzyyk.............',
    '..............kyyk..............',
    '..............kCCk..............',
    '..............kCCk..............',
    '..............kCCk..............',
    '..........kkkksCCskkkk..........',
    '.........ksscccCCcccssk.........',
    '........kscccccCCcccccsk........',
    '........kssccccccccccssk........',
    '.........kssssssssssssk.........',
    '..........kkkksssskkkk..........',
    '.........kkkkktttSkkkkk.........',
    '......kkkssssstttSssssskkk......',
    '....kksssbcccctttScbbbbssskk....',
    '...kssbccccccctttSccccbbbbssk...',
    '..ksbbcccCCCCCtttScccccbbbbbsk..',
    '.kssbbcccccccctttScccccbbbbbssk.',
    '.kssbbbcccccccccccccccbbbbbbssk.',
    '.kssbbbbbbcccccccccbbbbbbbbbssk.',
    '.kTsssbbbbbbbbbbbbbbbbbbbbsssTk.',
    '..kTTssssbbbbbbbbbbbbbbssssTTk..',
    '...kTTTssssssssssssssssssTTTk...',
    '....kkTTTTTssssssssssTTTTTkk....',
    '..xxxxkkkTTTTTTTTTTTTTTkkkxxxx..',
    '..xxxxxxxkkkkkkkkkkkkkkxxxxxxx..',
    '.....xxxxxxxxxxxxxxxxxxxxxx.....',
    '................................',
  ],
  wheel: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '..............kkkk..............',
    '.............kYYYYk.............',
    '.............kYzzYk.............',
    '.............kYzzYDk............',
    '.............kYYYYDDk...........',
    '............kDdDkkdDDk..........',
    '............kDdDkkdDDk..........',
    '...........kDdDk..kdDDk.........',
    '..........kDDdk...kdDDDk........',
    '.........kDDdDk....kdDDDk.......',
    '.........kDDdk.....kdDDDk.......',
    '........kDDdk.......kdDDDk......',
    '.......kDDDdk.......kdkDDDk.....',
    '.......kDDdk.........kdDDDk.....',
    '...kkkkDDDdkkkkkkkkkkkdkDDDkk...',
    '..kTSSSSSSSSSSSSSSSSSSSSSSSSTk..',
    '..xkkkkDDkkkkkkkkkkkkkkkkkDDkx..',
    '..xxxxxkkxxxxxxxxxxxxxxxxxkkxx..',
    '......xxxxxxxxxxxxxxxxxxxx......',
    '................................',
  ],
};

// Значки кнопок рисуются пикселями (эмодзи в разных системах стоят в кнопке по-разному)
const ICON_PAL = { k: '#2e1a0e', s: '#b0b5bd', S: '#6e747e', t: '#eef1f5', r: '#d9442e', R: '#a0281c', w: '#ffffff' };
const ICONS = {
  cart: [
    '................',
    'kkk.............',
    'sSSk............',
    '.kSkkkkkkkkkkkk.',
    '..kSkrrrrrrrrrk.',
    '..kSkrRrRrRrRrk.',
    '..kSkrrrrrrrrrk.',
    '...kSkRRRRRRRk..',
    '...kSSkkkkkkk...',
    '....kSSSSSSSk...',
    '....kkkk.kkkk...',
    '....kttk.kttk...',
    '....kttk.kttk...',
    '....kkkk.kkkk...',
    '................',
    '................',
  ],
  gear: [
    '......kkk.......',
    '...kkkssskkk....',
    '..ksskssskssk...',
    '.kssssssssssSk..',
    '.ksssssssssSSk..',
    '.kkssttkssSSkk..',
    'kssssttkkSSSSSk.',
    'ksssskk..kSSSSk.',
    'ksssssk.kSSSSSk.',
    '.kksssSkSSSSkk..',
    '.ksssSSSSSSSSk..',
    '.kssSSSSSSSSSk..',
    '..kSSkSSSkSSk...',
    '...kkkSSSkkk....',
    '......kkk.......',
    '................',
  ],
  target: [
    '....kkkrkkk.....',
    '...krrrrrrrk....',
    '..krrrwwwrrrk...',
    '.krrwwwwwwwrrk..',
    'krrwwwrrrwwwrrk.',
    'krrwwrrrrrwwrrk.',
    'krwwrrwwwrrwwrk.',
    'rrwwrrwwwrrwwrrk',
    'krwwrrwwwrrwwrk.',
    'krrwwrrrrrwwrrk.',
    'krrwwwrrrwwwrrk.',
    '.krrwwwwwwwrrk..',
    '..krrrwwwrrrk...',
    '...krrrrrrrk....',
    '....kkkrkkk.....',
    '.......k........',
  ],
};

function iconUrl(name) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const g = c.getContext('2d');
  const rows = ICONS[name];
  // Границы рисунка: чтобы значок стоял ровно по центру кнопки, сдвигаем его в середину
  let x0 = 16;
  let x1 = -1;
  let y0 = 16;
  let y1 = -1;
  rows.forEach((row, y) => {
    for (let x = 0; x < 16; x++) {
      if (ICON_PAL[row[x]]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
  });
  const ox = Math.floor((16 - (x1 - x0 + 1)) / 2) - x0;
  const oy = Math.floor((16 - (y1 - y0 + 1)) / 2) - y0;
  rows.forEach((row, y) => {
    for (let x = 0; x < 16; x++) {
      const col = ICON_PAL[row[x]];
      if (col) {
        g.fillStyle = col;
        g.fillRect(x + ox, y + oy, 1, 1);
      }
    }
  });
  return c.toDataURL();
}

// Пиксельные иконки магазина 16x16 (грядки и улучшения). Рисуются кодом, картинки не нужны.
function shopIconUrl(name) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const g = c.getContext('2d');
  const r = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  // фигура из строк [y, x от, x до] с тёмным контуром
  const shape = (rows, fill, line) => {
    const set = new Set();
    rows.forEach(([y, a, b]) => { for (let x = a; x <= b; x++) set.add(`${x},${y}`); });
    set.forEach((k) => {
      const [x, y] = k.split(',').map(Number);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        if (!set.has(`${x + dx},${y + dy}`)) r(x + dx, y + dy, 1, 1, line);
      });
    });
    set.forEach((k) => {
      const [x, y] = k.split(',').map(Number);
      r(x, y, 1, 1, fill);
    });
  };
  const PAL = {
    wood: ['#4a2c14', '#8d5b36', '#c08a54'],
    stone: ['#3d4d5e', '#8fa3b8', '#c8d8e8'],
    gold: ['#7a4d00', '#e0a81c', '#ffe68a'],
    myth: ['#1b0f4a', '#6f45d9', '#c9b8ff'],
  };
  // грядка с ростком; значок в правом нижнем углу: плюс (купить) или стрелка вверх (улучшить)
  const plot = (pal, badge, badgeColor) => {
    r(1, 1, 14, 14, pal[0]);
    r(2, 2, 12, 12, pal[1]);
    r(2, 2, 12, 1, pal[2]);
    r(2, 2, 1, 12, pal[2]);
    r(3, 3, 10, 10, '#2e1b0e');
    r(4, 4, 8, 8, '#5b3a22');
    r(4, 6, 8, 1, '#7a4f2d');
    r(4, 9, 8, 1, '#7a4f2d');
    r(4, 11, 8, 1, '#7a4f2d');
    r(7, 7, 2, 4, '#2d7a38');
    r(5, 6, 3, 2, '#4cc25c');
    r(8, 5, 3, 2, '#4cc25c');
    r(5, 6, 1, 1, '#8be0a0');
    r(9, 5, 1, 1, '#8be0a0');
    if (pal === PAL.gold) {
      r(4, 4, 1, 1, '#fff3a0');
      r(11, 4, 1, 1, '#fff3a0');
    }
    r(9, 9, 7, 7, '#2e1a0e');
    r(10, 10, 5, 5, badgeColor);
    if (badge === 'plus') {
      r(12, 11, 1, 3, '#ffffff');
      r(11, 12, 3, 1, '#ffffff');
    } else {
      r(12, 11, 1, 4, '#ffffff');
      r(11, 12, 1, 1, '#ffffff');
      r(13, 12, 1, 1, '#ffffff');
    }
  };

  if (name === 'plot') plot(PAL.wood, 'plus', '#2ed573');
  else if (name === 'golden') plot(PAL.gold, 'plus', '#2ed573');
  else if (name === 'plotup') plot(PAL.stone, 'up', '#2d98da');
  else if (name === 'goldup') plot(PAL.gold, 'up', '#ff8c1a');
  else if (name === 'mythup') plot(PAL.myth, 'up', '#b06bff');
  else if (name === 'wisdom') {
    // книга мудрости
    shape([[3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 3, 12]], '#3b8fe0', '#1e3a6a');
    r(3, 3, 1, 10, '#2468b0');
    r(4, 4, 8, 8, '#2d78d0');
    r(4, 4, 8, 1, '#7cc4ff');
    r(6, 6, 4, 4, '#ffd23f');
    r(7, 5, 2, 6, '#ffd23f');
    r(5, 7, 6, 2, '#ffd23f');
    r(7, 7, 2, 2, '#fff3a0');
    r(12, 1, 1, 3, '#ffffff');
    r(11, 2, 3, 1, '#ffffff');
  } else if (name === 'speed') {
    // мешок удобрения с молнией
    shape([[3, 6, 9], [4, 4, 11], [5, 4, 11], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 4, 11], [10, 4, 11], [11, 4, 11], [12, 4, 11], [13, 4, 11]], '#e8c98a', '#5a3818');
    r(5, 3, 6, 1, '#b89440');
    r(5, 7, 6, 5, '#4cae4f');
    r(5, 7, 6, 1, '#8be0a0');
    [[8, 7, 2, 1], [7, 8, 2, 1], [6, 9, 4, 1], [7, 10, 2, 1], [6, 11, 2, 1]].forEach(([x, y, w, h]) => r(x, y, w, h, '#ffd23f'));
    r(12, 1, 1, 3, '#ffffff');
    r(11, 2, 3, 1, '#ffffff');
  } else if (name === 'value') {
    // самоцвет
    shape([[4, 6, 9], [5, 4, 11], [6, 3, 12], [7, 3, 12], [8, 4, 11], [9, 5, 10], [10, 6, 9], [11, 7, 8]], '#4cc9f0', '#1e3a6a');
    r(6, 4, 4, 1, '#9ae8ff');
    r(4, 5, 8, 1, '#9ae8ff');
    r(3, 7, 10, 1, '#2d7fd6');
    r(9, 8, 3, 1, '#2d7fd6');
    r(8, 9, 2, 1, '#2d7fd6');
    r(5, 6, 2, 1, '#ffffff');
    r(12, 1, 1, 3, '#ffffff');
    r(11, 2, 3, 1, '#ffffff');
  } else if (name === 'autoHarvest') {
    // корзина с урожаем
    r(4, 2, 3, 2, '#4cc25c');
    r(5, 4, 2, 6, '#f08a1c');
    r(9, 2, 3, 2, '#4cc25c');
    r(9, 4, 2, 6, '#f08a1c');
    r(7, 3, 2, 7, '#f6e05e');
    r(7, 2, 2, 1, '#fefcbf');
    shape([[9, 2, 13], [10, 3, 12], [11, 3, 12], [12, 3, 12], [13, 4, 11], [14, 4, 11]], '#c08a54', '#4a2c14');
    r(3, 9, 10, 1, '#e0a766');
    r(4, 11, 8, 1, '#8d5b36');
    r(4, 13, 8, 1, '#8d5b36');
    r(6, 10, 1, 4, '#8d5b36');
    r(9, 10, 1, 4, '#8d5b36');
  }
  return c.toDataURL();
}

// Спрайты новых зданий 32x32: Академия, Обсерватория, Биржа, Башня алхимика и основание космического колеса.
// Рисуются кодом (прямоугольники с тёмным контуром).
function makeBuildingSprite(id) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d');
  const K = '#2e1a0e';
  const r = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  // фигура из строк [y, x от, x до] с контуром
  const shape = (rows, fill, line = K) => {
    const set = new Set();
    rows.forEach(([y, a, b]) => { for (let x = a; x <= b; x++) set.add(`${x},${y}`); });
    set.forEach((k) => {
      const [x, y] = k.split(',').map(Number);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        if (!set.has(`${x + dx},${y + dy}`)) r(x + dx, y + dy, 1, 1, line);
      });
    });
    set.forEach((k) => {
      const [x, y] = k.split(',').map(Number);
      r(x, y, 1, 1, fill);
    });
  };
  const range = (y0, y1, a, b) => { const out = []; for (let y = y0; y <= y1; y++) out.push([y, a, b]); return out; };
  const ground = () => {
    r(3, 28, 26, 2, 'rgba(0,0,0,0.22)');
    r(6, 30, 20, 1, 'rgba(0,0,0,0.22)');
  };

  if (id === 'academy') {
    ground();
    shape([[26, 5, 26], [27, 3, 28]], '#b8bec6');
    shape(range(14, 25, 6, 25), '#efe7d2');
    [8, 12, 19, 23].forEach((x) => { r(x, 14, 2, 11, '#ffffff'); r(x + 1, 14, 1, 11, '#d6d0be'); });
    shape(range(18, 25, 14, 17), '#5a3818');
    r(16, 22, 1, 1, '#ffd23f');
    shape([[5, 13, 18], [6, 11, 20], [7, 9, 22], [8, 7, 24], [9, 5, 26], [10, 4, 27], [11, 4, 27], [12, 4, 27], [13, 5, 26]], '#3b8fe0');
    r(5, 13, 22, 1, '#2468b0');
    r(14, 6, 4, 1, '#7cc4ff');
    r(15, 7, 2, 1, '#ffd23f');
    r(14, 8, 4, 2, '#ffd23f');
    r(15, 10, 2, 1, '#ffd23f');
    shape([[3, 15, 16], [4, 15, 16]], '#ffd23f');
  } else if (id === 'observatory') {
    ground();
    shape(range(15, 27, 8, 23), '#c9ced6');
    [[8, 18, 16], [8, 22, 16]].forEach(([x, y, w]) => r(x, y, w, 1, '#a4a9b2'));
    r(12, 15, 1, 3, '#a4a9b2');
    r(18, 19, 1, 3, '#a4a9b2');
    r(11, 23, 1, 4, '#a4a9b2');
    shape(range(22, 27, 14, 17), '#5a3818');
    r(11, 18, 2, 3, '#ffd23f');
    r(19, 18, 2, 3, '#ffd23f');
    // труба телескопа
    for (let i = 0; i <= 8; i++) r(16 + i, 9 - i, 4, 4, K);
    for (let i = 0; i <= 8; i++) r(17 + i, 10 - i, 2, 2, '#d0d4da');
    r(23, 4, 2, 2, '#ffd23f');
    shape([[6, 12, 19], [7, 10, 21], [8, 9, 22], [9, 8, 23], [10, 8, 23], [11, 8, 23], [12, 8, 23], [13, 8, 23], [14, 8, 23]], '#3d4fa8');
    r(10, 8, 2, 2, '#7a8ee0');
    r(12, 11, 1, 1, '#fff3a0');
    r(18, 9, 1, 1, '#fff3a0');
    r(15, 12, 1, 1, '#fff3a0');
    r(20, 12, 1, 1, '#fff3a0');
    for (let i = 0; i <= 8; i++) r(17 + i, 10 - i, 2, 2, '#d0d4da');
    r(23, 4, 2, 2, '#ffd23f');
  } else if (id === 'exchange') {
    ground();
    shape([[26, 4, 27], [27, 2, 29]], '#b8bec6');
    shape(range(15, 25, 5, 26), '#e9e2cf');
    [7, 12, 18, 23].forEach((x) => { r(x, 15, 2, 11, '#ffffff'); r(x + 1, 15, 1, 11, '#d6d0be'); });
    shape([[19, 15, 16], [20, 14, 17], [21, 14, 17], [22, 14, 17], [23, 14, 17], [24, 14, 17], [25, 14, 17]], '#8a8f98');
    r(15, 21, 2, 2, '#ffd23f');
    shape([[6, 14, 17], [7, 12, 19], [8, 10, 21], [9, 8, 23], [10, 6, 25], [11, 4, 27], [12, 4, 27], [13, 4, 27], [14, 5, 26]], '#2d9b4a');
    r(4, 13, 24, 1, '#1f7a38');
    shape([[8, 14, 17], [9, 13, 18], [10, 13, 18], [11, 14, 17]], '#ffd23f');
    r(15, 9, 2, 1, '#fff3a0');
    r(15, 10, 1, 1, '#e0a81c');
  } else if (id === 'alchemist') {
    ground();
    shape(range(12, 27, 9, 22), '#8a5bd0');
    [16, 20, 24].forEach((y) => r(9, y, 14, 1, '#6a3fb0'));
    r(13, 12, 1, 4, '#6a3fb0');
    r(18, 17, 1, 3, '#6a3fb0');
    r(12, 21, 1, 3, '#6a3fb0');
    shape(range(23, 27, 14, 17), '#5a3818');
    shape([[15, 14, 17], [16, 13, 18], [17, 13, 18], [18, 13, 18], [19, 14, 17]], '#7efff5');
    r(14, 16, 1, 1, '#ffffff');
    shape([[2, 15, 16], [3, 14, 17], [4, 13, 18], [5, 12, 19], [6, 11, 20], [7, 10, 21], [8, 8, 23], [9, 7, 24], [10, 7, 24], [11, 7, 24]], '#3b2a8a');
    r(15, 5, 2, 2, '#ffd23f');
    r(10, 9, 12, 1, '#5a3fb0');
    // колба сбоку
    shape(range(22, 27, 4, 8), '#7efff5');
    r(5, 19, 2, 3, '#7efff5');
    r(5, 18, 2, 1, '#c08a54');
    r(5, 24, 3, 2, '#b06bff');
    r(6, 16, 1, 1, '#ffffff');
    r(5, 14, 1, 1, '#c9b8ff');
    r(24, 20, 1, 1, '#ffffff');
    r(26, 17, 1, 1, '#c9b8ff');
  } else if (id === 'wheel') {
    // основание космического колеса: платформа и опоры, само колесо рисуется поверх
    ground();
    shape([[26, 4, 27], [27, 3, 28]], '#3a2a7a');
    r(4, 26, 24, 1, '#b79bff');
    r(8, 27, 1, 1, '#ffffff');
    r(14, 27, 1, 1, '#7efff5');
    r(21, 27, 1, 1, '#ffffff');
    for (let y = 15; y <= 25; y++) {
      const d = Math.round((y - 14) * 0.7);
      r(16 - d - 1, y, 4, 1, K);
      r(16 + d - 2, y, 4, 1, K);
    }
    for (let y = 15; y <= 25; y++) {
      const d = Math.round((y - 14) * 0.7);
      r(16 - d, y, 2, 1, '#b79bff');
      r(16 + d - 1, y, 2, 1, '#b79bff');
    }
  }
  return c;
}

class PixelFarm {
  constructor() {
    this.canvas = document.getElementById('farmCanvas');
    this.ctx = this.canvas.getContext('2d');

    this.coins = 30;
    this.xp = 0;
    this.inventory = {};
    Object.keys(CROPS).forEach((id) => (this.inventory[id] = 0));
    this.upgrades = {};
    Object.keys(UPGRADES).forEach((id) => (this.upgrades[id] = 0));
    this.selectedCrop = 'wheat';
    this.tutorialDone = false;
    this._shopKey = '';
    this.stats = { harvested: 0, planted: 0, earned: 0, upgrades: 0, plots: 0 };
    this.questIndex = 0;
    this.lastDaily = '';
    this.streak = 0;
    this.offlineGains = {};
    this.awaySeconds = 0;
    this.flyers = [];
    this.popupQueue = [];
    this._popupCb = null;

    this.plots = START_PLOTS.map((p) => ({
      x: p.x,
      y: p.y,
      crop: null,
      state: 'empty', // 'empty' | 'growing' | 'ripe'
      plantedAt: 0,
      ripeAt: 0,
      premium: false,
      upgraded: false,
      lastCrop: null,
    }));
    this.placing = false; // режим выбора места для новой грядки ('regular' или 'golden')
    this.upgrading = false; // режим выбора грядки для улучшения
    this.buildings = []; // здания: { id, x, y, t, ... }
    this.bee = null; // пчела с пасеки
    this.star = null; // падающая звезда из обсерватории
    this.valueLog = []; // стоимость собранного урожая (для расчёта дохода)
    this.sprites = {}; // пиксельные спрайты мифических плодов

    this.floatingTexts = [];
    this.particles = [];
    this.fwShows = []; // идущие салюты
    this.rockets = []; // ракеты фейерверка
    this.sparks = []; // искры взрывов
    this.winT = -1; // сколько секунд идёт экран «Игра пройдена» (-1 = не идёт)
    this.gameWon = false;
    this.decor = []; // купленный декор (id)
    this.guides = {}; // подсказки «куда нажать», которые уже показывали (каждая один раз)
    this.hoveredPlot = null;
    this.lastTime = performance.now();
    this.fullscreenAdElapsed = 0;

    this.init();
  }

  get level() {
    let lvl = 1;
    for (let i = 2; i <= MAX_LEVEL; i++) {
      if (this.xp >= LEVEL_XP[i]) lvl = i;
    }
    return lvl;
  }

  // ---------- ЭФФЕКТЫ УЛУЧШЕНИЙ ----------
  growTimeOf(crop, plot) {
    const bonus = plot ? this.neighborBonus(plot) : 0;
    return (crop.growTime * GROW_SCALE) / (1 + UPGRADES.speed.effectPerLevel * this.upgrades.speed + bonus);
  }

  // Каждая золотая грядка рядом ускоряет рост на этой грядке
  neighborBonus(plot) {
    let n = 0;
    this.plots.forEach((o) => {
      if (o.premium && Math.abs(o.x - plot.x) + Math.abs(o.y - plot.y) === 1) n += o.mythic ? MYTHIC_NEIGHBOR_BONUS / NEIGHBOR_BONUS : 1;
    });
    return n * NEIGHBOR_BONUS;
  }

  // Опыт за один сбор: чем дольше растёт культура, тем больше опыта (пшеница 1, арбуз 13)
  xpOf(crop) {
    return Math.max(1, Math.round(crop.growTime / 3));
  }

  plotTier(plot) {
    return plot.mythic ? 3 : plot.premium ? 2 : plot.upgraded ? 1 : 0;
  }

  // На обычную грядку сажаются обычные культуры, на улучшенную особые (тыква, виноград),
  // на золотую мифические плоды. Пока своих культур у ступени ещё нет (не хватает уровня),
  // можно сажать культуры ниже ступенью, чтобы грядка не простаивала.
  canPlant(plot, crop) {
    if (this.level < crop.levelReq) return false;
    const tier = this.plotTier(plot);
    const ct = crop.tier || 0;
    if (ct === tier) return true;
    const hasOwn = Object.values(CROPS).some((c) => (c.tier || 0) === tier && this.level >= c.levelReq);
    return !hasOwn && ct < tier;
  }

  // Что сажать на золотой грядке автоматически
  autoCropFor(plot) {
    const last = plot.lastCrop && CROPS[plot.lastCrop];
    if (last && this.canPlant(plot, last)) return last;
    const list = Object.values(CROPS).filter((c) => this.canPlant(plot, c));
    return list.length ? list.reduce((a, c) => (c.sellPrice > a.sellPrice ? c : a)) : null;
  }

  fmt(n) {
    return this.fmtNum(n);
  }

  priceOf(crop) {
    const exchange = this.hasBuilding('exchange') ? 1 + BUILDING_SETTINGS.exchangeBonus * this.bpow('exchange') : 1;
    return Math.round(crop.sellPrice * (1 + UPGRADES.value.effectPerLevel * this.upgrades.value) * exchange);
  }

  // Сила здания по его уровню: уровень 1 = ×1, 2 = ×1.5, 3 = ×2
  bpow(id) {
    const b = this.getBuilding(id);
    const lvl = b && b.lvl ? b.lvl : 1;
    if (id === 'fountain') return 1.4 + 0.3 * (lvl - 1);
    return 1 + BUILDING_SETTINGS.levelPower * (lvl - 1);
  }

  // Во сколько раз больше опыта за сбор: мельница и «Мудрость»
  xpMult() {
    const mill = this.hasBuilding('mill') ? 1 + BUILDING_SETTINGS.millXp * this.bpow('mill') : 1;
    return mill * (1 + UPGRADES.wisdom.effectPerLevel * this.upgrades.wisdom);
  }

  // Сколько опыта даёт один сбор самой дорогой доступной культуры
  xpPerHarvest() {
    return Math.round(this.xpOf(this.bestCrop()) * this.xpMult());
  }

  hasBuilding(id) {
    return this.buildings.some((b) => b.id === id);
  }

  // космическое колесо
  wheelActive() {
    const w = this.getBuilding('wheel');
    return !!w && w.boost > 0;
  }

  // Сундук замка: несколько секунд дохода, но не меньше трёх пшениц
  chestValue() {
    return Math.round(Math.max(3 * this.priceOf(CROPS.wheat), Math.round(this.incomePerSec() * BUILDING_SETTINGS.castleSeconds)) * this.bpow('castle'));
  }

  getBuilding(id) {
    return this.buildings.find((b) => b.id === id) || null;
  }

  // Сколько урожая зарезервировано под заказы лавки
  reservedFor(id) {
    const shop = this.getBuilding('shop');
    return shop ? shop.orders.filter((o) => o.crop === id).reduce((a, o) => a + o.qty, 0) : 0;
  }

  sellable(id) {
    return Math.max(0, this.inventory[id] - this.reservedFor(id));
  }

  // Средняя стоимость собранного урожая в секунду за выбранное окно.
  incomePerSec(seconds = 60) {
    const now = Date.now();
    const keepFrom = now - Math.max(60, BUILDING_SETTINGS.dragonSeconds) * 1000;
    const from = now - seconds * 1000;
    this.valueLog = this.valueLog.filter((entry) => entry.t >= keepFrom);
    return this.valueLog.reduce((total, entry) => entry.t >= from ? total + entry.v : total, 0) / seconds;
  }

  // Яйцо стоит несколько секунд твоего дохода (см. eggSeconds), но не меньше трёх пшениц
  eggValue() {
    return Math.max(3 * this.priceOf(CROPS.wheat), Math.round(this.incomePerSec() * BUILDING_SETTINGS.eggSeconds));
  }

  bestCrop() {
    return Object.values(CROPS)
      .filter((c) => c.levelReq <= this.level)
      .reduce((a, c) => (c.sellPrice > a.sellPrice ? c : a));
  }

  sellTotal() {
    let total = 0;
    Object.values(CROPS).forEach((c) => {
      total += this.sellable(c.id) * this.priceOf(c);
    });
    return total;
  }

  autoDelay() {
    const lvl = this.upgrades.autoHarvest;
    return lvl > 0 ? UPGRADES.autoHarvest.delays[lvl] : null;
  }

  // Сколько «обычных» мест куплено за всё время: золотая, полученная улучшением синей (conv),
  // тоже считается, иначе после улучшения освобождалось бы место под новую обычную грядку
  regularCount() {
    return this.plots.filter((p) => !p.premium || p.conv).length;
  }

  goldenCount() {
    return this.plots.filter((p) => p.premium).length;
  }

  nextRegularCost() {
    const i = this.regularCount() - START_PLOTS.length;
    return i >= 0 && i < PLOT_COSTS.length ? PLOT_COSTS[i] : null;
  }

  // Золотые, купленные новой клеткой, и золотые, полученные улучшением синей грядки
  boughtGoldenCount() {
    return this.plots.filter((p) => p.premium && !p.conv).length;
  }

  convertedGoldenCount() {
    return this.plots.filter((p) => p.premium && p.conv).length;
  }

  // Цена следующей купленной золотой грядки (лимит свой: до 10 штук, улучшенные сюда не входят)
  nextGoldenCost() {
    const i = this.boughtGoldenCount();
    return i < GOLDEN_BOUGHT_MAX && i < GOLDEN_PRICES.length ? GOLDEN_PRICES[i] : null;
  }

  goldenUpgradeCost() {
    const n = this.convertedGoldenCount();
    if (Array.isArray(GOLDEN_UPGRADE_BASE)) {
      const last = GOLDEN_UPGRADE_BASE[GOLDEN_UPGRADE_BASE.length - 1];
      return Math.round(GOLDEN_UPGRADE_BASE[n] !== undefined ? GOLDEN_UPGRADE_BASE[n] : last * Math.pow(Number(GOLDEN_UPGRADE_MULT) || 1.1, n - GOLDEN_UPGRADE_BASE.length + 1));
    }
    const base = Number(GOLDEN_UPGRADE_BASE) || 1500000;
    return Math.round(base * Math.pow(Number(GOLDEN_UPGRADE_MULT) || 1, n));
  }

  // ---------- Мифические грядки: улучшение золотой ----------
  mythicCount() {
    return this.plots.filter((p) => p.mythic).length;
  }

  // Сколько мифических грядок можно иметь на текущем уровне (10 / 20 / 30)
  mythicCap() {
    let cap = 0;
    MYTHIC_CAPS.forEach(([lvl, n]) => { if (this.level >= lvl) cap = n; });
    return cap;
  }

  // С какого уровня откроется следующий десяток (null, если всё открыто)
  nextMythicLevel() {
    const next = MYTHIC_CAPS.find(([lvl]) => this.level < lvl);
    return next ? next[0] : null;
  }

  mythicCost() {
    const n = this.mythicCount();
    return n < this.mythicCap() && n < MYTHIC_COSTS.length ? MYTHIC_COSTS[n] : null;
  }

  canMakeMythic(plot) {
    return plot.premium && !plot.mythic && this.mythicCount() < this.mythicCap();
  }

  startMythic() {
    const cost = this.mythicCost();
    if (cost === null || !this.plots.some((p) => this.canMakeMythic(p))) return;
    if (this.coins < cost) {
      sound.playClick();
      return;
    }
    sound.playClick();
    this.closeShop();
    this.upgrading = 'mythic';
    this.placing = false;
    this.updateUI();
    this.resize();
  }

  makeMythic(plot) {
    const cost = this.mythicCost();
    if (cost === null || !this.canMakeMythic(plot) || this.coins < cost) return;
    this.coins -= cost;
    plot.mythic = true;
    plot.premium = true;
    this.stats.upgrades += 1;
    this.keepMythic();
    const { px, py } = this.plotPos(plot);
    this.addFloatingText(px + this.tile / 2, py + this.tile / 2, t('МИФИЧЕСКАЯ ГРЯДКА!'), '#c9b8ff', 10);
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    this.buzz(50);
    sound.playUnlock();
    this.updateUI();
    this.resize();
    this.saveGame();
  }

  keepMythic() {
    const cost = this.mythicCost();
    const left = cost !== null && this.plots.some((p) => this.canMakeMythic(p));
    if (left && this.coins >= cost) return;
    this.upgrading = false;
    if (left) this.addFloatingText(this.cw / 2, this.ch / 2, t('НЕТ МОНЕТ!'), '#ff4d4d', 14);
  }

  // Сколько синих грядок можно улучшить до золотых: до 15 уровня 10, с 15 уровня все обычные
  goldenConvMax() {
    return this.level >= MYTHIC_LEVEL ? START_PLOTS.length + PLOT_COSTS.length : GOLDEN_CONV_MAX;
  }

  canMakeGolden(plot) {
    return plot.upgraded && !plot.premium && this.convertedGoldenCount() < this.goldenConvMax();
  }

  nextPlotCost(type) {
    return type === 'golden' ? this.nextGoldenCost() : this.nextRegularCost();
  }

  // Свободные клетки, которые касаются уже купленных грядок. Строить можно в любую сторону,
  // но рамка вокруг всей фермы не должна стать больше spanW x spanH (8x8 на компьютере, на телефоне под экран).
  freeSlots() {
    const taken = new Set([...this.plots, ...this.buildings].map((c) => `${c.x},${c.y}`));
    const cells = [...this.plots, ...this.buildings];
    let minX = Math.min(...cells.map((c) => c.x));
    let maxX = Math.max(...cells.map((c) => c.x));
    let minY = Math.min(...cells.map((c) => c.y));
    let maxY = Math.max(...cells.map((c) => c.y));
    const slots = [];
    const seen = new Set();
    this.plots.forEach((p) => {
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const x = p.x + dx;
        const y = p.y + dy;
        const key = `${x},${y}`;
        if (taken.has(key) || seen.has(key)) return;
        seen.add(key);
        // старая ферма больше лимита (например 7 рядов при лимите 6) остаётся, внутри неё строить можно, расти нельзя
        if (Math.max(maxX, x) - Math.min(minX, x) + 1 > Math.max(this.spanW || MAX_SPAN, maxX - minX + 1)) return;
        if (Math.max(maxY, y) - Math.min(minY, y) + 1 > Math.max(this.spanH || MAX_SPAN, maxY - minY + 1)) return;
        slots.push({ x, y });
      });
    });
    return slots;
  }

  // Куда можно поставить грядку. Рядом со зданием тоже можно: здания, которым это мешает, переедут сами.
  // Если им некуда переехать, такая клетка недоступна.
  plotSlots() {
    return this.freeSlots().filter(({ x, y }) => this.planBuildingMoves([...this.plots, { x, y }], this.buildings) !== null);
  }

  // План переезда зданий после изменения грядок. Здание должно касаться ровно одной грядки и не стоять под калиткой.
  // Возвращает список переездов [{ b, x, y }] (пустой, если все на местах) или null, если кому-то некуда встать.
  // Ничего не меняет: на время подсчёта подставляет грядки и здания, потом возвращает как было.
  planBuildingMoves(plots, buildings) {
    if (plots.length === 0) return null;
    const touching = (b) => plots.filter((p) => Math.abs(p.x - b.x) + Math.abs(p.y - b.y) === 1).length;
    const maxRow = Math.max(...plots.map((c) => c.y));
    const meanX = plots.reduce((a, c) => a + c.x, 0) / plots.length;
    const gate = plots.filter((c) => c.y === maxRow).reduce((a, c) => (Math.abs(c.x - meanX) < Math.abs(a.x - meanX) ? c : a));
    const fine = (b) => touching(b) === 1 && !(b.x === gate.x && b.y > maxRow);
    const bad = buildings.filter((b) => !fine(b));
    if (bad.length === 0) return [];
    const placed = buildings.filter(fine).map((b) => ({ x: b.x, y: b.y }));
    const savedPlots = this.plots;
    const savedBuildings = this.buildings;
    const moves = [];
    try {
      this.plots = plots;
      for (const b of bad) {
        this.buildings = placed;
        const slots = this.buildingSlots();
        if (slots.length === 0) return null;
        slots.sort((m, n) => Math.abs(m.x - b.x) + Math.abs(m.y - b.y) - (Math.abs(n.x - b.x) + Math.abs(n.y - b.y)));
        placed.push({ x: slots[0].x, y: slots[0].y });
        moves.push({ b, x: slots[0].x, y: slots[0].y });
      }
    } finally {
      this.plots = savedPlots;
      this.buildings = savedBuildings;
    }
    return moves;
  }

  // Переезд зданий по плану (после новой или перенесённой грядки). Возвращает переехавшие здания.
  moveBuildingsForPlan() {
    const plan = this.planBuildingMoves(this.plots, this.buildings) || [];
    plan.forEach(({ b, x, y }) => { b.x = x; b.y = y; });
    return plan.map((m) => m.b);
  }

  // Надпись над зданиями, которые переехали
  showMovedBuildings(list) {
    list.forEach((b) => {
      const { px, py } = this.plotPos(b);
      this.addFloatingText(px + this.tile / 2, py + this.tile / 2, t('ПЕРЕСТАВЛЕНО!'), '#7bed9f', 10);
    });
  }

  // Куда можно поставить здание: на краю фермы, касаясь ровно одной грядки (не внутри фермы)
  buildingSlots() {
    // Клетку под калиткой не занимаем: там тропинка
    const maxRow = Math.max(...this.plots.map((c) => c.y));
    const meanX = this.plots.reduce((a, c) => a + c.x, 0) / this.plots.length;
    const gate = this.plots.filter((c) => c.y === maxRow).reduce((a, c) => (Math.abs(c.x - meanX) < Math.abs(a.x - meanX) ? c : a));
    return this.freeSlots().filter(({ x, y }) => !(x === gate.x && y > maxRow) && this.plots.filter((p) => Math.abs(p.x - x) + Math.abs(p.y - y) === 1).length === 1);
  }

  // Какие клетки сейчас подсвечены в режиме постановки
  currentSlots() {
    return typeof this.placing === 'string' && this.placing.startsWith('building:') ? this.buildingSlots() : this.plotSlots();
  }

  closeShop() {
    document.getElementById('shopModal').classList.add('hidden');
  }

  startPlacing(type) {
    const cost = this.nextPlotCost(type);
    if (cost === null || this.plotSlots().length === 0) return;
    if (this.coins < cost) {
      sound.playClick();
      return;
    }
    sound.playClick();
    this.closeShop();
    this.placing = type;
    this.upgrading = false;
    this.updateUI();
    this.resize();
  }

  cancelPlacing() {
    this.placing = false;
    this.upgrading = false;
    sound.playClick();
    this.updateUI();
    this.resize();
  }

  // После постановки грядки остаёмся в режиме, пока хватает монет и есть куда ставить
  keepPlacing(type) {
    const cost = this.nextPlotCost(type);
    const hasSlots = this.plotSlots().length > 0;
    if (cost !== null && hasSlots && this.coins >= cost) return;
    this.placing = false;
    if (cost !== null && hasSlots) {
      this.addFloatingText(this.cw / 2, this.ch / 2, t('НЕТ МОНЕТ!'), '#ff4d4d', 14);
    }
  }

  // То же для улучшения грядок
  // Улучшение синей грядки до золотой
  startGolden() {
    if (!this.plots.some((p) => this.canMakeGolden(p))) return;
    if (this.coins < this.goldenUpgradeCost()) {
      sound.playClick();
      return;
    }
    sound.playClick();
    this.closeShop();
    this.upgrading = 'gold';
    this.placing = false;
    this.updateUI();
    this.resize();
  }

  makeGolden(plot) {
    const cost = this.goldenUpgradeCost();
    if (!this.canMakeGolden(plot) || this.coins < cost) return;
    this.coins -= cost;
    plot.premium = true;
    plot.conv = true;
    this.stats.upgrades += 1;
    this.keepGolden();
    const { px, py } = this.plotPos(plot);
    this.addFloatingText(px + this.tile / 2, py + this.tile / 2, t('ЗОЛОТАЯ ГРЯДКА!'), '#ffd23f', 10);
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    this.buzz(40);
    sound.playUnlock();
    this.updateUI();
    this.resize();
    this.saveGame();
  }

  keepGolden() {
    const left = this.plots.some((p) => this.canMakeGolden(p));
    if (left && this.coins >= this.goldenUpgradeCost()) return;
    this.upgrading = false;
    if (left) this.addFloatingText(this.cw / 2, this.ch / 2, t('НЕТ МОНЕТ!'), '#ff4d4d', 14);
  }

  keepUpgrading() {
    const left = this.plots.some((p) => this.canUpgrade(p));
    if (left && this.coins >= this.plotUpgradeCost()) return;
    this.upgrading = false;
    if (left) this.addFloatingText(this.cw / 2, this.ch / 2, t('НЕТ МОНЕТ!'), '#ff4d4d', 14);
  }

  placePlot(x, y) {
    const type = this.placing;
    if (typeof type === 'string' && type.startsWith('building:')) {
      this.placeBuilding(x, y);
      return;
    }
    const cost = this.nextPlotCost(type);
    if (cost === null || this.coins < cost) return;
    this.coins -= cost;
    this.plots.push({ x, y, crop: null, state: 'empty', plantedAt: 0, ripeAt: 0, premium: type === 'golden', upgraded: false, lastCrop: null });
    this.stats.plots += 1;
    const moved = this.moveBuildingsForPlan(); // здания рядом с новой грядкой переезжают на другое место
    this.keepPlacing(type);
    const { px, py } = this.plotPos({ x, y });
    this.addFloatingText(px + this.tile / 2, py + this.tile / 2, t('НОВАЯ ГРЯДКА!'), '#7bed9f');
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    this.buzz(30);
    sound.playUnlock();
    this.updateUI();
    this.resize();
    this.showMovedBuildings(moved);
    this.saveGame();
  }

  // ---------- ЗДАНИЯ ----------
  startPlacingBuilding(id) {
    const def = BUILDINGS[id];
    if (!def || this.hasBuilding(id) || this.level < def.levelReq || this.buildingSlots().length === 0) return;
    if (this.coins < def.cost) {
      sound.playClick();
      return;
    }
    sound.playClick();
    this.closeShop();
    this.placing = `building:${id}`;
    this.upgrading = false;
    this.updateUI();
    this.resize();
  }

  placeBuilding(x, y) {
    const id = String(this.placing).slice('building:'.length);
    const def = BUILDINGS[id];
    if (!def || this.hasBuilding(id) || this.coins < def.cost) return;
    this.coins -= def.cost;
    const b = { id, x, y, t: 0, lvl: 1 };
    if (id === 'coop') {
      b.eggs = 0;
      b.made = 0; // сколько яиц уже снесено
      b.goldenAt = 1 + Math.floor(Math.random() * BUILDING_SETTINGS.goldenEggWithin); // номер золотого яйца
      b.goldenReady = false;
      b.goldenDone = false;
    }
    if (id === 'shop') b.orders = [];
    if (id === 'castle') b.chest = false;
    if (id === 'academy' || id === 'wheel' || id === 'alchemist') b.boost = 0;
    if (id === 'fountain') b.scroll = false;
    this.buildings.push(b);
    this.placing = false;
    if (id === 'wheel' && !this.gameWon) {
      this.gameWon = true;
      this.startWin();
    }
    const { px, py } = this.plotPos({ x, y });
    this.addFloatingText(px + this.tile / 2, py + this.tile / 2, t('ПОСТРОЕНО!'), '#7bed9f');
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    this.buzz(30);
    sound.playUnlock();
    this.updateUI();
    this.resize();
    this.saveGame();
  }

  newOrder() {
    const maxTier = Math.max(...this.plots.map((p) => this.plotTier(p)));
    const S = BUILDING_SETTINGS;
    const all = Object.values(CROPS)
      .filter((c) => c.levelReq <= this.level && (c.tier || 0) <= maxTier)
      .sort((a, b) => a.sellPrice - b.sellPrice);
    const pool = all.slice(-S.orderPool); // самые дорогие из доступных
    const crop = pool[Math.floor(Math.random() * pool.length)];
    const qty = S.orderQtyMin + Math.floor(Math.random() * (S.orderQtyMax - S.orderQtyMin + 1));
    return { crop: crop.id, qty, reward: Math.round(qty * this.priceOf(crop) * BUILDING_SETTINGS.orderBonus * this.bpow('shop')) };
  }

  onBuildingClick(b, cx, cy) {
    sound.ensureContext();
    const def = BUILDINGS[b.id];
    if (b.id === 'fountain') {
      if (b.scroll) {
        const xp = Math.round(this.xpPerHarvest() * BUILDING_SETTINGS.academyHarvests * this.bpow('fountain'));
        const before = this.level;
        b.scroll = false;
        this.xp += xp;
        sound.playUnlock();
        this.buzz(25);
        this.addFloatingText(cx, cy, t('СВИТОК! +{0} ОПЫТА', this.fmtNum(xp)), '#9fe6ff', 11);
        this.spawnHarvestParticles(cx, cy);
        this.checkLevelUp(before);
        this.updateUI();
      } else {
        sound.playClick();
        this.addFloatingText(cx, cy, t('СВИТОК СКОРО'), '#ffffff', 10);
      }
      return;
    }
    if (b.id === 'castle') {
      if (b.chest) {
        const reward = this.chestValue();
        b.chest = false;
        this.coins += reward;
        this.stats.earned += reward;
        sound.playSell();
        this.buzz(25);
        this.addFloatingText(cx, cy, t('СУНДУК! +💰{0}', this.fmtNum(reward)), '#ffde59', 11);
        this.spawnHarvestParticles(cx, cy);
        this.flyItem(cx, cy, '💰', 'coinsVal', 6);
        this.updateUI();
      } else {
        sound.playClick();
        this.addFloatingText(cx, cy, t('СУНДУК СКОРО'), '#ffffff', 10);
      }
      return;
    }
    if (b.id === 'coop') {
      if (b.eggs > 0) {
        const golden = b.goldenReady;
        const reward = Math.round((b.eggs * this.eggValue() + (golden ? BUILDING_SETTINGS.goldenEggBonus : 0)) * this.bpow('coop'));
        if (golden) {
          b.goldenReady = false;
          b.goldenDone = true;
          sound.playUnlock();
          this.addFloatingText(cx, cy - 24, t('ЗОЛОТОЕ ЯЙЦО!'), '#ffd23f', 12);
          this.spawnHarvestParticles(cx, cy);
          this.spawnHarvestParticles(cx, cy);
        }
        this.coins += reward;
        this.stats.earned += reward;
        b.eggs = 0;
        sound.playSell();
        this.buzz(20);
        this.addFloatingText(cx, cy, `+💰${this.fmtNum(reward)}`, '#ffde59');
        this.flyItem(cx, cy, '💰', 'coinsVal', 5);
        this.updateUI();
      } else {
        sound.playClick();
        this.addFloatingText(cx, cy, t('ЯЙЦА СКОРО'), '#ffffff', 10);
      }
      return;
    }
    if (b.id === 'shop') {
      const o = b.orders.find((x) => this.inventory[x.crop] >= x.qty);
      if (o) {
        this.inventory[o.crop] -= o.qty;
        b.orders.splice(b.orders.indexOf(o), 1);
        this.coins += o.reward;
        this.stats.earned += o.reward;
        sound.playSell();
        this.buzz(25);
        this.addFloatingText(cx, cy, t('ЗАКАЗ! +💰{0}', this.fmtNum(o.reward)), '#ffde59', 11);
        this.flyItem(cx, cy, '💰', 'coinsVal', 6);
        this.updateUI();
      } else if (b.orders.length > 0) {
        const f = b.orders[0];
        sound.playClick();
        this.addFloatingText(cx, cy, t('НУЖНО {0} {1}', f.qty, CROPS[f.crop].icon), '#ffffff', 11);
      } else {
        sound.playClick();
        this.addFloatingText(cx, cy, t('ЗАКАЗОВ НЕТ'), '#ffffff', 10);
      }
      return;
    }
    sound.playClick();
    this.addFloatingText(cx, cy, def.name.toUpperCase(), '#ffffff', 10);
  }

  spawnBee() {
    this.bee = { t: 0, dur: 7, x: -30, y: 0, y0: this.gridY + Math.random() * this.boxRows * (this.tile + this.gap) };
  }

  // Падающая звезда из обсерватории: летит через поле, её нужно поймать
  spawnStar() {
    const W = this.cw;
    const H = this.ch;
    this.star = {
      t: 0,
      dur: 6.5,
      x0: W * (0.55 + Math.random() * 0.4),
      y0: -20,
      x1: W * (0.05 + Math.random() * 0.35),
      y1: H * (0.6 + Math.random() * 0.25),
      x: -100,
      y: -100,
    };
    sound.playTone(1175, 'triangle', 0.1, 0.07);
  }

  tapStar() {
    const p = this.bpow('observatory');
    const coins = Math.round(Math.max(3 * this.priceOf(CROPS.wheat), this.incomePerSec() * BUILDING_SETTINGS.starSeconds) * p);
    const xp = Math.round(this.xpPerHarvest() * BUILDING_SETTINGS.starHarvests * p);
    const before = this.level;
    this.coins += coins;
    this.stats.earned += coins;
    this.xp += xp;
    sound.playUnlock();
    this.buzz(30);
    this.addFloatingText(this.star.x, this.star.y, t('ЗВЕЗДА! +💰{0}', this.fmtNum(coins)), '#ffd23f', 11);
    this.addFloatingText(this.star.x, this.star.y + 22, t('+{0} ОПЫТА', this.fmtNum(xp)), '#9fe6ff', 10);
    this.spawnHarvestParticles(this.star.x, this.star.y);
    this.spawnHarvestParticles(this.star.x, this.star.y);
    this.flyItem(this.star.x, this.star.y, '💰', 'coinsVal', 6);
    this.star = null;
    this.checkLevelUp(before);
    this.updateUI();
  }

  // Улучшение здания (до BUILDING_LEVEL_MAX уровня): сила эффекта растёт
  upgradeBuilding(id) {
    const b = this.getBuilding(id);
    const def = BUILDINGS[id];
    if (!b || !def) return;
    const lvl = b.lvl || 1;
    if (lvl >= BUILDING_LEVEL_MAX) return;
    const cost = Math.round(def.cost * BUILDING_LEVEL_COSTS[lvl - 1]);
    if (this.coins < cost) {
      sound.playClick();
      return;
    }
    this.coins -= cost;
    b.lvl = lvl + 1;
    b.fxT = 1.2;
    const { px, py } = this.plotPos(b);
    this.addFloatingText(px + this.tile / 2, py + this.tile / 2, t('{0}: УР.{1}!', def.name.toUpperCase(), b.lvl), '#ffd23f', 10);
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    this.buzz(30);
    sound.playUnlock();
    this._shopKey = '';
    this.updateUI();
    this.saveGame();
  }

  tapBee() {
    const beeSec = BUILDING_SETTINGS.beeBoost * this.bpow('apiary');
    const boost = beeSec * 1000;
    this.plots.forEach((p) => {
      if (p.state === 'growing') p.plantedAt -= boost;
    });
    sound.playHarvest();
    this.buzz(25);
    this.addFloatingText(this.bee.x, this.bee.y, t('РОСТ +{0} с!', Math.round(beeSec)), '#ffde59', 11);
    this.spawnHarvestParticles(this.bee.x, this.bee.y);
    this.bee = null;
  }

  // замок, академия, колесо
  updateLateBuildings(step) {
    const S = BUILDING_SETTINGS;
    this.buildings.forEach((b) => {
      const { px, py } = this.plotPos(b);
      const cx = px + this.tile / 2;
      const cy = py + this.tile / 2;
      if (b.id === 'castle') {
        if (!b.chest) {
          b.t += step;
          if (b.t >= S.castleInterval) {
            b.t = 0;
            b.chest = true;
            sound.playTone(880, 'triangle', 0.08, 0.08);
          }
        }
      } else if (b.id === 'academy') {
        if (b.boost > 0) {
          // пока академия работает
          this.plots.forEach((p) => {
            if (p.state === 'growing') p.plantedAt -= step * (S.fountainMult - 1) * 1000;
          });
          b.boost -= step;
          if (b.boost <= 0) {
            b.boost = 0;
            b.t = 0;
          }
        } else {
          b.t += step;
          if (b.t >= S.fountainInterval) {
            b.t = 0;
            b.boost = S.fountainDuration * this.bpow('academy');
            sound.playTone(660, 'sine', 0.12, 0.08);
            this.addFloatingText(cx, cy - 20, t('РОСТ ×{0}!', S.fountainMult), '#9fd3ff', 12);
            this.spawnHarvestParticles(cx, cy);
          }
        }
      } else if (b.id === 'alchemist') {
        if (b.boost > 0) {
          // пока башня работает, золотые и мифические грядки «прибавляют» время
          this.plots.forEach((p) => {
            if (p.state === 'growing' && p.premium) p.plantedAt -= step * (S.alchemistMult - 1) * 1000;
          });
          b.boost -= step;
          if (b.boost <= 0) {
            b.boost = 0;
            b.t = 0;
          }
        } else {
          b.t += step;
          if (b.t >= S.alchemistInterval) {
            b.t = 0;
            b.boost = S.alchemistDuration * this.bpow('alchemist');
            sound.playTone(520, 'sine', 0.14, 0.08);
            this.addFloatingText(cx, cy - 20, t('ГРЯДКИ ×{0}!', S.alchemistMult), '#c9b8ff', 12);
            this.spawnHarvestParticles(cx, cy);
          }
        }
      } else if (b.id === 'wheel') {
        if (b.boost > 0) {
          b.boost -= step;
          if (b.boost <= 0) {
            b.boost = 0;
            b.t = 0;
          }
        } else {
          b.t += step;
          if (b.t >= S.wheelInterval) {
            b.t = 0;
            b.boost = S.wheelDuration * this.bpow('wheel');
            sound.playUnlock();
            this.buzz(30);
            this.addFloatingText(cx, cy - 20, t('УРОЖАЙ ×{0}!', S.wheelMult), '#ffd23f', 12);
            this.startFireworks(2.6, 0.3);
          }
        }
      }
    });
  }

  updateBuildings(dt) {
    const S = BUILDING_SETTINGS;
    const step = Math.min(dt, 1);
    this.updateLateBuildings(step);
    this.buildings.forEach((q) => { if (q.fxT > 0) q.fxT -= step; });
    this.buildings.forEach((b) => {
      if (b.id === 'coop') {
        if (b.eggs < S.eggMax) {
          b.t += step;
          if (b.t >= S.eggInterval) {
            b.t = 0;
            b.eggs += 1;
            b.made = (b.made || 0) + 1;
            if (!b.goldenDone && !b.goldenReady && b.made === b.goldenAt) b.goldenReady = true;
          }
        }
      } else if (b.id === 'shop') {
        if (b.orders.length < S.orderMax) {
          b.t += step;
          if (b.t >= S.orderInterval) {
            b.t = 0;
            b.orders.push(this.newOrder());
            this.updateUI();
          }
        }
      } else if (b.id === 'apiary') {
        if (!this.bee) {
          b.t += step;
          if (b.t >= S.beeInterval) {
            b.t = 0;
            this.spawnBee();
          }
        }
      } else if (b.id === 'fountain') {
        if (!b.scroll) {
          b.t += step;
          if (b.t >= S.academyInterval) {
            b.t = 0;
            b.scroll = true;
            sound.playTone(990, 'triangle', 0.08, 0.08);
          }
        }
      } else if (b.id === 'observatory') {
        if (!this.star) {
          b.t += step;
          if (b.t >= S.observatoryInterval) {
            b.t = 0;
            this.spawnStar();
          }
        }
      }
    });
    if (this.star) {
      const st = this.star;
      st.t += step;
      if (st.t >= st.dur) {
        this.star = null;
      } else {
        const k = st.t / st.dur;
        st.x = st.x0 + (st.x1 - st.x0) * k;
        st.y = st.y0 + (st.y1 - st.y0) * k + Math.sin(st.t * 4) * 12;
      }
    }
    if (this.bee) {
      this.bee.t += step;
      if (this.bee.t >= this.bee.dur) {
        this.bee = null;
      } else {
        this.bee.x = -30 + (this.cw + 60) * (this.bee.t / this.bee.dur);
        this.bee.y = this.bee.y0 + Math.sin(this.bee.t * 3) * 30;
      }
    }
  }

  // Улучшение обычной грядки: можно сажать тыкву и виноград
  canUpgrade(plot) {
    return !plot.premium && !plot.upgraded;
  }

  plotUpgradeCost() {
    const n = this.plots.filter((p) => p.upgraded).length;
    return Math.round(PLOT_UPGRADE_BASE * Math.pow(PLOT_UPGRADE_MULT, n));
  }

  startUpgrading() {
    if (!this.plots.some((p) => this.canUpgrade(p))) return;
    if (this.coins < this.plotUpgradeCost()) {
      sound.playClick();
      return;
    }
    sound.playClick();
    this.closeShop();
    this.upgrading = 'blue';
    this.placing = false;
    this.updateUI();
    this.resize();
  }

  upgradePlot(plot) {
    const cost = this.plotUpgradeCost();
    if (!this.canUpgrade(plot) || this.coins < cost) return;
    this.coins -= cost;
    plot.upgraded = true;
    this.stats.upgrades += 1;
    this.keepUpgrading();
    const { px, py } = this.plotPos(plot);
    this.addFloatingText(px + this.tile / 2, py + this.tile / 2, t('ГРЯДКА УЛУЧШЕНА!'), '#9fd3ff', 10);
    this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
    this.buzz(30);
    sound.playUnlock();
    this.updateUI();
    this.resize();
    this.saveGame();
  }

  upgradeCost(id) {
    const u = UPGRADES[id];
    return Math.round(u.baseCost * Math.pow(u.costMultiplier, this.upgrades[id]));
  }

  effectText(id) {
    const lvl = this.upgrades[id];
    if (id === 'autoHarvest') {
      return lvl > 0 ? t('Сбор через {0} с', UPGRADES.autoHarvest.delays[lvl]) : t('Не куплено');
    }
    const pct = Math.round(UPGRADES[id].effectPerLevel * lvl * 100);
    if (id === 'speed') return lvl > 0 ? t('Рост быстрее на {0}%', pct) : t('Не куплено');
    if (id === 'wisdom') return lvl > 0 ? t('Опыта больше на {0}%', pct) : t('Не куплено');
    return lvl > 0 ? t('Цена выше на {0}%', pct) : t('Не куплено');
  }

  async init() {
    this.buildSprites();
    this.buildSeedBar();
    this.setupUI();
    this.resize();
    window.addEventListener('resize', () => this.resize(true));
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(true), 150));
    if (window.ResizeObserver) {
      // Панели могут поменять высоту (шрифт загрузился, окно задания выросло): пересчитываем поле
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(document.querySelector('.hud-top'));
      ro.observe(document.querySelector('.hud-bottom'));
    }
    this.setupInputs();

    // Сброс прогресса: открой игру с адресом вида http://127.0.0.1:5500/?reset
    if (DEV_TOOLS && (window.location.search || '').includes('reset')) {
      try { localStorage.removeItem('pixel_farm_save'); } catch (e) {}
      if (window.history && window.history.replaceState) window.history.replaceState(null, '', window.location.pathname);
    }
    await sdk.init();
    await this.loadSave();
    // Смена языка перезагружает страницу: уже заработанный бонус рекламы переносим (только на оставшееся время)
    try {
      const until = Number(sessionStorage.getItem('pixel_farm_ad_until'));
      sessionStorage.removeItem('pixel_farm_ad_until');
      if (until > Date.now() && until - Date.now() <= AD_BONUS_SECONDS * 1000) this.adBonusUntil = until;
    } catch (e) {}
    // Проверка поздней игры: открой игру с адресом вида http://127.0.0.1:5500/?rich (деньги и 20 уровень, перед релизом убрать)
    if (DEV_TOOLS && (window.location.search || '').includes('rich')) {
      this.coins = Math.max(this.coins, 5000000000);
      this.xp = Math.max(this.xp, LEVEL_XP[20]);
      this.updateUI();
    }
    this.queuePopups();
    this.updateUI();
    this.resize();
    this.render();
    sdk.gameReady(); // сообщаем Яндексу, что игра загружена и можно играть
    document.getElementById('game-wrapper').inert = false;
    if (!document.hidden) sdk.gameplayStart();

    // Проверка экрана «Игра пройдена»: открой игру с адресом вида http://127.0.0.1:5500/?win (перед релизом убрать)
    if (DEV_TOOLS && (window.location.search || '').includes('win')) setTimeout(() => this.startWin(), 800);

    setInterval(() => this.saveGame(), 5000);

    // Звук замолкает, когда игру свернули или переключились на другую вкладку (требование Яндекса)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.saveGame();
        sound.setPaused(true);
        sdk.gameplayStop();
      } else {
        if (!this.adPausedAt && document.hasFocus()) sound.setPaused(false);
        if (!this.adBusy) sdk.gameplayStart();
      }
    });
    window.addEventListener('blur', () => sound.setPaused(true));
    window.addEventListener('focus', () => {
      if (!this.adPausedAt && !document.hidden) sound.setPaused(false);
    });
    window.addEventListener('pagehide', () => this.saveGame());
    document.addEventListener('contextmenu', (e) => e.preventDefault());

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  // ---------- КАМЕРА: подгонка под экран, перетаскивание и масштаб ----------
  // Телефон лёжа: панель семян справа, а не снизу (должно совпадать с CSS)
  sideLayout() {
    return !!(window.matchMedia && window.matchMedia('(max-height: 560px) and (orientation: landscape)').matches);
  }

  // Подгоняет поле под экран: ферма ВСЕГДА показывается целиком и по центру.
  resize(snap = false) {
    const wrap = this.canvas.parentElement;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (this.cw !== w || this.ch !== h) snap = true;
    this.cw = w; // логический размер поля (в CSS-пикселях): вся игра считает в нём
    this.ch = h;

    // Резкая картинка на телефонах: холст рисуется в реальном разрешении экрана.
    // На ПК (большое окно) всё как раньше: коэффициент 1.
    const phoneLike = w < 700 || h < 560 || h / w >= 1.4;
    const dev = window.devicePixelRatio || 1;
    this.dpr = phoneLike ? Math.max(1, Math.min(MAX_DPR, Math.ceil(dev - 0.01))) : 1;
    const bw = Math.round(w * this.dpr);
    const bh = Math.round(h * this.dpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    // чётко (пиксель в пиксель), если коэффициент совпал с экраном, иначе мягкое сглаживание без «рваных» пикселей
    this.canvas.style.imageRendering = phoneLike && this.dpr !== dev ? 'auto' : '';
    this.ctx.imageSmoothingEnabled = false;

    const cv = this.canvas.getBoundingClientRect();
    const hudRect = document.querySelector('.hud-top').getBoundingClientRect();
    const top = Math.max(0, hudRect.bottom - cv.top) + 10;
    const side = this.sideLayout();
    let right = 12;
    let bottom;
    const barEl = document.querySelector('.hud-bottom');
    if (side) {
      const sb = document.getElementById('seedBar').getBoundingClientRect();
      right = Math.max(0, cv.right - sb.left) + 8;
      bottom = 12;
    } else {
      bottom = barEl.offsetHeight + 24;
    }
    const root = document.documentElement.style;
    root.setProperty('--hud-h', `${Math.round(hudRect.bottom)}px`);
    root.setProperty('--bar-h', `${side ? 0 : barEl.offsetHeight}px`);

    const ax0 = 12 + (this._dragonLeft || 0); // слева место под секретную гору (если куплена)
    const edge = w - right; // правый край экрана до панели семян
    const ax1 = edge - (this.secretRight ? this.secretRight(w, h, edge) : 0); // поле не заходит под башню
    this._ax1 = edge;
    const ay0 = top;
    const ay1 = h - bottom;
    const availW = Math.max(60, ax1 - ax0);
    const availH = Math.max(60, ay1 - ay0);

    // Рамка вокруг всех грядок и зданий (в режиме «поставь» ещё и вокруг свободных клеток)
    const cells = [...this.plots, ...this.buildings];
    if (this.placing) cells.push(...this.currentSlots());
    const xs = cells.map((c) => c.x);
    const ys = cells.map((c) => c.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const cols = Math.max(...xs) - minX + 1;
    const rows = Math.max(...ys) - minY + 1;

    // Меньше 3x3 не считаем, чтобы в самом начале грядки не были гигантскими
    const fc = Math.max(cols, 3);
    const fr = Math.max(rows, 3);
    const gapRatio = 0.12;
    const fitTile = Math.floor(Math.min(availW / (fc + (fc - 1) * gapRatio + 0.8), availH / (fr + (fr - 1) * gapRatio + 0.8)));
    // Экран «как у телефона»: узкий, низкий или очень высокий (в том числе с очень плотным экраном)
    const touchLike = w < 700 || h < 560 || h / w >= 1.4;
    this.uiScale = touchLike ? Math.max(1, Math.min(3, Math.min(w, h) / 390)) : 1;
    this.sceneS = touchLike ? Math.max(1, Math.min(3, Math.round(Math.min(w, h) / 390))) : 1;
    const autoTile = Math.max(22, Math.min(170, fitTile));

    // Какой формы можно строить ферму: на компьютере 8x8, на телефоне форма под экран
    // (стоя выше и уже, лёжа шире и ниже), тогда клетки получаются крупнее
    if (touchLike) {
      this.spanW = 10; // на телефоне ферма до 10 клеток в ширину
      this.spanH = 6;  // и до 6 в высоту (меньше число = крупнее грядки; у кого уже 7 рядов — остаются, но не достраиваются)
    } else {
      this.spanW = MAX_SPAN;
      this.spanH = MAX_SPAN;
    }
    const gap = Math.round(autoTile * gapRatio);
    const totalW = cols * autoTile + (cols - 1) * gap;
    const totalH = rows * autoTile + (rows - 1) * gap;
    const gx = Math.round(ax0 + (availW - totalW) / 2);
    const gy = Math.round(ay0 + (availH - totalH) / 2);

    // Если рамка сдвинулась (грядка слева или сверху), сохраняем текущее положение клеток на экране
    if (this.tile !== undefined && this.minX !== undefined && !snap) {
      this.gridX += (minX - this.minX) * (this.tile + this.gap);
      this.gridY += (minY - this.minY) * (this.tile + this.gap);
    }
    this.minX = minX;
    this.minY = minY;
    this.boxRows = rows;

    // Рамка только по грядкам и зданиям (для забора и вспаханной земли)
    const fcells = [...this.plots, ...this.buildings];
    const fxs = fcells.map((c) => c.x);
    const fys = fcells.map((c) => c.y);
    this.farmBox = {
      minX: Math.min(...fxs),
      minY: Math.min(...fys),
      cols: Math.max(...fxs) - Math.min(...fxs) + 1,
      rows: Math.max(...fys) - Math.min(...fys) + 1,
    };

    // Фон рисуем один раз и запоминаем; пересобираем только при смене размеров
    const horizon = Math.round(Math.max(70, Math.min(top + 60, h * 0.3)));
    // Места зданий на экране: деревья и камни фона там не рисуем, здания стоят на чистой траве
    const bt = autoTile + gap;
    this.sceneBlock = this.buildings.map((b) => ({ x: gx + (b.x - minX) * bt, y: gy + (b.y - minY) * bt, w: autoTile, h: autoTile }))
      .concat(this.dragonBlock ? this.dragonBlock(w, h, horizon, top, gy, autoTile, edge) : []);
    const pondKey = this._pond ? `${this._pond.x},${this._pond.y}` : '';
    const key = `${w}x${h}x${this.dpr}x${horizon}x${this.sceneS}:${pondKey}:` + this.sceneBlock.map((q) => `${Math.round(q.x)},${Math.round(q.y)}`).join(';');
    if (key !== this.sceneryKey) {
      this.sceneryKey = key;
      this.horizon = horizon;
      this.skyTop = top;
      this.buildScenery();
    }

    this.target = { tile: autoTile, gridX: gx, gridY: gy };
    if (snap || this.tile === undefined) {
      this.tile = autoTile;
      this.gap = gap;
      this.gridX = gx;
      this.gridY = gy;
    }
  }

  // Плавно подтягиваем размер и положение поля к нужным
  animateView(dt) {
    const t = this.target;
    if (!t) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 10);
    const move = (cur, to) => (Math.abs(to - cur) < 0.5 ? to : cur + (to - cur) * k);
    this.tile = move(this.tile, t.tile);
    this.gridX = move(this.gridX, t.gridX);
    this.gridY = move(this.gridY, t.gridY);
    this.gap = Math.round(this.tile * 0.12);
  }

  plotPos(plot) {
    return {
      px: this.gridX + (plot.x - this.minX) * (this.tile + this.gap),
      py: this.gridY + (plot.y - this.minY) * (this.tile + this.gap),
    };
  }

  // ---------- ВВОД ----------
  setupInputs() {
    const cv = this.canvas;
    const getPlotAtPos = (x, y) => {
      for (const plot of this.plots) {
        const { px, py } = this.plotPos(plot);
        if (x >= px && x <= px + this.tile && y >= py && y <= py + this.tile) {
          return { plot, px, py };
        }
      }
      return null;
    };

    const handleClick = (clientX, clientY) => {
      sound.ensureContext();
      const rect = cv.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      if (this.placing) {
        for (const slot of this.currentSlots()) {
          const { px, py } = this.plotPos(slot);
          if (mx >= px && mx <= px + this.tile && my >= py && my <= py + this.tile) {
            this.placePlot(slot.x, slot.y);
            return;
          }
        }
        return;
      }
      if (this.upgrading) {
        const h = getPlotAtPos(mx, my);
        if (h && this.upgrading === 'gold') {
          if (this.canMakeGolden(h.plot)) this.makeGolden(h.plot);
        } else if (h && this.upgrading === 'mythic') {
          if (this.canMakeMythic(h.plot)) this.makeMythic(h.plot);
        } else if (h && this.canUpgrade(h.plot)) {
          this.upgradePlot(h.plot);
        }
        return;
      }
      if (this.star && Math.hypot(mx - this.star.x, my - this.star.y) < 44 * (this.uiScale || 1)) {
        this.tapStar();
        return;
      }
      if (this.bee && Math.hypot(mx - this.bee.x, my - this.bee.y) < 36) {
        this.tapBee();
        return;
      }
      for (const b of this.buildings) {
        const { px, py } = this.plotPos(b);
        if (mx >= px && mx <= px + this.tile && my >= py && my <= py + this.tile) {
          this.onBuildingClick(b, px + this.tile / 2, py + this.tile / 2);
          return;
        }
      }
      const hit = getPlotAtPos(mx, my);
      if (hit) this.onPlotClick(hit.plot, hit.px + this.tile / 2, hit.py + this.tile / 2);
    };

    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handleClick(e.clientX, e.clientY);
    });

    cv.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = cv.getBoundingClientRect();
      const hit = getPlotAtPos(e.clientX - r.left, e.clientY - r.top);
      this.hoveredPlot = hit ? hit.plot : null;
    });

    cv.addEventListener('mouseleave', () => {
      this.hoveredPlot = null;
    });
  }

  // ---------- ДЕЙСТВИЯ ----------
  onPlotClick(plot, cx, cy) {
    // Золотая грядка сама сажает и собирает: последний тап по ней задаёт, что будет расти дальше
    if (plot.premium) {
      const sel = CROPS[this.selectedCrop];
      if (sel && this.canPlant(plot, sel) && plot.lastCrop !== sel.id) {
        plot.lastCrop = sel.id;
        if (plot.state !== 'empty') this.addFloatingText(cx, cy - 34, t('ДАЛЬШЕ: {0}', sel.icon), '#ffffff', 9);
      }
    }

    // 2. Пустая грядка: посадка
    if (plot.state === 'empty') {
      const crop = CROPS[this.selectedCrop];
      if (!this.canPlant(plot, crop)) {
        const need = crop.tier || 0;
        const tier = this.plotTier(plot);
        let msg;
        if (need > tier) msg = need === 3 ? t('🌌 ТОЛЬКО МИФИЧЕСКИЕ') : need === 2 ? t('⭐ ТОЛЬКО ЗОЛОТЫЕ') : t('НУЖНА УЛУЧШЕННАЯ');
        else msg = tier === 3 ? t('🌌 ТУТ ТОЛЬКО МИФИЧЕСКИЕ') : tier === 2 ? t('⭐ ТУТ ТОЛЬКО ЗОЛОТЫЕ') : t('ТУТ ТОЛЬКО ОСОБЫЕ');
        // первый раз вместо надписи ведём игрока в магазин к нужному улучшению (один раз на каждый случай)
        if (need > tier && this.guideToShop && this.guideToShop(need, crop)) return;
        sound.playClick();
        this.addFloatingText(cx, cy, msg, '#ffde59', 9);
        return;
      }
      if (this.coins < crop.seedCost) {
        sound.playClick();
        this.addFloatingText(cx, cy, t('НЕТ МОНЕТ!'), '#ff4d4d');
        return;
      }
      this.plantCrop(plot, crop, cx, cy, false);
      if (this.stats.planted <= 3) this.addFloatingText(cx, cy - 30, t('ТАПАЙ ПО РОСТКУ!'), '#ffffff', 9);
      if (!this.tutorialDone) {
        this.tutorialDone = true;
        this.updateUI();
        this.resize();
      }
      return;
    }

    // 3. Созрело: сбор
    if (plot.state === 'ripe') {
      this.harvestPlot(plot, cx, cy, false);
      return;
    }

    // 4. Растёт: первые тапы дают монеты, потом показываем, сколько осталось
    if (plot.state === 'growing') {
      if ((plot.taps || 0) < GROW_TAP_MAX) {
        plot.taps = (plot.taps || 0) + 1;
        const coin = this.level * (this.adBonusActive() ? 2 : 1);
        this.coins += coin;
        this.stats.earned += coin;
        sound.playTone(760, 'triangle', 0.05, 0.08);
        this.addFloatingText(cx, cy, `+${coin} 💰`, '#ffde59', 11);
        this.flyItem(cx, cy, '💰', 'coinsVal', 1);
        this.updateUI();
        return;
      }
      const crop = CROPS[plot.crop];
      const left = Math.ceil(Math.max(0, this.growTimeOf(crop, plot) - (Date.now() - plot.plantedAt) / 1000));
      sound.playClick();
      this.addFloatingText(cx, cy, t('ЕЩЁ {0} с', left), '#ffffff');
    }
  }

  plantCrop(plot, crop, cx, cy, auto) {
    this.coins -= crop.seedCost;
    plot.crop = crop.id;
    plot.lastCrop = crop.id;
    plot.state = 'growing';
    plot.plantedAt = Date.now();
    plot.ripeAt = 0;
    plot.taps = 0;
    this.stats.planted += 1;
    if (!auto) {
      sound.playPlant();
      this.addFloatingText(cx, cy, `-💰${this.fmtNum(crop.seedCost)}`, '#ffde59');
      this.spawnDirtParticles(cx, cy);
    }
    this.updateUI();
  }

  harvestPlot(plot, cx, cy, auto) {
    const crop = CROPS[plot.crop];
    const levelBefore = this.level;
    plot.state = 'empty';
    plot.crop = null;
    plot.plantedAt = 0;
    plot.ripeAt = 0;
    const golden = this.hasBuilding('scarecrow') && Math.random() < BUILDING_SETTINGS.goldenChance * this.bpow('scarecrow');
    const amount = (golden ? 5 : 1) * (this.wheelActive() ? BUILDING_SETTINGS.wheelMult : 1) * (this.adBonusActive() ? 2 : 1);
    this.inventory[crop.id] += amount;
    this.stats.harvested += 1;
    this.xp += Math.round(this.xpOf(crop) * this.xpMult());
    this.valueLog.push({ t: Date.now(), v: this.priceOf(crop) * amount });

    if (auto) {
      sound.playAuto();
      this.addFloatingText(cx, cy, `+${amount} ${crop.icon}`, golden ? '#ffd23f' : '#c8f7dc', 10);
    } else {
      sound.playHarvest();
      this.addFloatingText(cx, cy, `+${amount} ${crop.icon}`, golden ? '#ffd23f' : '#7bed9f');
      this.spawnHarvestParticles(cx, cy);
    }

    this.flyItem(cx, cy, crop.icon, 'cropCountVal', Math.min(amount, 5));
    if (golden) {
      sound.playUnlock();
      this.buzz(40);
      this.addFloatingText(cx, cy - 22, t('ЗОЛОТОЙ УРОЖАЙ ×5!'), '#ffd23f', 12);
      this.spawnHarvestParticles(cx, cy);
      this.spawnHarvestParticles(cx, cy);
    }
    if (!auto) this.buzz(15);

    this.checkLevelUp(levelBefore);
    this.updateUI();
  }

  // Повышение уровня: надпись, что открылось, сундук за «пустые» уровни
  checkLevelUp(levelBefore) {
    if (this.level <= levelBefore) return;
    this.buzz(40);
    sound.playUnlock();
    this.addFloatingText(this.cw / 2, this.ch / 2, t('УРОВЕНЬ {0}!', this.level), '#ffde59', 20);
    const opened = [...Object.values(CROPS), ...Object.values(BUILDINGS)].filter((c) => c.levelReq === this.level);
    opened.forEach((c, i) => {
      this.addFloatingText(this.cw / 2, this.ch / 2 + 30 + i * 22, t('ОТКРЫТО: {0} {1}', c.icon, c.name), '#ffffff', 12);
    });
    if (LEVEL_CHESTS.includes(this.level)) {
      const bonus = Math.max(5 * this.priceOf(CROPS.wheat), Math.round(this.incomePerSec() * 90));
      this.coins += bonus;
      this.stats.earned += bonus;
      this.addFloatingText(this.cw / 2, this.ch / 2 + 30 + opened.length * 22, t('СУНДУК УРОВНЯ +💰{0}', this.fmtNum(bonus)), '#ffd23f', 12);
      this.flyItem(this.cw / 2, this.ch / 2, '💰', 'coinsVal', 6);
    }
    this.saveGame();
  }

  // Автопродажа под семена: не хватает монет на посадку, продаём ровно столько урожая, сколько нужно
  autoSellFor(need) {
    if (this.coins >= need) return true;
    if (this.coins + this.sellTotal() < need) return false; // всё равно не хватит, ничего не трогаем
    const list = Object.values(CROPS).slice().sort((a, b) => a.sellPrice - b.sellPrice);
    for (const c of list) {
      const have = this.sellable(c.id);
      if (have <= 0) continue;
      const price = this.priceOf(c);
      const units = Math.min(have, Math.ceil((need - this.coins) / price));
      if (units <= 0) continue;
      this.inventory[c.id] -= units;
      this.coins += units * price;
      this.stats.earned += units * price;
      if (this.coins >= need) break;
    }
    return this.coins >= need;
  }

  sellAll() {
    sound.ensureContext();
    const total = this.sellTotal();
    if (total <= 0) {
      sound.playClick();
      this.addFloatingText(this.cw / 2, this.ch / 2, t('НЕЧЕГО ПРОДАВАТЬ!'), '#ff4d4d');
      return;
    }
    this.coins += total;
    this.stats.earned += total;
    Object.keys(CROPS).forEach((id) => (this.inventory[id] -= this.sellable(id)));
    this.flyItem(this.cw / 2, this.ch / 2 - 40, '💰', 'coinsVal', 8);
    this.buzz(25);
    sound.playSell();
    this.addFloatingText(this.cw / 2, this.ch / 2 - 40, `+💰${this.fmtNum(total)}`, '#ffde59', 20);
    this.spawnHarvestParticles(this.cw / 2, this.ch / 2 - 40);
    this.updateUI();
    this.saveGame();
  }

  selectCrop(id) {
    sound.ensureContext();
    const crop = CROPS[id];
    if (this.level < crop.levelReq) {
      sound.playClick();
      this.addFloatingText(this.cw / 2, this.ch / 2, t('НУЖЕН УРОВЕНЬ {0}', crop.levelReq), '#ff4d4d');
      return;
    }
    this.selectedCrop = id;
    sound.playClick();
    this.updateUI();
  }

  buyUpgrade(id) {
    const u = UPGRADES[id];
    if (this.upgrades[id] >= u.maxLevel) return;
    if (u.levelReq && this.level < u.levelReq) return;
    const cost = this.upgradeCost(id);
    if (this.coins < cost) {
      sound.playClick();
      return;
    }
    this.coins -= cost;
    this.upgrades[id] += 1;
    this.stats.upgrades += 1;
    this.buzz(30);
    sound.playUnlock();
    this.updateUI();
    this.saveGame();
  }

  // Покупка декора: только красота, ставится сам (место выбирает installDecor)
  buyDecor(id) {
    const d = DECOR.find((x) => x.id === id);
    if (!d || this.decor.includes(id) || this.level < d.levelReq) return;
    if (this.coins < d.cost) {
      sound.playClick();
      return;
    }
    this.coins -= d.cost;
    this.decor.push(id);
    this.buzz(30);
    sound.playUnlock();
    this._shopKey = '';
    this.resize();
    this.addFloatingText(this.cw / 2, this.ch / 2, t('ДЕКОР ПОСТАВЛЕН!'), '#7bed9f', 14);
    this.updateUI();
    this.saveGame();
  }

  // ---------- ИНТЕРФЕЙС (HTML) ----------
  // Рисуем спрайты мифических плодов один раз при запуске
  buildSprites() {
    this.sprites = {};
    this.bldSprites = {};
    Object.keys(BUILDING_ART).forEach((id) => {
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 32;
      const g = c.getContext('2d');
      BUILDING_ART[id].forEach((row, y) => {
        for (let x = 0; x < 32; x++) {
          const col = BUILDING_PAL[row[x]];
          if (col) {
            g.fillStyle = col;
            g.fillRect(x, y, 1, 1);
          }
        }
      });
      this.bldSprites[id] = c;
    });
    FRUIT_SPRITE_IDS.forEach((id) => {
      const c = makeFruitSprite(id);
      if (c) this.sprites[id] = c;
    });
    // Новые здания и основание космического колеса рисуем кодом
    ['academy', 'observatory', 'exchange', 'alchemist', 'wheel'].forEach((id) => {
      this.bldSprites[id] = makeBuildingSprite(id);
    });
    // Иконки магазина
    this.shopIcons = {};
    ['plot', 'golden', 'plotup', 'goldup', 'mythup', 'speed', 'wisdom', 'value', 'autoHarvest'].forEach((k) => {
      this.shopIcons[k] = shopIconUrl(k);
    });
    Object.keys(BUILDINGS).forEach((id) => {
      this.shopIcons['b:' + id] = this.buildingIcon(id);
    });
  }

  // Иконка здания для магазина: рисуем здание без подписей, обрезаем пустые поля
  buildingIcon(id, lvl = 1) {
    const spr = this.bldSprites && this.bldSprites[id];
    if (!spr) return '';
    const c = document.createElement('canvas');
    c.width = BASE;
    c.height = BASE;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const saved = this.ctx;
    this.ctx = g;
    try {
      g.drawImage(spr, 0, 0, BASE, BASE);
      if (id === 'fountain') this.drawFountainWater({ boost: 0 }, 300);
      if (id === 'wheel') this.drawWheelTop({ boost: 0 }, 0);
      if (id === 'mill') this.drawMillBlades(1870);
      this.drawLevelFront(lvl, 0);
    } finally {
      this.ctx = saved;
    }
    const d = g.getImageData(0, 0, BASE, BASE).data;
    let x0 = BASE, x1 = -1, y0 = BASE, y1 = -1;
    for (let y = 0; y < BASE; y++) {
      for (let x = 0; x < BASE; x++) {
        if (d[(y * BASE + x) * 4 + 3] > 100) {
          x0 = Math.min(x0, x); x1 = Math.max(x1, x);
          y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
    }
    if (x1 < 0) return c.toDataURL();
    const side = Math.max(x1 - x0 + 1, y1 - y0 + 1);
    const out = document.createElement('canvas');
    out.width = side;
    out.height = side;
    const og = out.getContext('2d');
    og.imageSmoothingEnabled = false;
    og.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, Math.floor((side - (x1 - x0 + 1)) / 2), Math.floor((side - (y1 - y0 + 1)) / 2), x1 - x0 + 1, y1 - y0 + 1);
    return out.toDataURL();
  }

  // Картинка-иконка для магазина (HTML)
  shopIcon(key, cls = 'up-ico') {
    const url = this.shopIcons && this.shopIcons[key];
    return url ? `<img class="${cls}" alt="" src="${url}">` : '';
  }

  // Рисует спрайт плода в размере size (пиксели остаются чёткими)
  drawFruit(id, x, y, size) {
    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.sprites[id], Math.round(x), Math.round(y), size, size);
    ctx.restore();
  }

  buildSeedBar() {
    const bar = document.getElementById('seedBar');
    bar.innerHTML = '';
    // Карточки идут по порядку открытия (по уровню)
    this.seedOrder = Object.values(CROPS).slice().sort((x, y) => x.levelReq - y.levelReq);
    this.seedOrder.forEach((c) => {
      const btn = document.createElement('button');
      btn.className = 'seed-btn';
      btn.dataset.crop = c.id;
      const spr = this.sprites[c.id];
      const iconHtml = spr ? `<img class="seed-img" alt="" src="${spr.toDataURL()}">` : c.icon;
      btn.innerHTML = `<span class="seed-icon"><span class="seed-art">${iconHtml}</span><span class="seed-q">?</span></span><span class="seed-info"></span>`;
      btn.addEventListener('click', () => this.selectCrop(c.id));
      bar.appendChild(btn);
    });
  }

  setupUI() {
    const seedBar = document.getElementById('seedBar');
    seedBar.addEventListener('wheel', (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
          seedBar.scrollWidth <= seedBar.clientWidth ||
          getComputedStyle(seedBar).overflowX !== 'auto') return;

      const scale = event.deltaMode === 1 ? 16
        : event.deltaMode === 2 ? seedBar.clientWidth : 1;
      event.preventDefault();
      seedBar.scrollLeft += event.deltaY * scale;
    }, { passive: false });

    // Значки на кнопках: магазин и настройки
    [['shopBtn', 'cart'], ['settingsBtn', 'gear']].forEach(([id, name]) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = `<img class="btn-ico" alt="" src="${iconUrl(name)}">`;
    });
    document.getElementById('sellBtn').addEventListener('click', () => this.sellAll());
    document.getElementById('adBtn').addEventListener('click', () => this.watchAd());
    this.adRefresh();
    document.getElementById('placeCancel').addEventListener('click', () => this.cancelPlacing());
    document.getElementById('popupBtn').addEventListener('click', () => {
      const cb = this._popupCb;
      this._popupCb = null;
      this.hidePopup();
      if (cb) cb();
      this.nextPopup();
    });

    const modal = document.getElementById('shopModal');
    const openShop = () => {
      sound.ensureContext();
      sound.playClick();
      this._shopKey = '';
      modal.classList.remove('hidden');
      this.renderShop();
    };
    const closeShop = () => {
      if (modal.classList.contains('hidden')) return;
      this.closeShop();
      this.maybeShowFullscreenAd();
    };

    document.getElementById('shopBtn').addEventListener('click', openShop);

    // Настройки: звук и сброс прогресса
    const settings = document.getElementById('settingsModal');
    const confirmBox = document.getElementById('resetConfirm');
    const soundBtn = document.getElementById('soundBtn');
    try { sound.muted = localStorage.getItem('pixel_farm_muted') === '1'; } catch (e) {}
    const showSound = () => {
      soundBtn.textContent = sound.muted ? t('🔇 ЗВУК: ВЫКЛ') : t('🔊 ЗВУК: ВКЛ');
    };
    showSound();
    document.getElementById('settingsBtn').addEventListener('click', () => {
      sound.ensureContext();
      sound.playClick();
      confirmBox.style.display = 'none';
      settings.classList.remove('hidden');
    });
    document.getElementById('settingsClose').addEventListener('click', () => settings.classList.add('hidden'));
    settings.addEventListener('click', (e) => {
      if (e.target === settings) settings.classList.add('hidden');
    });
    soundBtn.addEventListener('click', () => {
      sound.toggleMute();
      showSound();
      sound.playClick();
      try { localStorage.setItem('pixel_farm_muted', sound.muted ? '1' : '0'); } catch (e) {}
    });
    // Язык: переключаем RU/EN, сохраняем прогресс и перезагружаем игру (весь текст строится заново)
    const langBtn = document.getElementById('langBtn');
    langBtn.textContent = lang === 'ru' ? t('🌐 ЯЗЫК: РУССКИЙ') : t('🌐 ЯЗЫК: ENGLISH');
    langBtn.addEventListener('click', async () => {
      sound.playClick();
      saveLang(lang === 'ru' ? 'en' : 'ru');
      try { if (this.adBonusActive()) sessionStorage.setItem('pixel_farm_ad_until', String(this.adBonusUntil)); } catch (e) {}
      try { await Promise.race([this.saveGame(), new Promise((res) => setTimeout(res, 1500))]); } catch (e) {}
      window.location.reload();
    });
    document.getElementById('resetBtn').addEventListener('click', () => {
      sound.playClick();
      confirmBox.style.display = '';
    });
    document.getElementById('resetNo').addEventListener('click', () => {
      sound.playClick();
      confirmBox.style.display = 'none';
    });
    document.getElementById('resetYes').addEventListener('click', () => this.resetProgress());
    document.getElementById('shopClose').addEventListener('click', closeShop);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeShop();
    });
    document.getElementById('upgradeList').addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) {
        this._shopTab = tabBtn.dataset.tab;
        this._shopKey = '';
        sound.playClick();
        this.renderShop();
        return;
      }
      const btn = e.target.closest('[data-up]');
      if (!btn || btn.disabled) return;
      const id = btn.dataset.up;
      if (id === 'plot') this.startPlacing('regular');
      else if (id === 'golden') this.startPlacing('golden');
      else if (id === 'plotup') this.startUpgrading();
      else if (id === 'goldup') this.startGolden();
      else if (id === 'mythup') this.startMythic();
      else if (id.startsWith('bl:')) this.upgradeBuilding(id.slice(3));
      else if (id.startsWith('dc:')) this.buyDecor(id.slice(3));
      else if (id.startsWith('b:')) this.startPlacingBuilding(id.slice(2));
      else this.buyUpgrade(id);
    });

    this.updateUI();
  }

  renderShop() {
    const modal = document.getElementById('shopModal');
    if (modal.classList.contains('hidden')) return;

    // Перерисовываем только если что-то изменилось, чтобы не сбивать нажатия
    const tab = this._shopTab || 'plots';
    const key = JSON.stringify([this.coins, this.upgrades, this.plots.map((p) => this.plotTier(p)).join(''), this.buildings.map((q) => q.lvl || 1).join(''), this.level, tab, this.decor.length]);
    if (key === this._shopKey) return;
    this._shopKey = key;

    const list = document.getElementById('upgradeList');
    const noSlots = this.plotSlots().length === 0;
    const noBldSlots = this.buildingSlots().length === 0;
    const regCost = this.nextRegularCost();
    const regMax = regCost === null || noSlots;
    const goldCost = this.nextGoldenCost();
    const goldMax = goldCost === null || noSlots;
    const upCost = this.plotUpgradeCost();
    const upgradedCount = this.plots.filter((p) => p.upgraded).length;
    const upLeft = this.plots.filter((p) => this.canUpgrade(p)).length;
    const bonusPct = Math.round(NEIGHBOR_BONUS * 100);

    const ico = (k) => this.shopIcon(k);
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

    // Вкладка «Грядки»
    const canReg = !regMax && this.coins >= regCost;
    const canGold = !goldMax && this.coins >= goldCost;
    const plotsHtml =
      `<div class="shop-title">${t('ГРЯДКИ')}</div>` +
      card(ico('plot'), t('Новая грядка'), t('Ставишь сам, рядом с уже имеющимися'),
        t('Обычных: {0} из {1}', this.regularCount(), START_PLOTS.length + PLOT_COSTS.length),
        'plot', canReg, regMax, regMax ? (regCost === null ? t('МАКС') : t('НЕТ МЕСТА')) : '💰' + this.fmtNum(regCost)) +
      `<div class="shop-title">${t('ЗОЛОТЫЕ ГРЯДКИ')}</div>` +
      card(ico('golden'), t('Золотая грядка'), t('Золотые плоды, сама сажает и собирает, +{0}% роста соседям', bonusPct),
        t('Куплено золотых: {0} из {1}', this.boughtGoldenCount(), GOLDEN_BOUGHT_MAX),
        'golden', canGold, goldMax, goldMax ? (goldCost === null ? t('МАКС') : t('НЕТ МЕСТА')) : '💰' + this.fmtNum(goldCost));

    // Вкладка «Здания»
    let canBld = false;
    const bldHtml = Object.values(BUILDINGS).map((def) => {
      const bd = this.getBuilding(def.id);
      if (bd) {
        const lvl = bd.lvl || 1;
        const maxed = lvl >= BUILDING_LEVEL_MAX;
        const upCost = maxed ? 0 : Math.round(def.cost * BUILDING_LEVEL_COSTS[lvl - 1]);
        const canUp = !maxed && this.coins >= upCost;
        if (canUp) canBld = true;
        const power = decimal(+this.bpow(def.id).toFixed(2));
        const iconKey = lvl > 1 ? `b:${def.id}:${lvl}` : 'b:' + def.id;
        if (!this.shopIcons[iconKey]) this.shopIcons[iconKey] = this.buildingIcon(def.id, lvl);
        const stars = Array.from({ length: BUILDING_LEVEL_MAX }, (_, i) => `<span class="star${i < lvl ? ' on' : ''}">★</span>`).join('');
        return card(ico(iconKey), def.name, def.desc, t('{0} Уровень {1} из {2}, сила ×{3}', stars, lvl, BUILDING_LEVEL_MAX, power), 'bl:' + def.id, canUp, maxed, maxed ? t('МАКС') : '⬆💰' + this.fmtNum(upCost), 'built tier' + lvl);
      }
      const built = false;
      const locked = this.level < def.levelReq;
      const off = built || locked || noBldSlots;
      const can = !off && this.coins >= def.cost;
      if (can) canBld = true;
      const label = built ? t('ЕСТЬ') : locked ? t('УР.{0}', def.levelReq) : noBldSlots ? t('НЕТ МЕСТА') : '💰' + this.fmtNum(def.cost);
      return card(ico('b:' + def.id), def.name, def.desc, built ? t('Построено') : t('Открывается с {0} уровня', def.levelReq), 'b:' + def.id, can, off, label, built ? 'built' : locked ? 'locked' : '');
    }).join('');

    // Вкладка «Улучшения»
    const canPlotUp = upLeft > 0 && this.coins >= upCost;
    const goldUpCost = this.goldenUpgradeCost();
    const blueLeft = this.plots.filter((p) => this.canMakeGolden(p)).length;
    const goldFull = this.convertedGoldenCount() >= this.goldenConvMax();
    const canGoldUp = blueLeft > 0 && this.coins >= goldUpCost;
    const mythCost = this.mythicCost();
    const mythLeft = this.plots.filter((p) => p.premium && !p.mythic).length;
    const mythLocked = this.level < MYTHIC_LEVEL;
    const mythFull = this.mythicCount() >= MYTHIC_MAX;
    const mythWait = !mythLocked && !mythFull && mythCost === null; // десяток куплен, следующий откроется с уровнем
    const canMyth = !mythLocked && !mythFull && !mythWait && mythLeft > 0 && this.coins >= (mythCost || Infinity);
    const mythLabel = mythFull ? t('МАКС') : mythLocked ? t('УР.{0}', MYTHIC_LEVEL) : mythWait ? t('УР.{0}', this.nextMythicLevel()) : mythLeft === 0 ? t('НЕТ ⭐') : '💰' + this.fmtNum(mythCost);
    let canUps = canPlotUp || canGoldUp || canMyth;
    const upsHtml =
      `<div class="shop-title">${t('ГРЯДКИ')}</div>` +
      card(ico('plotup'), t('Улучшить грядку'), t('Можно сажать тыкву и виноград'),
        t('Улучшено: {0} из {1}', upgradedCount, this.plots.length - this.boughtGoldenCount()),
        'plotup', canPlotUp, upLeft === 0, upLeft === 0 ? t('МАКС') : '💰' + this.fmtNum(upCost)) +
      card(ico('goldup'), t('Улучшить до золотой'), t('Синяя грядка становится золотой: сама сажает и собирает, золотые плоды'),
        t('Улучшено до золотых: {0} из {1}', this.convertedGoldenCount(), this.goldenConvMax()),
        'goldup', canGoldUp, blueLeft === 0, goldFull ? t('МАКС') : blueLeft === 0 ? t('НЕТ 🔷') : '💰' + this.fmtNum(goldUpCost)) +
      card(ico('mythup'), t('Улучшить до мифической'), t('Золотая грядка становится мифической: самые дорогие плоды, +{0}% роста соседям', Math.round(MYTHIC_NEIGHBOR_BONUS * 100)),
        t('Мифических: {0} из {1} (всего до {2})', this.mythicCount(), this.mythicCap() || MYTHIC_CAPS[0][1], MYTHIC_MAX),
        'mythup', canMyth, mythLocked || mythFull || mythWait || mythLeft === 0, mythLabel, mythLocked || mythWait ? 'locked' : '') +
      `<div class="shop-title">${t('ХОЗЯЙСТВО')}</div>` +
      Object.values(UPGRADES).map((u) => {
        const lvl = this.upgrades[u.id];
        const max = lvl >= u.maxLevel;
        const cost = this.upgradeCost(u.id);
        const lockedUp = !!u.levelReq && this.level < u.levelReq;
        const can = !max && !lockedUp && this.coins >= cost;
        if (can) canUps = true;
        return card(ico(u.id), u.name, u.description, t('Уровень {0} из {1}<br>{2}', lvl, u.maxLevel, this.effectText(u.id)),
          u.id, can, max || lockedUp, max ? t('МАКС') : lockedUp ? t('УР.{0}', u.levelReq) : '💰' + this.fmtNum(cost), lockedUp ? 'locked' : '');
      }).join('');

    // Вкладка «Декор»: только красота, открывается по уровням
    let canDec = false;
    const decorHtml = DECOR.map((d) => {
      if (!this.shopIcons['d:' + d.id]) this.shopIcons['d:' + d.id] = this.decorIcon ? this.decorIcon(d.id) : '';
      const owned = this.decor.includes(d.id);
      const locked = this.level < d.levelReq;
      const can = !owned && !locked && this.coins >= d.cost;
      if (can) canDec = true;
      const label = owned ? t('ЕСТЬ') : locked ? t('УР.{0}', d.levelReq) : '💰' + this.fmtNum(d.cost);
      return card(ico('d:' + d.id), d.name, d.desc, owned ? t('Стоит на ферме') : locked ? t('Открывается с {0} уровня', d.levelReq) : t('Просто красота'), 'dc:' + d.id, can, owned || locked, label, owned ? 'built' : locked ? 'locked' : '');
    }).join('');

    // Вкладки с красной меткой, если на ней можно что-то купить
    const marks = { plots: canReg || canGold, buildings: canBld, upgrades: canUps, decor: canDec };
    const tabs = [['plots', this.shopIcon('plot', 'tab-ico') + ' ' + t('Грядки')], ['buildings', this.shopIcon('b:coop', 'tab-ico') + ' ' + t('Здания')], ['upgrades', this.shopIcon('speed', 'tab-ico') + ' ' + t('Улучшения')], ['decor', this.shopIcon('d:flowers', 'tab-ico') + ' ' + t('Декор')]];
    const tabsHtml = '<div class="shop-tabs">' + tabs.map(([id, label]) =>
      `<button class="shop-tab ${tab === id ? 'active' : ''} ${marks[id] ? 'alert' : ''}" data-tab="${id}">${label}</button>`).join('') + '</div>';

    list.innerHTML = tabsHtml + { plots: plotsHtml, buildings: bldHtml, upgrades: upsHtml, decor: decorHtml }[tab];
  }

  updateUI() {
    this.checkQuests();
    const lvl = this.level;
    let totalCrops = 0;
    Object.values(CROPS).forEach((c) => (totalCrops += this.inventory[c.id]));
    const sellValue = this.sellTotal();

    document.getElementById('coinsVal').textContent = this.fmtMoney(this.coins);
    document.getElementById('cropCountVal').textContent = this.fmtMoney(totalCrops);
    document.getElementById('levelVal').textContent = lvl;
    document.getElementById('sellBtn').textContent = sellValue > 0 ? t('💰 ПРОДАТЬ +{0}', this.fmtMoney(sellValue)) : t('💰 ПРОДАТЬ');

    // Полоска опыта
    let pct = 100;
    if (lvl < MAX_LEVEL) {
      const from = LEVEL_XP[lvl];
      const to = LEVEL_XP[lvl + 1];
      pct = Math.round(((this.xp - from) / (to - from)) * 100);
    }
    document.getElementById('xpFill').style.width = `${Math.max(0, Math.min(100, pct))}%`;

    // Быстрая цель
    const q = this.questAt(this.questIndex);
    const have = Math.min(this.questProgress(q), q.target);
    document.getElementById('questText').textContent = q.text;
    document.getElementById('questReward').textContent = `+💰${this.fmtNum(q.reward)}`;
    document.getElementById('questFill').style.width = `${Math.round((have / q.target) * 100)}%`;
    document.getElementById('questCount').textContent = `${this.fmtNum(have)}/${this.fmtNum(q.target)}`;

    // Панель семян: «прогрессивное открытие»
    // open: открыта; next: ближайшая закрытая (серая иконка); silhouette: следующие 3 (силуэт и ?);
    // hidden: все остальные (только большой ?). Пересчитывается при каждом обновлении, в том числе при новом уровне.
    const lockedIds = (this.seedOrder || []).filter((c) => lvl < c.levelReq).map((c) => c.id);
    document.querySelectorAll('.seed-btn').forEach((btn) => {
      const c = CROPS[btn.dataset.crop];
      const locked = lvl < c.levelReq;
      const pos = lockedIds.indexOf(c.id); // 0 = ближайшая закрытая
      btn.dataset.state = !locked ? 'open' : pos === 0 ? 'next' : pos <= 3 ? 'silhouette' : 'hidden';
      btn.classList.toggle('locked', locked);
      btn.classList.toggle('premium', c.tier === 2);
      btn.classList.toggle('special', c.tier === 1);
      btn.classList.toggle('mythic', c.tier === 3);
      btn.classList.toggle('selected', !locked && this.selectedCrop === c.id);
      btn.classList.toggle('poor', !locked && this.coins < c.seedCost);
      btn.querySelector('.seed-info').textContent = locked ? t('УР.{0}', c.levelReq) : `💰${this.fmt(c.seedCost)}`;
    });

    // Кнопка магазина мигает, когда есть что купить
    const canBuy = Object.values(UPGRADES).some(
      (u) => this.upgrades[u.id] < u.maxLevel && (!u.levelReq || this.level >= u.levelReq) && this.coins >= this.upgradeCost(u.id)
    );
    const rc = this.nextRegularCost();
    const gc = this.nextGoldenCost();
    const hasSlot = this.plotSlots().length > 0;
    const canBuyPlot = hasSlot && ((rc !== null && this.coins >= rc) || (gc !== null && this.coins >= gc));
    const canUpPlot = (this.plots.some((p) => this.canMakeMythic(p)) && this.coins >= (this.mythicCost() || Infinity)) ||
      (this.plots.some((p) => this.canUpgrade(p)) && this.coins >= this.plotUpgradeCost()) ||
      (this.plots.some((p) => this.canMakeGolden(p)) && this.coins >= this.goldenUpgradeCost());
    const canBuyBld = this.buildingSlots().length > 0 && Object.values(BUILDINGS).some((d) => !this.hasBuilding(d.id) && this.level >= d.levelReq && this.coins >= d.cost);
    document.getElementById('shopBtn').classList.toggle('alert', canBuy || canBuyPlot || canUpPlot || canBuyBld);

    document.getElementById('hint').style.display = this.tutorialDone ? 'none' : '';
    document.getElementById('placeBanner').style.display = this.placing || this.upgrading ? '' : 'none';
    if (typeof this.placing === 'string' && this.placing.startsWith('building:')) {
      const d = BUILDINGS[this.placing.slice(9)];
      document.getElementById('placeText').textContent = t('Выбери место: {0} {1} (💰{2})', d.icon, d.name, this.fmtNum(d.cost));
    } else if (this.placing) {
      const c = this.nextPlotCost(this.placing);
      document.getElementById('placeText').textContent = this.placing === 'golden'
        ? t('Выбери место для ⭐ золотой грядки (💰{0})', this.fmtNum(c))
        : t('Выбери место для грядки (💰{0})', this.fmtNum(c));
    } else if (this.upgrading === 'mythic') {
      document.getElementById('placeText').textContent = t('Выбери золотую грядку для мифической (💰{0})', this.fmtNum(this.mythicCost() || 0));
    } else if (this.upgrading === 'gold') {
      document.getElementById('placeText').textContent = t('Выбери синюю грядку для золота (💰{0})', this.fmtNum(this.goldenUpgradeCost()));
    } else if (this.upgrading) {
      document.getElementById('placeText').textContent = t('Выбери грядку для улучшения (💰{0})', this.fmtNum(this.plotUpgradeCost()));
    }
    this.renderShop();
  }

  // ---------- СОХРАНЕНИЕ ----------
  // Полный сброс: затираем сохранение (и локальное, и облачное) и перезагружаем игру
  async resetProgress() {
    this.resetting = true; // останавливаем автосохранение, чтобы оно не вернуло прогресс
    await sdk.saveData({ v: 0 });
    try { localStorage.removeItem('pixel_farm_save'); } catch (e) {}
    window.location.reload();
  }

  saveGame() {
    if (this.resetting) return Promise.resolve();
    return sdk.saveData({
      v: SAVE_VERSION,
      coins: this.coins,
      xp: this.xp,
      inventory: this.inventory,
      upgrades: this.upgrades,
      stats: this.stats,
      buildings: this.buildings,
      questIndex: this.questIndex,
      lastDaily: this.lastDaily,
      streak: this.streak,
      savedAt: Date.now(),
      selectedCrop: this.selectedCrop,
      tutorialDone: this.tutorialDone,
      won: this.gameWon,
      dragon: this.dragonSave ? this.dragonSave() : null,
      decor: this.decor,
      guides: this.guides,
      plots: this.plots.map((p) => ({
        x: p.x,
        y: p.y,
        crop: p.crop,
        state: p.state,
        plantedAt: p.plantedAt,
        premium: p.premium,
        upgraded: p.upgraded,
        conv: p.conv,
        mythic: p.mythic,
        lastCrop: p.lastCrop,
      })),
    });
  }

  async loadSave() {
    const saved = await sdk.loadData();
    if (!saved) return;

    if (typeof saved.coins === 'number') this.coins = saved.coins;

    if (saved.v === 2 || saved.v === 3) {
      if (typeof saved.xp === 'number') this.xp = saved.xp;
      if (saved.inventory) {
        Object.keys(CROPS).forEach((id) => {
          if (typeof saved.inventory[id] === 'number') this.inventory[id] = saved.inventory[id];
        });
      }
      if (saved.upgrades) {
        Object.keys(UPGRADES).forEach((id) => {
          if (typeof saved.upgrades[id] === 'number') {
            this.upgrades[id] = Math.max(0, Math.min(UPGRADES[id].maxLevel, saved.upgrades[id]));
          }
        });
      }
      if (saved.stats) {
        Object.keys(this.stats).forEach((k) => {
          if (typeof saved.stats[k] === 'number') this.stats[k] = saved.stats[k];
        });
      }
      if (typeof saved.questIndex === 'number') this.questIndex = saved.questIndex;
      if (typeof saved.lastDaily === 'string') this.lastDaily = saved.lastDaily;
      if (typeof saved.streak === 'number') this.streak = saved.streak;
      if (typeof saved.savedAt === 'number') this.awaySeconds = (Date.now() - saved.savedAt) / 1000;
      if (Array.isArray(saved.buildings)) {
        saved.buildings.forEach((sb) => {
          const def = BUILDINGS[sb.id];
          if (!def || this.hasBuilding(sb.id) || !(Number.isInteger(sb.x) && Number.isInteger(sb.y) && Math.abs(sb.x) <= COORD_LIMIT && Math.abs(sb.y) <= COORD_LIMIT)) return;
          const b = { id: sb.id, x: sb.x, y: sb.y, t: 0, lvl: Math.max(1, Math.min(BUILDING_LEVEL_MAX, sb.lvl || 1)) };
          if (sb.id === 'coop') {
            b.eggs = Math.min(BUILDING_SETTINGS.eggMax, sb.eggs || 0);
            b.made = sb.made || 0;
            b.goldenAt = sb.goldenAt || 1 + Math.floor(Math.random() * BUILDING_SETTINGS.goldenEggWithin);
            b.goldenReady = !!sb.goldenReady;
            b.goldenDone = !!sb.goldenDone;
          }
          if (sb.id === 'castle') b.chest = !!sb.chest;
          if (sb.id === 'academy' || sb.id === 'wheel' || sb.id === 'alchemist') b.boost = 0;
          if (sb.id === 'fountain') b.scroll = !!sb.scroll;
          if (sb.id === 'shop') {
            b.orders = Array.isArray(sb.orders) ? sb.orders.filter((o) => CROPS[o.crop]).slice(0, BUILDING_SETTINGS.orderMax) : [];
          }
          this.buildings.push(b);
        });
      }
      this.gameWon = !!saved.won || this.hasBuilding('wheel');
      if (this.restoreDragon) this.restoreDragon(saved);
      this.decor = Array.isArray(saved.decor) ? saved.decor.filter((id) => DECOR.some((d) => d.id === id)) : [];
      this.guides = saved.guides && typeof saved.guides === 'object' ? { ...saved.guides } : {};
      this.tutorialDone = !!saved.tutorialDone;
      if (Array.isArray(saved.plots)) {
        // Старые координаты грядок из версии 2 (по номеру)
        const OLD_POS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [3, 0], [3, 1], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3]];
        const loaded = [];
        saved.plots.forEach((sp) => {
          let x;
          let y;
          if (saved.v === 2) {
            if (!sp.unlocked || !OLD_POS[sp.id]) return;
            [x, y] = OLD_POS[sp.id];
          } else {
            x = sp.x;
            y = sp.y;
          }
          if (!(Number.isInteger(x) && Number.isInteger(y) && Math.abs(x) <= COORD_LIMIT && Math.abs(y) <= COORD_LIMIT)) return;
          if (loaded.some((l) => l.x === x && l.y === y)) return;
          const p = { x, y, crop: null, state: 'empty', plantedAt: 0, ripeAt: 0, premium: !!sp.premium || !!sp.mythic, upgraded: !!sp.upgraded, conv: !!sp.conv, mythic: !!sp.mythic, lastCrop: CROPS[sp.lastCrop] ? sp.lastCrop : null };
          if (sp.state !== 'empty' && CROPS[sp.crop]) {
            p.state = sp.state;
            p.crop = sp.crop;
            p.plantedAt = sp.plantedAt;
            // Созрело, пока игрока не было
            if (sp.state === 'growing' && Date.now() - sp.plantedAt >= this.growTimeOf(CROPS[sp.crop]) * 1000) {
              this.offlineGains[sp.crop] = (this.offlineGains[sp.crop] || 0) + 1;
            }
          }
          loaded.push(p);
        });
        if (loaded.length > 0) this.plots = loaded;
      }
      const sel = CROPS[saved.selectedCrop];
      if (sel && this.level >= sel.levelReq) this.selectedCrop = sel.id;
    } else if (typeof saved.wheatInventory === 'number') {
      this.inventory.wheat = saved.wheatInventory;
      this.tutorialDone = true;
    }

    this.relocateBuildings();
    this.updateUI();
    this.resize(true);
  }

  // Здание должно стоять на краю фермы и касаться ровно одной грядки. Старые сохранения, где здание
  // оказалось внутри фермы (в «кармане» между грядками), переносим на ближайшее подходящее место.
  relocateBuildings() {
    if (this.plots.length === 0) return;
    const touching = (b) => this.plots.filter((p) => Math.abs(p.x - b.x) + Math.abs(p.y - b.y) === 1).length;
    this.buildings.slice().forEach((b) => {
      if (touching(b) === 1) return;
      const rest = this.buildings.filter((q) => q !== b);
      const keep = this.buildings;
      this.buildings = rest; // на время поиска убираем здание, чтобы его клетка считалась свободной
      const slots = this.buildingSlots();
      this.buildings = keep;
      if (slots.length === 0) return;
      slots.sort((m, n) => Math.abs(m.x - b.x) + Math.abs(m.y - b.y) - (Math.abs(n.x - b.x) + Math.abs(n.y - b.y)));
      b.x = slots[0].x;
      b.y = slots[0].y;
    });
  }

  // ---------- ЦЕЛИ, ОКНА, ЭФФЕКТЫ ЭТАПА 4 ----------
  // Сколько уже выполнено по цели
  questProgress(q) {
    switch (q.stat) {
      case 'level': return this.level;
      case 'buildings': return this.buildings.length;
      case 'golden': return this.goldenCount();
      case 'mythic': return this.mythicCount();
      case 'mill': return this.hasBuilding('mill') ? 1 : 0;
      case 'late': return ['castle', 'fountain', 'wheel'].filter((id) => this.hasBuilding(id)).length;
      default: return this.stats[q.stat] || 0;
    }
  }

  // Деньги на экране: большие числа коротко, 4 значащие цифры (311.7M, 11.58M)
  fmtMoney(n) {
    return this.fmtNum(n);
  }

  // Короткая запись больших чисел, 4 значащие цифры: 9999, 12.5K, 311.7M, 11.58M
  fmtNum(n) {
    n = Math.round(n);
    if (n < 10000) return `${n}`;
    const units = ['', 'K', 'M', 'B', 'T'];
    let i = 0;
    let v = n;
    while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
    let s = v.toPrecision(4);
    if (parseFloat(s) >= 1000 && i < units.length - 1) { v /= 1000; i++; s = v.toPrecision(4); }
    if (s.includes('e')) s = String(Math.round(v));
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s + units[i];
  }

  questAt(i) {
    if (i < QUESTS.length) return QUESTS[i];
    // Дальше бесконечно: «Заработай N монет», N каждый раз вдвое больше, награда 6% от N
    const n = i - QUESTS.length + 1;
    const target = 20000000000 * Math.pow(2, n);
    return { stat: 'earned', target, reward: Math.round(target * 0.06), text: t('Заработай {0} монет', this.fmtNum(target)) };
  }

  checkQuests() {
    let guard = 0;
    while (guard++ < 10) {
      const q = this.questAt(this.questIndex);
      if (this.questProgress(q) < q.target) break;
      this.questIndex += 1;
      this.coins += q.reward;
      sound.playUnlock();
      this.buzz(40);
      const cx = this.cw / 2;
      const cy = this.ch / 2;
      this.addFloatingText(cx, cy - 60, t('ЗАДАНИЕ ВЫПОЛНЕНО!'), '#ffde59', 14);
      this.addFloatingText(cx, cy - 36, `+💰${this.fmtNum(q.reward)}`, '#7bed9f', 14);
      this.flyItem(cx, cy - 40, '💰', 'coinsVal', 8);
    }
  }

  buzz(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  // Иконки летят к счётчику
  flyItem(x, y, icon, targetId, count = 1) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const c = this.canvas.getBoundingClientRect();
    const tx = r.left + r.width / 2 - c.left;
    const ty = r.top + r.height / 2 - c.top;
    for (let i = 0; i < count; i++) {
      const sx = x + (Math.random() - 0.5) * 30;
      const sy = y + (Math.random() - 0.5) * 30;
      this.flyers.push({ x: sx, y: sy, sx, sy, tx, ty, t: -i * 0.06, icon, targetId });
    }
  }

  bump(targetId) {
    const el = document.getElementById(targetId);
    const box = el && el.closest('.hud-box');
    if (!box) return;
    box.classList.remove('bump');
    void box.offsetWidth;
    box.classList.add('bump');
  }

  dateKey(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  // ---------- Бонус «x2 Доход + Автосбор» за рекламу с наградой ----------
  // Бонус включается только в onRewarded и длится AD_BONUS_SECONDS; в сохранение не пишется.
  adBonusActive() {
    return !!this.adBonusUntil && Date.now() < this.adBonusUntil;
  }

  adText() {
    if (this.adBonusActive()) {
      const left = Math.ceil((this.adBonusUntil - Date.now()) / 1000);
      return t('x2 ДОХОД {0}с', left);
    }
    if (this.adBusy) return t('🎬 ЖДИТЕ…');
    return t('🎬 РЕКЛАМА: x2 ДОХОД');
  }

  // Обновляет подпись и блокировку кнопки (только если что-то изменилось)
  adRefresh() {
    const btn = document.getElementById('adBtn');
    if (!btn) return;
    const active = this.adBonusActive();
    const text = this.adText();
    if (btn.textContent !== text) btn.textContent = text;
    btn.disabled = active || !!this.adBusy;
    btn.classList.toggle('active', active);
  }

  // Каждый кадр: следим за таймером и в конце возвращаем x1 и обычный сбор
  adTick() {
    if (this.adBonusUntil && !this.adBonusActive()) {
      this.adBonusUntil = 0;
      this.addFloatingText(this.cw / 2, this.ch / 2, t('БОНУС ЗАКОНЧИЛСЯ'), '#ffffff', 14);
    }
    this.adRefresh();
  }

  pauseForAd() {
    if (this.adPausedAt) return;
    this.adPausedAt = Date.now();
    document.getElementById('game-wrapper').inert = true;
    sound.setPaused(true);
    sdk.gameplayStop();
  }

  resumeAfterAd() {
    if (!this.adPausedAt) return;
    const elapsed = Date.now() - this.adPausedAt;
    for (const plot of this.plots) {
      if (plot.state === 'growing') plot.plantedAt += elapsed;
      if (plot.state === 'ripe' && plot.ripeAt) plot.ripeAt += elapsed;
    }
    for (const entry of this.valueLog) entry.t += elapsed;
    this.adPausedAt = 0;
    document.getElementById('game-wrapper').inert = false;
    this.lastTime = performance.now();
    if (!document.hidden) {
      if (document.hasFocus()) sound.setPaused(false);
      sdk.gameplayStart();
    }
  }

  maybeShowFullscreenAd() {
    if (this.fullscreenAdElapsed < FULLSCREEN_AD_INTERVAL || !this.tutorialDone ||
        this.adBusy || this.adBonusActive() || document.hidden || !document.hasFocus() ||
        !document.getElementById('popup').classList.contains('hidden') ||
        !document.getElementById('settingsModal').classList.contains('hidden')) return;
    if (!sdk.canShowFullscreenAd()) return;

    this.fullscreenAdElapsed = 0;
    this.adBusy = true;
    this.adRefresh();
    const status = document.getElementById('fullscreenAdStatus');
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      this.adBusy = false;
      status.hidden = true;
      this.resumeAfterAd();
      this.adRefresh();
    };
    sdk.showFullscreenAd({
      onOpen: () => {
        if (finished) return;
        status.hidden = false;
        this.pauseForAd();
      },
      onClose: finish,
      onError: finish,
    });
  }

  watchAd() {
    if (this.adBusy || this.adBonusActive()) return;
    this.adBusy = true;
    this.adRefresh();
    let rewarded = false;
    let finished = false;
    const done = (failed = false) => {
      if (finished) return;
      finished = true;
      this.adBusy = false;
      this.resumeAfterAd();
      if (rewarded) {
        this.adBonusUntil = Date.now() + AD_BONUS_SECONDS * 1000;
        sound.playUnlock();
        this.addFloatingText(this.cw / 2, this.ch / 2, t('x2 ДОХОД + САМ СОБИРАЕТ!'), '#ffd23f', 16);
      } else if (failed) {
        this.addFloatingText(this.cw / 2, this.ch / 2, t('РЕКЛАМА НЕДОСТУПНА'), '#ff8a8a', 12);
      }
      this.adRefresh();
    };
    sdk.showRewarded({
      onOpen: () => { if (!finished) this.pauseForAd(); },
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => done(),
      onError: () => done(true),
    });
  }

  collectAllRipe() {
    let n = 0;
    this.plots.forEach((plot) => {
      if (plot.state === 'ripe') {
        const { px, py } = this.plotPos(plot);
        this.harvestPlot(plot, px + this.tile / 2, py + this.tile / 2, true);
        n += 1;
      }
    });
    if (n > 0) {
      sound.playHarvest();
      this.buzz(30);
    }
  }

  queuePopups() {
    // 1. Что созрело, пока игрока не было
    const gains = Object.entries(this.offlineGains);
    if (gains.length > 0 && this.awaySeconds >= 30) {
      const lines = gains.map(([id, n]) => `${this.iconHtml ? this.iconHtml(id) : CROPS[id].icon} × ${n}`).join('&nbsp;&nbsp;');
      this.popupQueue.push({
        title: t('С ВОЗВРАЩЕНИЕМ!'),
        body: `${t('Пока тебя не было, созрело:')}<div class="popup-big">${lines}</div>`,
        btn: t('ЗАБРАТЬ'),
        cb: () => this.collectAllRipe(),
      });
    }

    // 2. Ежедневная награда (после первой посадки)
    if (this.tutorialDone) {
      const today = this.dateKey(0);
      if (this.lastDaily !== today) {
        const newStreak = this.lastDaily === this.dateKey(-1) ? this.streak + 1 : 1;
        const reward = Math.round(20 * Math.min(newStreak, 7) * (1 + 0.5 * (this.level - 1)));
        this.popupQueue.push({
          title: t('ПОДАРОК ДНЯ'),
          body: `${t('Серия: {0} дн.', newStreak)}<div class="popup-big">+💰${this.fmtNum(reward)}</div>${t('Заходи каждый день: награда растёт!')}`,
          btn: t('ЗАБРАТЬ'),
          cb: () => {
            this.lastDaily = today;
            this.streak = newStreak;
            this.coins += reward;
            this.flyItem(this.cw / 2, this.ch / 2, '💰', 'coinsVal', 8);
            sound.playSell();
            this.buzz(30);
            this.updateUI();
            this.saveGame();
          },
        });
      }
    }
    this.nextPopup();
  }

  nextPopup() {
    if (this.popupQueue.length === 0) return;
    const p = this.popupQueue.shift();
    this._popupCb = p.cb;
    document.getElementById('popupTitle').textContent = p.title;
    document.getElementById('popupBody').innerHTML = p.body;
    document.getElementById('popupBtn').textContent = p.btn;
    document.getElementById('popup').classList.remove('hidden');
  }

  hidePopup() {
    document.getElementById('popup').classList.add('hidden');
  }

  // ---------- ЭФФЕКТЫ ----------
  addFloatingText(x, y, text, color = '#fff', size = 12) {
    this.floatingTexts.push({ x, y, text, color, size, alpha: 1, vy: -1.0, life: 0 });
  }

  spawnDirtParticles(x, y) {
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 2;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        color: Math.random() > 0.5 ? '#5c3c24' : '#855832',
        size: 3 + Math.floor(Math.random() * 3),
        alpha: 1,
      });
    }
  }

  spawnHarvestParticles(x, y) {
    const colors = ['#f4d03f', '#e67e22', '#7bed9f', '#ffffff'];
    for (let i = 0; i < 16; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 4 + Math.floor(Math.random() * 3),
        alpha: 1,
      });
    }
  }

  // ---------- ЦИКЛ ----------
  loop(currentTime) {
    const dt = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;
    if (!this.adBusy && !document.hidden && document.hasFocus()) {
      this.fullscreenAdElapsed = Math.min(FULLSCREEN_AD_INTERVAL, this.fullscreenAdElapsed + Math.max(0, Math.min(dt, 1)));
    }
    if (!this.adPausedAt) {
      this.update(dt);
      this.render();
    }
    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    this.animateView(dt);
    this.updateFireworks(dt);
    const now = Date.now();
    const delay = this.autoDelay();
    this.adTick();
    const adBonus = this.adBonusActive();
    this.updateBuildings(dt);

    this.plots.forEach((plot) => {
      if (plot.state === 'growing') {
        const crop = CROPS[plot.crop];
        if ((now - plot.plantedAt) / 1000 >= this.growTimeOf(crop, plot)) {
          plot.state = 'ripe';
          plot.ripeAt = now;
          if (!plot.premium) sound.playTone(520, 'sine', 0.08, 0.08);
        }
      } else if (plot.state === 'ripe' && (delay !== null || plot.premium || adBonus)) {
        // Автосбор (при бонусе за рекламу собираем сразу, как только созрело)
        if (!plot.ripeAt) {
          plot.ripeAt = now;
        } else if (now - plot.ripeAt >= (plot.premium ? 1000 : adBonus ? 0 : delay * 1000)) {
          const { px, py } = this.plotPos(plot);
          this.harvestPlot(plot, px + this.tile / 2, py + this.tile / 2, true);
        }
      } else if (plot.state === 'empty' && plot.premium && plot.lastCrop) {
        // Автопосадка на золотой грядке (семена платные)
        const crop = this.autoCropFor(plot);
        if (crop && (this.coins >= crop.seedCost || this.autoSellFor(crop.seedCost))) {
          this.plantCrop(plot, crop, 0, 0, true);
        }
      }
    });

    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.t += dt * 1.8;
      if (f.t >= 1) {
        this.bump(f.targetId);
        this.flyers.splice(i, 1);
        continue;
      }
      if (f.t > 0) {
        const e = f.t * f.t;
        f.x = f.sx + (f.tx - f.sx) * e;
        f.y = f.sy + (f.ty - f.sy) * e;
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy;
      ft.life += dt;
      if (ft.life > 0.8) ft.alpha -= dt * 1.5;
      if (ft.alpha <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.alpha -= dt * 1.5;
      if (p.alpha <= 0) this.particles.splice(i, 1);
    }
  }

  // ---------- ОТРИСОВКА ----------
  render() {
    const ctx = this.ctx;
    const d = this.dpr || 1;
    ctx.setTransform(d, 0, 0, d, 0, 0); // дальше всё рисуется в логических (CSS) пикселях
    ctx.clearRect(0, 0, this.cw, this.ch);
    this.drawBackground();
    this.drawFarmland();

    const k = this.tile / BASE;
    this.plots.forEach((plot) => {
      const { px, py } = this.plotPos(plot);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(k, k);
      this.drawPlot(plot, this.hoveredPlot === plot);
      ctx.restore();
    });

    this.buildings.forEach((b) => {
      const { px, py } = this.plotPos(b);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(k, k);
      this.drawBuilding(b);
      ctx.restore();
    });

    if (this.placing) this.currentSlots().forEach((slot) => this.drawSlot(slot.x, slot.y, slot.swap));

    if (this.star) {
      const st = this.star;
      const us = this.uiScale || 1;
      ctx.save();
      for (let i = 1; i <= 6; i++) {
        const k2 = Math.max(0, st.t - i * 0.07) / st.dur;
        const tx = st.x0 + (st.x1 - st.x0) * k2;
        const ty = st.y0 + (st.y1 - st.y0) * k2 + Math.sin(Math.max(0, st.t - i * 0.07) * 4) * 12;
        ctx.globalAlpha = 0.5 - i * 0.07;
        ctx.fillStyle = i % 2 ? '#ffd23f' : '#9fe6ff';
        ctx.fillRect(Math.round(tx), Math.round(ty), Math.round((8 - i) * us), Math.round((8 - i) * us));
      }
      ctx.globalAlpha = 1;
      ctx.font = `${Math.round(34 * us)}px ${EMOJI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('⭐', Math.round(st.x), Math.round(st.y));
      ctx.restore();
    }

    if (this.bee) {
      ctx.save();
      ctx.font = `${Math.round(30 * (this.uiScale || 1))}px ${EMOJI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('🐝', Math.round(this.bee.x), Math.round(this.bee.y));
      ctx.restore();
    }

    this.particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size * (this.uiScale || 1), p.size * (this.uiScale || 1));
      ctx.restore();
    });

    this.flyers.forEach((f) => {
      if (f.t < 0) return;
      ctx.save();
      ctx.font = `${Math.round(18 * (this.uiScale || 1))}px ${EMOJI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(f.icon, Math.round(f.x), Math.round(f.y));
      ctx.restore();
    });

    this.drawFireworks();

    this.floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      const us = this.uiScale || 1;
      ctx.font = `${Math.round(ft.size * us)}px 'Press Start 2P', ${EMOJI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, Math.round(ft.x) + 2 * us, Math.round(ft.y) + 2 * us);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.restore();
    });
  }

  // ---------- ФЕЙЕРВЕРКИ И ЭКРАН «ИГРА ПРОЙДЕНА» ----------
  // Запускает салют: ракеты взлетают снизу экрана и взрываются разноцветными искрами
  startFireworks(dur, rate) {
    this.fwShows.push({ t: 0, dur, rate, next: 0 });
  }

  startWin() {
    this.winT = 0;
    this.startFireworks(6.5, 0.2);
    sound.playUnlock();
    this.buzz(80);
  }

  launchRocket() {
    const W = this.cw;
    const H = this.ch;
    const palettes = [
      ['#ff5a5a', '#ffd23f'], ['#7bed9f', '#ffffff'], ['#74b9ff', '#a29bfe'],
      ['#ffb347', '#ff6b81'], ['#f9ca24', '#ffffff'], ['#e056fd', '#7efff5'],
    ];
    this.rockets.push({
      x: W * (0.08 + Math.random() * 0.84),
      y: H + 8,
      ty: H * (0.1 + Math.random() * 0.4),
      v: 560 + Math.random() * 200,
      pal: palettes[Math.floor(Math.random() * palettes.length)],
      ring: Math.random() < 0.5,
    });
  }

  explode(r) {
    const n = 44 + Math.floor(Math.random() * 20);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const sp = r.ring ? 190 + Math.random() * 15 : 70 + Math.random() * 190;
      this.sparks.push({
        x: r.x, y: r.y, px: r.x, py: r.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1.1 + Math.random() * 0.8, max: 1.9,
        color: r.pal[i % 2],
      });
    }
    sound.playTone(130 + Math.random() * 150, 'triangle', 0.12, 0.06);
    const cap = this.cw < 600 ? 600 : 1500;
    if (this.sparks.length > cap) this.sparks.splice(0, this.sparks.length - cap);
  }

  updateFireworks(dt) {
    const d = Math.min(dt, 0.05);
    for (let i = this.fwShows.length - 1; i >= 0; i--) {
      const show = this.fwShows[i];
      show.t += d;
      show.next -= d;
      if (show.t < show.dur && show.next <= 0) {
        this.launchRocket();
        show.next = show.rate * (0.6 + Math.random() * 0.8);
      }
      if (show.t >= show.dur) this.fwShows.splice(i, 1);
    }
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.y -= r.v * d;
      this.sparks.push({ x: r.x, y: r.y + 6, px: r.x, py: r.y + 6, vx: (Math.random() - 0.5) * 30, vy: 40, life: 0.35, max: 0.35, color: '#ffb347' });
      if (r.y <= r.ty) {
        this.explode(r);
        this.rockets.splice(i, 1);
      }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.px = p.x;
      p.py = p.y;
      p.vy += 240 * d;
      p.vx *= 0.99;
      p.x += p.vx * d;
      p.y += p.vy * d;
      p.life -= d;
      if (p.life <= 0) this.sparks.splice(i, 1);
    }
    if (this.winT >= 0) {
      this.winT += d;
      if (this.winT > 7) this.winT = -1;
    }
  }

  drawFireworks() {
    const ctx = this.ctx;
    const big = Math.round((this.cw >= 600 ? 4 : 3) * Math.max(1, this.uiScale || 1));
    ctx.save();
    // затемнение фона во время надписи
    if (this.winT >= 0 && this.winT < 5.4) {
      const a = Math.min(1, this.winT / 0.4, (5.4 - this.winT) / 0.6);
      ctx.fillStyle = `rgba(10, 10, 50, ${0.38 * a})`;
      ctx.fillRect(0, 0, this.cw, this.ch);
    }
    this.rockets.forEach((r) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(r.x) - 1, Math.round(r.y), 3, 8);
    });
    this.sparks.forEach((p) => {
      const a = Math.max(0, Math.min(1, p.life / 0.7));
      ctx.globalAlpha = a * 0.5;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.px), Math.round(p.py), big - 1, big - 1);
      ctx.globalAlpha = a;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), big, big);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ---------- ФОН ----------
  // Небо, холмы, трава, деревья, пруд. Рисуется один раз в отдельный холст.
  buildScenery() {
    const S = this.sceneS || 1;
    const W = Math.ceil(this.cw / S);
    const H = Math.ceil(this.ch / S);
    const hz = Math.round(this.horizon / S);
    const c = document.createElement('canvas');
    const d = this.dpr || 1;
    c.width = Math.round(this.cw * d);
    c.height = Math.round(this.ch * d);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.scale(S * d, S * d);
    const rnd = mulberry32(1337);
    const R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const blob = (x, y, rx, ry, col) => {
      for (let yy = -ry; yy <= ry; yy += 4) {
        const half = Math.round((rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))) / 4) * 4;
        if (half > 0) R(x - half, y + yy, half * 2, 4, col);
      }
    };

    // Небо полосами и два слоя дальних холмов
    const sky = ['#86cdfa', '#98d6fc', '#abdffd', '#bde8fe', '#cff0ff'];
    const bh = Math.ceil(hz / sky.length);
    sky.forEach((col, i) => R(0, i * bh, W, bh + 1, col));
    for (let x = 0; x < W; x += 4) {
      const y1 = hz - 34 + Math.sin(x / 110) * 12 + Math.sin(x / 41) * 4;
      R(x, y1, 4, hz + 40 - y1, '#9ad98f');
      const y2 = hz - 14 + Math.sin(x / 70 + 2) * 9 + Math.sin(x / 29) * 3;
      R(x, y2, 4, hz + 40 - y2, '#7fc678');
    }

    // Далеко на холмах: амбар с силосом, мельница, домик и редкие деревца (свой генератор: остальной фон не сдвигается)
    const rd = mulberry32(77);
    const ridge = (x) => hz - 14 + Math.sin(x / 70 + 2) * 9 + Math.sin(x / 29) * 3;
    const farTree = (x) => {
      const y = Math.round(ridge(x)) + 3;
      R(x - 1, y - 3, 2, 3, '#6a5a3a'); R(x - 3, y - 8, 6, 6, '#5fa65a'); R(x - 2, y - 11, 4, 4, '#5fa65a'); R(x - 3, y - 8, 2, 2, '#7cc276');
    };
    const farBarn = (x) => {
      const y = Math.round(ridge(x)) + 3;
      R(x, y - 11, 18, 11, '#b8523b'); R(x, y - 11, 18, 1, '#d9735a'); R(x - 1, y - 14, 20, 3, '#7a2f22'); R(x + 2, y - 17, 14, 3, '#7a2f22');
      R(x + 7, y - 7, 4, 7, '#f2e6d0'); R(x + 20, y - 17, 7, 17, '#c9ced6'); R(x + 21, y - 17, 2, 17, '#e6eaef'); R(x + 20, y - 19, 7, 3, '#8a9099');
    };
    const farMill = (x) => {
      const y = Math.round(ridge(x)) + 3;
      R(x, y - 14, 5, 14, '#e8dfcf'); R(x + 1, y - 14, 1, 14, '#fff6e6'); R(x - 1, y - 16, 7, 3, '#8a5a30');
      R(x - 8, y - 18, 22, 2, '#d9cdb4'); R(x + 2, y - 28, 2, 22, '#d9cdb4');
    };
    const farHouse = (x) => {
      const y = Math.round(ridge(x)) + 3;
      R(x, y - 8, 12, 8, '#f2e6d0'); R(x - 1, y - 11, 14, 3, '#c0503a'); R(x + 2, y - 13, 8, 2, '#c0503a'); R(x + 4, y - 5, 3, 5, '#7a5a3a'); R(x + 9, y - 6, 2, 2, '#9fd3ff');
    };
    const farProps = [farBarn, farMill, farHouse];
    const farSlots = Math.max(2, Math.round(W / 420));
    for (let i = 0; i < farSlots; i++) farProps[i % farProps.length](Math.round(W * (0.12 + 0.76 * ((i + 0.5 + (rd() - 0.5) * 0.3) / farSlots))));
    for (let x = 30; x < W - 30; x += 38 + Math.floor(rd() * 40)) if (rd() < 0.7) farTree(Math.round(x));

    // Трава: светлые и тёмные пятна, пучки, цветы
    R(0, hz + 4, W, H - hz - 4, '#6eb767');
    const area = (W * (H - hz)) / 10000;
    for (let i = 0; i < area / 3; i++) {
      blob(rnd() * W, hz + 10 + rnd() * (H - hz), 20 + rnd() * 50, 8 + rnd() * 18, rnd() < 0.5 ? '#78c271' : '#64ab5d');
    }
    for (let i = 0; i < area * 1.2; i++) {
      const x = rnd() * W;
      const y = hz + 14 + rnd() * (H - hz - 14);
      R(x, y, 2, 5, '#4f9a4a');
      R(x - 3, y + 2, 2, 3, '#4f9a4a');
      R(x + 3, y + 1, 2, 4, '#4f9a4a');
      R(x + 1, y, 1, 2, '#8fd68a');
    }
    const petals = ['#ffffff', '#ffd166', '#ff8fa3', '#9fd3ff', '#ff6b6b', '#c59bff'];
    for (let i = 0; i < area * 0.8; i++) {
      const x = Math.round(rnd() * W);
      const y = Math.round(hz + 16 + rnd() * (H - hz - 24));
      const col = petals[Math.floor(rnd() * petals.length)];
      R(x, y + 4, 1, 3, '#3f8f45');
      R(x - 2, y, 2, 2, col);
      R(x + 2, y, 2, 2, col);
      R(x, y - 2, 2, 2, col);
      R(x, y + 2, 2, 2, col);
      R(x, y, 2, 2, '#ffd166');
    }

    // Пруд сбоку
    const pondSide = rnd() < 0.5 && !this.dragon ? 0.12 : 0.88; // с горой дракона пруд только справа
    const prx = Math.max(48, Math.min(W * 0.07, 120));
    const pry = Math.round(prx * 0.55);
    let pondX = W * pondSide;
    let pondY = hz + (H - hz) * 0.5;
    if (this._pond) {
      pondX = this._pond.x / S; // со Звёздными вратами пруд там, где стоят врата
      pondY = this._pond.y / S;
    } else if (pondSide > 0.5 && this._ax1) {
      pondX = Math.min(pondX, this._ax1 / S - prx - 14); // не прячем пруд за панелью семян
    }
    blob(pondX, pondY, prx + 10, pry + 8, '#cdb883');
    blob(pondX, pondY, prx, pry, '#3f97e0');
    blob(pondX - 6, pondY - 4, prx * 0.7, pry * 0.6, '#5db5f5');
    blob(pondX - prx * 0.25, pondY - pry * 0.3, prx * 0.3, pry * 0.25, '#8fd0ff');
    R(pondX + prx * 0.3, pondY + 4, 10, 4, '#3f8f45');
    R(pondX + prx * 0.3 + 2, pondY + 2, 6, 2, '#6fcf5a');
    R(pondX - prx * 0.5, pondY + pry * 0.4, 8, 4, '#3f8f45');
    for (let i = 0; i < 5; i++) {
      const rx = pondX - prx - 4 + i * 5;
      R(rx, pondY - 6 - (i % 3) * 3, 2, 12 + (i % 3) * 3, '#4f8f3a');
      R(rx - 1, pondY - 9 - (i % 3) * 3, 4, 5, '#8a5a2b');
    }

    // Деревья, кусты, камни, пеньки, грибы (не слишком кучно)
    const shadow = (x, y, w) => blob(x, y, w, 8, 'rgba(0,0,0,0.16)');
    const oak = (x, y, k) => {
      shadow(x, y, 30 * k);
      R(x - 5 * k, y - 22 * k, 10 * k, 22 * k, '#6b4423');
      R(x + 1 * k, y - 22 * k, 4 * k, 22 * k, '#553419');
      R(x - 5 * k, y - 22 * k, 2 * k, 22 * k, '#8a5a30');
      const rows = [[16, -68], [32, -62], [44, -56], [52, -48], [52, -40], [44, -32], [32, -26]];
      rows.forEach(([w, dy], i) => {
        const col = i >= rows.length - 2 ? '#256f2f' : '#2f8a3b';
        R(x - (w * k) / 2, y + dy * k, w * k, 8 * k, col);
        if (i < rows.length - 2) R(x - (w * k) / 2 + 4 * k, y + dy * k, Math.max(4, w * k - 12 * k), 8 * k - 2, '#3fa34d');
      });
      R(x - 16 * k, y - 60 * k, 8 * k, 4 * k, '#6fcf5a');
      R(x - 22 * k, y - 50 * k, 6 * k, 4 * k, '#6fcf5a');
      R(x - 10 * k, y - 66 * k, 6 * k, 4 * k, '#6fcf5a');
    };
    const pine = (x, y, k) => {
      shadow(x, y, 24 * k);
      R(x - 3 * k, y - 14 * k, 6 * k, 14 * k, '#5a3a1c');
      for (let j = 0; j < 3; j++) {
        const top = y - (62 - j * 14) * k;
        for (let r = 0; r < 5; r++) {
          const w = (6 + r * 5 + j * 4) * k;
          R(x - w / 2, top + r * 4 * k, w, 4 * k, j % 2 ? '#2a7a46' : '#34905a');
          R(x - w / 2, top + r * 4 * k, Math.max(2, w * 0.3), 4 * k, '#4cb07a');
        }
      }
    };
    const bush = (x, y, k) => {
      shadow(x, y, 20 * k);
      R(x - 14 * k, y - 10 * k, 28 * k, 10 * k, '#3f9a45');
      R(x - 10 * k, y - 16 * k, 20 * k, 8 * k, '#4cae4f');
      R(x - 8 * k, y - 14 * k, 6 * k, 3 * k, '#7bd88f');
      R(x + 4 * k, y - 8 * k, 3 * k, 3 * k, '#e74c3c');
      R(x - 6 * k, y - 6 * k, 3 * k, 3 * k, '#e74c3c');
    };
    const rock = (x, y, k) => {
      shadow(x, y, 16 * k);
      R(x - 12 * k, y - 8 * k, 24 * k, 8 * k, '#8a8f98');
      R(x - 8 * k, y - 13 * k, 16 * k, 6 * k, '#a4a9b2');
      R(x - 7 * k, y - 12 * k, 6 * k, 3 * k, '#c9ced6');
    };
    const stump = (x, y, k) => {
      shadow(x, y, 14 * k);
      R(x - 9 * k, y - 12 * k, 18 * k, 12 * k, '#7a4f25');
      R(x - 9 * k, y - 14 * k, 18 * k, 4 * k, '#c9a066');
      R(x - 4 * k, y - 13 * k, 8 * k, 2 * k, '#a07a42');
    };
    const shroom = (x, y, k) => {
      R(x - 1 * k, y - 6 * k, 3 * k, 6 * k, '#f1e6d0');
      R(x - 5 * k, y - 12 * k, 11 * k, 6 * k, '#e74c3c');
      R(x - 3 * k, y - 11 * k, 2 * k, 2 * k, '#ffffff');
      R(x + 2 * k, y - 10 * k, 2 * k, 2 * k, '#ffffff');
    };
    // Больше деталей на траве: стог, заборчик, указатель, дрова, тачка, валун
    const bale = (x, y) => {
      shadow(x, y, 18);
      R(x - 11, y - 14, 22, 14, '#d9a93a'); R(x - 11, y - 14, 22, 3, '#f0c75e'); R(x - 11, y - 3, 22, 3, '#b0801f');
      R(x - 5, y - 14, 2, 14, '#8a6014'); R(x + 4, y - 14, 2, 14, '#8a6014'); R(x - 9, y - 9, 3, 1, '#f6dc8a'); R(x + 1, y - 7, 3, 1, '#f6dc8a');
    };
    const fence = (x, y) => {
      for (let i = 0; i < 4; i++) { R(x - 23 + i * 14, y - 14, 4, 16, '#8a5a30'); R(x - 23 + i * 14, y - 14, 4, 2, '#b9824a'); }
      R(x - 23, y - 10, 46, 3, '#a8733a'); R(x - 23, y - 10, 46, 1, '#c99a5e'); R(x - 23, y - 4, 46, 3, '#a8733a');
    };
    const sign = (x, y) => {
      shadow(x, y, 10);
      R(x - 2, y - 30, 4, 30, '#6b4423'); R(x - 14, y - 30, 26, 10, '#c9954f'); R(x - 14, y - 30, 26, 2, '#e0b574');
      R(x + 12, y - 28, 3, 6, '#c9954f'); R(x - 10, y - 26, 14, 2, '#6b4423');
    };
    const logs = (x, y) => {
      shadow(x, y, 18);
      R(x - 14, y - 8, 28, 8, '#8a5a30'); R(x - 14, y - 8, 28, 2, '#b57a3f'); R(x - 10, y - 16, 22, 8, '#7a4f25'); R(x - 10, y - 16, 22, 2, '#a8733a');
      R(x - 14, y - 7, 3, 6, '#d9b27a'); R(x - 10, y - 15, 3, 6, '#d9b27a');
    };
    const barrow = (x, y) => {
      shadow(x, y, 16);
      R(x - 10, y - 20, 20, 4, '#e0b84a'); R(x - 12, y - 16, 24, 8, '#b0402a'); R(x - 12, y - 16, 24, 2, '#d9634a'); R(x - 12, y - 10, 24, 2, '#7a2a1a');
      R(x - 4, y - 8, 8, 8, '#3a3a44'); R(x - 2, y - 6, 4, 4, '#9aa0aa'); R(x + 10, y - 20, 6, 2, '#5a3a1c'); R(x - 10, y - 8, 2, 8, '#5a3a1c');
    };
    const boulder = (x, y) => {
      shadow(x, y, 22);
      R(x - 16, y - 12, 32, 12, '#7d838c'); R(x - 12, y - 20, 24, 8, '#98a0aa'); R(x - 8, y - 24, 14, 4, '#b4bcc6'); R(x - 10, y - 18, 6, 3, '#cfd5dc');
      R(x - 16, y - 4, 10, 4, '#5f9a4a'); R(x + 6, y - 12, 8, 3, '#5f9a4a');
    };
    const kinds = [oak, oak, oak, pine, pine, bush, bush, rock, stump, shroom];
    const placed = [];
    const attempts = Math.round(area * 4);
    for (let i = 0; i < attempts && placed.length < Math.max(8, area / 3.4); i++) {
      const x = 24 + rnd() * (W - 48);
      const y = hz + 40 + rnd() * (H - hz - 150);
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < 78)) continue;
      if (Math.abs(x - pondX) < prx + 40 && Math.abs(y - pondY) < pry + 40) continue;
      placed.push({ x, y, fn: kinds[Math.floor(rnd() * kinds.length)], k: 0.8 + rnd() * 0.5 });
    }
    // Не рисуем то, что попадает под здания (список остальных объектов от этого не меняется)
    const blockers = (this.sceneBlock || []).map((q) => ({ x0: q.x / S - 10, y0: q.y / S - 10, x1: (q.x + q.w) / S + 10, y1: (q.y + q.h) / S + 10 }));
    const hidden = (p) => blockers.some((q) => p.x + 34 * p.k > q.x0 && p.x - 34 * p.k < q.x1 && p.y + 8 > q.y0 && p.y - 72 * p.k < q.y1);
    const shown = placed.filter((p) => !hidden(p));

    // Свой генератор случайных чисел: деревья выше от этого не сдвигаются. Не лезем на здания, пруд и места секретных зданий.
    const r2 = mulberry32(2026);
    const zones = (this._secretZones || []).map((q) => ({ x0: q.x / S - 8, y0: q.y / S - 8, x1: (q.x + q.w) / S + 8, y1: (q.y + q.h) / S + 8 }));
    const clear = (x, y, hw, up) => !blockers.some((q) => x + hw > q.x0 && x - hw < q.x1 && y + 8 > q.y0 && y - up < q.y1) &&
      !zones.some((q) => x + hw > q.x0 && x - hw < q.x1 && y + 8 > q.y0 && y - up < q.y1) &&
      !(Math.abs(x - pondX) < prx + 40 + hw && Math.abs(y - pondY) < pry + 40);
    // пучки высокой травы
    for (let i = 0, n = Math.round(area * 0.7); i < n; i++) {
      const x = Math.round(12 + r2() * (W - 24));
      const y = Math.round(hz + 20 + r2() * Math.max(10, H - hz - 80));
      if (Math.abs(x - pondX) < prx + 10 && Math.abs(y - pondY) < pry + 10) continue;
      for (let j = 0; j < 4; j++) {
        const hh = 7 + (j % 2) * 4;
        R(x + j * 3 - 5, y - hh, 2, hh, j % 2 ? '#3f8f45' : '#4f9a4a'); R(x + j * 3 - 5, y - hh, 1, 3, '#8fd68a');
      }
    }
    // полянки диких цветов
    const patchCols = ['#ff6b6b', '#ffd166', '#c59bff', '#9fd3ff', '#ffffff', '#ff9ad5'];
    for (let i = 0, n = Math.round(area / 3.5); i < n; i++) {
      const x = 20 + r2() * (W - 40);
      const y = hz + 24 + r2() * Math.max(10, H - hz - 120);
      const col = patchCols[Math.floor(r2() * patchCols.length)];
      if (!clear(x, y, 24, 8)) continue;
      for (let j = 0; j < 7; j++) {
        const fx = Math.round(x + (r2() - 0.5) * 48);
        const fy = Math.round(y + (r2() - 0.5) * 18);
        R(fx, fy + 4, 1, 3, '#3f8f45'); R(fx - 2, fy, 2, 2, col); R(fx + 2, fy, 2, 2, col); R(fx, fy - 2, 2, 2, col); R(fx, fy + 2, 2, 2, col); R(fx, fy, 2, 2, '#fff3a0');
      }
    }
    // предметы: стог, заборчик, указатель, дрова, тачка, валун
    const heavy = [[bale, 12, 16], [fence, 26, 18], [sign, 16, 32], [logs, 15, 18], [barrow, 14, 20], [boulder, 17, 26]];
    const extras = [];
    const want = Math.max(3, Math.round(area / 8));
    for (let tries = 0; extras.length < want && tries < 400; tries++) {
      const [fn, hw, up] = heavy[extras.length % heavy.length];
      const x = 30 + r2() * (W - 60);
      const y = hz + 50 + r2() * Math.max(10, H - hz - 160);
      if (!clear(x, y, hw, up)) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < 64) || extras.some((e) => Math.hypot(e.x - x, e.y - y) < 70)) continue;
      extras.push({ x, y, k: 1, fn, hw, up, big: true });
    }

    const all = shown.concat(extras);
    all.sort((p, q) => p.y - q.y).forEach((p) => p.fn(Math.round(p.x), Math.round(p.y), p.k));
    // Для декора: где стоят деревья и предметы (big) и мелочь (кусты, камни, пеньки, грибы), в экранных пикселях
    this.sceneryObs = all.map((p) => {
      const big = p.big || p.fn === oak || p.fn === pine;
      const hw = p.hw || (big ? 28 : 14) * p.k;
      const up = p.up || (big ? 68 : 16) * p.k;
      return { x: (p.x - hw) * S, y: (p.y - up) * S, w: hw * 2 * S, h: (up + 8) * S, big };
    });

    this.bg = c;
  }

  drawBackground() {
    const ctx = this.ctx;
    const S = this.sceneS || 1;
    const W = this.cw / S;
    const H = this.ch / S;
    const now = Date.now();
    if (this.bg) ctx.drawImage(this.bg, 0, 0, this.cw, this.ch);
    const top = (this.skyTop || 130) / S;
    const horizonV = this.horizon / S;
    ctx.save();
    ctx.scale(S, S);
    const R = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };

    // Солнце
    const sx = Math.round(W * 0.86);
    const sy = top + 14;
    const glow = 0.25 + 0.1 * Math.sin(now / 700);
    ctx.fillStyle = `rgba(255, 240, 150, ${glow})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.fill();
    R(sx - 14, sy - 14, 28, 28, '#ffe27a');
    R(sx - 10, sy - 18, 20, 36, '#ffe27a');
    R(sx - 18, sy - 10, 36, 20, '#ffe27a');
    R(sx - 8, sy - 8, 16, 16, '#fff3b0');

    // Облака плывут
    const span = W + 280;
    for (let i = 0; i < 4; i++) {
      const x = (((now / 1000) * (9 + i * 4) + (i * span) / 4) % span) - 140;
      const y = top - 6 + (i % 2) * 26 + i * 5;
      R(x + 4, y + 14, 52, 6, '#d6ecfb');
      R(x, y + 8, 60, 8, '#ffffff');
      R(x + 10, y, 22, 10, '#ffffff');
      R(x + 28, y + 4, 24, 8, '#ffffff');
    }

    // Птица пролетает раз в полминуты
    const bt = (now / 1000) % 30;
    if (bt < 9) {
      const bx = -20 + (W + 40) * (bt / 9);
      const by = top + 26 + Math.sin(bt * 3) * 8;
      const up = Math.sin(bt * 14) > 0;
      R(bx, by + (up ? 0 : 3), 4, 2, '#3d2b1f');
      R(bx + 4, by + 2, 3, 3, '#3d2b1f');
      R(bx + 7, by + (up ? 0 : 3), 4, 2, '#3d2b1f');
    }

    // Бабочки над травой
    const colors = ['#ffd166', '#ff8fa3', '#9fd3ff'];
    for (let i = 0; i < 3; i++) {
      const bx = W * (0.5 + 0.42 * Math.sin(now / 6500 + i * 2.1));
      const by = horizonV + (H - horizonV) * (0.4 + 0.18 * Math.sin(now / 4700 + i * 3)) + 14 * Math.sin(now / 600 + i);
      const flap = Math.sin(now / 80 + i * 2) > 0 ? 4 : 2;
      R(bx - flap - 1, by - 3, flap, 5, colors[i]);
      R(bx + 2, by - 3, flap, 5, colors[i]);
      R(bx, by - 2, 2, 6, '#3d2b1f');
    }
    ctx.restore();
  }

  // Вспаханная земля, тропинка к калитке и забор идут только вокруг грядок.
  // Здания стоят снаружи забора прямо на траве фона: у них только тень, подсветка травы и пучки.
  drawFarmland() {
    if (!this.plots.length) return;
    const scale = this.dpr || 1;
    const key = [this.cw, this.ch, scale, this.sceneS, this.tile, this.gap,
      this.gridX, this.gridY, this.minX, this.minY,
      this.plots.map(({ x, y }) => `${x},${y}`).join(';'),
      this.buildings.map(({ id, x, y }) => `${id},${x},${y}`).join(';'),
    ].join('|');
    if (!this.farmlandLayer) this.farmlandLayer = document.createElement('canvas');
    const layer = this.farmlandLayer;
    if (this.farmlandKey !== key) {
      const positions = [...this.plots, ...this.buildings].map((cell) => this.plotPos(cell));
      const margin = 2 * this.tile + 16;
      const left = Math.max(0, Math.floor(Math.min(...positions.map(({ px }) => px)) - margin));
      const top = Math.max(0, Math.floor(Math.min(...positions.map(({ py }) => py)) - margin));
      const right = Math.min(this.cw, Math.ceil(Math.max(...positions.map(({ px }) => px)) + margin));
      this.farmlandLayerX = left;
      this.farmlandLayerY = top;
      const width = Math.max(1, (right - left) * scale);
      const height = Math.max(1, (this.ch - top) * scale);
      if (layer.width !== width) layer.width = width;
      if (layer.height !== height) layer.height = height;
      const ctx = layer.getContext('2d');
      ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
      ctx.clearRect(left, top, width / scale, height / scale);
      this.paintFarmland(ctx);
      this.farmlandKey = key;
    }
    this.ctx.drawImage(layer, this.farmlandLayerX, this.farmlandLayerY, layer.width / scale, layer.height / scale);
  }

  paintFarmland(ctx) {
    const cells = this.plots;
    const t = this.tile;
    const gp = this.gap;
    const H = this.ch;
    const set = new Set(cells.map((c) => `${c.x},${c.y}`));
    const has = (x, y) => set.has(`${x},${y}`);
    const half = gp / 2;
    const pad = Math.round(t * 0.34);
    const ext = Math.max(0, pad - half); // насколько земля выступает за грядку
    const o = Math.round(pad * 0.45); // расстояние забора от края грядки
    const sc = Math.max(0.6, Math.min(t / 96, 1.6));
    const th = Math.max(3, Math.round(4 * sc)); // толщина планки забора
    const ps = Math.max(6, Math.round(9 * sc)); // размер столбика
    const su = Math.max(1, this.sceneS || 1); // «пиксель» травы как на фоне
    // Граница грядок одинаковая со всех сторон, в том числе у здания (здание стоит за ней)
    const off = () => o;
    const exOf = () => ext;
    const R = (x, y, ww, hh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh));
    };
    const hsh = (n) => {
      const v = Math.sin(n * 127.1) * 43758.5453;
      return v - Math.floor(v);
    };
    const rectOf = (c) => {
      const { px, py } = this.plotPos(c);
      return { x: px - half, y: py - half, w: t + gp, h: t + gp };
    };
    // Область земли вокруг одной грядки (у здания поменьше)
    const dirtOf = (c) => {
      const r = rectOf(c);
      const eL = exOf(c, -1, 0);
      const eR = exOf(c, 1, 0);
      const eU = exOf(c, 0, -1);
      const eD = exOf(c, 0, 1);
      return { x: r.x - eL, y: r.y - eU, w: r.w + eL + eR, h: r.h + eU + eD };
    };

    // Калитка: в нижнем ряду грядок, ближе всего к середине фермы
    const maxRow = Math.max(...cells.map((c) => c.y));
    const meanX = cells.reduce((a, c) => a + c.x, 0) / cells.length;
    const bottoms = cells.filter((c) => c.y === maxRow);
    const gateCell = bottoms.reduce((a, c) => (Math.abs(c.x - meanX) < Math.abs(a.x - meanX) ? c : a));
    const gr = rectOf(gateCell);
    const gateX = gr.x + gr.w / 2;
    const pathW = Math.round(t * 0.9);
    const gate = pathW / 2 + 4;
    const gateY = gr.y + gr.h + off(gateCell, 0, 1);

    // Тропинка вниз от калитки
    const yStart = gr.y + gr.h;
    R(gateX - pathW / 2 - 3, yStart, pathW + 6, H - yStart, '#a8844f');
    R(gateX - pathW / 2, yStart, pathW, H - yStart, '#cfae77');
    for (let yy = yStart + o + 6, i = 0; yy < H; yy += 20, i++) {
      R(gateX - pathW / 2 + 4 + hsh(i) * pathW * 0.8, yy, 4, 3, '#b89560');
      R(gateX - pathW / 2 + 4 + hsh(i + 50) * pathW * 0.8, yy + 9, 3, 3, '#e2c795');
    }

    // Вспаханная земля под каждой грядкой (вместе дают общую форму)
    cells.forEach((c) => {
      const d = dirtOf(c);
      R(d.x + 4, d.y + 8, d.w, d.h, 'rgba(0,0,0,0.2)');
    });
    cells.forEach((c) => {
      const d = dirtOf(c);
      R(d.x - 4, d.y - 4, d.w + 8, d.h + 8, '#6b4a2b');
    });
    cells.forEach((c) => {
      const d = dirtOf(c);
      R(d.x, d.y, d.w, d.h, '#a07b4f');
    });
    cells.forEach((c, k) => {
      const d = dirtOf(c);
      for (let i = 0; i < 6; i++) {
        R(d.x + 6 + hsh(k * 9 + i) * (d.w - 12), d.y + 6 + hsh(k * 9 + i + 70) * (d.h - 12), 3, 2, i % 2 ? '#b8946a' : '#7d5c38');
      }
    });

    // Здания стоят на траве: подсветка травы, тень и пучки с цветами у основания
    const oval = (cx, cy, rx, ry, col, st) => {
      for (let yy = -ry; yy <= ry; yy += st) {
        const hw = rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)));
        R(cx - hw, cy + yy, hw * 2, st, col);
      }
    };
    const petals = ['#ffffff', '#ffd166', '#ff8fa3', '#9fd3ff'];
    this.buildings.forEach((b) => {
      const { px, py } = this.plotPos(b);
      const bx = this.buildingBox(b);
      const u = t / BASE;
      const sd = b.x * 31 + b.y * 17 + 5;
      const bcx = px + (bx.ox + BASE * bx.k * 0.5) * u;
      const bcy = py + (bx.oy + BASE * bx.k * 0.9) * u;
      const rx = BASE * bx.k * u;
      oval(bcx, bcy, rx * 0.52, rx * 0.17, 'rgba(70, 140, 70, 0.4)', 2 * su); // чуть более густая трава под зданием
      oval(bcx, bcy + rx * 0.02, rx * 0.44, rx * 0.075, 'rgba(0, 0, 0, 0.16)', 2 * su); // тень
      const gx0 = px + bx.fx * u;
      const gw = bx.fw * u;
      for (let i = 0; i < 6; i++) {
        const tx = gx0 + 2 * su + hsh(sd + i) * Math.max(1, gw - 10 * su);
        const ty = bcy - rx * 0.05 + hsh(sd + i + 40) * rx * 0.16;
        R(tx, ty, 2 * su, 5 * su, '#4f9a4a');
        R(tx - 3 * su, ty + 2 * su, 2 * su, 3 * su, '#4f9a4a');
        R(tx + 3 * su, ty + su, 2 * su, 4 * su, '#4f9a4a');
        R(tx + su, ty, su, 2 * su, '#8fd68a');
      }
      for (let i = 0; i < 2; i++) {
        const fx = Math.round(gx0 + 4 * su + hsh(sd + i + 70) * Math.max(1, gw - 14 * su));
        const fy = Math.round(bcy + rx * 0.03 + hsh(sd + i + 100) * rx * 0.1);
        const col = petals[Math.floor(hsh(sd + i + 130) * petals.length)];
        R(fx, fy + 4 * su, su, 3 * su, '#3f8f45');
        R(fx - 2 * su, fy, 2 * su, 2 * su, col);
        R(fx + 2 * su, fy, 2 * su, 2 * su, col);
        R(fx, fy - 2 * su, 2 * su, 2 * su, col);
        R(fx, fy + 2 * su, 2 * su, 2 * su, col);
        R(fx, fy, 2 * su, 2 * su, '#ffd166');
      }
    });

    // Забор по внешнему краю грядок (у здания вплотную)
    const rail = (x, y, ww, hh) => {
      if (ww <= 0 || hh <= 0) return;
      R(x + 2, y + 3, ww, hh, 'rgba(0,0,0,0.22)');
      R(x, y, ww, hh, '#b8864a');
      if (ww > hh) R(x, y, ww, 1, '#e0b777');
      else R(x, y, 1, hh, '#e0b777');
    };
    const post = (x, y, cap) => {
      R(x - ps / 2 + 2, y - ps / 2 + 3, ps, ps, 'rgba(0,0,0,0.25)');
      R(x - ps / 2, y - ps / 2, ps, ps, '#8a5f2d');
      R(x - ps / 2 + 1, y - ps / 2 + 1, ps - 2, ps - 2, '#c99a5b');
      R(x - ps / 2 + 1, y - ps / 2 + 1, ps - 2, 2, cap || '#e8c48a');
    };
    // Концы стен: нет соседа = выступ наружу, внутренний угол = короче
    const endH = (c, r, dxEnd, dy) => {
      const side = has(c.x + dxEnd, c.y);
      const diag = has(c.x + dxEnd, c.y + dy);
      const x = dxEnd < 0 ? r.x : r.x + r.w;
      if (!side) return x + dxEnd * off(c, dxEnd, 0);
      if (diag) return x - dxEnd * off({ x: c.x + dxEnd, y: c.y + dy }, -dxEnd, 0);
      return x;
    };
    const endV = (c, r, dyEnd, dx) => {
      const side = has(c.x, c.y + dyEnd);
      const diag = has(c.x + dx, c.y + dyEnd);
      const y = dyEnd < 0 ? r.y : r.y + r.h;
      if (!side) return y + dyEnd * off(c, 0, dyEnd);
      if (diag) return y - dyEnd * off({ x: c.x + dx, y: c.y + dyEnd }, 0, -dyEnd);
      return y;
    };
    const segs = [];
    cells.forEach((c) => {
      const r = rectOf(c);
      if (!has(c.x, c.y - 1)) segs.push({ h: true, a: r.y - off(c, 0, -1), p0: endH(c, r, -1, -1), p1: endH(c, r, 1, -1) });
      if (!has(c.x, c.y + 1)) segs.push({ h: true, a: r.y + r.h + off(c, 0, 1), p0: endH(c, r, -1, 1), p1: endH(c, r, 1, 1), gate: c === gateCell });
      if (!has(c.x - 1, c.y)) segs.push({ h: false, a: r.x - off(c, -1, 0), p0: endV(c, r, -1, -1), p1: endV(c, r, 1, -1) });
      if (!has(c.x + 1, c.y)) segs.push({ h: false, a: r.x + r.w + off(c, 1, 0), p0: endV(c, r, -1, 1), p1: endV(c, r, 1, 1) });
    });
    const posts = new Map();
    segs.forEach((sg) => {
      const len = sg.p1 - sg.p0;
      if (sg.gate) {
        rail(sg.p0, sg.a - th / 2, gateX - gate - sg.p0, th);
        rail(gateX + gate, sg.a - th / 2, sg.p1 - gateX - gate, th);
      } else if (sg.h) {
        rail(sg.p0, sg.a - th / 2, len, th);
      } else {
        rail(sg.a - th / 2, sg.p0, th, len);
      }
      const n = Math.max(1, Math.round(len / (t * 0.6)));
      for (let i = 0; i <= n; i++) {
        const p = sg.p0 + (len * i) / n;
        const x = sg.h ? p : sg.a;
        const y = sg.h ? sg.a : p;
        if (sg.gate && Math.abs(x - gateX) < gate + ps) continue;
        posts.set(`${Math.round(x)},${Math.round(y)}`, [x, y]);
      }
    });
    posts.forEach(([x, y]) => post(x, y));
    post(gateX - gate, gateY, '#ffd166');
    post(gateX + gate, gateY, '#ffd166');
  }

  // Где в клетке стоит здание (в координатах 96x96): свободное место за границей земли соседней
  // грядки, здание по центру этого места и масштабируется так, чтобы туда поместиться
  buildingBox(b) {
    const t = this.tile;
    const pad = Math.round(t * 0.34);
    const intr = (Math.max(0, pad + 4 - this.gap) + 2) * (BASE / t); // сколько клетки занимает земля грядки
    const isP = (dx, dy) => this.plots.some((p) => p.x === b.x + dx && p.y === b.y + dy);
    const isB = (dx, dy) => this.buildings.some((q) => q !== b && q.x === b.x + dx && q.y === b.y + dy);
    // Со стороны грядки отступаем от её земли, а в противоположную сторону (на траву) можно выйти за клетку
    const out = BASE * 0.22;
    let mL = isP(-1, 0) ? intr : 2;
    let mR = isP(1, 0) ? intr : 2;
    let mU = isP(0, -1) ? intr : 2;
    let mD = isP(0, 1) ? intr : 2;
    if (isP(-1, 0) && !isP(1, 0)) mR = isB(1, 0) ? 2 : -out;
    if (isP(1, 0) && !isP(-1, 0)) mL = isB(-1, 0) ? 2 : -out;
    if (isP(0, -1) && !isP(0, 1)) mD = isB(0, 1) ? 2 : -out;
    if (isP(0, 1) && !isP(0, -1)) mU = isB(0, -1) ? 2 : -out;
    const fx = mL;
    const fy = mU;
    const fw = BASE - mL - mR;
    const fh = BASE - mU - mD;
    const k = Math.max(0.4, Math.min(1, Math.min(fw, fh) / BASE)) * (b.id === 'apiary' ? 0.95 : 1);
    return { fx, fy, fw, fh, k, ox: fx + (fw - BASE * k) / 2, oy: fy + (fh - BASE * k) / 2 };
  }

  // Рисует одну грядку в координатах 96x96 (масштаб задаётся снаружи)
  drawPlot(plot, hovered) {
    const ctx = this.ctx;
    const S = BASE;
    const cx = S / 2;
    const cy = S / 2;
    const now = Date.now();

    this.drawPlotBase(plot, now);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Бонус от золотого соседа (зелёная стрелка) и подсветка при улучшении
    if (!plot.premium) {
      if (this.neighborBonus(plot) > 0) {
        ctx.font = "10px 'Press Start 2P', monospace";
        ctx.fillStyle = '#7bed9f';
        ctx.fillText('▲', S - 15, 15);
      }
      if (this.upgrading && (this.upgrading === 'gold' ? this.canMakeGolden(plot) : !plot.upgraded)) {
        const rgb = this.upgrading === 'gold' ? '255, 210, 63' : '159, 211, 255';
        ctx.strokeStyle = `rgba(${rgb}, ${0.5 + 0.5 * Math.sin(now / 250)})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, S - 4, S - 4);
      }
    }

    if (this.upgrading === 'mythic' && this.canMakeMythic(plot)) {
      ctx.strokeStyle = `rgba(183, 155, 255, ${0.5 + 0.5 * Math.sin(now / 250)})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, S - 4, S - 4);
    }

    if (hovered) this.hoverFrame();

    // --- Пустая: показываем выбранные семена ---
    if (plot.state === 'empty') {
      const crop = CROPS[this.selectedCrop];
      if (!this.canPlant(plot, crop)) return; // здесь этот плод сажать нельзя: не показываем
      const can = this.coins >= crop.seedCost;
      ctx.globalAlpha = can ? 0.55 + 0.25 * Math.sin(now / 300) : 0.2;
      if (this.sprites[crop.id]) {
        this.drawFruit(crop.id, cx - 24, cy - 24, 48);
      } else {
        ctx.font = `36px ${EMOJI_FONT}`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(crop.icon, cx, cy + 2);
      }
      ctx.globalAlpha = 1;
      return;
    }

    const crop = CROPS[plot.crop];

    // --- Растёт ---
    if (plot.state === 'growing') {
      const progress = Math.min(1, (now - plot.plantedAt) / 1000 / this.growTimeOf(crop, plot));
      this.drawGrowth(crop, progress, cx, cy - 4, now);

      const barW = S - 28;
      ctx.fillStyle = '#000000';
      ctx.fillRect(13, 77, barW + 2, 8);
      ctx.fillStyle = '#7bed9f';
      ctx.fillRect(14, 78, Math.round(barW * progress), 6);
      return;
    }

    // --- Созрела ---
    if (plot.state === 'ripe') {
      const bob = Math.round(Math.sin(now / 140) * 3);
      if (AURA[crop.id]) this.drawFruitAura(crop.id, cx, cy + 4 + bob, now);
      if (crop.id === 'wheat') {
        this.drawPixelRipeWheat(cx, cy + 12 + bob);
      } else if (this.sprites[crop.id]) {
        this.drawFruit(crop.id, cx - 24, cy - 14 + bob, 48);
      } else {
        ctx.font = `42px ${EMOJI_FONT}`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(crop.icon, cx, cy + 12 + bob);
      }

      ctx.fillStyle = '#000000';
      ctx.fillRect(cx - 22, 4, 44, 26);
      ctx.fillStyle = '#2ed573';
      ctx.fillRect(cx - 20, 6, 40, 22);
      ctx.fillStyle = '#7bed9f';
      ctx.fillRect(cx - 20, 6, 40, 3);
      if (this.sprites[crop.id]) {
        this.drawFruit(crop.id, cx - 12, 5, 24);
      } else {
        ctx.font = `16px ${EMOJI_FONT}`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(crop.icon, cx, 19);
      }
    }
  }

  // Основание грядки: деревянная, каменная (синяя) или золотая рамка и вспаханная земля
  drawPlotBase(plot, now) {
    const ctx = this.ctx;
    const S = BASE;
    const tier = this.plotTier(plot);
    const R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    const P = [
      { dark: '#4a2c14', mid: '#8d5b36', light: '#c08a54', shade: '#6e4524', line: '#5e3a1c' },
      { dark: '#3d4d5e', mid: '#8fa3b8', light: '#c8d8e8', shade: '#6c8198', line: '#566b80' },
      { dark: '#7a4d00', mid: '#e0a81c', light: '#ffe68a', shade: '#b07a0a', line: '#a06c00' },
      { dark: '#1b0f4a', mid: '#6f45d9', light: '#c9b8ff', shade: '#4a2fa8', line: '#341f80' },
    ][tier];

    // Тень под грядкой
    R(3, 6, S, S, 'rgba(0,0,0,0.28)');

    // Рамка
    R(0, 0, S, S, P.dark);
    R(2, 2, S - 4, S - 4, P.mid);
    R(2, 2, S - 4, 3, P.light);
    R(2, 2, 3, S - 4, P.light);
    R(2, S - 5, S - 4, 3, P.shade);
    R(S - 5, 2, 3, S - 4, P.shade);

    if (tier === 1) {
      // Каменные блоки
      [18, 38, 58, 78].forEach((x) => { R(x, 2, 1, 8, P.line); R(S - x, S - 10, 1, 8, P.line); });
      [18, 38, 58, 78].forEach((y) => { R(2, y, 8, 1, P.line); R(S - 10, S - y, 8, 1, P.line); });
    } else {
      // Доски: стыки и «волокна»
      [24, 48, 72].forEach((x) => { R(x, 2, 1, 8, P.line); R(x, S - 10, 1, 8, P.line); });
      [24, 48, 72].forEach((y) => { R(2, y, 8, 1, P.line); R(S - 10, y, 8, 1, P.line); });
      [[10, 4], [34, 6], [58, 4], [82, 6]].forEach(([x, y]) => { R(x, y, 6, 1, P.light); R(x + 2, S - y - 2, 6, 1, P.light); });
    }

    // Земля с бороздами
    R(9, 9, S - 18, S - 18, '#2e1b0e');
    R(10, 10, S - 20, S - 20, '#5b3a22');
    for (let i = 0; i < 5; i++) {
      const y = 13 + i * 13;
      R(12, y, S - 24, 3, '#7a4f2d');
      R(12, y + 3, S - 24, 5, '#4a2f1a');
      R(12, y + 8, S - 24, 2, '#3a2412');
    }
    [[20, 24], [62, 38], [30, 58], [70, 66], [48, 46]].forEach(([x, y]) => R(x, y, 3, 2, '#8a7f74'));

    // Уголки: гвозди, самоцветы или золотые скобы
    if (tier === 0) {
      [[4, 4], [S - 7, 4], [4, S - 7], [S - 7, S - 7]].forEach(([x, y]) => {
        R(x, y, 3, 3, '#3b3b3b');
        R(x, y, 2, 2, '#b9bec4');
      });
    } else if (tier === 1) {
      [[3, 3], [S - 9, 3], [3, S - 9], [S - 9, S - 9]].forEach(([x, y]) => {
        R(x, y, 6, 6, '#1e6fa8');
        R(x + 1, y + 1, 4, 4, '#2d98da');
        R(x + 1, y + 1, 2, 2, '#bfe9ff');
      });
      ctx.strokeStyle = 'rgba(120, 205, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, S - 2, S - 2);
    } else if (tier === 2) {
      const gems = ['#e74c3c', '#2d98da', '#2ed573', '#a55eea'];
      [[3, 3], [S - 10, 3], [3, S - 10], [S - 10, S - 10]].forEach(([x, y], i) => {
        R(x, y, 7, 7, '#7a4d00');
        R(x + 1, y + 1, 5, 5, gems[i]);
        R(x + 1, y + 1, 2, 2, '#ffffff');
      });
      [24, 48, 72].forEach((x) => { R(x, 4, 3, 3, '#fff2a8'); R(x, S - 7, 3, 3, '#fff2a8'); });
      [24, 48, 72].forEach((y) => { R(4, y, 3, 3, '#fff2a8'); R(S - 7, y, 3, 3, '#fff2a8'); });
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, S - 2, S - 2);
      // Блик ползёт по золотой грядке
      const p = ((now / 9) % (S + 260)) - 60;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, S, S);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p + 12, 0);
      ctx.lineTo(p - 28, S);
      ctx.lineTo(p - 40, S);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Мифическая: космическая рамка, мерцающие звёзды и холодный блик
      const gems = ['#7efff5', '#ff7ad9', '#ffd23f', '#9fb4ff'];
      [[3, 3], [S - 10, 3], [3, S - 10], [S - 10, S - 10]].forEach(([x, y], i) => {
        R(x, y, 7, 7, '#1b0f4a');
        R(x + 1, y + 1, 5, 5, gems[i]);
        R(x + 1, y + 1, 2, 2, '#ffffff');
      });
      [24, 48, 72].forEach((v, i) => {
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 300 + i * 2));
        ctx.fillStyle = `rgba(255, 255, 255, ${tw})`;
        ctx.fillRect(v, 4, 3, 3);
        ctx.fillRect(v, S - 7, 3, 3);
        ctx.fillRect(4, v, 3, 3);
        ctx.fillRect(S - 7, v, 3, 3);
      });
      ctx.strokeStyle = `rgba(183, 155, 255, ${0.75 + 0.25 * Math.sin(now / 400)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, S - 2, S - 2);
      const p = ((now / 11) % (S + 260)) - 60;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, S, S);
      ctx.clip();
      ctx.fillStyle = 'rgba(190, 235, 255, 0.28)';
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p + 12, 0);
      ctx.lineTo(p - 28, S);
      ctx.lineTo(p - 40, S);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Растущее растение: у каждой культуры свой вид и три стадии (росток, подросток, почти созрело)
  drawGrowth(crop, progress, cx, cy, now) {
    const ctx = this.ctx;
    const g = GROWTH[crop.id] || GROWTH.wheat;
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
    const L = g.leaf;
    const D = g.dark;
    const F = g.fruit;
    R(-9, -1, 18, 3, 'rgba(0,0,0,0.25)');

    switch (g.kind) {
      case 'stalk':
        if (st === 0) {
          R(-1, -7, 3, 7, D); R(-7, -8, 6, 3, L); R(2, -10, 6, 3, L);
        } else if (st === 1) {
          R(-2, -18, 4, 18, D); R(-10, -8, 8, 3, L); R(2, -13, 8, 3, L); R(-2 + sw, -23, 4, 6, '#b7e4c7');
        } else {
          R(-2, -25, 4, 25, '#b7791f'); R(-10, -9, 8, 3, L); R(2, -15, 8, 3, L);
          R(-5 + sw, -35, 10, 12, F); R(-3 + sw, -38, 6, 4, '#fefcbf'); R(-6 + sw, -30, 2, 6, '#744210'); R(4 + sw, -30, 2, 6, '#744210');
        }
        break;
      case 'root':
        if (st === 0) {
          R(-1, -7, 2, 7, L); R(-5, -6, 2, 5, L); R(3, -6, 2, 5, L);
        } else if (st === 1) {
          R(-1, -17, 3, 17, L); R(-7 + sw, -13, 2, 13, D); R(5, -14, 2, 14, L); R(-4, -10, 2, 10, D);
        } else {
          R(-1, -23, 3, 23, L); R(-8 + sw, -17, 3, 17, D); R(6, -19, 3, 19, L); R(-4, -14, 2, 14, D); R(3, -12, 2, 12, D);
          R(-5, -2, 10, 5, F); R(-3, 3, 6, 3, '#c4640f'); R(-3, -1, 3, 2, '#ffb24d');
        }
        break;
      case 'bush':
        if (st === 0) {
          R(-1, -6, 2, 6, D); R(-6, -8, 5, 3, L); R(1, -9, 5, 3, L);
        } else {
          R(-2, -17, 4, 17, D); R(-13, -15, 11, 7, L); R(3, -17, 11, 7, L); R(-9, -24, 18, 8, L); R(-6, -22, 6, 2, '#8be0a0');
          if (st === 1) {
            R(-10, -10, 4, 4, '#8bc34a'); R(6, -12, 4, 4, '#8bc34a'); R(-2, -20, 4, 4, '#8bc34a');
          } else {
            [[-11, -12], [5, -14], [-3, -22]].forEach(([x, y]) => { R(x, y, 6, 6, F); R(x + 1, y + 1, 2, 2, '#ffffff'); R(x + 2, y - 2, 2, 2, D); });
          }
        }
        break;
      case 'tall':
        if (st === 0) {
          R(-1, -9, 2, 9, D); R(-7, -8, 6, 3, L); R(1, -11, 6, 3, L);
        } else if (st === 1) {
          R(-2, -27, 4, 27, D); R(-13, -15, 11, 3, L); R(2, -19, 11, 3, L); R(-11, -9, 9, 3, L);
        } else {
          R(-2, -33, 4, 33, D); R(-13, -17, 11, 3, L); R(2, -21, 11, 3, L); R(-11, -9, 9, 3, L);
          R(3, -22, 7, 13, F); R(3, -11, 7, 5, L); R(4, -21, 2, 10, '#ffe770'); R(-3 + sw, -37, 6, 4, '#e8c872');
        }
        break;
      case 'low':
        if (st === 0) {
          R(-6, -4, 12, 4, L); R(-2, -8, 4, 5, D);
        } else {
          R(-13, -6, 26, 6, L); R(-9, -11, 18, 6, D); R(-5, -15, 10, 5, L);
          if (st === 1) {
            R(-1, -17, 3, 3, '#ffffff'); R(0, -16, 1, 1, '#ffd166');
          } else {
            [[-11, -4], [6, -3], [-3, -11]].forEach(([x, y]) => { R(x, y, 6, 7, F); R(x + 1, y + 1, 2, 2, '#ffd0d6'); R(x + 3, y + 4, 1, 1, '#ffe0a0'); R(x + 1, y - 1, 4, 2, L); });
          }
        }
        break;
      case 'vine':
        if (st === 0) {
          R(-1, -6, 2, 6, D); R(-7, -7, 6, 3, L); R(2, -8, 6, 3, L);
        } else if (st === 1) {
          R(-20, -2, 40, 3, D); R(-18, -9, 9, 7, L); R(10, -10, 9, 7, L); R(-5, -10, 10, 9, F); R(-4, -9, 3, 3, g.light);
        } else {
          R(-22, -2, 44, 3, D); R(-20, -10, 10, 8, L); R(12, -11, 10, 8, L);
          R(-10, -18, 20, 17, F); R(-5, -18, 3, 17, g.stripe); R(2, -18, 3, 17, g.stripe); R(-8, -16, 4, 4, g.light);
          R(-1, -21, 3, 4, D);
        }
        break;
      case 'grape':
        if (st === 0) {
          R(-1, -8, 2, 8, D); R(-7, -9, 6, 3, L); R(1, -10, 6, 3, L);
        } else {
          R(-2, -28, 4, 28, '#8d6e63'); R(-12, -24, 10, 6, L); R(3, -20, 10, 6, L); R(-9, -30, 8, 5, L);
          if (st === 1) {
            R(-4, -15, 8, 8, '#9ccc65');
          } else {
            R(-7, -19, 14, 4, F); R(-6, -15, 12, 4, F); R(-5, -11, 10, 4, F); R(-3, -7, 6, 4, F); R(-1, -4, 3, 3, F);
            R(-5, -18, 2, 2, g.light); R(-3, -14, 2, 2, g.light); R(1, -10, 2, 2, g.light);
          }
        }
        break;
      default: // magic: саженец со светящимся плодом
        if (st === 0) {
          R(-1, -7, 3, 7, '#8d6e63'); R(-6, -9, 5, 3, L); R(2, -10, 5, 3, L);
        } else {
          R(-2, -20, 4, 20, '#8d6e63'); R(-12, -29, 24, 11, L); R(-8, -34, 16, 6, '#7bd88f'); R(-10, -27, 6, 3, '#7bd88f');
          if (st === 1) {
            R(-2, -22, 5, 5, F); R(-1, -21, 2, 2, '#ffffff');
          } else {
            [[-9, -24], [4, -22], [-3, -31]].forEach(([x, y]) => { R(x, y, 7, 7, F); R(x + 1, y + 1, 2, 2, '#ffffff'); });
            if (Math.sin(now / 220) > 0) { R(9, -38, 2, 7, '#ffffff'); R(6, -36, 8, 2, '#ffffff'); }
          }
        }
    }
    ctx.restore();
  }

  // Свечение и искры вокруг созревшего мифического плода (координаты 96x96)
  drawFruitAura(id, cx, cy, now) {
    const ctx = this.ctx;
    const A = AURA[id];
    const pulse = 0.5 + 0.5 * Math.sin(now / 280);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, BASE, BASE);
    ctx.clip();
    const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 46);
    grad.addColorStop(0, `rgba(${A.inner}, ${0.55 + 0.25 * pulse})`);
    grad.addColorStop(1, `rgba(${A.outer}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = now / 700 + (i * Math.PI * 2) / 6;
      const r = 32 + 4 * Math.sin(now / 300 + i);
      ctx.fillStyle = A.sparks[i % 2];
      ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.85), 3, 3);
    }
    ctx.restore();
  }

  // Брызги фонтана (в координатах 96x96); во время ускорения их больше и они золотые
  drawFountainWater(b, now) {
    const ctx = this.ctx;
    const boosted = b.boost > 0;
    const n = boosted ? 12 : 6;
    for (let i = 0; i < n; i++) {
      const ph = (now / (boosted ? 520 : 760) + i / n) % 1;
      const dx = (i - (n - 1) / 2) * (boosted ? 4.2 : 8) * ph;
      const y = 19 - 22 * ph + 64 * ph * ph;
      ctx.globalAlpha = Math.max(0, 1 - ph * ph);
      ctx.fillStyle = boosted ? '#ffe27a' : '#d6f0ff';
      ctx.fillRect(Math.round(48 + dx), Math.round(y), 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  // Космическое колесо: светящееся кольцо, кабинки-звёзды и искры по орбите; во время бонуса вертится быстрее
  drawWheelTop(b, now) {
    const ctx = this.ctx;
    const cx = 48;
    const cy = 45;
    const R = 28;
    const fast = b.boost > 0;
    const rot = now / (fast ? 1100 : 3600);
    const dark = '#1b0f4a';
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 45) {
      ctx.fillStyle = dark;
      ctx.fillRect(Math.round(cx + Math.cos(a) * R) - 2, Math.round(cy + Math.sin(a) * R) - 2, 4, 4);
    }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 45) {
      ctx.fillStyle = fast ? '#fff3a0' : '#b79bff';
      ctx.fillRect(Math.round(cx + Math.cos(a) * R) - 1, Math.round(cy + Math.sin(a) * R) - 1, 2, 2);
    }
    // внутреннее кольцо
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 30) {
      ctx.fillStyle = 'rgba(126, 255, 245, 0.7)';
      ctx.fillRect(Math.round(cx + Math.cos(a) * (R - 11)), Math.round(cy + Math.sin(a) * (R - 11)), 1, 1);
    }
    for (let k = 0; k < 8; k++) {
      const a = rot + (k * Math.PI) / 4;
      for (let r = 4; r < R; r += 2) {
        ctx.fillStyle = '#9fb4ff';
        ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 2, 2);
      }
    }
    const colors = ['#7efff5', '#ff7ad9', '#ffd23f', '#9fb4ff', '#b06bff', '#ff8c1a', '#6fffa8', '#ffffff'];
    for (let k = 0; k < 8; k++) {
      const a = rot + (k * Math.PI) / 4;
      const x = Math.round(cx + Math.cos(a) * R);
      const y = Math.round(cy + Math.sin(a) * R);
      ctx.fillStyle = dark;
      ctx.fillRect(x - 1, y, 2, 4);
      ctx.fillRect(x - 5, y + 3, 10, 9);
      ctx.fillStyle = colors[k];
      ctx.fillRect(x - 4, y + 4, 8, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(x - 4, y + 4, 8, 2);
      ctx.fillStyle = dark;
      ctx.fillRect(x - 1, y + 7, 2, 2);
    }
    // искры на орбите
    for (let k = 0; k < 7; k++) {
      const a = -rot * 1.6 + (k * Math.PI * 2) / 7;
      const tw = 0.5 + 0.5 * Math.sin(now / 250 + k * 1.7);
      ctx.fillStyle = k % 2 ? `rgba(255,255,255,${0.4 + 0.6 * tw})` : `rgba(126,255,245,${0.4 + 0.6 * tw})`;
      ctx.fillRect(Math.round(cx + Math.cos(a) * (R + 9)), Math.round(cy + Math.sin(a) * (R + 9)), 2, 2);
    }
    ctx.fillStyle = dark;
    ctx.fillRect(cx - 6, cy - 6, 12, 12);
    ctx.fillStyle = '#b06bff';
    ctx.fillRect(cx - 5, cy - 5, 10, 10);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
  }

  // Лопасти мельницы крутятся
  drawMillBlades(now) {
    const ctx = this.ctx;
    const hx = 48;
    const hy = 31;
    const rot = (now / 2400) % (Math.PI * 2); // угол берём по модулю: огромные числа браузер округляет
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(rot + (k * Math.PI) / 2);
      ctx.fillStyle = '#2e1a0e';
      ctx.fillRect(2, -2, 33, 4);
      ctx.fillRect(9, -10, 26, 9);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(3, -1, 31, 2);
      ctx.fillStyle = '#f3efe2';
      ctx.fillRect(10, -9, 24, 7);
      ctx.fillStyle = '#b8a98a';
      [17, 25, 33].forEach((x) => ctx.fillRect(x, -9, 1, 7));
      ctx.restore();
    }
    ctx.fillStyle = '#2e1a0e';
    ctx.fillRect(hx - 5, hy - 5, 10, 10);
    ctx.fillStyle = '#e0a81c';
    ctx.fillRect(hx - 3, hy - 3, 6, 6);
  }

    // Вид здания по уровню: 2 уровень серебро, 3 уровень золото. Свечение рисуется под зданием
  drawLevelBack(lvl, now) {
    if (lvl < 2) return;
    const ctx = this.ctx;
    const gold = lvl >= 3;
    const pulse = 0.5 + 0.5 * Math.sin(now / 350);
    const grad = ctx.createRadialGradient(48, 58, 8, 48, 58, 56);
    grad.addColorStop(0, gold ? `rgba(255, 210, 63, ${0.38 + 0.18 * pulse})` : `rgba(160, 205, 255, ${0.28 + 0.1 * pulse})`);
    grad.addColorStop(1, gold ? 'rgba(255, 210, 63, 0)' : 'rgba(160, 205, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-8, -8, 112, 112);
  }

  drawBuilding(b) {
    const ctx = this.ctx;
    const S = BASE;
    const now = Date.now();
    const SET = BUILDING_SETTINGS;

    const box = this.buildingBox(b);
    const spr = this.bldSprites && this.bldSprites[b.id];
    if (spr) {
      ctx.save();
      // сильно сжатый рисунок (телефон) без сглаживания теряет пиксели и выглядит сломанным; на ПК всё как раньше
      ctx.imageSmoothingEnabled = box.k < 0.6;
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(box.ox, box.oy);
      ctx.scale(box.k, box.k);
      this.drawLevelBack(b.lvl || 1, now);
      ctx.drawImage(spr, 0, 0, S, S);
      if (b.id === 'fountain') this.drawFountainWater(b, now);
      if (b.id === 'wheel') this.drawWheelTop(b, now);
      if (b.id === 'mill') this.drawMillBlades(now);
      this.drawLevelFront(b.lvl || 1, now);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';


        if (b.fxT > 0) {
      const k = 1 - b.fxT / 1.2;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.strokeStyle = (b.lvl || 1) >= 3 ? '#ffd23f' : '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(box.ox + 48 * box.k, box.oy + 52 * box.k, 14 + k * 60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Подписи внизу свободного места, под зданием
    const by = box.fy + box.fh - 16;
    const pill = (text, color) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(box.fx + 2, by, box.fw - 4, 16);
      ctx.fillStyle = color;
      ctx.fillRect(box.fx + 4, by + 2, box.fw - 8, 12);
      ctx.font = `8px 'Press Start 2P', ${EMOJI_FONT}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, box.fx + box.fw / 2, by + 9);
    };
    const bar = (frac, color) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(box.fx + 6, by + 5, box.fw - 12, 9);
      ctx.fillStyle = '#3a2412';
      ctx.fillRect(box.fx + 7, by + 6, box.fw - 14, 7);
      ctx.fillStyle = color;
      ctx.fillRect(box.fx + 7, by + 6, Math.round((box.fw - 14) * Math.min(1, frac)), 7);
    };

    if (b.id === 'coop') {
      if (b.eggs > 0) pill(`${b.goldenReady ? '🌟' : '🥚'}×${b.eggs}`, b.goldenReady ? '#d4a017' : '#2ed573');
      else bar(b.t / SET.eggInterval, '#ffd23f');
    } else if (b.id === 'shop') {
      if (b.orders.length > 0) {
        const o = b.orders[0];
        const have = Math.min(this.inventory[o.crop], o.qty);
        pill(`${CROPS[o.crop].icon}${have}/${o.qty}`, have >= o.qty ? '#2ed573' : '#8c6239');
      }
    } else if (b.id === 'apiary') {
      if (!this.bee) bar(b.t / SET.beeInterval, '#ffd23f');
    } else if (b.id === 'mill') {
      pill(`XP +${Math.round(SET.millXp * this.bpow('mill') * 100)}%`, '#8c6239');
    } else if (b.id === 'castle') {
      if (b.chest) pill(t('🎁 ТАП'), '#2ed573');
      else bar(b.t / SET.castleInterval, '#ffd23f');
    } else if (b.id === 'academy') {
      if (b.boost > 0) pill(t('×{0} {1}с', SET.fountainMult, Math.ceil(b.boost)), '#2d98da');
      else bar(b.t / SET.fountainInterval, '#74b9ff');
    } else if (b.id === 'wheel') {
      if (b.boost > 0) pill(t('×{0} {1}с', SET.wheelMult, Math.ceil(b.boost)), '#d4a017');
      else bar(b.t / SET.wheelInterval, '#ff9ff3');
    } else if (b.id === 'scarecrow') {
      pill(`×5 ${Math.round(SET.goldenChance * this.bpow('scarecrow') * 100)}%`, '#8c6239');
    } else if (b.id === 'fountain') {
      if (b.scroll) pill(t('📜 ТАП'), '#2ed573');
      else bar(b.t / SET.academyInterval, '#74b9ff');
    } else if (b.id === 'observatory') {
      if (this.star) pill(t('⭐ ЛОВИ!'), '#d4a017');
      else bar(b.t / SET.observatoryInterval, '#b79bff');
    } else if (b.id === 'exchange') {
      pill(`💰 +${Math.round(SET.exchangeBonus * this.bpow('exchange') * 100)}%`, '#8c6239');
    } else if (b.id === 'alchemist') {
      if (b.boost > 0) pill(t('×{0} {1}с', SET.alchemistMult, Math.ceil(b.boost)), '#8a63e8');
      else bar(b.t / SET.alchemistInterval, '#c9b8ff');
    }
  }

  drawSlot(x, y, swap) {
    const ctx = this.ctx;
    const { px, py } = this.plotPos({ x, y });
    const t = this.tile;
    const pulse = 0.55 + 0.35 * Math.sin(Date.now() / 250);
    ctx.save();
    const rgb = swap ? '168, 216, 255' : '255, 243, 176'; // обмен зданий местами светится голубым
    ctx.fillStyle = `rgba(${rgb}, ${0.2 * pulse})`;
    ctx.fillRect(px, py, t, t);
    ctx.strokeStyle = `rgba(${rgb}, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(px + 2, py + 2, t - 4, t - 4);
    ctx.setLineDash([]);
    ctx.font = `${Math.round(t * 0.4)}px 'Press Start 2P', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
    ctx.fillText(swap ? '🔄' : '+', px + t / 2, py + t / 2);
    ctx.restore();
  }

  hoverFrame() {
    this.ctx.strokeStyle = '#fff3b0';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(2, 2, BASE - 4, BASE - 4);
  }

  // ---------- СПРАЙТЫ ----------
  drawPixelRipeWheat(cx, cy) {
    const px = Math.round(cx);
    const py = Math.round(cy);
    this.ctx.fillStyle = '#b7791f';
    this.ctx.fillRect(px - 3, py - 8, 6, 20);
    this.ctx.fillStyle = '#f6e05e';
    this.ctx.fillRect(px - 8, py - 22, 16, 14);
    this.ctx.fillStyle = '#ecc94b';
    this.ctx.fillRect(px - 6, py - 26, 12, 6);
    this.ctx.fillRect(px - 10, py - 14, 20, 6);
    this.ctx.fillStyle = '#fefcbf';
    this.ctx.fillRect(px - 4, py - 24, 4, 4);
    this.ctx.fillRect(px + 2, py - 18, 4, 4);
    this.ctx.fillRect(px - 6, py - 12, 4, 4);
    this.ctx.fillStyle = '#744210';
    this.ctx.fillRect(px - 9, py - 23, 2, 12);
    this.ctx.fillRect(px + 7, py - 23, 2, 12);
  }
}

// =====================================================================================
// СЕКРЕТНЫЕ ЗДАНИЯ (после Космического колеса): Гора дракона, Башня времени, Звёздные врата.
//  1) «Гора дракона» (25 млрд): раз в ~45 с дракон взлетает над полем, тапни по нему, чтобы получить монеты.
//  2) «Звёздные врата» (50 млрд): раз в 75 с из врат в пруду выплывает космический кит и роняет звёзды, лови их.
//  3) «Башня времени» (200 млрд): раз в 90 с тапни по башне, и все растущие посевы мгновенно созревают.
// Каждое следующее здание открывается после предыдущего, у всех сразу максимальный уровень, улучшений нет.
// Цены и интервалы: data.js (SECRET_BUILDING, SECRET_TOWER, SECRET_GATE и dragon* в BUILDING_SETTINGS).
// Подключается в самом низу файла строкой installSecrets(PixelFarm). Всё внутри одной функции, чтобы имена не пересекались.
// =====================================================================================
function installSecrets(PF) {
    // ---------- Рисунки (пиксель-арт кодом) ----------
  // ===== РИСУНКИ СЕКРЕТОВ: Гора дракона, Башня времени, Звёздные врата (и космический кит), значки магазина =====
  // Всё рисуется кодом по пикселям (внешних картинок нет).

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

  // ======================= ДРАКОН И ГОРА (новый рисунок) =======================
  // Рисунки (пиксель-арт, 1 клетка рисунка = 1 пиксель) сжаты в строки: каждая буква — цвет из палитры, цифра после неё — сколько раз он повторяется,
  // «.» — пустое место, «/» — конец строки. Внешних картинок нет: холст собирается кодом при первом показе.
  const ART = {
    dragonPal: ["#c24458", "#4b1829", "#e4c5b0", "#a4253d", "#783a85", "#d1a062", "#595c3a", "#611f4c", "#38171f", "#70754c", "#7e1d38", "#5c2a68", "#ab253d", "#e6bc7a", "#c78b52", "#6f4930", "#464028", "#352518", "#f8e9e0", "#6b1c36", "#f5d68c", "#9d5f44", "#f7e6a9", "#e8ab3c", "#56183d", "#af364c", "#401825", "#5d192d", "#93243c", "#8d885e"],
    fw: 61, fh: 46, mouthFire: [58, 28], // кадры полёта: размер и где у дракона рот (оттуда идёт огонь)
    pw: 39, ph: 47, mouthP: [38, 7], feet: [20, 38], // сидящий дракон: размер, рот, точка под лапами
    frames: {
      f0: ".26aYIG.31/.11Ra2I5.7IH2aI.30/.11GaYH2cZAa2I.4IH4a.29/.13aL2HYbDA2aI.2IH5aQ.27/.14aE2L2YB2cZa3H6IG.26/.14aE5L2YbZABH7IQ.25/.15BE6L2YMABH7a.25/.15aE8LYcZaI2aH3aG.24/.15aE9LbcAIUaH4I3.5I.16/.14LaE4HY5bcDNOYH4BFWI.3IFI.15/.14aEH4E5LY2cAbH5YaW2I.2IF2I.14/.13I2aE9H2LcAaH5aRIW2J.2IF2I.13/.15RaE7HEL2cAaH4BQ.2IWaR.2IPaIJ.11/.17IE5YE2LYZBH5a.3dIWaIaIF3aJ.10/.17IE4HE3LYZBH5I.5aNWSWBIF2I.10/.18aE2HE4LYZBH4aR.5QaPN2SUB2a4G.6/.18IEYE5LBZBH4a.8QaN2bcZA2ZAa.6/.18IYE6LBZTBH3a.5RIa2I2BD2MKTD2Aa.5/.18Ia4E4HTZBH3a.5GaNWUTcMDKVXbcMBa2G.2/.18G5I2E3YDABH3a.6I2ZM4TUSXTMDA2a.2/.22PUPaE2YDZaH3a.3P2J.aBDM4XUXDM3TZaR/.22Ba2TBE2YDZba2UVd.VUa2cKDM4DM8BR/.17P2.I2A3MDBEYDM2BVABa4cD2KbM3TbDM3SM3BR/.I.15PUaA2M5DEHbDMDM2DZA2M3cTaKM2DbCKTbTSKTaR/.WI4.8P.2PacD2M7D2M12cO2bTD8c2aR./.NW3I.3P.3PWBaBcD2M22UFBI2a2B6I2R.2/.RONaI.2PWP.2aIacDM23AU2aGQ12.3/.IOBDZaIa5cD2M3bM6cM8AM3NUFPaJ.16/.2I2KcA3M2D3MD3TaDM4DBDM3DTDM2bNUNUP2.18/.4a2cDM7DO3aDM4DaOUNOBcD3bUFaIR.19/.6aBDOF2ONO3I3DM4BNUFUcKM3aFOBG.21/.6JdaI4a5cD2M4BFNONbcM2bVaIP.22/.17aD5cBaI3a2BM2a2Ta.23/.17aDMTBa2T3IJR2aM2a2Ka.23/.16IcDcB2aT2bTR.2IKM2aTKa.23/.16ID2BG.aK2B.3RCcMKBFBH.23/.15RWbNI.2IFBY.4IWTaI2G.24/.16adRQ.2I2G.6RIR.27/.16G.G.3Q2.7G2J.27/.61/.61/.61/.61/.61/.61/.61",
      f1: ".61/.61/.61/.61/.61/.61/.61/.61/.39I.4I.16/.38IWI.2IFI.15/.38IW2I.IF2I.14/.14a4I2aJ.4aI.11IW2I.IF2I.13/.10I4ZA6BI2a2Ca.12aCa.2aFI2.12/.7I3A4b7DA2DUWIG.11IUWRI2VF2R2.10/.5RaA3TY3L8YbcABI3a6I3.2RNW3OIOFa.10/.6Ia3E10Y2L2bcZaH8F2I.3IaFNSWI4a2J.6/.6G2R2aE7HYE3YHYZaH8I2R.3GdaN2PKDZA3b.6/.11aE4Y2E5YLYZa2H6Bd.4RI2a3cDMKbDMAI.5/.12aE2HLE5HE2YcDaH6BJ.5aWUVcM2TOXBcDaI2d.2/.12IHYE6YE3LYMZBa2H3Y.3P2J.RDM4TUSXTDMA2B.2/.12Ia5E3YE5TMZIDBYaUPJ.PUQITBcM3DXUXM4KcaQ/.18aEYLa2BE3TDM2IYV2Ba4KZcKcM13aQ/.I.17B3cD2KBE2YTD2bcMZA3M3DcBDM2T2M3CSM3aQ/.Wa4.8P.3BZM5D2YBHTKM10D2cITM2DTC2Tb2STYaQ/.NW3a.3P.3PUQIacM8D3M12DAO2bKM2DMZM3K2BR./.QFUBI.2PWP.2I2acD2M23UWOI5a6I2T.2/.IFbZ2I3a2I2cD2M2DBDM5KM8AM3NU2Oa2Q.15/.2IaK2A3D3M6baDM5bM5bDM2bUNU2I2J.17/.2J2aBDM4DM4F2OaDM4DBOUFOBcDM2BUFbIQ.19/.6B2DOF2ONF3Ba2DM4bOUFUVKDMDBF2aRG.20/.8a2I5a3cDM5IOFONBcM2BVI2R.22/.17BDM4cBI5aBM2a2TI.23/.17aDMKB3T3IJQGaM2a2KI.23/.16IcDKaRaTKB2.3IKM2BTKa.23/.16aMcBG.ITKa.3RWcDTaFBR.23/.15RWbWI.2IFaQ.4IWTI3J.24/.15JaJRJ.2I2G.6a2BQ2.25/.16R.R.3R2.7R2.28/.61/.61/.61/.61/.61/.61/.61/.61",
      f2: ".61/.61/.61/.61/.61/.61/.61/.61/.38I.22/.37IWI.5I.15/.37IW2I.3IFI.14/.38IW2I.2IF2I.13/.39aUR.3aF2R.12/.40aWI4F2Oa.11/.40GRNUW2GIF2a.10/.42IaNUSNB2aI3.7/.44BN2bcMA4B.6/.40I3a3bcD2T2M2ABQ.4/.29P2.9JICU2bcD2KOXKM2BaIG.2/.22P2J.4PWP.10RIZM4TWSXTMDA2a.2/.22PWPaI3a3.3PJ.2P2J.a2DM3DXUXcM3bZBG/.22I2BA7BI2WP.2PWa2cKDM4DMD2M5BQ/.17P2.aIZA2M7ZA2VBa3IcD2KbM3TbD3CM4aQ/.I.15PUBZAM5c2ZM7A2MD2McKBKD3bSKbT2STbIQ/.WI3G.8P.2a2DM6BE2HDAbDM9KO2BKD8cKIQ./.UW3I.3P.3PWBacD2M5DaE2YMZBDM9NFaI5a4Ia2J.2/.aFWPa.2PWP.2Ia2KM2DM5bE3TAbcM8OUNPJG2.6RG3.3/.IFBDZI3a2I2ZD2M3bDM3TLE2Hc2aDM2AM2DUWNPaQ.16/.2RaTKA3MD4M4KaD3BE4YMAabM3bUFUOIR.18/.4a2cDM4D2M2O3BDBaE5YMAacM2K2WNIG.20/.4JGBacO2FONO3Ba2MaEY2E4YMBKM2bO2BG.21/.8I4aI4acDMaE3HYE2YM2bcaTa2HaG.20/.16IcM3BE5Y3HMBKIT2BH2IQ.19/.16ID2KBE8HYMUaIT2aH2Fa.19/.15BcDKaHE4HY4KMKFaT2aH2BdQ.18/.15BZbaY6E4YZbTBPFaYHBHIR.18/.14RWbUa2E8YDBOTa3H3aQ.20/.15IGRQaE7HZBHaH7aQ.20/.15G.Q.JBE5HDba2YH6BQ.21/.20aE4HZbPG2IH6a.22/.20aE3HcaG.4aH4aR.22/.19aE2LcMBQ.6aH3a.23/.19IEcZbBb.7IH2BQ.23/.18Ic2BIG.9IHaH.24/.17Ra2IR.11a2Q.25/.17Q4.12G2.26",
      fire: ".61/.61/.61/.61/.24IHa2.33/.10RaI5R.7aH2IJ.31/.11BH2cZATaI.5aH3a.31/.11ILELY2cA2I2.3aH4I.30/.12BE2L2HB2cZaIa2H5a.29/.12IE5L2YbZABYH6aJ.27/.13aE6L2YDAaH7B.27/.13IE8LYcZBa2BH4Q.2I.4I.18/.13IE9LYcAaWaH4I3WI.2IFI.17/.13aE4HY6cDNOYH4aFIW2I.IF2I.16/.12YEY4E5LHYKAaH6IGIW2I.IF2G.15/.11RI2LE8HL2KAaH5BQ.2aWa.2IFa2.14/.14IE7YEL2cAaH4BR.3IUWI3BF2I.13/.15aE5YE2LYZBH5a.5INUWSFaO2I2d.10/.16YE3HE3LYZBH5a.6IVN2W2a3I4G.7/.16IE2HE4LYMaH4B2.8QFUPcZAZ3ABJa3G.2/.16IEHE5LBDaH4aG.5RaRaIacMTb2BcMZBZA2B.2/.16IYE7BDKaH3aG.6IW2FDM2TX2VTM4BDZaQ/.16I2a3E4LbABH3aG.7IbcKM2TXWUVM7IQ/.16G5I2E3LcABH3a.7GIacM2DM2D2M2KT3bIG/.21VUaE2LKZa2H2BP.3P2.dIKDM5DTSbCSYSQR./.21aIa2E2YDZTIaBWP.2PUa2cKcM3BaT2aBSJGJG.2/.16P2.IaZAM2YEYD3BDV2aI3aDM2KacM2BT3aJC.6/I.15PNBA2M5ELbDM5ZA2ZM3K2aKM2DBA2KbG.6/WI4G.7P.2bBcM7D3M13KO2bKD3TCcZNJ.5/UW3aR.2P.3QWBabcDM23CNdaI2Kc2B2SBSQ2.3/BFNBIG.PWP.2IaBDM2D3M18DOUNB.3Qa2TcMTb2aQ.3/BFbDAaIa3I2ZD2M3TDM5cM8AM3FUNPIG.4G2a2c2D2aQ.3/.a2KcA3D4M5KBM6BDM3DbDM2TWN2UIQ2.9I4Q.4/.3B2cD3M4D2O3aM5DaOUO2bcDM2bUNBIG.20/.5IacF3ONO3I2aM5BFUFUcKM3BFOBJ.22/.5GJa3I3a2I2KDM5IF2OFbcM2bVI2G.23/.16aD2M3cba2I3aBM2BaTIQ.23/.16aD2Ta2BK3IQ.2aM2BaKIQ.23/.15BcDKIGaTKBJQ.2IKM2BTKaQ.23/.15BMDBQ.aT2aG.2IdcDTBFbG.24/.14IWBCa.2IOIQ.4aFbIa2R.25/.15RGR2.2aIQ.6RIQ.28/.15G.G.3Q2.7Q2.29/.61/.61/.61",
      caught: ".24RI2.34/.10Ia2I5.7IYI2R.31/.11aH3Z2ABaI.4IH3a.31/.12aL2HY2DA2I2.2IH4a.30/.13aE2L2Y2BcAaIaH5IG.28/.13IE5L2Y2DABH6aJ.27/.14aE6L2YDABH6a.27/.14aE8LYcZaI3H3a.26/.14IE9LYDABUIH4I4.5I.16/.13EaE4H3Y4cDNFH5BFIWI.3IFI.15/.13BEY4E5LY2cABH6IGW2I.2IF2I.14/.12I2aE9YHLcABH5BH.IW2I.2IF2I.13/.14RBE7YEL2cABH4aQ.3ICI.3IFIG.12/.16aE5YE2LYZBH5I.5aWI3aF3a.11/.16IE4HE3LYZBH5I.6INW3aIF2I.10/.17IE2HE4LYMaH4BR.6GaPNUWUQaI2a2.7/.17IEHE5LYMaYH3a.10BN2BKZA4B.6/.17IYE6LBMTaH3a.6Ra2I3acDM5AaQ.4/.17Ia3IE4HTZBH3a.7aWUWbcD2MBaM2DI3.3/.17G5a2E3HDABH2YI.6JI2D3M2bcMTDMDZAa.2/.21PUPaE2HDZBH3bP.2P2J.RaBDM3DM2DM4bDaQ/.21aIabaE2HMAa3UdPdPWI2aK2DM3bDM8aQ/.16P2.a2ZA2D2YEHD3BZOca4cD2K2BM3TBDM3SZM2aQ/I.15PNBA2M2DM2DEHbD3M3ZA2M3DK2aKDMDcb8aQ/WI4.8P.2QacM8D3M12DZO2bTD7c3aR./UW3I.3PJ.2PWQIbcM24U2FaI2aIa7IQ.2/aFUBa.2PWP.2Ba2cDM21D2ZNUVRG.15/IOBZ2aIa3I2KD2M3bDM5cM8AM2DNU2VBV.17/.a2TKA3MD4M4KaDM5BM5bDM2TUN2UQIR.18/.3a2KcM5DM2OFOaDM5aOUFObcD3BUNBIR.20/.5aBDOF2ONO2Fa3M4DBFUFUVKDMDBO2aG.22/.5GJBaI6a2cM5DaF2ONTcM2bOaIP.23/.16aM5cBI5aBDMBaTIG.23/.16aDMTB3T3IQ.2aM2BaKaR.23/.15IcDKBQaK2BG.3IKDMBTKaR.23/.15aDcaG.aK2B.3ICcDKBFBb.24/.14IWBCI.2IFaR.4aNTaIaR.25/.15RQRQ.2I2Q.6RIR.28/.15GJG.3Q2.7Q2G.28/.61/.61/.61/.61/.61/.61/.61",
      p0: ".16IWI.3IFI.14/.16IW2I.2IF2I.13/.17IW2I.2IF2I.12/.18IWR.3IFIQ.11/.18INWI4F2a2.10/.19aFUW2NIPF2a.9/.20IQFNW2B2aI2aJ.6/.21GaFNBKMA2ZABd.5/.19IaIaB2D3TbDMAa.5/.11I3.5IU3VD3TXNbDMBaIG.2/.10ICWI.2IaIQaIZD2M2TUSXKM2A2a.2/.9RNUaR.IFIG.2RBKDM2DXUXDM3bZaR/.7GIcM2aQIYaQ.3ITcM3D2M8aR/.6aZ2M3a2H2a.3PIcbM3T2MDMDSM3aR/.5aZMKDbMaH3a.2PUIcBKM3bBCTb2STbaR/.4IZDTbDBZ2BH2a.3PIc2BTD3cDMD2K2BR./.3IZcbHZTLYAaH2a.4IM2KbaIaI2a2I3R.2/.3IDbLHZbLYAaH3I.3aM3KO2ad.9/.2BcTL2HcHL2TZaH2I.2PUBM2DO2BG.9/.IAKHEYDTELEYZaH3aJ2PaDM2UFBd.9/.IDTE2YDYELEYcZBaH2adIbDM2U3I.9/IZbLE2YMYEHE2YKDZBa3bcM4FUI.9/IDbLEYDKE2HE3YTcZ3BcM5NFNaG.7/IDbE2YDYE2HE4LYcM2DM6U3aQ.7/ATLE2BDbE2HEa2E2LYTDM7OU2aQ.7/ZYLE2BDbEBa2G.B2HcD2M7UF2aQ.7/MYEHaBDBaQRI.BK2DM8ADU3IQ.7/DYaH.ITIR.3aTD3M9bFU2IQ.7/cIG.3aQ.3IbDM2bB2DMKM4BFOFIQ.7/IG.6JPdIcDM2ZA2bDbM3DaUNPIQ.7/I.7PUIKM2D3MA2baKM3aOFBIR.7/.5P.2BaID3M5ABaTDM2aObTaQ.7/.5UaIcDKD3M6aOBDM2BaTKaQ.7/.2PJI2cDM2K2DM6DIOaTM2BaT2aQ.7/.2dQKD4K4M5DbVO2bDMBaT2aG.7/.2IcM2D2K3BTbD2KbBa3IacD2BTKTBI.6/.IDM3K2O3VacD2M3DZITaTD3B2FKFa.5/.IDM2cbOaI3bKM4cNDWaI2cWDWaI3a.5/.IDM2bOPQ4a6I3aIRQaI4Q3J.5/.ID4BG.31/.ITD2MAaI.8I3d.18/.2ITDM2A2Ba2I3a3NWI.18/.2IaK2M4D2c2D4KFWR.17/.2JRa2K8B4F2NURG.15/.6a3Ia4Q.2I5UIG.14/.22I2G.14/.22JGJ.14",
      p1: ".18IWI.4IWI.11/.18IW2I.3IW2I.10/.19IW2I.3IW2I.9/.20IWI.4IWI.9/.20IWNI.3IWNI.8/.20IF3I2ZA4I2A3a.2/.15I2.2I4a2cMTBD5bMAIG/.15IWI2W4BcMBaI2D3MD2MaG/.16RU2NFUbcM2Bc2acDMTb3aG/.11a3.3I2adIbM3DM4T2SYSJ2./.10ICWI.2R2.2aBcM7TCB2GdJ.2/.9INURQ.IOR.RFUD4MbBb2B2Q.5/.7JaDM2I.aHBQ.2B2TD2M3BcZ2a.6/.6acZM3I2H2B.4IaTM4DBSA2KHG.3/.5RZDTMbDaYH2a.3PITKbM3D2TbSaSa.3/.4IZDTYMYDZaH2a.2PUIcK2BK3cD2bB3.3/.3aZcbYDTLYZaH2a.3PaDMcKBaI2aTcD2B.3/.3BZTLYDYLYABH2a.4aDM2KO2IJ.a3IJ.3/.2aZTL2TKHL2KZBH2I.2dB2M2DF2I.10/.RZKHEYDYEHEYZaH3a.PWBD3UFa.10/.IDYE2YMYEHEYcZB2H2adIbD3U3R.9/IZbLE2YMYEHE2BKZ2B3aBcD3MFUI.9/aZYE2YcTE2HE2LYTcMZ2BcDM4NFUIG.7/aZYE2YDYE2HE4LYKMD3M5U3aQ.7/ZTLE2YDYE2HEBaE2LBKDM7OU2aQ.7/ZYLE2YDYEa3GJB2TcDM8UF2aQ.7/DYEYBYDBaQ2IRabTcD2M6ADU3aQ.7/DYI2.aKaR.3RTDM2D2M7bFU2IQ.7/DIG.3aQ.3IaDM2bB2DMKDM3BUF2IQ.7/BG.4J.VP.acD2MA3bcBDM3BU2VaQ.7/a.7PUBcD3M3A2BaKM2DaO2a2Q.7/.5P.2a3D3M5ABaKM2DaObTaQ.7/.5UI2cMKMDM7BOTDMDa2TKaQ.7/.2PFIacD2MK2DM6DBOITD2a2K2aQ.7/.2dBcDM2DK4M5cbVO2bD2BaK2aJ.7/.2acDM3cK2BKbM2KbI3aI2DM2B2K2bI.6/.IcM3K2O3VacM3D2cZITaKM2DIBFcFI.5/.IDM2cbOaI2aTKM4cWKWa3DWMWa3I2.5/.IDM2bFPGQ2GaI3a3I5Qa3I2GQ3.5/.aM3DBR.31/.aKMD2AaI.8I3.19/.2aTD2MA2BaI5a2FWa.18/.2I2K2M3D8cKFUR.17/.2JGaBK8bBa2F2NWaG.15/.6a8G.2aI4URG.14/.22aIG.14/.22GQJ.14"
    },
    mountain: { pal: ["#865d9e", "#432f65", "#ee662a", "#b688c5", "#8d3338", "#5d4481", "#fdae38", "#2d213e", "#715093", "#f1dcb6", "#4c3b76", "#9768ab", "#6f2f41", "#be3f34", "#352753", "#4a5a45", "#c85be6", "#78916a", "#ca8448", "#f98a2f", "#932fc2", "#221e34", "#eeb8f8", "#4f2a44", "#cdb294", "#795a58", "#5a2386", "#e84f28"], w: 117, h: 113, perch: [58, 35], data: ".27VDV.87/.27VDV.56V2P.28/.27VDV.56VLH.28/.27VDV.56VDV.28/.27VDV.56VDV.28/.26VDLH.56VDH.28/.26VDLKVR.54VDAV.27/.26VDAKVP.54VDIV.27/.26VDAKHV.54VDIV.27/.26VDIKH.V.52VD2IV.27/.26VDFKH.VH.11V2R.37VDLK2HR.25/.23VP.VDK2H.VFVP.8VKVP.33V2.2VDLK2HP.25/.22VLV.VLK2H.VFVP.8VKVP.33VDV.VDLK2HPV.24/.22VDV.VLK2H.HFHP.8VKVP.20V2.11VDVRVL2K2VRV2.23/.22VDOVDLK2OVF2HP.8VKV.21VFVP.8H2DBHOL2FKV2DV.23/.22VDOVDAK2OHF2VP.7VK2BVH.19VFHP.8VDLBHBL2FBHVDV.23/.22VDFHDLK3HF2VR.7VK2BVH.19HFHP.8VDLBHBL2FB2HDH.23/.22VDFOI2K3OK2OV.7VK2BVH.19VFVP.8VDFBOFL2F2BODH.23/.21VDA2OI2K3O2KOV.7VK2OVP.14S2.2VKOVP.8HAFBOL3F2O2DBVR.21/.21VDA2OI2K3O2KHV.6VBKO3V.4V10R.2VBKO2HP.6VIAFO2L2AF2OLDBVP.21/.21VDAIOKI2K2O2BOV.6HK3OH2VP.H2AL6I2HVRVK2OKHR.6HA2FBAL2F3OLAKVP.21/.21VD2FOKI2K3OBK2V.5HKO2H4V2L13H3O2KBV.6HA2FBL3FKOALIKVP.21/.21VDLKO2I2K3O2K2V.4VH4BFI7L12DAFO2V.5VLAFBKL2IK2HL2IKHP.21/.20VL3KO2I2KOKO2K2OH.3VHIA4I9L9IFOH2V3.3VOAFKBI2LIFKOL2IKHP.21/.20VLDLKO2I2KOK2O2KOH2V2BA7I4L8I3LF3I2AOH3R.VK2FOBI2AF2O2L2I2HR.21/.20VLDI2KOK3OK2O5FI2A8L26BHOK2O2FKIAF2O2LAIK2VP.20/.20HL2I2FOK3O2BO4I9L5SL24AO5BKFIFO3LI2K2VH.20/.20VLAI2FOK3O2H2FI8L7SL31KOKFBO2A2FIK2VH.20/.19V2LIFIFBOKO3KI11L2I2L36BOBOBA2K3BH2.20/.19VLI2BIFBH2OI6L8I2L26I3L12OFAFK3OHP.20/.19VDI2BK2BOI6L29SL24BFK3O2HP.20/.19VI3KO2VFI4L31S2L23OK4O3V.20/.19VI4KOVHL8K3FL5I2AL40O2K3O3V.20/.19VI3K2OVHBD4FKM7L4I4L17I5L2FM4BL6ABO2K2O4V.20/.19VI3K2OHOI2O3XM2b4MFL9FBM3F2K3FL4FIL4K2ME5M2D2LO5K2O4V.20/.19VI2FK2BHOI2O3ETGC3NML8AKMEN2E5M3KFL9Mb2TC2NMXKFO5K2O4V.20/.19VI2K3BHBI2K2OCG3TNL11FMNT2C7EML11MNTGC2NXK3O4K2O4V.20/.19VI2K4HBI2K2OCbTGMALD3LKBL6AETGC3TGTEAFL10DXNT2bCX2K2O5KO4V.20/.19VI2KIK2OI3KBXTb2GXI4KO3D2L6MTCGT2bML8DLO5XNTbCX2K2O4BKOKO2V.20/.18VI3KIK2OI3KOMGb3XI4KO3IAD3ABOHTG4bXBD6BO8EbTbEXK2O3HO2K2O3V.19/.18VI2FKIK2OI3KOMCb3XI4KO2I5FKO3CG3TMXB2I5O9Eb2TEXK2O3HO2K2O4VP.17/.18VIFK3O3I3KOMCTb2XI4KBOI5K2O3EGCGCEBO2I5K3O4BOEb2T2XK2O4VOK2O4VP.17/.14Ka2BHFK4O2I3K2XMCGb2XI4K2OI5K3O2EGC2TEO3I5K3O4KOXTb2TXK2O4VHO6VP.17/.14aWQWaBK2BO2KI3K2XEbCbEXI4K2OI6K2O2ETb2GMO3I5K3O4KOXGb2GXK3O3VHOKO4VP.17/.14aQWQ2BKBWaOKI3KOMb2TbMXI4K3I6K2O2XTb2GXOBKI6K2O4KO2Gb2TXK3O3H2KO3BOVP.17/.14BQ2WQ2BaWUBKFIKBMNT2b2MI5K2I7K2BO2b3GXF2KI6K2O4KO2Gb2TXOK3O5I3O2VP.17/.15aU2WU2BQUBKFABXNCGCbEXI5K2I7K2O3b2TGXF2KI6K3O3K2Ob2JCXO2K2O4I5OVP.17/.15OaU2WUBQUOKFKXNG2TbEBI5K3I7K3O2b4XF2KI6K3O3K2Bb2JbXO5F4AI3BVP.17/.16YU3QU2aBKIXMCGC2EXKI5K2I8K3OXb4XF2KI7K2O2BK2Ob2GbZKF2IFI2L5FOVP.17/.16OW2a2UaB2I2XNGCGbMXKI4K3I8K3OXTbTbXKFBI7K2O2K3Ob2TbXAIL9B2HVP.2Ka3R.10/.16OBaUKB2FI3XbGC2bMK3I2K4I8K3OXTGCTXF2BKI6K2O3KOMb4XKIL6IB2KBHVP.aW3aR.10/.15HALBOB2I4FXbGbTNMK8BI8K3OXTCbGXF3KI6K2O3KXNbCbNXKI2FILI2KOK3HVPaQW2QaK.10/.14VFL3IKFI2KFBXCbGCEL3A2K4O3I3BO4BOXTb2GXF3KI2FI3K2IO2XNbGb2XOK4I4BOK3OVaQ2WQ2a.11/.14VL6KB3KBXCbGCXBD2L7F2BI2K5O2XCb2GXF3K2IKI3KI2OXEbGTNXO2K4I5O2K2OBQ2WU2aA.11/.14VID2L4AKIKBXb3TXK3DL8F3AL5FXCTbTX2K4I2KI5X2C3bMO3K5I3KO2K2OaQ2U2aI.12/.14VI2D2L4A3KXb3TXK3FD4L12FOXGTbTX2K4I2KI5X2CGb2XO3K5I3K2OK2OUQU2aA.13/.14VI4D5LBOSb3TXK3I3DLD3L5D2AO4GTb2NXK5IKI4FX2bGb2XO3K5I3K2OK2OU3aUa2R.11/.14VI3KLD3IO3b2TbCXK3I3K2I3D5AO6GTb2NXK5IKI4KX2bCGbMO4K4I3K3BK2OUaUQW2B.11/.14VI3KI3O5bTbTbXK2I4K2I6DKO6XETb2TXK5I2BKIK2OXNC2bNO5K3I3K2O2K2OBU4aZ.11/.14VI3K2I2O5bTbGbXK2I4KBI6DKO7MT2bCMXK4I2OK5BMC2TCXO4K4I2K2O3KO2B2aBF.12/.14VI3K2I2O5NCGTbMBKI4B2I6DKO4KO2MC2GCbXK3BI2OK5IKNb3GO5K2I3K2O3KO2HPZ2.13/.14VI3K2I2O4FMbCGbNMKI4BI8KO3KO3MCbGC2XB2O4K5A2LMCb2GXOBI2K3I2K2O7H2R.13/.14VI3K2I2O3ALAEbC3NXI4KI6LFKO3KO3MCbTGbMAL10A2FONb2GEXBI3BKI2K2O8FHP.12/.14HI2K3I2O2L5ECGCbMFI2KI7LK3O2KO3XCb2TbMAL10BO3Nb2TNXOFI3BKFIBO8I2H.12/.13HF2IK2BFIO2ID3IKET2b2XI2KI8K3O2K2O3b3TEMK3D2L3D2O5MCb3XBKFI3OKI2O8I3H.11/.13HIFIK2O2KO2I3K3XNGb2XI12K2O2K2O3b2CTEFKIFK2D3LO6MbGb2MOK3I2OK2IO7FI3H.11/.13HI3FIO2KO2I3K3XNb3XI12K3OK2O2Xb2GbMKI3K4I2O6MbGb2NXK5OK3O6FI5HP.9/.12VFI5O2KO2I3K3XNTb2XI9FI2K3O2KO2NbGCNXI4K4I2O6Mb2Gb2MXO2K2O9FI6HP.9/.12HKI4FKO3BI3K3MC2b2XI3a3I3KIFK3O3XNbTCbMKI2AIK4I2O6XNb3TbEXOXO7KI8OVP.9/.12HFI4K2O3KI3K3NTb2EXI3aWQaI3K5O3Mb4MXBI4K4I3O6MNbCG2bGb2M4XMAI4L3KO2VP.9/.10VHKI4K3O2BFI3K2XSGbGMXI3aWQ2aI2K4O3KNbGb2MXBI4K4I3O5BMXE2NCG2Tb2C3EMKL5FKBO2VP.9/.9VIAKI4K2BO2KI4K2XGTbTXKI3aWQWUaIK2OKO2FAMb4NXBKI3K4I3O4KIA3FM3ET2G2CG3ML4FK2O3VP.9/.8VA2LKFI3K2O2K2I4K2XGb2NXI4aW2QUaIKBOBO2I3Mb4EOKI3K5I2O3FAL8IM3CTG4MO2K4O4V.9/.8VDL4FI2K2O2K2I4K2XTb2EXI4aU2WUa3WBO2KI3OMb2GbNXI3K4BF3KAL14EG2b2TXO2K4O4H.9/.8VD2L4FO5K4I2KBXbTCEXI5aUQU2aW2UO2K2I2O2MbCTCEXI3K3IL7DL10BONTb3XO2K4O4H.9/.8HA2DL5IO4K6X2bTbEXI2a4U2QUaQ2UaOK3O4EbGCbMBFI5K2D3L3D3LD3LIO3EbTb2XO3K3O4V.9/.7VFI3DL9K4BX2NbGbMXIKaW2UBUQUaQ2aO2K2FO5NbGTbMX2I4K2AD6LBO4K2O3Mb2TbXO3K4O2HV2.8/.7VI5D2L8AX3NbC2bCMXB3Q4aU2aU2BK3B2F2O4N2Jb2NMBI3K2I6LO6K2O3Mb4XO3K4O2VOHV.7/.7VI4K2BLDLD2L3M2ENGCG2bNXF3IBQ2U3aU2aBKF2AL5KHMEC2b3EMFIK2I6LO4KOK2O3Mb4XO3K4BOVOHV.7/.7VI4K2BOFID3AZCbTbGTCNEMAL2I2FaBUaBUaB2AL10AX3NT3CbEMZKI6BO4KOK2O3Mb4XO4K4HVO2V2P.5/.5H3I4K2O2K4BNG4TbEMAL7F3B2FK2AL6D2L3IF2A3ZMNTGCbMBI6O5KOK2O3MGbGbXO4K4HO4VR.5/.5HIK2I2K3O2K3O2NTG3NM2AL9F5AL6D2I2DF5A5MECTGCMXI5O5KO6MGbGbXO4K3O2K2O3HP.4/.4HAL2BI2K2O2BK3O2NGCTbXAD3L9FIA5D3FI5LD4FA4L2MbGTNMI5O4K2O6MGbGCNO4K2BO2K2O3HP.4/.3VIL4K3O3BFK2BONGb3XK3LD6L8A3K2FI9DLKIAL3BMCGNMI4O5K3O6T2CbCXO4K2O2K3O3V.4/.3HIDL4KBO2BFIK2O2NTb2TXK3I2D2B2FAD4KBLA2KBKFI4FI5OBKL3AKXNTNXBF3O6K3OKO3ECb2GMO4K2O3K3O2V.4/.3VI2D3K2O2BI3K3ONTb2GXK3I3B2FI4DO4B3IB2I4KI5OB6KXNC2MOK3O6K3OKI2OXCb2TNO4K3O3K3O2V.3/.2VFI2F2IK2O2KI3K3ONb2TGXK3I3B2I5LO5I3AFKI2KI5KBKFIB4HNTCMO2K3O5K4OK3OXTbTNXO3K3O3K3O2HV.2/.2VI4K4O2FI3K3XNb3GXK2I4B2I5LO4FI2LA2FKB2OKI3KI3AB4HbTCMO2K4O4K4OK3OXTbGCMO4K2O4K3O2VP./.2HI3K3O4FI2FK3XGb2CEXK2I4BI6FO4I2AL2AFBHV3BK3I3AB2FIOSGCMO2K5O4K3O2K3XTbCTEO4K3O3BK2O2HR./.VI4K3O3FLA2K3BMJbGbMBK2I4BI7O3FI3L2FKHV8OI2K2I4XGCMO2K5O4K3O3K2XNC2TNO5K2O4K2O3VP/HI4K3O4IALFK3XNGbGbMK2FLI2KBI5KIOD2KI4KBOV10HK2I5BNTEXO2K5O3K4O2K2XNGbTNO5K2O5B2O2VP/VI4FK2O3KI3K4XbGb2TMK2FLI2B2I5BOD3K3IKBV14FI5ONTbEO2K5O4K3O2K2XNCbGNO6KO9VP/FI4K2O4FI2FK3FZb5MK2ILI2BI6BODA3BFB2HV14HI3K3OXC2XO2K4O5K2O4XNb4O2SO13P./I4K3O4I3K5Xb2TbGMKI5BLI4B3LA3KBMHV16HI3K2O2MTEO3K3O5K2O3KXNTbCGO11R.6/I2B4O4FI2FK2SB2Xb2TbGXKI5KLI3B4A3FKBMV18FI2K2B2XTNMO2K4O5K2O3XNGb2GMSO5H3P.7/.6R2O2I3K4GBXbGCbGXKI5FI4B2FBI2KFB2MV6H6V6HI3BIABXCEO3K3O2KO3KO3MbGb2GME9M2.6/.8ROFIK3FBOXET2b2TXKI4BI5BIL2B3FKZXV4H11V4I4A2FBM2O4K3OKO4ZO2XTGbTCTGb7E2MP.5/.10H3X2MNX2T2C2TCXSI3KOI4B2A2LABO2MEV3H4X6H5V2BIKA3FBHVHO3K3O8XG2CTG3b3Tb5NM2R.4/.9ME4N2TNCG2CTG2TZI3FOI3KOA5BO3MV2H2X14V3KBA2F2BHJHO3H2KOHVO4MSTG3CGb3TCb2Tb2NMZ.5/.8M2N2b4GTb2G6ZI3FOI3KOA4KBFIKV2H2X4MEM6X3HV2IB2F3OJRVO3HYHOHJH3Mb4C2b3Tb4Tb2EMZ.6/.7M2N3bGbTCG2b3GTGbC2MK2BKO4A3FKI3KOVX3ME11M2XHBI2OF2KJYXVO2HJ2HYJ2YJ2Xb3TG2Cb3TC3bNEZP.7/.7RMENCbCGCb10Tb2NM2BL4BIFK2I3K2VXME3S9E3XVFI2B2FHY2JYHVJYZJ2YJZPYJMb12NEMR.9/.8RMENb4T2b2T4bTGb2N2XL6B2K2I3K2HME2S12NEMVI3BOHJ8RHYZXZYPXYJM2E4b4E3Z.11/.11EM2Nb13EMXFD2L5OB2FI2K2HMES3.9S2N2HI2KBHY2J2YJY3XY2XZXYJRXYXM.3M2E2ME.14/.11RZ2MENb9E3ZOI3D3B2OHB2IK2OZ2RS.14SMBK2OVXYJRH2JYMRX2JXRPJX2YX.24/.15ZE10Z.3BI4BO4VH2OK2R2.19RHOHYJ2YHVHJY2XRORJXOJXRP2.24/.30OFI2KO5R.27YXJ6YJY3XR2XJXOYXP.26/.32FIKO4P.28PJ2X2J3Y2S2XR3XYX3R.27/.68XJ2ZYJY3ZO2R2.RXR2.30/.68XJ3YXJXHOR3.36/.68PXHXJX2R4.38/.70R2ZRP.42/.70R2PR.43",
      lava: [[34, 35], [35, 35], [34, 36], [35, 36], [36, 36], [37, 36], [77, 36], [78, 36], [35, 37], [36, 37], [55, 37], [59, 37], [60, 37], [78, 37], [79, 37], [33, 38], [36, 38], [57, 38], [59, 38], [79, 38], [33, 39], [56, 39], [57, 39], [58, 39], [59, 39], [56, 40], [57, 40], [58, 40], [59, 40], [56, 41], [58, 41], [81, 41], [34, 42], [56, 42], [82, 42], [59, 43], [79, 43], [82, 43], [34, 44], [59, 44], [79, 44], [82, 44], [32, 45], [33, 45], [59, 45], [79, 45], [82, 45], [32, 46], [59, 46], [81, 46], [30, 47], [31, 47], [32, 47], [81, 47], [30, 48], [81, 48], [29, 49], [31, 49], [56, 49], [81, 49], [29, 50], [57, 50], [59, 50], [29, 51], [59, 51], [30, 52], [59, 52], [79, 52], [30, 53], [59, 53], [78, 53], [31, 54], [59, 54], [31, 55], [56, 55], [57, 55], [77, 55], [31, 56], [56, 56], [57, 56], [77, 56], [56, 57], [57, 57], [78, 57], [28, 58], [30, 58], [28, 59], [30, 59], [58, 59], [79, 59], [29, 60], [59, 60], [81, 60], [30, 61], [59, 61], [81, 61], [60, 62], [81, 62], [31, 63], [81, 63], [32, 64], [32, 65], [80, 65], [59, 66], [80, 66], [32, 67], [58, 67], [81, 67], [31, 69], [83, 69], [84, 69], [86, 69], [31, 70], [33, 70], [56, 70], [85, 70], [86, 70], [30, 71], [33, 71], [89, 71], [90, 71], [92, 71], [93, 71], [94, 71], [30, 72], [91, 72], [92, 72], [93, 72], [94, 72], [95, 72], [59, 73], [91, 73], [92, 73], [95, 73], [92, 74], [31, 75], [60, 75], [31, 76], [61, 76], [27, 78], [29, 78], [30, 78], [25, 79], [27, 79], [28, 79], [22, 80], [23, 80], [24, 80], [25, 80], [68, 80], [92, 80], [94, 80], [23, 81], [24, 81], [25, 81], [70, 81], [92, 81], [94, 81], [22, 82], [70, 82], [71, 82], [92, 82], [94, 82], [22, 83], [71, 83], [25, 84], [96, 84], [25, 85], [25, 86], [25, 87], [94, 87], [96, 87], [21, 88], [71, 88], [94, 88], [97, 88], [23, 89], [71, 89], [21, 90], [23, 90], [72, 90], [95, 90], [21, 91], [72, 91], [97, 91], [24, 93], [74, 93], [98, 93], [24, 94], [95, 94], [98, 94], [17, 95], [21, 95], [24, 95], [95, 95], [98, 95], [20, 96], [21, 96], [24, 96], [94, 96], [95, 96], [97, 96], [100, 96], [19, 97], [20, 97], [23, 97], [93, 97], [94, 97], [97, 97], [98, 97], [99, 97], [16, 98], [19, 98], [20, 98], [22, 98], [23, 98], [24, 98], [94, 98], [95, 98], [96, 98], [98, 98], [102, 98], [16, 99], [17, 99], [20, 99], [21, 99], [22, 99], [23, 99], [24, 99], [25, 99], [100, 99], [13, 100], [15, 100], [17, 100], [18, 100], [22, 100], [24, 100], [95, 100], [96, 100], [101, 100], [14, 101], [17, 102], [20, 102], [21, 102], [22, 102], [23, 102], [26, 102]] },
  };

  function decodeArt(pal, rle, w, h) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    rle.split('/').forEach((row, y) => {
      let x = 0;
      const re = /(.)(\d*)/g;
      let mt;
      while ((mt = re.exec(row))) {
        const n = mt[2] ? parseInt(mt[2], 10) : 1;
        if (mt[1] !== '.') {
          c.fillStyle = pal[mt[1].charCodeAt(0) - (mt[1] <= 'Z' ? 65 : 71)];
          c.fillRect(x, y, n, 1);
        }
        x += n;
      }
    });
    return cv;
  }

  // Дракон сидит на вершине. Кадр 0 — рот закрыт, 3 (рычит) — рот открыт. Поза крыльев одна.
  function drawPerched(lvl, wingPose = 0, jaw = 1) {
    const cv = decodeArt(ART.dragonPal, ART.frames[jaw >= 3 ? 'p1' : 'p0'], ART.pw, ART.ph);
    cv.mouth = ART.mouthP;
    cv.feet = ART.feet;
    return cv;
  }

  // Дракон летит (смотрит вправо). phase 0 крылья вверх, 1 середина, 2 вниз. jaw: 1 рот закрыт, 2 пойман (довольный), 3 дышит огнём.
  function drawFlying(lvl, phase = 0, jaw = 1) {
    const key = jaw >= 3 ? 'fire' : jaw === 2 ? 'caught' : 'f' + Math.max(0, Math.min(2, phase));
    const cv = decodeArt(ART.dragonPal, ART.frames[key], ART.fw, ART.fh);
    cv.mouth = ART.mouthFire;
    return cv;
  }

  // Гора: рисунок вписывается в холст cw x ch (без искажений, по центру, стоит на земле).
  // Возвращает холст, точку площадки perch (где сидит дракон) и пиксели лавы (для мерцания).
  let _mtnArt = null;
  function drawMountain(cw, ch) {
    const A = ART.mountain;
    if (!_mtnArt) _mtnArt = decodeArt(A.pal, A.data, A.w, A.h);
    const s = Math.min(cw / A.w, ch / A.h);
    const dw = Math.max(1, Math.round(A.w * s));
    const dh = Math.max(1, Math.round(A.h * s));
    const ox = Math.round((cw - dw) / 2);
    const oy = ch - dh;
    const cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = s < 0.6; // почти всегда чётко по пикселям; мягко только при сильном уменьшении
    c.imageSmoothingQuality = 'high';
    c.drawImage(_mtnArt, ox, oy, dw, dh);
    const seen = new Set();
    const cracks = [];
    A.lava.forEach(([x, y]) => {
      const cx = ox + Math.round(x * s);
      const cy = oy + Math.round(y * s);
      const k = cx + ',' + cy;
      if (!seen.has(k)) { seen.add(k); cracks.push([cx, cy]); }
    });
    return { canvas: cv, perch: { x: ox + Math.round(A.perch[0] * s), y: oy + Math.round(A.perch[1] * s) }, cracks };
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
  function iconMysteryMountain() {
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
  function iconRevealed(lvl) {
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
    const MH = 36;
    const m = drawMountain(64, MH, 7);
    const my = S - MH;
    c.drawImage(m.canvas, 0, my);
    const p = drawPerched(lvl, 0, 1);
    const dk = 0.8;
    const w = Math.round(p.width * dk);
    const h = Math.round(p.height * dk);
    c.drawImage(p, Math.round(m.perch.x - w * 0.5), my + m.perch.y - Math.round(h * 0.93), w, h);
    return cv;
}
  // ======================= БАШНЯ ВРЕМЕНИ =======================
  // Каменная часовая башня: циферблат, колокол под бирюзовой крышей. Стрелки и свечение рисует secrets.js.
  const TOWER_W = 56;
  const TOWER_H = 128;
  const STONE = { base: '#b9b2a3', hi: '#dad4c6', lo: '#8a8374', edge: '#2e2a26' };
  const STONE_D = { base: '#9a9384', hi: '#b9b2a3', lo: '#6f695c', edge: '#2e2a26' };
  const ROOF = { base: '#2f9c93', hi: '#6fe0d2', lo: '#1d6b66', edge: '#0e2f33' };
  const GOLD = { base: '#ffd23f', hi: '#fff3a0', lo: '#d9a21f', edge: '#5a3a00' };

  function drawTower() {
    const g = makeGrid(TOWER_W, TOWER_H);
    // основание и ступени
    part(g, [[2, 127], [54, 127], [52, 112], [4, 112]], STONE_D);
    part(g, [[8, 113], [48, 113], [46, 100], [10, 100]], STONE);
    // ствол
    part(g, [[12, 101], [44, 101], [42, 66], [14, 66]], STONE);
    // кирпичная кладка
    for (let y = 70; y < 112; y += 5) {
      for (let x = 0; x < TOWER_W; x++) {
        const c = g.get(x, y);
        if (c === STONE.base || c === STONE.hi || c === STONE_D.base) g.set(x, y, STONE.lo);
      }
      for (let x = (y / 5) % 2 ? 18 : 24; x < 44; x += 12) {
        const c = g.get(x, y + 2);
        if (c === STONE.base || c === STONE.hi) g.rect(x, y + 1, 1, 4, STONE.lo);
      }
    }
    // дверь-арка с золотым светом
    part(g, [[22, 127], [34, 127], [34, 116], [31, 112], [25, 112], [22, 116]], { base: '#3a2414', hi: '#5a3a22', lo: '#24150a', edge: '#150b04' });
    g.rect(27, 118, 2, 9, '#ffd23f');
    // окна-бойницы
    [[26, 78], [26, 92]].forEach(([x, y]) => {
      part(g, [[x, y + 8], [x + 4, y + 8], [x + 4, y + 2], [x + 2, y], [x, y + 2]], { base: '#1b2a4a', edge: '#2e2a26' });
      g.rect(x + 1, y + 3, 2, 4, '#7ffcff');
    });
    // карниз под часами
    part(g, [[6, 68], [50, 68], [50, 62], [6, 62]], STONE_D);
    g.rect(8, 63, 40, 1, STONE.hi);
    // часовой ярус
    part(g, [[8, 63], [48, 63], [48, 24], [8, 24]], STONE);
    for (let y = 28; y < 62; y += 6) {
      for (let x = 9; x < 47; x++) {
        const c = g.get(x, y);
        if (c === STONE.base || c === STONE.hi) g.set(x, y, STONE.lo);
      }
    }
    // золотая рамка и циферблат
    const cx = 28, cy = 44;
    for (let y = 0; y < TOWER_H; y++) for (let x = 0; x < TOWER_W; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d < 17) g.set(x, y, d > 15.4 ? '#5a3a00' : d > 13 ? (x + y) % 5 ? GOLD.base : GOLD.hi : d > 12 ? '#5a3a00' : '#fff6dc');
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const big = i % 3 === 0;
      for (let k = big ? 8.5 : 9.7; k <= 11.2; k += 0.5) g.set(cx + Math.cos(a) * k, cy + Math.sin(a) * k, '#3a2414');
      if (big) g.set(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, '#3a2414');
    }
    // звёзды на углах часового яруса
    [[11, 27], [45, 27], [11, 60], [45, 60]].forEach(([x, y]) => { g.rect(x - 1, y, 3, 1, GOLD.base); g.rect(x, y - 1, 1, 3, GOLD.base); });
    // колокольня: столбы, арки, колокол
    part(g, [[10, 25], [46, 25], [46, 16], [10, 16]], STONE_D);
    g.rect(14, 17, 28, 8, '#1b2a4a');
    [18, 27, 36].forEach((x) => g.rect(x, 17, 2, 8, STONE.base));
    part(g, [[23, 18], [33, 18], [34, 25], [22, 25]], GOLD);
    g.rect(27, 25, 2, 2, '#5a3a00');
    // крыша-шпиль
    part(g, [[6, 17], [50, 17], [40, 11], [31, 3], [25, 3], [16, 11]], ROOF);
    part(g, [[16, 12], [40, 12], [32, 4], [24, 4]], { base: ROOF.hi, hi: '#c9fff4', lo: ROOF.base, edge: ROOF.lo });
    // шпиль с золотым навершием
    g.rect(27, 0, 2, 6, GOLD.base);
    g.rect(26, 1, 4, 2, GOLD.hi);
    g.set(27, 0, '#fff3a0');
    // шестерёнки по бокам
    const gear = (x, y, r) => {
      for (let a = 0; a < 8; a++) g.rect(x + Math.round(Math.cos(a * 0.785) * (r + 1)) - 1, y + Math.round(Math.sin(a * 0.785) * (r + 1)) - 1, 2, 2, GOLD.lo);
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && i * i + j * j > 1) g.set(x + i, y + j, GOLD.base);
    };
    gear(4, 90, 3);
    gear(51, 80, 4);
    gear(52, 104, 2);
    return { canvas: g.toCanvas(), clock: { x: cx, y: cy, r: 12 }, w: TOWER_W, h: TOWER_H };
}

  // ======================= ЗВЁЗДНЫЕ ВРАТА =======================
  const GATE_W = 80;
  const GATE_H = 88;
  function drawGate() {
    const g = makeGrid(GATE_W, GATE_H);
    const cx = 40, cy = 40;
    const col = ['#2a2f52', '#3d4472', '#58629a', '#7f8cc4', '#a9b6e8'];
    // каменное кольцо: свет сверху слева, швы между блоками
    for (let y = 0; y < GATE_H; y++) for (let x = 0; x < GATE_W; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > 37 || d < 24) continue;
      const a = Math.atan2(dy, dx);
      let ti = 2 + Math.round(-(Math.cos(a) + Math.sin(a)) * 1.3);
      if (d > 35.4 || d < 25.4) ti -= 1;
      const seg = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16);
      const segEdge = Math.abs((((a + Math.PI) / (Math.PI * 2)) * 16) % 1 - 0.5) > 0.46;
      if (segEdge) ti = 0;
      if ((seg % 2) === 0 && !segEdge) ti += 0;
      ti += (seg % 3 === 0 ? 1 : 0);
      g.set(x, y, col[Math.max(0, Math.min(4, ti))]);
    }
    // контур
    for (let y = 0; y < GATE_H; y++) for (let x = 0; x < GATE_W; x++) {
      const c = g.get(x, y);
      if (c && (!g.get(x - 1, y) || !g.get(x + 1, y) || !g.get(x, y - 1) || !g.get(x, y + 1))) g.set(x, y, '#12142b');
    }
    // пьедестал
    part(g, [[10, 87], [70, 87], [66, 76], [14, 76]], { base: '#4a5080', hi: '#7f8cc4', lo: '#2f3560', edge: '#12142b' });
    part(g, [[22, 78], [58, 78], [56, 70], [24, 70]], { base: '#58629a', hi: '#a9b6e8', lo: '#3d4472', edge: '#12142b' });
    // боковые кристаллы
    const crystal = (x, y, h) => {
      part(g, [[x, y], [x + 3, y - h], [x + 6, y]], { base: '#4fd0ff', hi: '#d6fbff', lo: '#1a7fc0', edge: '#0b2f5a' });
    };
    crystal(8, 78, 10); crystal(66, 78, 12); crystal(1, 82, 6); crystal(73, 83, 7);
    // навершие: большой кристалл сверху
    part(g, [[36, 6], [40, -1 + 1], [44, 6], [40, 12]], { base: '#7ffcff', hi: '#ffffff', lo: '#2aa6d8', edge: '#0b2f5a' });
    // руны (позиции для свечения)
    const runes = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2 + Math.PI / 12;
      const rx = Math.round(cx + Math.cos(a) * 30.5), ry = Math.round(cy + Math.sin(a) * 30.5);
      g.rect(rx - 1, ry - 1, 3, 3, '#12142b');
      g.set(rx, ry, '#7ffcff');
      runes.push([rx, ry]);
    }
    return { canvas: g.toCanvas(), vortex: { x: cx, y: cy, r: 23 }, runes, w: GATE_W, h: GATE_H, base: { x: 40, y: 87 } };
}

  // ======================= КОСМИЧЕСКИЙ КИТ =======================
  const WHALE_W = 124;
  const WHALE_H = 76;
  const WB = { base: '#2f3fa8', hi: '#5b78ec', lo: '#1c2672', edge: '#0a0d3a' };
  const WBELLY = { base: '#a8dcff', hi: '#e6f6ff', lo: '#6fb4ee', edge: '#0a0d3a' };
  // phase: 0 хвост вверх, 1 прямо, 2 вниз. Кит смотрит вправо.
  function drawWhale(phase = 1, mouth = 0) {
    const g = makeGrid(WHALE_W, WHALE_H);
    const fy = [14, 34, 56][phase];
    const sy = [24, 32, 42][phase];
    // хвостовой плавник (две лопасти)
    const fl = (dy) => [[20, fy], [8, fy - 11 + dy], [0, fy - 10 + dy], [4, fy - 2], [2, fy + 8 - dy], [12, fy + 10 - dy], [22, fy + 3]];
    part(g, fl(0), { base: '#4a5fe0', hi: '#8fa8ff', lo: '#27338f', edge: WB.edge });
    // хвостовой стебель
    part(g, [[16, fy + 2], [28, sy - 4], [44, 22], [44, 46], [30, sy + 8]], WB);
    // тело
    part(g, [[112, 40], [108, 24], [96, 12], [74, 7], [50, 9], [32, 18], [26, sy - 2], [28, sy + 8], [42, 52], [66, 60], [90, 58], [106, 52]], WB);
    // брюхо с полосами
    part(g, [[48, 48], [68, 55], [90, 54], [106, 48], [111, 41], [98, 43], [74, 45], [52, 42]], WBELLY);
    for (let i = 0; i < 5; i++) g.rect(60 + i * 9, 49 + (i % 2), 6, 1, WBELLY.lo);
    // пятна-звёзды на спине
    const rnd = mulberry(11);
    for (let i = 0; i < 26; i++) {
      const x = 32 + Math.floor(rnd() * 72), y = 12 + Math.floor(rnd() * 24);
      const c = g.get(x, y);
      if (c && c !== WB.edge && c !== WBELLY.base) g.set(x, y, i % 3 ? '#fff3a0' : '#ffffff');
    }
    [[60, 20], [84, 18], [46, 30]].forEach(([x, y]) => { g.rect(x - 1, y, 3, 1, '#ffffff'); g.rect(x, y - 1, 1, 3, '#ffffff'); });
    // плавник
    part(g, [[70, 50], [82, 52], [78, 66], [68, 70], [66, 60]], { base: '#4a5fe0', hi: '#8fa8ff', lo: '#27338f', edge: WB.edge });
    // глаз и улыбка
    g.rect(94, 30, 5, 5, '#ffffff');
    g.rect(96, 31, 3, 4, '#0a0d3a');
    g.set(96, 31, '#ffffff');
    const my = 42 + mouth;
    for (let x = 84; x <= 108; x++) g.set(x, my + (x > 100 ? -Math.floor((x - 100) / 3) : 0), '#0a0d3a');
    g.rect(86, my - 2, 2, 2, '#ff9bb0');
    return g.toCanvas();
}

  // Пиксельная звезда 13x13 (двухцветная, золотая с белой серединой)
  function drawStarSprite(big = false) {
    const g = makeGrid(13, 13);
    const pts = [[6, 0], [7, 4], [12, 5], [8, 8], [10, 12], [6, 9], [2, 12], [4, 8], [0, 5], [5, 4]];
    part(g, pts, { base: '#ffd23f', hi: '#fff3a0', lo: '#e0a41c', edge: '#7a4a00' });
    g.rect(5, 5, 3, 3, '#ffffff');
    return g.toCanvas();
}

  // ======================= ЗНАЧКИ МАГАЗИНА =======================
  // Значок «тайна»: kind 'mountain' (дракон), 'tower' (башня) или 'ring' (врата)
  function iconMystery(kind = 'mountain') {
    if (kind === 'mountain') return iconMysteryMountain();
    const g = makeGrid(48, 48);
    const top = kind === 'tower' ? ['#1d2b3a', '#223648', '#2a4258'] : ['#0b1038', '#141a54', '#1d2470'];
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) g.set(x, y, y < 16 ? top[0] : y < 32 ? top[1] : top[2]);
    const rnd = mulberry(kind === 'tower' ? 8 : 13);
    for (let i = 0; i < 16; i++) g.set(Math.floor(rnd() * 48), Math.floor(rnd() * 30), '#c9e8ff');
    const sil = '#0a0f1c';
    if (kind === 'tower') {
      g.rect(18, 22, 12, 26, sil); g.rect(16, 18, 16, 6, sil);
      for (let i = 0; i < 8; i++) g.rect(24 - i, 10 + i, 1 + i * 2, 1, sil);
      g.rect(23, 4, 2, 8, sil);
    } else {
      for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 24, y - 26); if (d < 19 && d > 12) g.set(x, y, sil); }
      g.rect(8, 44, 32, 4, sil);
    }
    GLYPH_Q.forEach((row, j) => {
      for (let i = 0; i < 7; i++) if (row[i] === '#') {
        g.rect(14 + i * 3 + 2, 8 + j * 3 + 2, 3, 3, '#3a2a00');
        g.rect(14 + i * 3, 8 + j * 3, 3, 3, j < 3 ? '#fff3a0' : '#ffd23f');
      }
    });
    return g.toCanvas();
}

  function iconTower() {
    const S = 64;
    const cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#7fd6e8'; c.fillRect(0, 0, S, S);
    c.fillStyle = '#6eb767'; c.fillRect(0, 54, S, 10);
    const t = drawTower();
    const k = 0.5;
    c.drawImage(t.canvas, Math.round(S / 2 - TOWER_W * k / 2), S - Math.round(TOWER_H * k) - 2, Math.round(TOWER_W * k), Math.round(TOWER_H * k));
    return cv;
}

  function iconGate() {
    const S = 64;
    const cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#141a54'; c.fillRect(0, 0, S, S);
    const rnd = mulberry(3);
    for (let i = 0; i < 18; i++) { c.fillStyle = '#c9e8ff'; c.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * 40), 1, 1); }
    const gt = drawGate();
    const k = 0.7;
    c.drawImage(gt.canvas, Math.round(S / 2 - GATE_W * k / 2), S - Math.round(GATE_H * k), Math.round(GATE_W * k), Math.round(GATE_H * k));
    // вихрь внутри
    const vx = S / 2, vy = S - Math.round(GATE_H * k) + 40 * k;
    const gr = c.createRadialGradient(vx, vy, 1, vx, vy, 23 * k);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, '#7ffcff'); gr.addColorStop(1, '#5a2bd0');
    c.fillStyle = gr; c.beginPath(); c.arc(vx, vy, 23 * k, 0, Math.PI * 2); c.fill();
    const w = drawWhale(1, 0);
    c.drawImage(w, 20, 4, 40, 24);
    return cv;
}

    // ---------- Логика ----------
  const FLY_SECONDS = 12;     // сколько дракон летает над полем (всё это время его можно поймать)
  const HOME_SECONDS = 2.2;   // после поимки улетает обратно на гору
  const SHOW = { rumble: 0, riseFrom: 0.5, riseTo: 3.7, swoop: 4.2, land: 6.0, end: 10.8 };        // раскрытие дракона, секунды
  const TSHOW = { riseFrom: 0.5, riseTo: 3.4, strike: 3.9, strikeGap: 0.3, warp: 8.0, banner: 7.7, end: 12.6 }; // башни
  const GSHOW = { riseFrom: 0.6, riseTo: 3.6, open: 3.9, whale: 4.8, dive: 10.2, banner: 9.6, end: 14.6 };      // врат

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

  // ---------- Звуки новых зданий (из кирпичиков audio.js) ----------
  const sfxOk = () => {
    if (sound.muted || sound.paused) return false;
    sound.ensureContext();
    return !!sound.ctx;
  };
  const sfx = {
    strike(i = 0) { sound.playBell(i); },   // удар колокола башни
    warp() { sound.playWarp(); },           // перемотка времени
    whale() { sound.playWhale(); },         // песня кита
    star(k = 0) { sound.playStar(k); },     // поймана звезда
    open() { sound.playPortal(); },         // открытие звёздных врат
  };

  // ---------- Размеры и место горы на экране ----------
  // pd — размер «пикселя» рисунка в экранных пикселях (на телефоне 1, на большом экране 2-3)
  const mountainStrip = (w, h) => Math.min(clamp(w * 0.16, 110, 340), h && h < 500 ? Math.round(h * 0.27) : 340); // ширина горы лёжа (на низком экране телефона меньше)
  const mountainLeft = (w) => Math.round(w * 0.06);       // отступ горы от левого края лёжа
  function geom(w, h, horizon, top, gy, tile) {
    const pd = tile >= 130 ? 3 : tile >= 70 ? 2 : 1;
    const land = w >= h;
    const mwPx = land ? mountainStrip(w, h) : clamp(w * 0.24, 90, 130);
    const cw = Math.round(mwPx / pd);
    const drop = land ? Math.round(clamp(h * 0.06, 16, 44)) : 0; // на сколько гора опущена (пруд при этом остаётся на месте)
    const baseY = land ? Math.round(horizon + (h - horizon) * 0.75) + drop : Math.round(Math.min(horizon + (h - horizon) * 0.25, gy + 8));
    let ch = Math.round(cw * 0.97);
    ch = Math.max(30, Math.min(ch, Math.floor((baseY - top - 66 * pd) / pd)));
    const dcell = mwPx >= 150 ? (pd >= 3 ? 5 : 4) : Math.max(1.5, Math.round(mwPx * 0.0145 * 4) / 4); // клетка рисунка дракона: на телефоне мельче, по размеру горы
    return { pd, land, cw, ch, dcell, x: land ? mountainLeft(w) - Math.round(0.158 * cw * pd) : -Math.round(0.08 * cw * pd), baseY, drop, top, mw: cw * pd, mh: ch * pd };
}

  // Башня и врата стоят справа одной колонкой: башня сверху, врата под ней (на траве).
  // ax1 — правая граница поля (до панели семян). Телефон стоя: все три здания в ряд над фермой (гора, башня, врата).
  // Возвращает { tower, gate }: x, y — левый верхний угол, s — масштаб, w, h — размер на экране, baseY — земля.
  function geomRight(game, w, h, horizon, top, gy, tile, ax1) {
    const land = w >= h;
    const mk = (cx, baseY, s, W, H) => ({ x: Math.round(cx - (W * s) / 2), y: Math.round(baseY - H * s), s, w: Math.round(W * s), h: Math.round(H * s), baseY: Math.round(baseY), cx: Math.round(cx) });
    if (land) {
      const big = w >= 1000 && h >= 680; // на большом экране врата и кит крупнее
      const S = game.sceneS || 1;
      const prx = clamp(Math.ceil(w / S) * 0.07, 48, 120) * S;
      const pry = Math.round(prx * 0.55);
      const gs = big ? 2 : 0.85;
      const ts0 = big ? null : 1;
      const gBase0 = horizon + (h - horizon) * 0.5 + pry * 0.35;
      const gY0 = gBase0 - GATE_H * gs;
      const ts = ts0 || clamp(Math.floor(((gY0 - 8 - top) / TOWER_H) * 2) / 2, 1, 2);
      const colX = Math.min(w * 0.895, ax1 - Math.max(TOWER_W * ts, GATE_W * gs) / 2 + 2); // колонка башни: у края, но не под карточками семян
      const lower = big ? 2 : 35; // насколько башня опущена (меньше = выше)
      const tBase = Math.max(top + TOWER_H * ts * 0.82, gY0 - 8) + lower;
      const gBase = Math.max(gY0, tBase + 6) + GATE_H * gs;
      return { tower: mk(colX, tBase, ts, TOWER_W, TOWER_H), gate: mk(colX, gBase, gs, GATE_W, GATE_H) };
    }
    // телефон стоя: в ряд над фермой
    const baseY = Math.round(Math.min(horizon + (h - horizon) * 0.25, gy + 8));
    const band = baseY - top - 4;
    const s = clamp(band / TOWER_H, 0.55, 1);
    return { tower: mk(w * 0.5, baseY, s, TOWER_W, TOWER_H), gate: mk(w * 0.83, baseY, Math.min(s * 1.05, 1), GATE_W, GATE_H) };
}

  const frameCache = {};
  function frame(kind, lvl, a, b) {
    const key = `${kind}${lvl}:${a}:${b}`;
    if (!frameCache[key]) frameCache[key] = kind === 'p' ? drawPerched(lvl, a, b) : drawFlying(lvl, a, b);
    return frameCache[key];
}
  const art = {};
  const towerArt = () => art.tower || (art.tower = drawTower());
  const gateArt = () => art.gate || (art.gate = drawGate());
  const whaleFrame = (ph, m) => art[`w${ph}${m}`] || (art[`w${ph}${m}`] = drawWhale(ph, m));
  const starSprite = () => art.star || (art.star = drawStarSprite());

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

  // Квадратик «пиксель-арт» (центр x, y, размер s)
  const dot = (ctx, x, y, s) => ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.max(1, Math.round(s)), Math.max(1, Math.round(s)));

    const P = PF.prototype;
    const ST = SECRET_TOWER;
    const SG = SECRET_GATE;

    const anyShow = (g) => !!((g.dragon && g.dragon.show) || (g.sTower && g.sTower.show) || (g.sGate && g.sGate.show));

    // ---------- Сила дракона по уровню ----------
    const baseBpow = P.bpow;
    P.bpow = function (id) {
      if (id === 'dragon') return 1 + BUILDING_SETTINGS.levelPower * ((this.dragon ? this.dragon.lvl : 1) - 1);
      return baseBpow.call(this, id);
    };

    // ---------- Сохранение: всё в одном поле dragon: { lvl, tower: 1, gate: 1 } ----------
    P.dragonSave = function () {
      if (!this.dragon) return null;
      const s = { lvl: this.dragon.lvl };
      if (this.sTower) s.tower = 1;
      if (this.sGate) s.gate = 1;
      return s;
    };
    P.restoreDragon = function (saved) {
      if (saved && saved.dragon && Number.isInteger(saved.dragon.lvl)) {
        this.dragon = { lvl: BUILDING_LEVEL_MAX, t: BUILDING_SETTINGS.dragonInterval - 12, fly: null, show: null };
        if (saved.dragon.tower) this.sTower = { t: ST.interval - 12, ready: false, show: null, wave: null, flash: 0 };
        if (saved.dragon.gate) this.sGate = { t: SG.interval - 12, ready: false, show: null, fly: null, stars: [], got: 0 };
      }
    };

    // ---------- Место на экране: слева резервируем полосу под гору ----------
    const baseResize = P.resize;
    P.resize = function (snap) {
      const wrap = this.canvas.parentElement;
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      this._dragonLeft = this.dragon && w >= h ? Math.round(mountainLeft(w) + mountainStrip(w, h) * 0.7) : 0;
      if (this.sideLayout()) {
        // Оставляем место под берег и врата даже до покупки горы дракона.
        const pondCenter = mountainLeft(w) + mountainStrip(w, h) * (0.5 - 0.158);
        const pondRadius = clamp(Math.ceil(w) * 0.07, 48, 120);
        this._dragonLeft = Math.max(this._dragonLeft, Math.ceil(pondCenter + pondRadius + 18));
      }
      return baseResize.call(this, snap);
    };

    // Ширина полосы справа под башню (только лёжа и только если башня куплена)
    P.secretRight = function (w, h, edge) {
      if (!this.sTower || w < h) return 0;
      const big = w >= 1000 && h >= 680;
      const tw = TOWER_W * (big ? 2 : 1);
      const cx = Math.min(w * 0.895, edge - tw / 2 + 2);
      return Math.max(0, Math.round(edge - (cx - tw / 2) + 8));
    };

    // Вызывается из resize(): запоминает место зданий и сообщает фону, где деревья рисовать нельзя
    P.dragonBlock = function (w, h, horizon, top, gy, tile, ax1) {
      const out = [];
      if (this.dragon) {
        const g = geom(w, h, horizon, top, gy, tile);
        this._dg = g;
        out.push({ x: g.x, y: g.baseY - g.mh - 70 * g.pd, w: g.mw, h: g.mh + 70 * g.pd });
        // пруд лёжа: прямо над драконом
        const pp = perchPoint(g, 1);
        const S = this.sceneS || 1;
        const pry = Math.round(clamp(Math.ceil(w / S) * 0.07, 48, 120) * S * 0.55);
        this._pond = g.land ? { x: g.x + g.mw / 2, y: Math.max(pp.y - g.drop - 71 * g.pd - 6 - (pry + 8), horizon + pry + 14) } : null; // пруд над серединой горы
      } else {
        this._dg = null;
        this._pond = null;
        // пруд с самого начала стоит слева, где потом появятся Звёздные врата (гора дракона его не двигает)
        if (w >= h) {
          const g0 = geom(w, h, horizon, top, gy, tile);
          const S0 = this.sceneS || 1;
          const pry0 = Math.round(clamp(Math.ceil(w / S0) * 0.07, 48, 120) * S0 * 0.55);
          const pp0 = perchPoint(g0, 1);
          this._pond = { x: g0.x + g0.mw / 2, y: Math.max(pp0.y - g0.drop - 71 * g0.pd - 6 - (pry0 + 8), horizon + pry0 + 14) };
          const prx0 = pry0 / 0.55 + 14;
          out.push({ x: this._pond.x - prx0, y: this._pond.y - pry0 - 12, w: prx0 * 2, h: pry0 * 2 + 24 });
        }
      }
      this._st = null;
      this._sgt = null;
      if (this.sTower || this.sGate) {
        const r = geomRight(this, w, h, horizon, top, gy, tile, ax1);
          // лёжа Звёздные врата стоят в пруду слева, над драконом
        if (this.sGate && this._pond && this._dg && this._dg.land) {
          const gs = r.gate.s;
          const S2 = this.sceneS || 1;
          const pry2 = Math.round(clamp(Math.ceil(w / S2) * 0.07, 48, 120) * S2 * 0.55);
          const gb = this._pond.y + pry2 * 0.35;
          r.gate = { x: Math.round(this._pond.x - (GATE_W * gs) / 2), y: Math.round(gb - GATE_H * gs), s: gs, w: Math.round(GATE_W * gs), h: Math.round(GATE_H * gs), baseY: Math.round(gb), cx: Math.round(this._pond.x) };
        }
        if (this.sTower) { this._st = r.tower; out.push({ x: r.tower.x, y: r.tower.y, w: r.tower.w, h: r.tower.h }); }
        if (this.sGate) { this._sgt = r.gate; out.push({ x: r.gate.x, y: r.gate.y, w: r.gate.w, h: r.gate.h }); }
      }
      // Резерв для декора: места всех трёх секретных зданий, даже пока они не куплены
      this._secretZones = [];
      if (w >= h) {
        const gz = geom(w, h, horizon, top, gy, tile);
        const Sz = this.sceneS || 1;
        const pryz = Math.round(clamp(Math.ceil(w / Sz) * 0.07, 48, 120) * Sz * 0.55);
        const ppz = perchPoint(gz, 1);
        const pondz = { x: gz.x + gz.mw / 2, y: Math.max(ppz.y - gz.drop - 71 * gz.pd - 6 - (pryz + 8), horizon + pryz + 14) };
        const prxz = pryz / 0.55 + 14;
        const rz = geomRight(this, w, h, horizon, top, gy, tile, ax1);
        const gbz = pondz.y + pryz * 0.35;
        this._secretZones.push(
          { x: gz.x, y: gz.baseY - gz.mh - 70 * gz.pd, w: gz.mw, h: gz.mh + 70 * gz.pd }, // гора дракона
          { x: pondz.x - prxz, y: pondz.y - pryz - 12, w: prxz * 2, h: pryz * 2 + 24 }, // пруд
          { x: Math.round(pondz.x - (GATE_W * rz.gate.s) / 2), y: Math.round(gbz - GATE_H * rz.gate.s), w: Math.round(GATE_W * rz.gate.s), h: Math.round(GATE_H * rz.gate.s) }, // Звёздные врата
          { x: rz.tower.x, y: rz.tower.y, w: rz.tower.w, h: rz.tower.h }, // часовая башня
        );
      }
      return out;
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

    // ---------- Условия открытия ----------
    P.secretUnlocked = function (n = 1) {
      if (n === 1) return this.hasBuilding(SECRET_BUILDING.requires);
      if (n === 2) return !!this.dragon;
      return !!this.sGate;
    };

    const startShow = (g) => {
      g._shopKey = '';
      g.closeShop();
      g.buzz(60);
      g.updateUI();
      g.resize(true);
      g.saveGame();
    };

    // ---------- Покупка ----------
    P.buyDragon = function () {
      if (this.dragon || anyShow(this) || !this.secretUnlocked(1) || this.coins < SECRET_BUILDING.cost) {
        sound.playClick();
        return;
      }
      this.coins -= SECRET_BUILDING.cost;
      this.dragon = { lvl: BUILDING_LEVEL_MAX, t: 0, fly: null, show: { t: 0, rumbled: false, landed: false } }; // сразу 3 уровень, улучшений нет
      startShow(this);
    };

    P.buyTower = function () {
      if (this.sTower || anyShow(this) || !this.secretUnlocked(3) || this.coins < ST.cost) {
        sound.playClick();
        return;
      }
      this.coins -= ST.cost;
      this.sTower = { t: 0, ready: false, wave: null, flash: 0, show: { t: 0, rumbled: false, struck: 0, warped: false } };
      startShow(this);
    };

    P.buyGate = function () {
      if (this.sGate || anyShow(this) || !this.secretUnlocked(2) || this.coins < SG.cost) {
        sound.playClick();
        return;
      }
      this.coins -= SG.cost;
      this.sGate = { t: 0, ready: false, fly: null, stars: [], got: 0, show: { t: 0, rumbled: false, opened: false, sang: false, dived: false } };
      startShow(this);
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
        this.addFloatingText(pp.x, pp.y - 60 * g.pd, t('ДРАКОН: УР.{0}!', d.lvl), '#ffd23f', 11);
        for (let i = 0; i < 3; i++) this.spawnHarvestParticles(pp.x + (i - 1) * 24, pp.y - 40 * g.pd);
      }
      this.updateUI();
      this.saveGame();
    };

    const baseBuy = P.buyUpgrade;
    P.buyUpgrade = function (id) {
      if (id === 'sx:buy') return this.buyDragon();
      if (id === 'sx:buy2') return this.buyTower();
      if (id === 'sx:buy3') return this.buyGate();
      if (id === 'sx:up') return this.upgradeDragon();
      return baseBuy.call(this, id);
    };

    // ---------- Магазин: карточки тайн (есть всегда, до покупки под знаком вопроса) ----------
    const baseRenderShop = P.renderShop;
    P.renderShop = function () {
      baseRenderShop.call(this);
      const modal = document.getElementById('shopModal');
      if (modal.classList.contains('hidden') || (this._shopTab || 'plots') !== 'buildings') return;
      const list = document.getElementById('upgradeList');
      if (!list || list.querySelector('.secret-card')) return;
      this.shopIcons = this.shopIcons || {};
      const icon = (k, make) => {
        if (!this.shopIcons[k]) this.shopIcons[k] = make().toDataURL();
        return this.shopIcon(k);
      };
      const S = SECRET_BUILDING;
      const mystery = (n, kind, def, id, owned) => {
        if (owned) return null;
        const open = this.secretUnlocked(n);
        const can = open && !anyShow(this) && this.coins >= def.cost;
        return this.secretCard(icon('sx:q' + n, () => iconMystery(kind)), def.hiddenName + ' ???', def.hiddenDesc,
          open ? t('Тайна ждёт тебя') : n === 1 ? t('Откроется после последнего здания') : t('Откроется после предыдущей тайны'),
          id, can, !can, '💰' + this.fmtNum(def.cost), 'secret-card' + (open ? '' : ' locked'));
      };
      const built = (key, mk, def, info) => this.secretCard(icon(key, mk), def.name, def.desc, info, 'sx:none', false, true, t('ЕСТЬ'), 'secret-card built tier3');

      const html =
        (mystery(1, 'mountain', S, 'sx:buy', !!this.dragon) ||
          built('sx:d' + this.dragon.lvl, () => iconRevealed(this.dragon.lvl), S, t('Доход фермы за {0} с', BUILDING_SETTINGS.dragonSeconds))) +
        (mystery(2, 'ring', SG, 'sx:buy3', !!this.sGate) ||
          built('sx:gate', iconGate, SG, t('{0} звёзд за выход кита', SG.stars))) +
        (mystery(3, 'tower', ST, 'sx:buy2', !!this.sTower) ||
          built('sx:tower', iconTower, ST, t('Раз в {0} с', ST.interval)));
      list.insertAdjacentHTML('beforeend', `<div class="shop-title">${t('СЕКРЕТЫ')}</div>` + html);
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

    // ---------- Тапы ----------
    const baseSetupInputs = P.setupInputs;
    P.setupInputs = function () {
      const cv = this.canvas;
      // наш обработчик первым: если попали в секрет, остальные тапы не срабатывают
      cv.addEventListener('pointerdown', (e) => {
        if (this.placing || this.upgrading || this.moving) return;
        if (!this.dragon && !this.sTower && !this.sGate) return;
        const r = cv.getBoundingClientRect();
        if (this.secretTap(e.clientX - r.left, e.clientY - r.top)) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      });
      baseSetupInputs.call(this);
    };

    // Надпись у здания у самого края экрана не обрезается
    P.secText = function (x, y, text, color, size) {
      this.addFloatingText(clamp(x, 110, this.cw - 110), y, text, color, size);
    };

    P.onFarmAt = function (mx, my) {
      return this.plots.some((p) => {
        const { px, py } = this.plotPos(p);
        return mx >= px && mx <= px + this.tile && my >= py && my <= py + this.tile;
      });
    };

    P.secretTap = function (mx, my) {
      if (this.sGate && this.gateTap(mx, my)) return true;
      if (this.sTower && this.towerTap(mx, my)) return true;
      if (this.dragon && this.dragonTap(mx, my)) return true;
      return false;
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
      const income = this.incomePerSec(S.dragonSeconds) * S.dragonSeconds;
      const coins = Math.round(Math.max(6 * this.priceOf(CROPS.wheat), income));
      this.coins += coins;
      this.stats.earned += coins;
      sound.playRoar();
      sound.playUnlock();
      this.buzz(40);
      this.addFloatingText(f.x, f.y, t('ДРАКОН! +💰{0}', this.fmtNum(coins)), '#ffd23f', 11);
      for (let i = 0; i < 3; i++) this.spawnHarvestParticles(f.x + (i - 1) * 20, f.y);
      this.flyItem(f.x, f.y, '💰', 'coinsVal', 6);
      f.caught = true;
      f.home = { t: 0, x0: f.x, y0: f.y };
      this.updateUI();
    };

    // ---------- Башня времени: тап и перемотка ----------
    P.towerTap = function (mx, my) {
      const t = this.sTower;
      const g = this._st;
      if (!t || !g || t.show) return false;
      if (mx < g.x || mx > g.x + g.w || my < g.y || my > g.y + g.h || this.onFarmAt(mx, my)) return false;
      if (!t.ready) {
        if (!t.hintAt || Date.now() - t.hintAt > 1500) {
          t.hintAt = Date.now();
          const left = Math.max(1, Math.ceil(ST.interval - t.t));
          this.secText(g.cx, g.y + 10, tr('ЕЩЁ {0} С', left), '#9fe6ff', 9);
          sound.playClick();
        }
        return true;
      }
      const n = this.towerWarp();
      if (n === 0) {
        if (!t.hintAt || Date.now() - t.hintAt > 1500) {
          t.hintAt = Date.now();
          this.secText(g.cx, g.y + 10, tr('НЕЧЕГО УСКОРЯТЬ'), '#ffffff', 9);
          sound.playClick();
        }
        return true;
      }
      t.ready = false;
      t.t = 0;
      t.wave = { t: 0 };
      t.flash = 1;
      sfx.warp();
      this.buzz(40);
      this.secText(g.cx, g.y + 6, tr('ВРЕМЯ ВПЕРЁД!'), '#7ffcff', 11);
      this.secText(g.cx, g.y + 28, tr('СОЗРЕЛО: {0}', n), '#ffd23f', 10);
      return true;
    };

    // Все растущие посевы созревают мгновенно; возвращает, сколько грядок ускорено
    P.towerWarp = function () {
      const now = Date.now();
      let n = 0;
      this.plots.forEach((p) => {
        if (p.state !== 'growing') return;
        p.state = 'ripe';
        p.ripeAt = now;
        n++;
        const { px, py } = this.plotPos(p);
        this.spawnHarvestParticles(px + this.tile / 2, py + this.tile / 2);
      });
      return n;
    };

    // ---------- Звёздные врата: тап по звёздам и киту ----------
    const starValue = (game) => ({
      coins: Math.max(2 * game.priceOf(game.bestCrop()), Math.round(game.incomePerSec() * SG.starSeconds)),
      xp: Math.round(game.xpPerHarvest() * SG.starHarvests),
    });

    P.gateTap = function (mx, my) {
      const gt = this.sGate;
      const g = this._sgt;
      if (!gt || !g || gt.show) return false;
      const us = Math.max(1, this.uiScale || 1);
      // звёзды: тот, кто ближе к пальцу
      let best = null;
      let bd = 1e9;
      gt.stars.forEach((s) => {
        if (s.got) return;
        const d = Math.hypot(mx - s.x, my - s.y);
        if (d < Math.max(34, 20 * g.s) * us && d < bd) { best = s; bd = d; }
      });
      if (best) {
        this.catchStar(best);
        return true;
      }
      // сам кит: тап по нему роняет ещё три звезды (один раз за выход)
      const f = gt.fly;
      if (f && !f.tapped) {
        const ws = whaleScale(g);
        if (Math.abs(mx - f.x) < WHALE_W * 0.5 * ws && Math.abs(my - f.y) < WHALE_H * 0.5 * ws) {
          f.tapped = true;
          sfx.whale();
          this.buzz(30);
          this.addFloatingText(f.x, f.y - 20, t('КИТ ПОЁТ!'), '#9fe6ff', 10);
          for (let i = 0; i < 3 && gt.stars.length < SG.stars + 6; i++) dropStar(gt, f.x + (i - 1) * 30 * ws * 0.5, f.y + 10, i);
          return true;
        }
      }
      // враты: просто «живые», тап запускает лёгкий звон
      if (mx >= g.x && mx <= g.x + g.w && my >= g.y && my <= g.y + g.h && !this.onFarmAt(mx, my)) {
        if (!gt.hintAt || Date.now() - gt.hintAt > 1500) {
          gt.hintAt = Date.now();
          sfx.star(2);
          if (!gt.fly) this.secText(g.cx, g.y + 10, gt.ready ? '...' : t('КИТ ЧЕРЕЗ {0} С', Math.max(1, Math.ceil(SG.interval - gt.t))), '#9fe6ff', 9);
        }
        return true;
      }
      return false;
    };

    const whaleScale = (g) => Math.max(0.55, g.s * (g.s >= 1 ? 1 : 1.2)) * (g.s >= 1 ? 1 : 1);

    const dropStar = (gt, x, y, k = 0) => {
      gt.stars.push({ x, y, vy: 10 + Math.random() * 14, age: 0, life: SG.starLife, rnd: Math.random() * 6, got: false, k });
    };

    P.catchStar = function (s) {
      const gt = this.sGate;
      const v = starValue(this);
      const before = this.level;
      this.coins += v.coins;
      this.stats.earned += v.coins;
      this.xp += v.xp;
      s.got = true;
      s.pop = 0;
      gt.got = (gt.got || 0) + 1;
      sfx.star(gt.got);
      this.buzz(15);
      this.addFloatingText(s.x, s.y - 6, `+💰${this.fmtNum(v.coins)}`, '#ffd23f', 9);
      this.spawnHarvestParticles(s.x, s.y);
      this.flyItem(s.x, s.y, '💰', 'coinsVal', 2);
      this.checkLevelUp(before);
      this.updateUI();
    };

    // ---------- Время: полёты и показы раскрытия ----------
    const baseUpdateBuildings = P.updateBuildings;
    P.updateBuildings = function (dt) {
      baseUpdateBuildings.call(this, dt);
      const step = Math.min(dt, 1);
      this.updateDragon(step);
      this.updateTower(step);
      this.updateGate(step);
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
        shake(this, s.t < SHOW.riseTo + 0.3 ? 4 * (1 - s.t / (SHOW.riseTo + 0.6)) : 0);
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
          shake(this, 0);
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

    // Лёгкая тряска экрана (0 = снять)
    function shake(game, amp) {
      game.canvas.style.transform = amp > 0.2 ? `translate(${Math.round((Math.random() - 0.5) * 2 * amp)}px, ${Math.round((Math.random() - 0.5) * 2 * amp)}px)` : '';
    }

    P.updateTower = function (step) {
      const t = this.sTower;
      const g = this._st;
      if (!t || !g) return;
      if (t.flash > 0) t.flash = Math.max(0, t.flash - step * 1.4);
      if (t.wave) {
        t.wave.t += step;
        if (t.wave.t > 1.6) t.wave = null;
      }
      if (t.show) {
        const s = t.show;
        s.t += step;
        if (!s.rumbled) {
          s.rumbled = true;
          sound.playRumble();
        }
        shake(this, s.t < TSHOW.riseTo + 0.3 ? 4 * (1 - s.t / (TSHOW.riseTo + 0.6)) : 0);
        // удары колокола: тринадцать раз
        if (s.t >= TSHOW.strike) {
          const n = Math.min(13, Math.floor((s.t - TSHOW.strike) / TSHOW.strikeGap) + 1);
          while (s.struck < n) {
            sfx.strike(s.struck);
            s.struck++;
            this.buzz(12);
          }
        }
        if (s.t >= TSHOW.warp && !s.warped) {
          s.warped = true;
          const n = this.towerWarp();
          t.wave = { t: 0 };
          t.flash = 1;
          sfx.warp();
          sound.playUnlock();
          this.startFireworks(4, 0.2);
          this.buzz(80);
          if (n > 0) this.secText(g.cx, g.y + 20, tr('СОЗРЕЛО: {0}', n), '#ffd23f', 11);
        }
        if (s.t >= TSHOW.end) {
          t.show = null;
          t.t = ST.interval - 15;
          shake(this, 0);
        }
        return;
      }
      if (!t.ready) {
        t.t += step;
        if (t.t >= ST.interval) {
          t.ready = true;
          sfx.strike(0);
        }
      }
    };

    // Путь кита: из врат над полем и обратно. u от 0 до 1, возвращает { x, y, dir }
    const whalePath = (game, u) => {
      const g = game._sgt;
      const vx = g.x + g.s * 40;
      const vy = g.y + g.s * 40;
      const side = vx > game.cw * 0.5 ? -1 : 1; // врата справа: кит плывёт влево, врата слева: вправо
      const span = Math.min(game.cw * 0.78, game.cw - 120);
      const far = side < 0 ? Math.max(90, vx - span) : Math.min((game._ax1 || game.cw) - 60, vx + span);
      const yHigh = (game._dg ? game._dg.top : 60) + 56 * Math.max(1, g.s);
      const out = Math.sin(Math.PI * u);
      const wave = Math.sin(u * Math.PI * 4) * 30 * Math.max(1, g.s) * out;
      return {
        x: vx + (far - vx) * out,
        y: Math.max(yHigh, vy + (yHigh - vy) * Math.min(1, out * 1.15)) + wave,
        dir: u < 0.5 ? side : -side,
        vx, vy,
      };
    };

    P.updateGate = function (step) {
      const gt = this.sGate;
      const g = this._sgt;
      if (!gt || !g) return;
      gt.stars.forEach((s) => {
        s.age += step;
        if (s.got) s.pop = (s.pop || 0) + step;
        else if (s.age < 1.6) s.y += s.vy * step;
      });
      gt.stars = gt.stars.filter((s) => (s.got ? s.pop < 0.5 : s.age < s.life));

      if (gt.show) {
        const s = gt.show;
        s.t += step;
        if (!s.rumbled) {
          s.rumbled = true;
          sound.playRumble();
        }
        shake(this, s.t < GSHOW.riseTo + 0.3 ? 4 * (1 - s.t / (GSHOW.riseTo + 0.6)) : 0);
        if (s.t >= GSHOW.open && !s.opened) {
          s.opened = true;
          sfx.open();
          this.buzz(50);
        }
        if (s.t >= GSHOW.whale && s.t < GSHOW.dive) {
          if (!s.sang) { s.sang = true; sfx.whale(); }
          const u = (s.t - GSHOW.whale) / (GSHOW.dive - GSHOW.whale);
          const p = whalePath(this, u);
          s.wx = p.x; s.wy = p.y; s.wdir = p.dir;
          s.trail = s.trail || [];
          s.trail.push({ x: p.x - p.dir * 20, y: p.y + 8, a: 1, r: Math.random() * 6 });
        }
        if (s.t >= GSHOW.dive && !s.dived) {
          s.dived = true;
          sound.playUnlock();
          this.startFireworks(5, 0.24);
          this.buzz(80);
        }
        if (s.trail) s.trail.forEach((q) => { q.a -= step * 0.7; q.y += step * 10; });
        if (s.trail) s.trail = s.trail.filter((q) => q.a > 0);
        if (s.t >= GSHOW.end) {
          gt.show = null;
          gt.t = SG.interval - 15;
          shake(this, 0);
        }
        return;
      }

      if (!gt.fly) {
        if (!gt.ready) {
          gt.t += step;
          if (gt.t >= SG.interval) gt.ready = true;
        }
        if (gt.ready) {
          gt.ready = false;
          gt.t = 0;
          gt.fly = { t: 0, x: g.x + g.s * 40, y: g.y + g.s * 40, dir: -1, tapped: false, dropAt: 0.6, dropped: 0 };
          sfx.whale();
        }
        return;
      }
      const f = gt.fly;
      f.t += step;
      const u = f.t / SG.flySeconds;
      if (u >= 1) {
        gt.fly = null;
        return;
      }
      const p = whalePath(this, u);
      f.x = p.x; f.y = p.y; f.dir = p.dir;
      // по пути роняет звёзды
      while (f.dropped < SG.stars && f.t >= f.dropAt && u < 0.86) {
        dropStar(gt, f.x - f.dir * 14, f.y + 14 * whaleScale(g), f.dropped);
        f.dropped++;
        f.dropAt += (SG.flySeconds * 0.8) / SG.stars;
      }
    };

    // ---------- Рисование ----------
    const baseDrawBackground = P.drawBackground;
    P.drawBackground = function () {
      baseDrawBackground.call(this);
      this.drawDragonBg();
      this.drawTowerBg();
      this.drawGateBg();
    };

    // Гора и сидящий дракон: фон, позади фермы
    P.drawDragonBg = function () {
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
      if (s && rise < 1) dust(ctx, g.x + g.mw * 0.1, g.mw * 0.8, g.baseY, g.pd, now);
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
      const cell = g.dcell; // клетка рисунка дракона чуть крупнее пикселя мира (2 или 3), чтобы он был виден
      const dx = Math.round(pp.x - spr.feet[0] * cell); // лапы на площадке, хвост лежит на ней (ниже лап свисает кончик хвоста)
      const dy = Math.round(pp.y - (spr.feet[1] + 1) * cell);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, dx, dy, spr.width * cell, spr.height * cell);
      if (roaring) flame(ctx, dx + spr.mouth[0] * cell, dy + spr.mouth[1] * cell, 1, 2 * g.pd, now);
      if (d.lvl >= 2) {
        // искры вокруг: у 3 уровня их больше и они золотые
        const n = d.lvl >= 3 ? 8 : 4;
        for (let i = 0; i < n; i++) {
          const a = now / 1300 + (i * Math.PI * 2) / n;
          const tw = 0.5 + 0.5 * Math.sin(now / 200 + i * 2);
          ctx.globalAlpha = 0.3 + 0.7 * tw;
          ctx.fillStyle = d.lvl >= 3 ? '#fff3a0' : '#ffffff';
          const sx = Math.round(dx + (spr.width / 2) * cell + Math.cos(a) * 36 * g.pd);
          const sy = Math.round(dy + (spr.height / 2) * cell + Math.sin(a) * 30 * g.pd);
          ctx.fillRect(sx - g.pd, sy, 3 * g.pd, g.pd);
          ctx.fillRect(sx, sy - g.pd, g.pd, 3 * g.pd);
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    };

    // Пыль у основания растущего здания
    function dust(ctx, x0, wid, baseY, pd, now) {
      ctx.save();
      for (let i = 0; i < 14; i++) {
        const t = (now / 500 + i * 0.37) % 1;
        const x = x0 + wid * ((i * 0.618) % 1);
        const y = baseY - 4 - t * 40 * pd;
        const sz = Math.round((4 + (i % 3) * 3) * pd * (1 - t * 0.4));
        ctx.globalAlpha = (1 - t) * 0.7;
        ctx.fillStyle = i % 2 ? '#d9cdb0' : '#b8ab8a';
        ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
      }
      ctx.restore();
    }

    // Башня времени: стоит позади фермы
    P.drawTowerBg = function () {
      const t = this.sTower;
      const g = this._st;
      if (!t || !g) return;
      const ctx = this.ctx;
      const now = Date.now();
      const s = t.show;
      const rise = s ? ease((s.t - TSHOW.riseFrom) / (TSHOW.riseTo - TSHOW.riseFrom)) : 1;
      if (rise <= 0) return;
      const A = towerArt();
      const oy = Math.round((1 - rise) * (g.h + 10));
      ctx.save();
      ctx.globalAlpha = rise;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(g.cx, g.baseY - 2 * g.s, 34 * g.s, 7 * g.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.beginPath();
      ctx.rect(0, 0, this.cw, g.baseY);
      ctx.clip();
      ctx.drawImage(A.canvas, g.x, g.y + oy, g.w, g.h);
      ctx.restore();
      if (s && rise < 1) dust(ctx, g.x, g.w, g.baseY, Math.max(1, g.s), now);
      if (rise < 1) return;

      // циферблат: свечение, когда башня готова, и в момент ударов
      const k = g.s;
      const cx = g.x + A.clock.x * k;
      const cy = g.y + A.clock.y * k;
      const R = A.clock.r * k;
      let glow = 0;
      let spin = 0;
      if (s && s.t >= TSHOW.strike) {
        const since = s.t - TSHOW.strike;
        glow = since < 13 * TSHOW.strikeGap + 0.4 ? 1 - ((since % TSHOW.strikeGap) / TSHOW.strikeGap) * 0.6 : 0.5;
        spin = since;
      } else if (t.ready) glow = 0.55 + 0.35 * Math.sin(now / 260);
      ctx.save();
      if (glow > 0) {
        const gr = ctx.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 3);
        gr.addColorStop(0, `rgba(127,252,255,${0.55 * glow})`);
        gr.addColorStop(1, 'rgba(127,252,255,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(cx - R * 3, cy - R * 3, R * 6, R * 6);
      }
      // стрелки: идут по настоящим часам, при ударах бешено крутятся
      const dt = new Date(now);
      const mins = dt.getMinutes() + dt.getSeconds() / 60;
      const hrs = (dt.getHours() % 12) + mins / 60;
      let am = (mins / 60) * Math.PI * 2 - Math.PI / 2;
      let ah = (hrs / 12) * Math.PI * 2 - Math.PI / 2;
      if (spin > 0) { am -= spin * spin * 6; ah -= spin * spin * 0.5; }
      else if (t.wave) { am += t.wave.t * 30; ah += t.wave.t * 3; }
      const ps = Math.max(1, Math.round(k));
      const hand = (a, len, col) => {
        ctx.fillStyle = col;
        for (let i = 0; i <= len; i += 0.5) dot(ctx, cx + Math.cos(a) * i * k, cy + Math.sin(a) * i * k, ps);
      };
      hand(ah, 6, '#3a2414');
      hand(am, 9, '#1b0f06');
      ctx.fillStyle = '#c0392b';
      dot(ctx, cx, cy, ps * 2);
      ctx.restore();

      // готова: над башней покачивается песочные часы
      if (t.ready && !s) {
        ctx.save();
        ctx.font = `${Math.round(18 + 6 * k)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⏳', Math.round(g.cx), Math.round(Math.max((this.skyTop || 40) + 10, g.y - 12 * Math.max(1, k)) + Math.sin(now / 300) * 5));
        ctx.restore();
      }
    };

    // Звёздные врата: стоят в пруду
    P.drawGateBg = function () {
      const gt = this.sGate;
      const g = this._sgt;
      if (!gt || !g) return;
      const ctx = this.ctx;
      const now = Date.now();
      const s = gt.show;
      const rise = s ? ease((s.t - GSHOW.riseFrom) / (GSHOW.riseTo - GSHOW.riseFrom)) : 1;
      if (rise <= 0) return;
      const A = gateArt();
      const oy = Math.round((1 - rise) * (g.h + 10));
      // тень и магический круг на земле вокруг основания
      ctx.save();
      ctx.globalAlpha = rise;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(g.cx, g.baseY - 2 * g.s, 38 * g.s, 8 * g.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(127,252,255,${(0.3 + 0.2 * Math.sin(now / 500)) * rise})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(g.cx, g.baseY - 3 * g.s, 44 * g.s, 10 * g.s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.beginPath();
      ctx.rect(0, 0, this.cw, g.baseY);
      ctx.clip();
      ctx.drawImage(A.canvas, g.x, g.y + oy, g.w, g.h);
      ctx.restore();
      if (s && rise < 1) dust(ctx, g.x, g.w, g.baseY, Math.max(1, g.s), now);
      if (rise < 1) return;

      // вихрь в кольце: чем ближе выход кита, тем ярче
      const open = s ? ease((s.t - GSHOW.open) / 1.0) : 1;
      const k = g.s;
      const vx = g.x + A.vortex.x * k;
      const vy = g.y + A.vortex.y * k;
      const vr = A.vortex.r * k * (0.1 + 0.9 * open);
      const bright = s ? open : gt.fly ? 1 : 0.55 + 0.45 * (gt.t / SG.interval);
      ctx.save();
      ctx.beginPath();
      ctx.arc(vx, vy, vr, 0, Math.PI * 2);
      ctx.clip();
      const gr = ctx.createRadialGradient(vx, vy, 0, vx, vy, vr);
      gr.addColorStop(0, `rgba(255,255,255,${0.9 * bright})`);
      gr.addColorStop(0.35, `rgba(127,252,255,${0.7 * bright})`);
      gr.addColorStop(1, `rgba(60,30,170,${0.9 * bright})`);
      ctx.fillStyle = gr;
      ctx.fillRect(vx - vr, vy - vr, vr * 2, vr * 2);
      const ps = Math.max(1, Math.round(k * 1.5));
      for (let arm = 0; arm < 3; arm++) {
        for (let i = 0; i < 26; i++) {
          const a = i * 0.28 + now / 700 + arm * 2.094;
          const r = (i / 26) * vr;
          ctx.fillStyle = i % 3 ? 'rgba(220,250,255,0.85)' : 'rgba(255,215,90,0.9)';
          dot(ctx, vx + Math.cos(a) * r, vy + Math.sin(a) * r, ps * (1 + (i % 2)));
        }
      }
      for (let i = 0; i < 8; i++) {
        const tw = 0.5 + 0.5 * Math.sin(now / 180 + i * 2.3);
        ctx.fillStyle = `rgba(255,255,255,${tw})`;
        dot(ctx, vx + Math.cos(i * 2.4) * vr * 0.8 * ((i % 3) / 3 + 0.3), vy + Math.sin(i * 1.7) * vr * 0.8 * ((i % 4) / 4 + 0.2), ps);
      }
      ctx.restore();
      // руны бегут по кольцу
      ctx.save();
      A.runes.forEach(([rx, ry], i) => {
        const a = clamp(0.35 + 0.65 * Math.sin(now / 300 - i * 0.7), 0, 1) * bright;
        ctx.fillStyle = `rgba(127,252,255,${a})`;
        dot(ctx, g.x + rx * k, g.y + ry * k, Math.max(2, Math.round(2 * k)));
      });
      ctx.restore();
    };

    // Кит, звёзды, волны и показы: поверх всего
    const baseRender = P.render;
    P.render = function () {
      baseRender.call(this);
      this.drawDragonFront();
      this.drawTowerFront();
      this.drawGateFront();
    };

    P.drawDragonFront = function () {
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
        const spr = frame('f', d.lvl, ph, breath ? 3 : d.fly && d.fly.caught ? 2 : 1);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(fx), Math.round(fy));
        ctx.scale(dir, 1);
        const cell = g.dcell;
        const ox = -Math.round(spr.width * 0.5 * cell);
        const oy = -Math.round(spr.height * 0.55 * cell);
        ctx.drawImage(spr, ox, oy, spr.width * cell, spr.height * cell);
        if (breath) flame(ctx, ox + spr.mouth[0] * cell, oy + spr.mouth[1] * cell, 1, 2 * g.pd, now);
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
      if (d.show) this.drawBanner(d.show.t, {
        end: SHOW.end, t0: SHOW.land - 0.2, dim: 'rgba(20, 8, 40, A)', dimMax: 0.32,
        l1: t('ТАЙНА РАСКРЫТА!'), l2: t('ГОРА ДРАКОНА'), l3: t('Лови дракона, когда он взлетит!'),
        c1: '#ffd23f', s1: '#5a1000', c2: '#ff7a5a', s2: '#2a0509',
      });
    };

    P.drawTowerFront = function () {
      const t = this.sTower;
      const g = this._st;
      if (!t || !g) return;
      const ctx = this.ctx;
      const k = Math.max(1, g.s);
      // волна времени расходится от башни над всем полем
      if (t.wave) {
        const u = t.wave.t / 1.6;
        ctx.save();
        ctx.strokeStyle = '#7ffcff';
        ctx.lineWidth = Math.max(2, 5 * (1 - u));
        ctx.globalAlpha = (1 - u) * 0.8;
        const cx = g.cx;
        const cy = g.y + 44 * g.s;
        for (let i = 0; i < 2; i++) {
          const uu = clamp(u - i * 0.12, 0, 1);
          ctx.beginPath();
          ctx.arc(cx, cy, uu * Math.max(this.cw, this.ch) * 0.9, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      // тёплая вспышка («время сдвинулось»)
      if (t.flash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 226, 150, ${0.38 * t.flash})`;
        ctx.fillRect(0, 0, this.cw, this.ch);
        ctx.restore();
      }
      if (t.show) {
        // стрелки на мгновение «поворачивают время»: лёгкий сепия-фильтр на раскрытии
        this.drawBanner(t.show.t, {
          end: TSHOW.end, t0: TSHOW.banner, dim: 'rgba(40, 24, 8, A)', dimMax: 0.3,
          l1: tr('ТАЙНА РАСКРЫТА!'), l2: tr('БАШНЯ ВРЕМЕНИ'), l3: tr('Тапни по башне: посевы вырастут мгновенно!'),
          c1: '#ffd23f', s1: '#3a2000', c2: '#7ffcff', s2: '#07303a',
        });
      }
    };

    P.drawGateFront = function () {
      const gt = this.sGate;
      const g = this._sgt;
      if (!gt || !g) return;
      const ctx = this.ctx;
      const now = Date.now();
      const s = gt.show;
      const ws = whaleScale(g);
      // ночь на время раскрытия: тёмное небо со звёздами и северным сиянием
      if (s) {
        const a = Math.min(1, s.t / 1.5, (GSHOW.end - s.t) / 2);
        if (a > 0) {
          ctx.save();
          ctx.fillStyle = `rgba(6, 8, 42, ${0.62 * a})`;
          ctx.fillRect(0, 0, this.cw, this.ch);
          for (let x = 0; x < this.cw; x += 10) {
            const y = this.ch * 0.2 + Math.sin(x / 90 + now / 900) * 22 + Math.sin(x / 37) * 6;
            ctx.fillStyle = `rgba(${x % 20 ? '80,255,200' : '170,120,255'},${0.16 * a})`;
            ctx.fillRect(x, y, 10, 60 + Math.sin(x / 50 + now / 500) * 20);
          }
          for (let i = 0; i < 40; i++) {
            const tw = 0.5 + 0.5 * Math.sin(now / 250 + i * 3.1);
            ctx.fillStyle = `rgba(255,255,255,${a * tw})`;
            ctx.fillRect(Math.round(((i * 97) % 100) / 100 * this.cw), Math.round(((i * 53) % 70) / 100 * this.ch), 2, 2);
          }
          ctx.restore();
        }
      }
      // звёздный след кита при раскрытии
      if (s && s.trail) {
        ctx.save();
        s.trail.forEach((q) => {
          ctx.globalAlpha = Math.max(0, q.a);
          ctx.fillStyle = q.r > 3 ? '#fff3a0' : '#9fe6ff';
          ctx.fillRect(Math.round(q.x), Math.round(q.y), 4 + Math.round(q.r / 2), 4 + Math.round(q.r / 2));
        });
        ctx.restore();
      }
      // кит
      let wx = null;
      let wy = 0;
      let wd = 1;
      if (s && s.t >= GSHOW.whale && s.t < GSHOW.dive) { wx = s.wx; wy = s.wy; wd = s.wdir; }
      else if (gt.fly) { wx = gt.fly.x; wy = gt.fly.y; wd = gt.fly.dir; }
      if (wx !== null) {
        const ph = [0, 1, 2, 1][Math.floor(now / 260) % 4];
        const spr = whaleFrame(ph, Math.floor(now / 1500) % 2);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(wx), Math.round(wy));
        ctx.scale(wd, 1); // рисунок смотрит вправо
        // свечение вокруг кита
        const gr = ctx.createRadialGradient(0, 0, 10, 0, 0, WHALE_W * 0.7 * ws);
        gr.addColorStop(0, 'rgba(127,200,255,0.28)');
        gr.addColorStop(1, 'rgba(127,200,255,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(-WHALE_W * ws, -WHALE_H * ws, WHALE_W * 2 * ws, WHALE_H * 2 * ws);
        ctx.drawImage(spr, -WHALE_W * 0.5 * ws, -WHALE_H * 0.5 * ws, WHALE_W * ws, WHALE_H * ws);
        ctx.restore();
        // фонтан из «звёздной пыли» над китом
        ctx.save();
        for (let i = 0; i < 7; i++) {
          const u = ((now / 900 + i / 7) % 1);
          ctx.globalAlpha = (1 - u) * 0.9;
          ctx.fillStyle = i % 2 ? '#ffffff' : '#9fe6ff';
          dot(ctx, wx + wd * 6 * ws + Math.sin(i * 2) * 14 * u * ws, wy - 28 * ws - u * 36 * ws, Math.max(2, 3 * ws));
        }
        ctx.restore();
      }
      // звёзды для сбора
      const spr = starSprite();
      gt.stars.forEach((st) => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const us = Math.max(1, this.uiScale || 1);
        let sc = Math.max(2, Math.round(2.2 * g.s * us));
        let alpha = 1;
        if (st.got) { const u = st.pop / 0.5; sc *= 1 + u * 1.6; alpha = 1 - u; }
        else {
          sc *= 1 + 0.12 * Math.sin(now / 160 + st.rnd);
          if (st.life - st.age < 2) alpha = 0.4 + 0.6 * Math.abs(Math.sin(now / 90)); // скоро исчезнет: мигает
        }
        ctx.globalAlpha = alpha;
        // сияние
        if (!st.got) {
          const rg = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, 22 * us);
          rg.addColorStop(0, 'rgba(255,240,150,0.55)');
          rg.addColorStop(1, 'rgba(255,240,150,0)');
          ctx.fillStyle = rg;
          ctx.fillRect(st.x - 22 * us, st.y - 22 * us, 44 * us, 44 * us);
        }
        ctx.drawImage(spr, Math.round(st.x - 6.5 * sc), Math.round(st.y - 6.5 * sc), 13 * sc, 13 * sc);
        ctx.restore();
      });
      if (s) {
        this.drawBanner(s.t, {
          end: GSHOW.end, t0: GSHOW.banner, dim: null, dimMax: 0,
          l1: t('ТАЙНА РАСКРЫТА!'), l2: t('ЗВЁЗДНЫЕ ВРАТА'), l3: t('Лови звёзды, которые роняет кит!'),
          c1: '#ffd23f', s1: '#1b0a52', c2: '#9fe6ff', s2: '#0b1038',
        });
      }
    };

    // Общая надпись раскрытия: cfg = { end, t0, dim, dimMax, l1, l2, l3, c1, s1, c2, s2 }
    P.drawBanner = function (t, cfg) {
      const ctx = this.ctx;
      const W = this.cw;
      const H = this.ch;
      if (cfg.dim) {
        const dim = Math.min(1, t / 0.6, (cfg.end - t) / 1.2);
        if (dim > 0) {
          ctx.save();
          ctx.fillStyle = cfg.dim.replace('A', String(cfg.dimMax * dim));
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
      }
      if (t < cfg.t0 || t > cfg.end - 0.4) return;
      const k = t - cfg.t0;
      const fade = Math.min(1, k / 0.3, (cfg.end - 0.4 - t) / 0.7);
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
      text(cfg.l1, cy, fs, cfg.c1, cfg.s1);
      text(cfg.l2, cy + fs * 1.4, fs * 0.8, cfg.c2, cfg.s2);
      text(cfg.l3, cy + fs * 2.4, Math.max(8, fs * 0.3), '#ffffff', '#000000');
      ctx.restore();
    };
}

// ======================= ДЕКОР =======================
// Только красота (опыта не даёт). Покупается во вкладке «Декор», ставится само и разбросано по карте:
// почтовый ящик у калитки, остальные вещи как можно дальше друг от друга (см. decorLayout).
// Места считаются в resize() по свободной траве: не заходят на гору, пруд, башню, панель семян, тропинку и здания.
// Если на маленьком экране места не хватило, вещь просто не рисуется (покупка остаётся).
function installDecor(PF) {
  const P = PF.prototype;
  const SZ = 20; // размер спрайта в «пикселях» рисунка
  const FLAGS_W = 40; // гирлянда на поле шире остальных вещей
  const FLAGS_H = 12;
  const LINE = '#2e1a0e'; // тёмный контур спрайтов
  const ORDER = ['mailbox', 'fountain', 'bench', 'tree', 'lantern', 'birdhouse', 'flowers', 'flags']; // кто выбирает место первым
  const PAD = { fountain: true, bench: true }; // вещи на песчаной площадке; у остальных тень и пучки травы

  const ART = {
    bench: {
      draw(R) {
        R(3, 5, 2, 7, '#7a4a22'); R(15, 5, 2, 7, '#7a4a22');
        R(2, 6, 16, 2, '#c98a4a'); R(2, 6, 16, 1, '#e8b574'); R(2, 8, 16, 1, '#8a5528');
        R(1, 9, 2, 3, '#7a4a22'); R(17, 9, 2, 3, '#7a4a22');
        R(1, 11, 18, 2, '#d9a15f'); R(1, 11, 18, 1, '#f0c387'); R(1, 13, 18, 1, '#8a5528');
        R(2, 14, 2, 4, '#6b3f1a'); R(16, 14, 2, 4, '#6b3f1a');
        R(7, 12, 1, 1, '#b9773a'); R(12, 12, 1, 1, '#b9773a');
      },
    },
    flowers: {
      draw(R) {
        R(2, 13, 16, 5, '#a9744a'); R(2, 13, 16, 1, '#d19a68'); R(2, 17, 16, 1, '#6e4524');
        R(2, 13, 1, 5, '#6e4524'); R(17, 13, 1, 5, '#6e4524');
        R(7, 14, 1, 3, '#8a5a32'); R(12, 14, 1, 3, '#8a5a32');
        R(3, 12, 14, 2, '#4a2f1a'); R(3, 12, 14, 1, '#6b4423');
        [[4, 9], [8, 6], [12, 8], [16, 10], [6, 10], [14, 11]].forEach(([x, y]) => { R(x, y + 2, 1, 11 - y, '#3f8f45'); });
        R(2, 11, 2, 1, '#5fcf6a'); R(5, 11, 2, 1, '#5fcf6a'); R(9, 11, 2, 1, '#5fcf6a'); R(13, 10, 2, 1, '#5fcf6a'); R(16, 11, 2, 1, '#5fcf6a');
        [[4, 9, '#ff5a5a'], [8, 6, '#ffd23f'], [12, 8, '#c56bff'], [16, 10, '#ff8fc7'], [6, 10, '#5ab8ff'], [14, 11, '#ff8a3c']].forEach(([x, y, c]) => {
          R(x - 1, y, 3, 1, c); R(x, y - 1, 1, 3, c); R(x, y, 1, 1, '#fff3a0');
        });
      },
    },
    mailbox: {
      draw(R) {
        R(9, 10, 2, 8, '#7a5a3a'); R(9, 10, 1, 8, '#9a7a52'); R(7, 17, 6, 1, '#5a3a1c');
        R(5, 2, 10, 1, '#3a6fd0'); R(4, 3, 12, 7, '#3a6fd0');
        R(5, 2, 10, 1, '#7fa8ff'); R(4, 3, 12, 1, '#6f9fff'); R(4, 9, 12, 1, '#25498f');
        R(13, 4, 2, 5, '#25498f'); R(14, 6, 1, 1, '#ffd23f'); R(6, 5, 5, 1, '#1d3a70');
        R(16, 1, 1, 6, '#8a1f1f'); R(17, 1, 2, 2, '#e33b3b');
      },
    },
    birdhouse: {
      draw(R) {
        R(9, 11, 2, 7, '#7a5a3a'); R(9, 11, 1, 7, '#9a7a52'); R(7, 17, 6, 1, '#5a3a1c');
        R(4, 6, 12, 6, '#e0a866'); R(4, 6, 12, 1, '#f4c88a'); R(4, 11, 12, 1, '#a8733a');
        R(8, 7, 1, 4, '#c18a4a'); R(13, 7, 1, 4, '#c18a4a');
        R(2, 5, 16, 1, '#a82a1c'); R(3, 4, 14, 1, '#d9503f'); R(4, 3, 12, 1, '#d9503f'); R(6, 2, 8, 1, '#e8685a'); R(8, 1, 4, 1, '#e8685a');
        R(9, 7, 3, 3, '#2a1a0a'); R(10, 7, 1, 1, '#4a2f1a'); R(9, 12, 3, 1, '#6b4a2a');
      },
    },
    lantern: {
      draw(R) {
        R(9, 8, 2, 10, '#3a3a4a'); R(9, 8, 1, 10, '#5a5a70');
        R(7, 16, 6, 2, '#3a3a4a'); R(7, 16, 6, 1, '#5a5a70');
        R(8, 1, 4, 1, '#3a3a4a'); R(6, 2, 8, 1, '#5a5a70');
        R(6, 3, 1, 5, '#3a3a4a'); R(13, 3, 1, 5, '#3a3a4a'); R(6, 8, 8, 1, '#3a3a4a'); R(8, 9, 4, 1, '#3a3a4a');
        R(7, 3, 6, 5, '#ffe27a'); R(8, 4, 4, 3, '#fff6c0'); R(7, 7, 6, 1, '#ffc94a');
      },
    },
    flags: { // здесь только значок для магазина; на поле гирлянда рисуется отдельно (drawFlags)
      draw(R) {
        R(1, 3, 1, 14, '#6b4a2a'); R(18, 3, 1, 14, '#6b4a2a'); R(1, 2, 1, 1, '#ffd23f'); R(18, 2, 1, 1, '#ffd23f');
        for (let x = 2; x < 18; x++) R(x, 3 + Math.round(Math.sin(((x - 1) / 17) * Math.PI) * 3), 1, 1, '#4a3118');
        [3, 6, 9, 12, 15].forEach((x, i) => {
          const y = 4 + Math.round(Math.sin(((x - 1) / 17) * Math.PI) * 3);
          const c = ['#ff5a5a', '#ffd23f', '#5ab8ff', '#7bed9f', '#ff8fc7'][i];
          R(x, y, 2, 1, c); R(x, y + 1, 2, 1, c); R(x, y + 2, 1, 1, c);
        });
      },
    },
    fountain: {
      draw(R) {
        // каменный круглый бассейн: ободок, вода внутри, стенка спереди
        [[11, 6, 8], [12, 3, 14], [13, 2, 16], [14, 1, 18], [15, 1, 18], [16, 2, 16], [17, 4, 12]].forEach(([y, x, w]) => R(x, y, w, 1, '#d5dce3'));
        R(6, 11, 8, 1, '#f1f4f6'); R(3, 12, 14, 1, '#eef1f4'); R(2, 13, 16, 1, '#e3e9ee');
        [[12, 6, 8], [13, 4, 12], [14, 3, 14], [15, 3, 14], [16, 5, 10]].forEach(([y, x, w]) => R(x, y, w, 1, '#4fb3f5'));
        R(6, 12, 8, 1, '#7cc8f8'); R(5, 13, 5, 1, '#a8dcff'); R(4, 14, 4, 1, '#a8dcff'); R(5, 16, 10, 1, '#2d85c8'); R(12, 15, 4, 1, '#2d85c8');
        R(2, 17, 16, 1, '#8a939d'); R(4, 18, 12, 1, '#5f6975'); R(1, 16, 1, 1, '#8a939d'); R(18, 16, 1, 1, '#8a939d');
        R(5, 17, 1, 1, '#aab3bc'); R(10, 17, 1, 1, '#aab3bc'); R(14, 17, 1, 1, '#aab3bc');
        // центральный столбик и верхняя чаша
        R(9, 7, 2, 6, '#b8c0c8'); R(9, 7, 1, 6, '#e3e9ee'); R(10, 7, 1, 6, '#9aa3ad');
        R(5, 5, 10, 1, '#e3e9ee'); R(6, 6, 8, 1, '#b8c0c8'); R(7, 7, 6, 1, '#8a939d');
        R(7, 5, 6, 1, '#6cc4f7'); R(8, 4, 4, 1, '#6cc4f7');
        // верхушка и струя
        R(9, 1, 2, 3, '#bfe9ff'); R(9, 0, 2, 1, '#ffffff');
      },
    },
    tree: {
      draw(R) {
        R(9, 15, 2, 3, '#6b4a2a');
        [[3, 2], [4, 4], [5, 6], [6, 4], [7, 6], [8, 8], [9, 10], [10, 6], [11, 8], [12, 10], [13, 12], [14, 14]].forEach(([y, w]) => {
          const x = 10 - w / 2;
          R(x, y, w, 1, '#2e8b4a'); R(x, y, 1, 1, '#4fbf6a'); R(x + w - 1, y, 1, 1, '#1f6b38');
        });
        R(9, 0, 2, 2, '#ffd23f'); R(9, 0, 1, 1, '#fff3a0');
      },
    },
  };

  const PADPX = 1;
  const FULL = SZ + 2 * PADPX; // холст с запасом по краям: контур не обрезается (раньше верх ёлки и струи были «срезаны»)
  const sprites = {};
  const bigs = {};
  const spr = (id) => {
    if (!sprites[id]) {
      const c = document.createElement('canvas');
      c.width = FULL;
      c.height = FULL;
      const g = c.getContext('2d');
      g.translate(PADPX, PADPX);
      ART[id].draw((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); });
      g.setTransform(1, 0, 0, 1, 0, 0);
      // тёмный контур вокруг всего рисунка
      const d = g.getImageData(0, 0, FULL, FULL).data;
      const solid = (x, y) => x >= 0 && y >= 0 && x < FULL && y < FULL && d[(y * FULL + x) * 4 + 3] > 0;
      g.fillStyle = LINE;
      for (let y = 0; y < FULL; y++) {
        for (let x = 0; x < FULL; x++) {
          if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
        }
      }
      sprites[id] = c;
    }
    return sprites[id];
  };
  // Копия в 8 раз крупнее: при дробном размере (телефон) рисунок сжимается ровно, а не «ломается» из-за пропавших пикселей
  const bigSpr = (id) => {
    if (!bigs[id]) {
      const c = document.createElement('canvas');
      c.width = FULL * 8;
      c.height = FULL * 8;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(spr(id), 0, 0, c.width, c.height);
      bigs[id] = c;
    }
    return bigs[id];
  };
  P.decorIcon = function (id) { return spr(id).toDataURL(); };
  // Масштаб рисунка: на ПК как раньше; на телефоне (мелкая клетка) крупнее, шагами по 0.5
  const decorK = (tile) => {
    const base = Math.max(1, Math.round((tile * 0.85) / SZ));
    return base >= 3 ? base : Math.max(base, Math.round((tile / SZ) * 2) / 2);
  };

  // Пересчёт мест: после обычного resize, когда известны ферма и занятые места
  const baseResize = P.resize;
  P.resize = function (snap) {
    const r = baseResize.call(this, snap);
    try { this.decorLayout(); } catch (e) { this._decorSpots = []; }
    return r;
  };

  P.decorLayout = function () {
    this._decorSpots = [];
    const T = this.target;
    const fb = this.farmBox;
    if (!T || !fb || !this.decor || this.decor.length === 0 || this.plots.length === 0) return;
    const t = T.tile;
    const gap = Math.round(t * 0.12);
    const u = t + gap;
    const X0 = T.gridX + (fb.minX - this.minX) * u;
    const Y0 = T.gridY + (fb.minY - this.minY) * u;
    const FW = fb.cols * u - gap;
    const FH = fb.rows * u - gap;
    const m = Math.round(t * 0.55);

    // Занятые места: горы, пруд, башня, здания, панели интерфейса, сама ферма, тропинка
    const cr = this.canvas.getBoundingClientRect();
    const obs = (this.sceneBlock || []).map((q) => ({ x: q.x, y: q.y, w: q.w, h: q.h }));
    const dom = (el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) obs.push({ x: r.left - cr.left, y: r.top - cr.top, w: r.width, h: r.height });
    };
    dom(document.querySelector('.hud-top'));
    dom(document.getElementById('seedBar'));
    const fp = Math.round(t * 0.3);
    obs.push({ x: X0 - fp, y: Y0 - fp, w: FW + 2 * fp, h: FH + 2 * fp });
    const maxRow = Math.max(...this.plots.map((c) => c.y));
    const meanX = this.plots.reduce((a, c) => a + c.x, 0) / this.plots.length;
    const bottoms = this.plots.filter((c) => c.y === maxRow);
    const gc = bottoms.reduce((a, c) => (Math.abs(c.x - meanX) < Math.abs(a.x - meanX) ? c : a));
    const gateX = T.gridX + (gc.x - this.minX) * u + t / 2;
    obs.push({ x: gateX - t * 0.5 - 6, y: Y0 + FH - u, w: t + 12, h: this.ch });

    const right = this._ax1 || this.cw;
    // Места секретных зданий (гора, пруд с вратами, башня) заняты всегда, даже пока они не куплены
    (this._secretZones || []).forEach((q) => obs.push({ x: q.x - 6, y: q.y - 6, w: q.w + 12, h: q.h + 12 }));
    const hit = (list, x, y, w, h, pad) => list.some((q) => x - pad < q.x + q.w && x + w + pad > q.x && y - pad < q.y + q.h && y + h + pad > q.y);
    const scAll = this.sceneryObs || []; // деревья и мелочь фона (сначала обходим всё, если места нет, то хотя бы деревья)
    const scBig = scAll.filter((q) => q.big);
    const farmDist = (cx, cy) => Math.hypot(Math.max(X0 - cx, 0, cx - (X0 + FW)), Math.max(Y0 - cy, 0, cy - (Y0 + FH)));

    // Раскладка при размере рисунка k: список мест. Почтовый ящик стоит у калитки, остальные вещи разбросаны по всей
    // карте: каждая встаёт в такую свободную точку, которая как можно дальше от уже стоящих (но не далеко от фермы).
    const place = (k) => {
      const s = SZ * k;
      const fw = FLAGS_W * k;
      const fh = FLAGS_H * k;
      const placed = [];
      const spots = [];
      const topY = Math.max(4, Math.round((this.horizon || 0) + 2 + k)); // выше горизонта (небо и холмы) вещи не ставим
      const fits = (x, y, w, h, pad, extra) => x >= 4 && y >= topY && x + w <= right - 4 && y + h <= this.ch - 4 &&
        !hit(obs, x, y, w, h, 4) && !hit(extra, x, y, w, h, 2) && !hit(placed, x, y, w, h, pad);
      const gateY = Math.round(Y0 + FH + m * 0.85);
      const gateWish = [[Math.round(gateX + t * 0.5 + 12), gateY], [Math.round(gateX - t * 0.5 - 12 - s), gateY]];
      const step = Math.max(6, Math.round(s / 2));
      const cap = s * 5; // дальше этого друг от друга вещи уже не «разгоняем»
      ORDER.forEach((id) => {
        if (!this.decor.includes(id)) return;
        const w = id === 'flags' ? fw : s;
        const h = id === 'flags' ? fh : s;
        let best = null;
        [scAll, scBig].forEach((extra) => {
          if (best) return;
          if (id === 'mailbox') best = gateWish.find(([x, y]) => fits(x, y, w, h, 6, extra));
          if (best) return;
          let bs = -Infinity;
          for (let y = topY; y <= this.ch - h - 4; y += step) {
            for (let x = 4; x <= right - w - 4; x += step) {
              if (!fits(x, y, w, h, 6, extra)) continue;
              const cx = x + w / 2;
              const cy = y + h / 2;
              let md = cap;
              placed.forEach((q) => { md = Math.min(md, Math.hypot(cx - (q.x + q.w / 2), cy - (q.y + q.h / 2))); });
              const sc = md - 0.35 * farmDist(cx, cy);
              if (sc > bs) { bs = sc; best = [x, y]; }
            }
          }
        });
        if (!best) return;
        const [x, y] = best;
        placed.push({ x, y, w, h });
        spots.push({ id, ox: (x - T.gridX) / u, oy: (y - T.gridY) / u, w: id === 'flags' ? FLAGS_W : SZ });
      });
      return spots;
    };

    // Сначала крупно (на ПК как раньше, на телефоне крупнее). Если не все вещи поместились, уменьшаем шагом 0.5
    // до 1 и берём вариант, где поместилось больше всего.
    const owned = ORDER.filter((id) => this.decor.includes(id)).length;
    const k0 = decorK(t);
    let bestK = k0;
    let bestSpots = null;
    for (let kk = k0; kk >= 1; kk -= 0.5) {
      const sp = place(kk);
      if (!bestSpots || sp.length > bestSpots.length) { bestSpots = sp; bestK = kk; }
      if (sp.length >= owned) break;
    }
    this._decorK = bestK;
    this._decorSpots = bestSpots || [];
  };

  // Рисуем декор после земли фермы (под грядками и зданиями)
  const baseFarmland = P.drawFarmland;
  P.drawFarmland = function () {
    baseFarmland.call(this);
    this.drawDecor();
  };

  P.drawDecor = function () {
    const spots = this._decorSpots;
    if (!spots || spots.length === 0) return;
    const ctx = this.ctx;
    const u = this.tile + this.gap;
    const k = this._decorK || decorK(this.tile);
    const now = performance.now();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    [...spots].sort((a, b) => a.oy - b.oy).forEach((p) => {
      const x = Math.round(this.gridX + p.ox * u);
      const y = Math.round(this.gridY + p.oy * u);
      const px = (a, b, w, h, col) => {
        ctx.fillStyle = col;
        ctx.fillRect(x + Math.round(a * k), y + Math.round(b * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
      };
      if (p.id === 'flags') {
        this.drawFlags(px, now);
        return;
      }

      // земля под вещью: песчаная площадка или тень с пучками травы
      if (PAD[p.id]) {
        [[16, 16], [22, 17], [24, 18], [22, 19], [16, 20]].forEach(([w, yy], i) => {
          px(10 - w / 2, yy, w, 1, i === 0 ? '#e9d7a8' : i === 4 ? '#b59a62' : '#d8c28f');
        });
        for (let i = 0; i < 4; i++) px(3 + i * 5, 18 + (i % 2), 1, 1, '#b59a62');
      } else {
        px(2, 17, 16, 2, 'rgba(0,0,0,0.18)');
        [[-1, 16], [19, 15], [3, 19], [16, 19]].forEach(([a, b]) => {
          px(a, b, 1, 2, '#4f9a4a'); px(a - 1, b + 1, 1, 1, '#4f9a4a'); px(a + 1, b + 1, 1, 1, '#4f9a4a'); px(a, b, 1, 1, '#8fd68a');
        });
      }

      // у фонаря сначала мягкий свет
      if (p.id === 'lantern') {
        const cx = x + 10 * k;
        const cy = y + 5.5 * k;
        const r = (9 + Math.sin(now / 350)) * k;
        const gr = ctx.createRadialGradient(cx, cy, k, cx, cy, r);
        gr.addColorStop(0, 'rgba(255, 226, 122, 0.5)');
        gr.addColorStop(1, 'rgba(255, 226, 122, 0)');
        ctx.fillStyle = gr;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      const whole = Number.isInteger(k);
      ctx.imageSmoothingEnabled = !whole;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(whole ? spr(p.id) : bigSpr(p.id), Math.round(x - PADPX * k), Math.round(y - PADPX * k), Math.round(FULL * k), Math.round(FULL * k));
      ctx.imageSmoothingEnabled = false;

      // живые мелочи
      if (p.id === 'bench') {
        // спящий рыжий кот и «z»
        px(11, 8, 8, 3, '#e8913a'); px(11, 8, 8, 1, '#f5b36a'); px(14, 8, 1, 2, '#c46f1c'); px(17, 8, 1, 2, '#c46f1c');
        px(12, 5, 5, 3, '#e8913a'); px(12, 4, 1, 1, '#e8913a'); px(16, 4, 1, 1, '#e8913a');
        px(13, 6, 1, 1, '#2a1a0a'); px(15, 6, 1, 1, '#2a1a0a'); px(14, 7, 1, 1, '#ff8fa3');
        px(19, 7, 1, 4, '#c46f1c');
        const zu = (now % 4000) / 4000;
        ctx.globalAlpha = 1 - zu;
        px(16 + zu * 2, 2 - zu * 3, 2, 1, '#ffffff'); px(17 + zu * 2, 3 - zu * 3, 1, 1, '#ffffff'); px(16 + zu * 2, 4 - zu * 3, 2, 1, '#ffffff');
        ctx.globalAlpha = 1;
      } else if (p.id === 'birdhouse') {
        // птичка то сидит на крыше, то вылетает из домика кругом
        const c = (now % 9000) / 2600;
        let bx = 9;
        let by = -1;
        let up = 0;
        if (c < 1) {
          bx = 10 + 13 * Math.sin(Math.PI * c);
          by = 8 - 9 * Math.sin(Math.PI * c) - 2 * Math.sin(3 * Math.PI * c);
          up = Math.sin(now / 70) > 0 ? 3 : 0;
        }
        px(bx, by, 3, 2, '#3a8fd0'); px(bx + 3, by, 1, 1, '#ffb703'); px(bx, by + 1, 3, 1, '#9fd8ff');
        px(bx + 1, by - 1 + up, 1, 1, '#2a6fa0'); px(bx - 1, by + 1, 1, 1, '#2a6fa0');
      } else if (p.id === 'flowers') {
        // бабочка порхает над клумбой
        const bx = 10 + 9 * Math.sin(now / 900);
        const by = 4 + 3 * Math.sin(now / 450);
        const fl = Math.sin(now / 90) > 0 ? 2 : 1;
        px(bx - fl, by - 1, fl, 2, '#ffd166'); px(bx + 1, by - 1, fl, 2, '#ffd166'); px(bx, by - 1, 1, 3, '#3d2b1f');
      } else if (p.id === 'fountain') {
        for (let i = 0; i < 6; i++) {
          const ph = (now / 760 + i / 6) % 1;
          const side = i % 2 ? 1 : -1;
          px(10 + side * (1 + 5.5 * ph), 1 + 12 * ph * ph, 1, 1, ph < 0.8 ? '#e6f6ff' : '#9fd8ff');
        }
        const rp = Math.floor(now / 350) % 4;
        px(5 + rp * 3, 13 + (rp % 2), 1, 1, '#ffffff'); px(13 - rp * 2, 14, 1, 1, '#ffffff');
      } else if (p.id === 'tree') {
        const cols = ['#ff5a5a', '#ffd23f', '#5ab8ff', '#ff8fc7'];
        [[10, 4], [8, 7], [12, 8], [7, 11], [10, 10], [13, 12], [9, 13]].forEach(([lx, ly], i) => {
          px(lx, ly, 1, 1, cols[(Math.floor(now / 450) + i) % 4]);
        });
        if (Math.sin(now / 300) > 0) { px(10, -1, 1, 3, '#ffffff'); px(9, 0, 3, 1, '#ffffff'); }
      } else if (p.id === 'mailbox') {
        if (Math.sin(now / 1400) > 0.85) px(8, -1 + Math.round(Math.sin(now / 80)), 4, 1, '#ffffff');
      }
    });
    ctx.restore();
  };

  // Гирлянда флажков между двумя столбиками: колышется на ветру
  P.drawFlags = function (px, now) {
    const w = FLAGS_W;
    const cols = ['#ff5a5a', '#ffd23f', '#5ab8ff', '#7bed9f', '#ff8fc7'];
    px(-1, 11, w + 2, 1, 'rgba(0,0,0,0.18)');
    px(0, 1, 1, 11, '#6b4a2a'); px(w - 1, 1, 1, 11, '#6b4a2a');
    px(0, 0, 1, 1, '#ffd23f'); px(w - 1, 0, 1, 1, '#ffd23f');
    const sag = (i) => 1 + Math.round(Math.sin((Math.PI * i) / (w - 1)) * 3);
    for (let i = 1; i < w - 1; i++) px(i, sag(i), 1, 1, '#4a3118');
    for (let i = 3, n = 0; i < w - 3; i += 4, n++) {
      const sy = sag(i) + 1;
      const sw = Math.round(Math.sin(now / 350 + i * 0.5));
      const c = cols[n % cols.length];
      px(i, sy, 3, 1, c); px(i, sy + 1, 3, 1, c); px(i + (sw > 0 ? 1 : 0), sy + 2, 2, 1, c); px(i + 1 + sw, sy + 3, 1, 1, c);
    }
  };
}

// ======================= ПОДСКАЗКА «КУДА НАЖАТЬ» =======================
// Игрок тапает тыкву (виноград, золотой или мифический плод) по грядке, куда это сажать нельзя. Первый раз вместо надписи
// над грядкой открывается магазин на нужной вкладке: карточка нужного улучшения подсвечена, у кнопки стрелка 👉 и короткая
// строка сверху. Один раз на каждый случай (улучшенная / золотая / мифическая), флаги в сохранении (поле guides).
// Дальше при такой же ошибке просто обычная надпись. Если игрок уже сделал это улучшение раньше, подсказки тоже нет.
function installGuide(PF) {
  const P = PF.prototype;
  const modalEl = () => document.getElementById('shopModal');
  const listEl = () => document.getElementById('upgradeList');

  P.guideToShop = function (need, crop) {
    const key = need === 1 ? 'plotup' : need === 2 ? 'goldup' : need === 3 ? 'mythup' : null;
    if (!key) return false;
    this.guides = this.guides || {};
    if (this.guides[key]) return false;
    this.guides[key] = 1; // «один раз»: помечаем сразу, даже если подсказку не показали
    const has = (f) => this.plots.some(f);
    const done = key === 'plotup' ? has((p) => p.upgraded || p.premium || p.mythic) : key === 'goldup' ? has((p) => p.premium || p.mythic) : has((p) => p.mythic);
    if (done) return false;
    let target = key;
    let tab = 'upgrades';
    if (key === 'goldup' && !has((p) => this.canMakeGolden(p))) { target = 'golden'; tab = 'plots'; } // нет синих грядок: купить золотую
    const text = {
      plotup: t('{0} растёт только на улучшенной грядке', crop.icon),
      goldup: t('{0} растёт только на золотой грядке', crop.icon),
      mythup: t('{0} растёт только на мифической грядке', crop.icon),
    }[key];
    this._guide = { target, tab, text, scrolled: false };
    this.watchGuide();
    sound.ensureContext();
    sound.playClick();
    this._shopTab = tab;
    this._shopKey = '';
    modalEl().classList.remove('hidden');
    this.renderShop();
    this.saveGame();
    return true;
  };

  // Подсказку убираем, когда магазин закрыт или игрок нажал любую кнопку покупки
  P.watchGuide = function () {
    if (this._guideWatch) return;
    this._guideWatch = true;
    new MutationObserver(() => { if (modalEl().classList.contains('hidden')) this.clearGuide(); }).observe(modalEl(), { attributes: true, attributeFilter: ['class'] });
    listEl().addEventListener('click', (e) => { if (this._guide && e.target.closest('[data-up]')) this.clearGuide(); }, true);
  };

  P.clearGuide = function () {
    this._guide = null;
    const list = listEl();
    if (!list) return;
    list.querySelectorAll('.guide').forEach((el) => el.classList.remove('guide'));
    list.querySelectorAll('.guide-banner').forEach((el) => el.remove());
  };

  P.applyGuide = function () {
    const g = this._guide;
    if (!g) return;
    const list = listEl();
    if (modalEl().classList.contains('hidden') || !list || (this._shopTab || 'plots') !== g.tab) return;
    const btn = list.querySelector(`[data-up="${g.target}"]`);
    const card = btn && btn.closest('.up-card');
    if (!card) return;
    card.classList.add('guide');
    if (!list.querySelector('.guide-banner')) {
      const b = document.createElement('div');
      b.className = 'guide-banner';
      b.textContent = g.text;
      const tabs = list.querySelector('.shop-tabs');
      list.insertBefore(b, tabs ? tabs.nextSibling : list.firstChild);
    }
    if (!g.scrolled) { g.scrolled = true; card.scrollIntoView({ block: 'center' }); }
  };

  const baseRenderShop = P.renderShop;
  P.renderShop = function () {
    baseRenderShop.call(this);
    if (this._guide) this.applyGuide();
  };
}

function startFarm() {
  installExtras(PixelFarm);
  installSecrets(PixelFarm);
  installDecor(PixelFarm);
  installFruitIcons(PixelFarm);
  installGuide(PixelFarm);
  window.pixelFarm = new PixelFarm();
}

// Выбор языка ждёт SDK и может завершиться уже после DOMContentLoaded.
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', startFarm, { once: true });
} else {
  startFarm();
}
