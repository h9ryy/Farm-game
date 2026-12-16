// Локализация: русский и английский.
// Ключ строки = русский текст (он же запасной вариант). Английский лежит в lang-en.js.
// Язык выбирается один раз при запуске (требование Яндекс Игр, п. 2.14): модуль ждёт SDK,
// поэтому все остальные модули получают уже готовый язык. Смена языка в настройках перезагружает игру.
import { sdk } from './sdk.js';
import { EN } from './lang-en.js';

const STORE_KEY = 'pixel_farm_lang';
const RU_LIKE = ['ru', 'be', 'kk']; // языки платформы, для которых показываем русский; остальным английский

await sdk.init();

function pickLang() {
  // 1. выбор игрока в настройках
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved === 'ru' || saved === 'en') return saved;
  } catch (e) {}
  // 2. для локальной проверки: ?lang=en
  if (sdk.isLocal) {
    const m = /[?&]lang=(ru|en)/.exec(window.location.search || '');
    if (m) return m[1];
  }
  // 3. язык платформы: ysdk.environment.i18n.lang (sdk.lang)
  const code = String(sdk.lang || 'ru').toLowerCase().slice(0, 2);
  return RU_LIKE.includes(code) ? 'ru' : 'en';
}

export const lang = pickLang();

const warned = new Set();

// t('Русский текст {0}', значение): подставляет {0}, {1}... и переводит на выбранный язык
export function t(key, ...args) {
  let s = key;
  if (lang === 'en') {
    s = EN[key];
    if (s === undefined) {
      if (!warned.has(key)) { warned.add(key); console.warn('[i18n] нет перевода:', key); }
      s = key;
    }
  }
  if (args.length) s = s.replace(/\{(\d+)\}/g, (m, i) => (args[i] === undefined ? m : String(args[i])));
  return s;
}

// Дробное число: в русском запятая (1,5), в английском точка (1.5)
export function decimal(n) {
  const s = String(n);
  return lang === 'ru' ? s.replace('.', ',') : s;
}

// Сохраняет выбранный язык; после этого игру нужно перезагрузить
export function saveLang(code) {
  try { localStorage.setItem(STORE_KEY, code); } catch (e) {}
}

// Переводит неподвижный текст страницы: элементы с data-i18n (русский текст внутри = ключ)
function applyStatic() {
  document.documentElement.lang = lang;
  document.title = t('Пиксельная ферма: Тайны урожая');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.textContent.trim());
  });
  document.documentElement.classList.add('i18n-ready');
}
applyStatic();
