/*
 * hls.js по требованию, один на страницу: сколько бы плееров его ни ждали, скрипт с адреса хозяина грузится один раз.
 * Хозяин подключил hls.js сам (window.Hls уже есть) — берём его. Скрипт не загрузился — следующий запрос пробует
 * снова. Пусть адрес меняется вместе с файлом: браузер закеширует его надолго.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const HLS_LOADING = Object.create(null);

const loadHls = (url) => {
  if (window.Hls) return Promise.resolve(window.Hls);
  if (!url) return Promise.reject(new Error("AsoPlayer: no hls.js address"));
  if (!HLS_LOADING[url]) {
    HLS_LOADING[url] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const fail = (message) => {
        delete HLS_LOADING[url];
        script.remove();
        reject(new Error(message));
      };
      script.src = url;
      script.onload = () => (window.Hls ? resolve(window.Hls) : fail("AsoPlayer: hls.js did not define Hls"));
      script.onerror = () => fail("AsoPlayer: hls.js did not load");
      document.head.appendChild(script);
    });
  }
  return HLS_LOADING[url];
};
