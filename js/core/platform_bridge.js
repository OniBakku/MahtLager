/* Шлюз к нативной платформе: Android WebView / Capacitor / Google Play Billing.
   В браузере все методы работают как безопасные заглушки, поэтому игра
   не зависит от наличия нативной обёртки.

   Варианты нативной стороны:
   1) Capacitor: window.Capacitor + плагины App, Haptics, (опц.) плагин биллинга,
      зарегистрированный как Capacitor.Plugins.Billing.
   2) Собственный Android WebView: Java-объект, добавленный через
      addJavascriptInterface(..., "AndroidBridge") с методами
      vibrate(ms), exitApp(), purchase(productId, callbackId), restorePurchases(callbackId).
      Ответы приходят в window.__platformCallback(callbackId, jsonString),
      аппаратная кнопка «Назад» — вызовом window.__platformBack(). */

const cap = window.Capacitor;
const android = window.AndroidBridge;

const pending = new Map();
let cbSeq = 0;
let backHandler = null;

window.__platformCallback = (id, json) => {
  const resolve = pending.get(id);
  if (!resolve) return;
  pending.delete(id);
  let result;
  try { result = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { result = { ok: false, error: 'bad-json' }; }
  resolve(result);
};
window.__platformBack = () => { if (backHandler) backHandler(); };

function callAndroid(method, ...args) {
  return new Promise(resolve => {
    const id = 'cb' + (++cbSeq);
    pending.set(id, resolve);
    try { android[method](...args, id); }
    catch (e) { pending.delete(id); resolve({ ok: false, error: String(e) }); }
  });
}

/** Будущие товары Google Play (идентификаторы задаются в Play Console). */
export const PRODUCTS = Object.freeze({
  FULL_VERSION: 'full_version',
  POINTS_PACK_SMALL: 'points_pack_small',
});

export const platform = {
  name: cap?.getPlatform?.() || (android ? 'android-webview' : 'web'),
  isNative: !!(cap?.isNativePlatform?.() || android),
  isAndroid: (cap?.getPlatform?.() === 'android') || !!android,

  vibrate(ms = 25) {
    try {
      if (cap?.Plugins?.Haptics) { cap.Plugins.Haptics.impact({ style: 'LIGHT' }); return; }
      if (android?.vibrate) { android.vibrate(ms); return; }
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) { /* ignore */ }
  },

  /** Аппаратная кнопка «Назад» Android. */
  onBackButton(handler) {
    backHandler = handler;
    try { cap?.Plugins?.App?.addListener?.('backButton', () => handler()); } catch (e) { /* ignore */ }
  },

  exitApp() {
    try {
      if (cap?.Plugins?.App?.exitApp) return cap.Plugins.App.exitApp();
      if (android?.exitApp) return android.exitApp();
    } catch (e) { /* ignore */ }
  },

  /** Покупка в Google Play. Возвращает { ok, productId, token?, error? }. */
  async purchase(productId) {
    if (cap?.Plugins?.Billing?.purchase) {
      try { return await cap.Plugins.Billing.purchase({ productId }); } catch (e) { return { ok: false, error: String(e) }; }
    }
    if (android?.purchase) return callAndroid('purchase', productId);
    return { ok: false, productId, error: 'billing-unavailable' };
  },

  async restorePurchases() {
    if (cap?.Plugins?.Billing?.restore) {
      try { return await cap.Plugins.Billing.restore(); } catch (e) { return { ok: false, error: String(e) }; }
    }
    if (android?.restorePurchases) return callAndroid('restorePurchases');
    return { ok: false, purchases: [], error: 'billing-unavailable' };
  },

  /** Полноэкранный режим в браузере (вызывать по жесту пользователя). */
  requestFullscreen() {
    if (this.isNative) return;
    const el = document.documentElement;
    try { if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {}); } catch (e) { /* ignore */ }
  },
};
