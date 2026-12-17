// Yandex Games SDK Bridge
async function withTimeout(promise, ms) {
  let timeout;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error('SDK request timed out')), ms);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

export class YandexSDK {
  constructor() {
    this.ysdk = null;
    this.player = null;
    this.lang = 'ru'; // язык интерфейса от платформы
    this.isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  }

  // Инициализация выполняется один раз: язык нужен модулям до старта игры (i18n.js), а игра зовёт init() ещё раз
  init() {
    if (!this._initPromise) this._initPromise = this._init();
    return this._initPromise;
  }

  async _init() {
    // Локально YaGames.init() не отвечает вне окна Яндекса, поэтому используем заглушку
    if (this.isLocal) {
      console.log('[SDK] Running locally on localhost -> using Local Mock');
      return;
    }

    if (typeof window.YaGames !== 'undefined') {
      try {
        // Запас 8 секунд, чтобы игра не зависла, если запущена не на Яндексе
        this.ysdk = await withTimeout(window.YaGames.init(), 8000);

        // Язык определяем при запуске (требование модерации)
        try {
          this.lang = this.ysdk.environment.i18n.lang || 'ru';
        } catch (e) {}

        try {
          this.player = await withTimeout(this.ysdk.getPlayer({ scopes: false }), 3000);
        } catch (e) {}
      } catch (e) {
        console.warn('[SDK] Init bypassed:', e);
      }
    }
  }

    // Геймплей идёт или стоит (требование Яндекса п. 1.19): start во время игры, stop при сворачивании и во время рекламы
  gameplayStart() {
    try {
      const api = this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI;
      if (api && !this._playing) { this._playing = true; api.start(); }
    } catch (e) {}
  }

  gameplayStop() {
    try {
      const api = this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI;
      if (api && this._playing) { this._playing = false; api.stop(); }
    } catch (e) {}
  }

  // Сообщаем платформе, что игра загружена и можно играть (вызывать после загрузки сохранения)
  gameReady() {
    try {
      if (this.ysdk && this.ysdk.features && this.ysdk.features.LoadingAPI) {
        this.ysdk.features.LoadingAPI.ready();
      }
    } catch (e) {}
  }

  canShowFullscreenAd() {
    return typeof this.ysdk?.adv?.showFullscreenAdv === 'function';
  }

  showFullscreenAd(callbacks) {
    try {
      this.ysdk.adv.showFullscreenAdv({ callbacks });
    } catch (error) {
      callbacks.onError(error);
    }
  }

  // Реклама с наградой. callbacks: onOpen, onRewarded, onClose, onError.
  // Без SDK (локальный тест) награда выдаётся сразу по клику, чтобы можно было проверить механику.
  showRewarded(cb) {
    const adv = this.ysdk && this.ysdk.adv;
    if (!adv || typeof adv.showRewardedVideo !== 'function') {
      console.log('[SDK] no ysdk -> rewarded stub: reward is granted immediately');
      if (cb.onRewarded) cb.onRewarded();
      if (cb.onClose) cb.onClose();
      return;
    }
    try {
      adv.showRewardedVideo({
        callbacks: {
          onOpen: () => cb.onOpen && cb.onOpen(),
          onRewarded: () => cb.onRewarded && cb.onRewarded(),
          onClose: () => cb.onClose && cb.onClose(),
          onError: (e) => cb.onError && cb.onError(e),
        },
      });
    } catch (e) {
      if (cb.onError) cb.onError(e);
    }
  }

  async saveData(data) {
    try {
      localStorage.setItem('pixel_farm_save', JSON.stringify(data));
    } catch (e) {}

    if (this.player && this.cloudLoaded) {
      try {
        await this.player.setData(data, true);
      } catch (e) {}
    }
  }

  async loadData() {
    if (this.player) {
      try {
        const cloudData = await withTimeout(this.player.getData(), 3500);
        this.cloudLoaded = true;
        if (cloudData && Object.keys(cloudData).length > 0) return cloudData;
      } catch (e) {}
    }

    try {
      const local = localStorage.getItem('pixel_farm_save');
      if (local) return JSON.parse(local);
    } catch (e) {}

    return null;
  }
}

export const sdk = new YandexSDK();
