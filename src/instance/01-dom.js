/*
 * Экземпляр, часть 1: жизнь и события, словарь, разметка в корне и её элементы, источники, общее состояние,
 * destroy(). Все части экземпляра — тело одной функции createInstance(root, options) (src/manifest.json), у каждого
 * плеера своё состояние. Таймеры экземпляра — те же setTimeout, setInterval и clearTimeout, но через life: destroy()
 * снимает их все; слушатели корня, документа, окна и видео — через on() по той же причине. Кнопки меню качества и
 * скорости пересоздаются и уходят вместе с разметкой — их слушатели прямо на них (части 5 и 10).
 * События, сказанные до конца create(), хозяин получает сразу после него — подписаться раньше он не может.
 * controls: false — без своих кнопок: только видео, плашки и события (нажатия, клавиши и панель — у хозяина).
 * crossorigin — только по настройке: с ним видео с чужого адреса без заголовков CORS не играет вовсе, без него снимок
 * такого кадра отвечает not_allowed (часть 12). Источник берётся, если его тип есть и здесь играет (sources/types.js);
 * не сыграть ни один — надпись вместо ▶ и панели, хозяину failed (unsupported, часть 18).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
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
  const STATES = ["is-playing", "is-controls-hidden", "is-muted", "is-fixed-volume", "is-own-screen", "is-fullscreen",
    "is-narrow", "is-tight", "is-cramped"];
  const el = mount(root, t);
  const { video, start, corner, shot, controls, toggle, seek, mute, volumeRange, qualityWrap, qualityBtn, qualityMenu,
    fullscreen, pip, native, ripple, speedWrap, speedBtn, speedMenu } = el;
  const timeText = el.time;
  const bare = options.controls === false;
  if (bare) [corner, start, ripple, controls, el.tip, el.level].forEach((node) => node.remove());
  if (options.crossorigin === "anonymous" || options.crossorigin === "use-credentials") {
    video.setAttribute("crossorigin", options.crossorigin);
  }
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
  // Источники: [{url, label, type, backup}] — качества, первый стартовый; type — имя типа (нет — по адресу: путь
  // .m3u8 — hls, иначе file); backup — запасной адрес (часть 15). Объекты хозяина не меняются: у экземпляра свои копии,
  // kind — тип источника
  const text = (value) => (typeof value === "string" ? value : "");
  const listed = (list) => (Array.isArray(list) ? list : [])
    .filter((item) => item && typeof item.url === "string" && item.url);
  const playable = (item) => {
    try { return item.kind.supported(item, video, options) !== false; } catch (_) { return false; }
  };
  const pick = (list) => listed(list).map((item) => {
    const source = { url: item.url, label: text(item.label), backup: text(item.backup), type: text(item.type) };
    source.kind = typeOf(source);
    return source;
  }).filter((item) => item.kind && playable(item));
  const sources = pick(options.sources);
  if (typeof options.poster === "string" && options.poster) video.poster = options.poster;
  let controlsTimer = 0;
  let seeking = false;
  let currentQuality = 0;
  // Поток здесь не сыграть (часть 18): надпись вместо ▶ и панели
  let unsupported = false;
  // Показ восстанавливается (часть 13): позиция ещё не вернулась — время и прогресс хозяину не идут
  let restoring = false;
  // Зритель хочет показ: его ставят ▶ и пауза зрителя (часть 3), а не пауза браузера после сбоя (часть 13)
  let wantPlay = false;
  // Точка возврата (часть 13): последняя секунда показа или точка перемотки; длительность — последняя известная
  let lastTime = 0;
  let knownLength = 0;
