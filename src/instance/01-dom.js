/*
 * Экземпляр, часть 1: жизнь и события, словарь, разметка в корне и её элементы, источники и путь показа HLS, общее
 * состояние, destroy(). Все части экземпляра — тело одной функции createInstance(root, options) (src/manifest.json),
 * у каждого плеера своё состояние. Таймеры экземпляра — те же setTimeout, setInterval и clearTimeout, но через life:
 * destroy() снимает их все; слушатели корня, документа, окна и видео — через on() по той же причине. Кнопки меню
 * качества и скорости пересоздаются и уходят вместе с разметкой — их слушатели прямо на них (части 5 и 10).
 * События, сказанные до конца create(), хозяин получает сразу после него — подписаться раньше он не может.
 * Поток HLS, который браузер сам не играет (Firefox, Chrome и Edge без своего HLS), играет hls.js с адреса хозяина
 * (options.hls.url, часть 14); нет адреса или MSE — надпись, что поток здесь не сыграть, и больше ничего.
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
  const lives = life();
  const setTimeout = lives.timeout, setInterval = lives.interval, clearTimeout = lives.clear, on = lives.on;
  const doc = root.ownerDocument;
  const t = dictionary(options.lang);
  const events = emitter();
  const queued = [];
  let live = false, dead = false;
  const emit = (name, data) => {
    if (dead) return;
    if (live) events.emit(name, data);
    else queued.push([name, data]);
  };
  // Классы состояния корня — их снимает destroy()
  const STATES = ["is-playing", "is-controls-hidden", "is-muted", "is-fixed-volume", "is-own-screen", "is-narrow"];
  const el = mount(root, t);
  const { video, start, shot, controls, toggle, seek, mute, volumeRange, qualityWrap, qualityBtn, qualityMenu,
    fullscreen, pip, native, ripple, speedWrap, speedBtn, speedMenu } = el;
  const timeText = el.time;
  const destroy = () => {
    if (dead) return;
    dead = true;
    lives.end();
    events.clear();
    try {
      video.pause();
      video.removeAttribute("src");
      video.load();
    } catch (_) {}
    unmount(root, STATES);
  };
  const player = { on: events.on, once: events.once, off: events.off, destroy };
  // Источники: [{url, label, type, backup}] — качества, первый стартовый; type — file или hls (нет — по адресу: путь
  // .m3u8 — hls); backup — запасной адрес (часть 15). Объекты хозяина не меняются: у экземпляра свои копии
  const text = (value) => (typeof value === "string" ? value : "");
  const hlsPath = (url) => {
    try { return new URL(url, doc.baseURI).pathname.toLowerCase().endsWith(".m3u8"); } catch (_) { return false; }
  };
  const sources = (Array.isArray(options.sources) ? options.sources : [])
    .filter((item) => item && typeof item.url === "string" && item.url)
    .map((item) => ({ url: item.url, label: text(item.label), backup: text(item.backup),
      hls: item.type === "hls" || (item.type !== "file" && hlsPath(item.url)) }));
  if (typeof options.poster === "string" && options.poster) video.poster = options.poster;
  // hls.js с адреса хозяина играет, где есть MSE с H.264 и AAC, — так же проверяет и Hls.isSupported()
  const hlsSrc = options.hls && typeof options.hls.url === "string" ? options.hls.url : "";
  const hlsCan = () => {
    const mse = window.MediaSource || window.ManagedMediaSource;
    return !!(hlsSrc && mse && mse.isTypeSupported && mse.isTypeSupported('video/mp4; codecs="avc1.42E01E,mp4a.40.2"'));
  };
  const viaHls = sources.length > 0 && sources.every((item) => item.hls)
    && !video.canPlayType("application/vnd.apple.mpegurl");
  if (viaHls && !hlsCan()) {
    el.note.textContent = t.unsupported;
    el.note.hidden = false;
    start.classList.add("is-hidden");
    controls.hidden = true;
    shot.hidden = true;
    return player;
  }
  let controlsTimer = 0;
  let seeking = false;
  let currentQuality = 0;
  // Показ восстанавливается (часть 13): позиция ещё не вернулась — время и прогресс хозяину не идут
  let restoring = false;
  // Зритель хочет показ: его ставят ▶ и пауза зрителя (часть 3), а не пауза браузера после сбоя (часть 13)
  let wantPlay = false;
  // Точка возврата (часть 13): последняя секунда показа или точка перемотки; длительность — последняя известная
  let lastTime = 0;
  let knownLength = 0;
