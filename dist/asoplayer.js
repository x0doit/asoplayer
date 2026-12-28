/*! AsoPlayer 0.1.2 | Copyright © 2026 Чепела Даниэль Максимович (x0doit) | https://github.com/x0doit/asoplayer | LICENSE */
const AsoPlayer = (function () {
"use strict";
const VERSION = "0.1.2";

// shared/life.js
const life = () => {
  const timers = new Set(), intervals = new Set(), ends = [];
  let over = false;
  return {
    timeout(fn, ms) {
      if (over) return 0;
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    },
    interval(fn, ms) {
      if (over) return 0;
      const id = setInterval(fn, ms);
      intervals.add(id);
      return id;
    },
    clear(id) {
      if (timers.delete(id)) clearTimeout(id);
      else if (intervals.delete(id)) clearInterval(id);
    },
    on(target, type, fn, options) {
      if (over) return;
      target.addEventListener(type, fn, options);
      ends.push(() => target.removeEventListener(type, fn, options));
    },
    add(fn) {
      if (over) fn();
      else ends.push(fn);
    },
    end() {
      if (over) return;
      over = true;
      timers.forEach((id) => clearTimeout(id));
      intervals.forEach((id) => clearInterval(id));
      timers.clear();
      intervals.clear();
      ends.splice(0).reverse().forEach((fn) => {
        try { fn(); } catch (_) {}
      });
    },
  };
};

// shared/emitter.js
const emitter = () => {
  let map = Object.create(null);
  const off = (name, fn) => {
    if (map[name]) map[name] = map[name].filter((entry) => entry.fn !== fn);
  };
  const add = (name, fn, once) => {
    if (typeof fn !== "function") throw new TypeError("AsoPlayer: an event handler must be a function");
    (map[name] = map[name] || []).push({ fn, once });
    return () => off(name, fn);
  };
  const emit = (name, data) => {
    (map[name] || []).slice().forEach((entry) => {
      if (!map[name] || map[name].indexOf(entry) < 0) return;
      if (entry.once) off(name, entry.fn);
      try {
        entry.fn(data);
      } catch (err) {
        setTimeout(() => { throw err; }, 0);
      }
    });
  };
  return {
    on: (name, fn) => add(name, fn, false),
    once: (name, fn) => add(name, fn, true),
    off,
    emit,
    clear: () => { map = Object.create(null); },
  };
};

// shared/time.js
const fmt = (value) => {
  value = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  const h = Math.floor(value / 3600);
  const m = Math.floor((value % 3600) / 60);
  const ss = String(value % 60).padStart(2, "0");
  return h ? h + ":" + String(m).padStart(2, "0") + ":" + ss : m + ":" + ss;
};

const spoken = (value, t) => {
  value = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  const h = Math.floor(value / 3600), m = Math.floor((value % 3600) / 60), s = value % 60;
  const parts = [];
  if (h) parts.push(h + " " + plural(h, t.hours));
  if (m) parts.push(m + " " + plural(m, t.minutes));
  if (s || !parts.length) parts.push(s + " " + plural(s, t.seconds));
  return parts.join(" ");
};

// shared/i18n/ru.js
const RU = {
  play: "Смотреть",
  continue: "Продолжить",
  toggle: "Пауза или воспроизведение",
  seek: "Перемотка",
  mute: "Выключить звук",
  unmute: "Включить звук",
  volume: "Громкость",
  speed: "Скорость",
  quality: "Качество",
  auto: "Авто",
  fullscreen: "Во весь экран",
  skipOpening: "Пропустить опенинг",
  skipEnding: "Пропустить эндинг",
  skip: "Пропустить",
  nextEpisode: "Следующая серия",
  exitFullscreen: "Свернуть",
  pip: "Картинка в картинке",
  shot: "Сделать скриншот",
  native: "Плеер iPhone",
  nativeTitle: "Системный плеер видео",
  level: "Громкость {n}\u00a0%",
  levelOff: "Звук выключен",
  step: "{sign}{n} с",
  of: "из",
  hours: ["час", "часа", "часов"],
  minutes: ["минута", "минуты", "минут"],
  seconds: ["секунда", "секунды", "секунд"],
  decimal: ",",
  offline: "Нет сети",
  recovering: "Восстанавливаем видео…",
  failed: "Видео не загрузилось",
  serverDown: "Нет связи с сервером",
  unsupported: "Этот браузер не воспроизводит такой поток. Откройте видео в Chrome, Edge или Safari.",
  shotNotReady: "Кадр еще не готов. Запустите видео и попробуйте снова.",
  shotNotAllowed: "Источник не разрешил снять кадр из видео.",
  shotBlank: "Кадр еще не отрисовался. Запустите видео и попробуйте снова.",
};

// shared/i18n/en.js
const EN = {
  play: "Play",
  continue: "Continue",
  toggle: "Play or pause",
  seek: "Seek",
  mute: "Mute",
  unmute: "Unmute",
  volume: "Volume",
  speed: "Speed",
  quality: "Quality",
  auto: "Auto",
  fullscreen: "Fullscreen",
  skipOpening: "Skip opening",
  skipEnding: "Skip ending",
  skip: "Skip",
  nextEpisode: "Next episode",
  exitFullscreen: "Exit fullscreen",
  pip: "Picture-in-picture",
  shot: "Take a screenshot",
  native: "iPhone player",
  nativeTitle: "System video player",
  level: "Volume {n}%",
  levelOff: "Sound off",
  step: "{sign}{n} s",
  of: "of",
  hours: ["hour", "hours"],
  minutes: ["minute", "minutes"],
  seconds: ["second", "seconds"],
  decimal: ".",
  offline: "No connection",
  recovering: "Restoring the video…",
  failed: "The video did not load",
  serverDown: "No connection to the server",
  unsupported: "This browser cannot play this stream. Open the video in Chrome, Edge or Safari.",
  shotNotReady: "The frame is not ready yet. Start the video and try again.",
  shotNotAllowed: "The source does not allow capturing frames from the video.",
  shotBlank: "The frame has not been drawn yet. Start the video and try again.",
};

// shared/i18n/lang.js
const LANGS = { ru: RU, en: EN };

const dictionary = (lang) => {
  if (lang && typeof lang === "object") return Object.assign({}, RU, lang);
  return LANGS[lang] || RU;
};

const fill = (text, values) => String(text).replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));

const plural = (n, forms) => {
  if (!Array.isArray(forms)) return String(forms);
  if (forms.length < 3) return n === 1 ? forms[0] : forms[forms.length - 1];
  const tens = n % 100, ones = n % 10;
  if (ones === 1 && tens !== 11) return forms[0];
  return ones >= 2 && ones <= 4 && (tens < 12 || tens > 14) ? forms[1] : forms[2];
};

// skin/markup.js
const SVG_NS = "http://www.w3.org/2000/svg";
const PATHS = {
  pip: "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5h-2V6H5v12h6v2H5a2 2 0 0 1-2-2V6Zm10 7h8v7h-8v-7Z",
  shot: "M9 4h6l1.6 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.4L9 4Zm3 5a4 4 0 1 0 0 8 4"
    + " 4 0 0 0 0-8Zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z",
  play: "M8 5.6v12.8a1 1 0 0 0 1.53.85l10.2-6.4a1 1 0 0 0 0-1.7L9.53 4.75A1 1 0 0 0 8 5.6Z",
  pause: "M7 5h3.5v14H7V5Zm6.5 0H17v14h-3.5V5Z",
  sound: "M4 9v6h4l5 4V5L8 9H4Zm12.2-1.2-1.4 1.4A4 4 0 0 1 16 12a4 4 0 0 1-1.2 2.8l1.4 1.4A6 6 0 0 0 18 12a6 6 0 0"
    + " 0-1.8-4.2Zm2.8-2.8-1.4 1.4A8 8 0 0 1 20 12a8 8 0 0 1-2.4 5.6L19 19a10 10 0 0 0 3-7 10 10 0 0 0-3-7Z",
  muted: "M4 9v6h4l5 4V5L8 9H4Zm14.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7"
    + " 2.7 1.4-1.4-2.7-2.7Z",
  enter: "M4 4h6v2H6v4H4V4Zm10 0h6v6h-2V6h-4V4ZM4 14h2v4h4v2H4v-6Zm14 0h2v6h-6v-2h4v-4Z",
  exit: "M8 4h2v6H4V8h4V4Zm6 0h2v4h4v2h-6V4ZM4 14h6v6H8v-4H4v-2Zm10 0h6v2h-4v4h-2v-6Z",
  native: "M10.5 9.2v5.6l4.3-2.8-4.3-2.8Z",
  ripple: "M3 3.2v15.6c0 .9 1 1.4 1.7.9L15 12.1v6.7c0 .9 1 1.4 1.7.9l10.6-7.8a1.1 1.1 0 0 0 0-1.8L16.7 2.3C16 1.8"
    + " 15 2.3 15 3.2v6.7L4.7 2.3C4 1.8 3 2.3 3 3.2Z",
};
const icon = (name, viewBox = "0 0 24 24", ...before) => ["svg", { class: "ap-icon ap-icon-" + name, viewBox,
  "aria-hidden": "true" }, ...before, ["path", { fill: "currentColor", d: PATHS[name] }]];

/** Разметка плеера деревом узлов; t — словарь экземпляра. */
const skin = (t) => [
  ["video", { ref: "video", playsinline: "", preload: "metadata" }],
  ["div", { ref: "note", role: "status", hidden: "" }],
  ["button", { ref: "start", type: "button", "aria-label": t.play }, ["span", {}]],
  ["div", { ref: "corner" },
    ["button", { ref: "native", type: "button", title: t.nativeTitle, hidden: "" },
      icon("native", "0 0 24 24", ["rect", { x: "6.5", y: "2.5", width: "11", height: "19", rx: "2.8", fill: "none",
        stroke: "currentColor", "stroke-width": "2" }]), t.native],
    ["button", { ref: "pip", type: "button", "aria-label": t.pip, title: t.pip, hidden: "" }, icon("pip")],
    ["button", { ref: "shot", type: "button", "aria-label": t.shot, title: t.shot }, icon("shot")]],
  ["div", { ref: "ripple", "aria-hidden": "true", hidden: "" }, icon("ripple", "0 0 30 22")],
  ["div", { ref: "controls" },
    ["button", { ref: "toggle", type: "button", "aria-label": t.toggle }, icon("play"), icon("pause")],
    ["input", { ref: "seek", type: "range", min: "0", max: "1000", value: "0", step: "1", "aria-label": t.seek }],
    ["div", { ref: "time" }, "0:00 / 0:00"],
    ["div", { ref: "volume" },
      ["button", { ref: "mute", type: "button", "aria-label": t.mute }, icon("sound"), icon("muted")],
      ["input", { ref: "volumeRange", type: "range", min: "0", max: "100", value: "100", step: "1",
        "aria-label": t.volume }]],
    ["div", { ref: "speedWrap" },
      ["button", { ref: "speedBtn", type: "button", "aria-label": t.speed }, "1×"],
      ["div", { ref: "speedMenu", role: "menu" }]],
    ["div", { ref: "qualityWrap" },
      ["button", { ref: "qualityBtn", type: "button", "aria-label": t.quality }, t.auto],
      ["div", { ref: "qualityMenu", role: "menu" }]],
    ["button", { ref: "fullscreen", type: "button", "aria-label": t.fullscreen }, icon("enter"), icon("exit")]],
  ["div", { ref: "tip", "aria-hidden": "true", hidden: "" }],
  ["div", { ref: "level", role: "status", hidden: "" }],
  ["div", { ref: "recover", role: "status", hidden: "" }],
];

const refClass = (ref) => "ap-" + ref.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

/** Узел дерева в DOM документа doc; ссылки по ref — в refs. */
const build = (doc, spec, refs, svg) => {
  if (typeof spec === "string") return doc.createTextNode(spec);
  const tag = spec[0], props = spec[1];
  const inSvg = svg || tag === "svg";
  const node = inSvg ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
  const classes = [props.ref && refClass(props.ref), props.class].filter(Boolean);
  if (props.ref) refs[props.ref] = node;
  if (classes.length) node.setAttribute("class", classes.join(" "));
  Object.keys(props).forEach((name) => {
    if (name !== "ref" && name !== "class") node.setAttribute(name, props[name]);
  });
  for (let i = 2; i < spec.length; i++) node.appendChild(build(doc, spec[i], refs, inSvg));
  return node;
};

// Корни с плеером: true — tabindex поставил плеер (клавиши ловит корень, щелчок по видео должен давать ему фокус)
const MOUNTED = new WeakMap();

/** Готовая разметка в корне — элементы по ref (классы ap-<ref>); не на русском или не хватает узла — null. */
const adopt = (root, t) => {
  if (!root.hasAttribute("data-asoplayer-markup") || t !== RU) return null;
  const refs = {};
  const found = (spec) => typeof spec === "string" || ((!spec[1].ref
    || !!(refs[spec[1].ref] = root.querySelector("." + refClass(spec[1].ref)))) && spec.slice(2).every(found));
  return skin(t).every(found) ? refs : null;
};

/** Разметка в корень (его прежнее содержимое уходит; готовая — остаётся, adopt); ответ — элементы по ref. */
const mount = (root, t) => {
  if (MOUNTED.has(root)) throw new Error("AsoPlayer: the element already holds a player, destroy() it first");
  const ready = adopt(root, t);
  const refs = ready || {};
  const nodes = ready ? [] : skin(t).map((spec) => build(root.ownerDocument, spec, refs, false));
  root.removeAttribute("data-asoplayer-markup");
  MOUNTED.set(root, !root.hasAttribute("tabindex"));
  if (MOUNTED.get(root)) root.setAttribute("tabindex", "-1");
  root.classList.add("asoplayer");
  if (ready) return refs;
  root.textContent = "";
  nodes.forEach((node) => root.appendChild(node));
  return refs;
};

/** Корень — как до mount: пустой, без класса плеера и его состояний (states), без своего tabindex. */
const unmount = (root, states) => {
  root.textContent = "";
  root.classList.remove("asoplayer", ...states);
  if (MOUNTED.get(root)) root.removeAttribute("tabindex");
  MOUNTED.delete(root);
};

// sources/loader.js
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

// sources/types.js
const TYPES = [];
const never = () => false;

const sourceType = (name, spec) => {
  if (typeof name !== "string" || !name) throw new TypeError("AsoPlayer.sourceType: name must be a string");
  if (!spec || typeof spec.attach !== "function") {
    throw new TypeError("AsoPlayer.sourceType: attach must be a function");
  }
  const own = (key, fallback) => (typeof spec[key] === "function" ? spec[key] : fallback);
  const type = { name, attach: spec.attach, test: own("test", never), supported: own("supported", () => true),
    native: own("native", never) };
  const at = TYPES.findIndex((item) => item.name === name);
  if (at >= 0) TYPES.splice(at, 1);
  TYPES.unshift(type);
};

// Тип источника: по имени type; без type — первый, чей test подошёл, иначе file. Неизвестное имя — типа нет
const typeOf = (source) => {
  if (source.type) return TYPES.find((item) => item.name === source.type) || null;
  return TYPES.find((item) => {
    try { return item.test(source) === true; } catch (_) { return false; }
  }) || TYPES.find((item) => item.name === "file") || null;
};

const fileType = {
  attach(video, url) {
    video.src = url;
    try { video.load(); } catch (_) {}
    return { destroy() {} };
  },
  native: () => true,
};
sourceType("file", fileType);

const HLS_MIME = "application/vnd.apple.mpegurl";
const mseCan = () => {
  const mse = window.MediaSource || window.ManagedMediaSource;
  return !!(mse && mse.isTypeSupported && mse.isTypeSupported('video/mp4; codecs="avc1.42E01E,mp4a.40.2"'));
};
// Запас hls.js, с: вперёд в показе (у hls.js без предела — до 600 с), до первого пуска (один кусок), назад
const hlsSetting = (options, key, fallback) => {
  const value = options.hls ? Number(options.hls[key]) : NaN;
  return value > 0 ? value : fallback;
};

sourceType("hls", {
  test(source) {
    try { return new URL(source.url, document.baseURI).pathname.toLowerCase().endsWith(".m3u8"); } catch (_) {
      return false;
    }
  },
  supported: (source, video, options) => !!video.canPlayType(HLS_MIME)
    || !!(options.hls && typeof options.hls.url === "string" && options.hls.url && mseCan()),
  native: (source, video) => !!video.canPlayType(HLS_MIME),
  // Свой HLS браузера (Safari, Chrome) — как файл. Иначе hls.js: новый плеер на каждый источник, с секунды возврата —
  // лишний кусок с начала не качается; до первого пуска — один кусок (как preload="metadata"), в показе — запас
  attach(video, url, ctx) {
    if (video.canPlayType(HLS_MIME)) return fileType.attach(video, url);
    const ahead = hlsSetting(ctx.options, "ahead", 60);
    let hls = null, gone = false;
    const onPlay = () => { if (hls) hls.config.maxMaxBufferLength = ahead; };
    video.addEventListener("play", onPlay);
    loadHls(ctx.options.hls && ctx.options.hls.url).then((Hls) => {
      if (gone) return;
      if (!Hls.isSupported()) return ctx.fail("source");
      hls = new Hls({
        startPosition: ctx.start > 0 ? ctx.start : -1,
        maxMaxBufferLength: ctx.wanted ? ahead : hlsSetting(ctx.options, "idle", 1),
        backBufferLength: hlsSetting(ctx.options, "back", 90),
        enableInterstitialPlayback: false,
      });
      hls.on(Hls.Events.FRAG_LOADED, () => { if (!gone) ctx.data(); });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (gone || !data || !data.fatal) return;
        const types = Hls.ErrorTypes;
        ctx.fail(data.type === types.NETWORK_ERROR ? "network" : data.type === types.MEDIA_ERROR ? "media" : "source");
      });
      hls.loadSource(url);
      hls.attachMedia(video);
    }, () => { if (!gone) ctx.fail("network"); });
    return {
      destroy() {
        gone = true;
        video.removeEventListener("play", onPlay);
        if (hls) hls.destroy();
        hls = null;
      },
    };
  },
});

// frame/protocol.js
const PROTOCOL = 1;
const FRAME_EVENTS = ["ready", "play", "pause", "playing", "waiting", "ended", "timeupdate", "durationchange",
  "seeking", "volumechange", "ratechange", "qualitychange", "controls", "snapshot", "snapshoterror", "contextmenu",
  "fullscreenrequest", "pointerdown", "recovering", "recovered", "refresh", "refreshwish", "refreshcancel", "check",
  "failed", "panelchange"];
const FRAME_COMMANDS = ["pause", "toggle", "seek", "setVolume", "setMuted", "setRate", "setQuality", "setSources",
  "refuse", "serverDown", "serverUp", "requestFullscreen", "exitFullscreen", "fullscreenState", "togglePip", "press"];
const FRAME_ASKS = ["play", "snapshot"];
const PLAYER_STATES = ["idle", "loading", "playing", "paused", "recovering", "failed", "ended"];

const isFrameMessage = (data) => !!data && typeof data === "object" && data.asoplayer === PROTOCOL
  && typeof data.type === "string" && typeof data.name === "string";

/** Состояние плеера для страницы — те же геттеры, что у плеера (instance/17-api.js) */
const frameState = (player) => ({ time: player.time, duration: player.duration, paused: player.paused,
  ended: player.ended, volume: player.volume, muted: player.muted, rate: player.rate, quality: player.quality,
  qualities: player.qualities, state: player.state, can: player.can, version: player.version, panel: player.panel });

/** Место панели: три конечных числа — копия, иначе null (панели нет) */
const readPanel = (raw) => (raw && typeof raw === "object" && [raw.right, raw.bottom, raw.height].every(
  (value) => typeof value === "number" && Number.isFinite(value)) ? { right: raw.right, bottom: raw.bottom,
  height: raw.height } : null);

function createInstance(root, options) {
// instance/01-dom.js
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

// instance/02-time.js
  // Время хозяину — по событиям видео и раз в секунду (часть 6); длительность 0 — ещё неизвестна
  const sendTime = () => {
    syncProgress();  // полоса — и во время восстановления: там точка возврата (часть 13)
    if (restoring) return;  // позиция ещё не вернулась: ноль после загрузки затёр бы прогресс
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const time = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    emit("timeupdate", { time, duration });
  };
  // Позиция и длительность для полосы и клавиш: пока показ восстанавливается (часть 13), у видео метаданных нет —
  // точка возврата и последняя известная длительность
  const shownTime = () => (restoring ? lastTime : Number.isFinite(video.currentTime) ? video.currentTime : 0);
  const shownDuration = () => {
    if (Number.isFinite(video.duration) && video.duration > 0) return video.duration;
    return restoring ? knownLength : 0;
  };
  // Перемотка зрителя и хозяина. Пока показ восстанавливается или метаданных нет, seeking может не быть — точку
  // возврата пишем сами: туда часть 13 и вернёт («Продолжить с», пересозданный плеер)
  const seekVideo = (time) => {
    if (restoring || video.readyState < 1) lastTime = time;
    try { video.currentTime = time; } catch (_) {}
  };
  const syncProgress = () => {
    const duration = shownDuration();
    const time = shownTime();
    if (!seeking) {
      seek.value = duration > 0 ? String(Math.min(1000, Math.max(0, Math.round(time / duration * 1000)))) : "0";
    }
    timeText.textContent = fmt(time) + " / " + fmt(duration);
    setSpokenTime(time, duration);
  };
  // Перемотка по слову хозяина: не дальше длины − 1 с, панель видна миг
  const seekTo = (time) => {
    if (!Number.isFinite(time) || time < 0) return;
    const duration = shownDuration();
    seekVideo(duration > 0 ? Math.min(time, Math.max(0, duration - 1)) : time);
    syncProgress();
    showControls();
  };

// instance/03-play.js
  const showStart = () => {
    if (video.paused && !video.ended && !restoring && !unsupported) start.classList.remove("is-hidden");
  };
  const hideStart = () => start.classList.add("is-hidden");
  const syncToggle = () => {
    // Text glyphs like U+25B6 render as colour emoji on phones; the icons are SVG.
    // Пока показ восстанавливается (часть 13), значок — по желанию зрителя: видео стоит на паузе браузера
    const playing = restoring ? wantPlay : !video.paused && !video.ended;
    root.classList.toggle("is-playing", playing);
    if (!playing) {
      root.classList.remove("is-controls-hidden");
      clearTimeout(controlsTimer);
    }
  };
  // Открыто меню качества или скорости (части 5 и 10): панель не прячется, клавиши плеера молчат
  const menuOpen = () => qualityWrap.classList.contains("is-open") || speedWrap.classList.contains("is-open");
  const fitMenu = (menu) => {
    menu.style.gridTemplateColumns = "";
    const edge = root.getBoundingClientRect().left + 4;
    for (let columns = 2; columns <= menu.children.length && menu.scrollHeight > menu.clientHeight + 1; columns++) {
      menu.style.gridTemplateColumns = "repeat(" + columns + ", auto)";
      if (menu.getBoundingClientRect().left < edge) {  // шире плеера: столбцом меньше, остальное — прокруткой
        menu.style.gridTemplateColumns = columns > 2 ? "repeat(" + (columns - 1) + ", auto)" : "";
        return;
      }
    }
  };
  // Вылезает ли панель за поля: «Во весь экран» — последняя кнопка, она не прячется. scrollWidth тут не годится:
  // Chrome не считает в нём правое поле панели
  const panelOver = () => {
    const pad = parseFloat(doc.defaultView.getComputedStyle(controls).paddingRight) || 0;
    return fullscreen.getBoundingClientRect().right > controls.getBoundingClientRect().right - pad + 0.5;
  };
  const cornerOver = () => corner.scrollWidth > corner.clientWidth + 1 || corner.offsetLeft < 8;
  // Шаги, пока панель не влезет: кнопки и отступы уже (.is-tight); скорость — в угол к снимку и PiP, а не влезает
  // и там — прячется; последнее — без кнопки качества, полосе — сколько осталось (.is-cramped). Каждый раз с начала:
  // плеер мог стать шире
  const stepPanel = () => {
    root.classList.remove("is-tight", "is-cramped");
    speedWrap.classList.remove("is-hidden");
    if (speedWrap.parentNode !== controls) controls.insertBefore(speedWrap, qualityWrap);
    if (!controls.offsetWidth || !panelOver()) return;  // панели не видно (плеер скрыт) — мерить нечего
    root.classList.add("is-tight");
    if (!panelOver()) return;
    if (!speedWrap.hidden) {
      corner.appendChild(speedWrap);
      if (cornerOver()) {
        controls.insertBefore(speedWrap, qualityWrap);
        speedWrap.classList.add("is-hidden");
        speedWrap.classList.remove("is-open");
      }
    }
    if (!panelOver()) return;
    root.classList.add("is-cramped");
    qualityWrap.classList.remove("is-open");
  };
  // ▶ посередине не должен лечь на угол, плашку восстановления и панель (поле 4 px). Первый размер, что влезает; нет
  // такого — ▶ нет: пускают кнопка на панели, щелчок мышью по видео и пробел. Меряется раскладка (offset*), а не
  // прямоугольники на экране: панель и угол, пока видео идёт, уезжают через transform
  const START_SIZES = [72, 56, 52, 48, 44];
  const fitStart = () => {
    const cx = root.clientWidth / 2, cy = root.clientHeight / 2;
    const clear = (half) => (node) => !node.offsetWidth || cx + half <= node.offsetLeft
      || cx - half >= node.offsetLeft + node.offsetWidth || cy + half <= node.offsetTop
      || cy - half >= node.offsetTop + node.offsetHeight;
    const size = START_SIZES.filter((side) => [controls, corner, el.recover].every(clear(side / 2 + 4)))[0];
    start.style.transform = size && size < START_SIZES[0] ? "scale(" + size / START_SIZES[0] + ")" : "";
    start.style.visibility = size ? "" : "hidden";
  };
  // Место панели кнопкам поверх видео (page/skips.js): px от правого и нижнего края корня и высота, по раскладке
  // (transform, которым панель уезжает, не в счёт); панели нет или она скрыта — null. Хозяину — panelchange, только
  // когда числа поменялись
  let panelBox = null;
  const measurePanel = () => {
    const box = !bare && controls.offsetWidth ? { right: root.clientWidth - controls.offsetLeft - controls.offsetWidth,
      bottom: root.clientHeight - controls.offsetTop - controls.offsetHeight, height: controls.offsetHeight } : null;
    if (box === panelBox || (box && panelBox && box.right === panelBox.right && box.bottom === panelBox.bottom
      && box.height === panelBox.height)) return;
    panelBox = box;
    emit("panelchange", readPanel(box));
  };
  // Панель, потом ▶: ему место — между ней и углом; потом её место — кнопкам поверх видео
  const fitPanel = () => {
    if (bare) return;
    stepPanel();
    fitStart();
    measurePanel();
  };
  const scheduleControlsHide = (delay = 4000) => {
    clearTimeout(controlsTimer);
    if (!bare && !video.paused && !video.ended) {
      controlsTimer = setTimeout(() => {
        if (!video.paused && !video.ended && !menuOpen()) {
          root.classList.add("is-controls-hidden");
        }
      }, delay);
    }
  };
  const showControls = () => {
    root.classList.remove("is-controls-hidden");
    scheduleControlsHide();
  };
  const startPlay = () => {
    if (playAfterRefusal()) return Promise.resolve();  // часть 16: после отказа ▶, пробел и клик — «Продолжить»
    if (!sources.length) return Promise.reject(new DOMException("AsoPlayer: nothing to play", "NotSupportedError"));
    wantPlay = true;
    hideStart();
    if (restoring) {  // пустит часть 13, когда позиция вернётся; ждём хозяина — ему тоже (часть 16)
      wished();
      syncToggle();
      return Promise.resolve();
    }
    const p = video.play();
    scheduleControlsHide();
    if (!p || typeof p.then !== "function") return Promise.resolve();
    return p.catch((err) => {
      showStart();
      throw err;
    });
  };
  const tryPlay = () => { startPlay().catch(() => {}); };
  const togglePlay = () => {
    // Пока показ восстанавливается (часть 13), видео на паузе браузера: решает желание зрителя, а не video.paused
    if (restoring ? !wantPlay : video.paused || video.ended) tryPlay();
    else {
      wantPlay = false;
      wished();
      video.pause();
      syncToggle();
    }
    showControls();
  };
  // Пауза по слову хозяина (pause(), часть 17) — та же пауза зрителя
  const pauseNow = () => { if (restoring ? wantPlay : !video.paused) togglePlay(); };

// instance/04-volume.js
  const syncVolume = () => {
    volumeRange.value = String(Math.round((video.muted ? 0 : video.volume) * 100));
    root.classList.toggle("is-muted", video.muted || video.volume <= 0);
    mute.setAttribute("aria-label", video.muted || video.volume <= 0 ? t.unmute : t.mute);
  };
  if (typeof options.volume === "number" && options.volume >= 0 && options.volume <= 1) video.volume = options.volume;
  if (options.muted === true) video.muted = true;
  syncVolume();
  const toggleMute = () => {
    video.muted = !video.muted;
    if (!video.muted && video.volume <= 0) video.volume = 0.75;
    syncVolume();
    showControls();
  };
  const setVolume = (value) => {
    const volume = Number(value);
    if (!Number.isFinite(volume)) return;
    video.volume = Math.min(1, Math.max(0, volume));
    syncVolume();
  };
  const setMuted = (muted) => {
    video.muted = !!muted;
    syncVolume();
  };
  on(mute, "click", toggleMute);
  on(volumeRange, "input", () => {
    const value = Math.min(100, Math.max(0, Number(volumeRange.value) || 0)) / 100;
    video.volume = value;
    video.muted = value <= 0;
    syncVolume();
    showControls();
  });

// instance/05-quality.js
  const closeQuality = () => {
    if (!qualityWrap.classList.contains("is-open")) return;
    qualityWrap.classList.remove("is-open");
    scheduleControlsHide();
  };
  const renderQuality = () => {
    qualityMenu.textContent = "";
    qualityWrap.classList.toggle("is-disabled", !sources.length);
    fitPanel();  // часть 3: без источника кнопки качества нет — панели места больше
    if (!sources.length) return;
    const current = sources[currentQuality];
    qualityBtn.textContent = current && current.label ? current.label : t.auto;
    if (sources.length <= 1) return;
    sources.forEach((item, index) => {
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = item.label || t.auto;
      button.className = index === currentQuality ? "is-active" : "";
      button.addEventListener("click", () => selectQuality(index));
      qualityMenu.appendChild(button);
    });
    fitMenu(qualityMenu);
  };
  const selectQuality = (index) => {
    const item = sources[index];
    if (!item || !item.url) return;
    currentQuality = index;
    renderQuality();
    closeQuality();
    reloadQuality();  // часть 14: тем же путём, что и восстановление, — с позиции и без нуля хозяину
    emit("qualitychange", { label: item.label });
    showControls();
  };
  const setQuality = (label) => {
    const index = sources.findIndex((item) => item.label === label);
    if (index >= 0 && index !== currentQuality) selectQuality(index);
  };
  renderQuality();
  on(qualityBtn, "click", () => {
    if (sources.length <= 1) return;
    qualityWrap.classList.toggle("is-open");
    root.classList.remove("is-controls-hidden");
    fitMenu(qualityMenu);
    if (qualityWrap.classList.contains("is-open")) clearTimeout(controlsTimer);
    else scheduleControlsHide();
  });
  on(doc, "pointerdown", (event) => {
    if (!qualityWrap.contains(event.target)) closeQuality();
  }, true);

// instance/06-input.js
  on(start, "click", tryPlay);
  if (options.snapshot === false) shot.hidden = true;
  on(shot, "click", () => {
    captureScreenshot().then((frame) => emit("snapshot", frame),
      (err) => emit("snapshoterror", { code: err.code, message: err.message }));
    showControls();
  });
  on(toggle, "click", togglePlay);
  if (!bare) on(video, "click", () => { if (!touched()) togglePlay(); });
  on(seek, "input", () => {
    const duration = shownDuration();
    if (duration > 0) seekVideo(duration * (Number(seek.value) || 0) / 1000);
    showControls();
  });
  on(seek, "pointerdown", () => { seeking = true; });
  on(seek, "pointerup", () => { seeking = false; syncProgress(); });
  on(seek, "change", () => { seeking = false; syncProgress(); });
  // Движение и нажатие показывают панель; палец по видео правит ею сам (часть 11), и события мыши вслед за тапом тоже
  const wake = (event) => {
    if (event.target !== video || (event.pointerType !== "touch" && !touched())) showControls();
  };
  on(root, "mousemove", wake, true);
  on(root, "pointermove", wake, true);
  on(root, "focusin", showControls, true);
  on(root, "pointerdown", (event) => {
    if (event.button !== 0) return;
    wake(event);
    emit("pointerdown");
  }, true);
  if (options.contextmenu === "host") {
    on(root, "contextmenu", (event) => {
      event.preventDefault();
      emit("contextmenu", { x: event.clientX, y: event.clientY });
    }, true);
  }
  on(video, "loadedmetadata", sendTime);
  on(video, "durationchange", sendTime);
  on(video, "canplay", () => { sendTime(); if (video.paused) showStart(); });
  on(video, "timeupdate", sendTime);
  on(video, "volumechange", () => {
    syncVolume();
    emit("volumechange", { volume: video.volume, muted: video.muted });
  });
  on(video, "playing", () => { hideStart(); syncToggle(); scheduleControlsHide(); emit("playing"); });
  on(video, "play", () => { syncToggle(); scheduleControlsHide(); emit("play"); });
  on(video, "pause", () => { syncToggle(); emit("pause"); showStart(); });
  on(video, "ended", () => emit("ended"));
  on(video, "waiting", () => emit("waiting"));
  let toldDuration = 0, toldRate = video.playbackRate;
  on(video, "durationchange", () => {
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0 || duration === toldDuration) return;
    toldDuration = duration;
    emit("durationchange", { duration });
  });
  on(video, "seeking", () => { if (!restoring) emit("seeking", { time: shownTime() }); });
  on(video, "ratechange", () => {
    if (restoring || video.playbackRate === toldRate) return;
    toldRate = video.playbackRate;
    emit("ratechange", { rate: toldRate });
  });
  on(video, "error", () => {
    if (recoverFromError()) return;  // часть 13: показ возвращается сам
    showStart();
    root.classList.remove("is-controls-hidden");
  });
  setInterval(sendTime, 1000);

// instance/07-screen.js
  const hostScreen = options.fullscreen === "host";
  let pageFullscreen = false;
  let pageOwn = false;
  let askTimer = 0;
  const screenSized = () => {
    const box = root.getBoundingClientRect();
    return Math.abs(box.height - screen.height) < 8 && box.width > screen.width / 2;
  };
  const ownFullscreen = () => {
    if (!doc.fullscreenElement && root.requestFullscreen) root.requestFullscreen().catch(() => {});
  };
  const toggleFullscreen = () => {
    const full = doc.fullscreenElement;
    if (full && (!hostScreen || full === root)) {
      doc.exitFullscreen && doc.exitFullscreen();
    } else if (!root.requestFullscreen && video.webkitEnterFullscreen && !pageOwn) {
      video.webkitEnterFullscreen();
    } else if (!hostScreen) {
      ownFullscreen();
    } else {
      const leaving = pageFullscreen || screenSized();
      emit("fullscreenrequest");
      clearTimeout(askTimer);
      if (!leaving) askTimer = setTimeout(() => { if (!screenSized()) ownFullscreen(); }, 600);
    }
    showControls();
  };
  // Во весь экран сейчас: корень (или блок с ним) раскрыт браузером, или хозяин сказал, что раскрыл свою карточку
  const screenOn = () => pageFullscreen || (!!doc.fullscreenElement && doc.fullscreenElement.contains(root));
  const requestFullscreen = () => { if (!screenOn()) toggleFullscreen(); };
  const exitFullscreen = () => {
    if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) video.webkitExitFullscreen();
    else if (screenOn()) toggleFullscreen();
  };
  on(fullscreen, "click", toggleFullscreen);
  if (!bare) on(video, "dblclick", () => { if (!touched()) toggleFullscreen(); });
  // Свой экран хозяина — «Плеер iPhone»; любой полный экран — «Свернуть»
  const syncScreen = () => {
    const own = pageFullscreen && pageOwn, full = screenOn();
    root.classList.toggle("is-own-screen", own);
    root.classList.toggle("is-fullscreen", full);
    native.hidden = !(own && typeof video.webkitEnterFullscreen === "function");
    fullscreen.setAttribute("aria-label", full ? t.exitFullscreen : t.fullscreen);
  };
  on(doc, "fullscreenchange", syncScreen);
  // Ответ хозяина в режиме host: раскрыл ли он карточку (on), свой ли это экран (own), не смог ли (failed)
  const fullscreenState = (state) => {
    pageFullscreen = !!state && state.on === true;
    pageOwn = !!state && state.own === true;
    clearTimeout(askTimer);
    if (state && state.failed === true) ownFullscreen();
    syncScreen();
  };
  on(native, "click", () => {
    try { video.webkitEnterFullscreen(); } catch (_) {}  // метаданных ещё нет — Safari откажет, панель останется
    showControls();
  });
  // Узкий плеер (до 700 px: без времени и громкости), шаги тесной панели (часть 3), высота меню и их столбцы — по
  // размеру корня: кадр брал их у своего окна, а плеер на странице — лишь её часть. Высота — и углу: туда уходит
  // скорость
  if (typeof ResizeObserver === "function") {
    const sized = new ResizeObserver(() => {
      root.classList.toggle("is-narrow", root.clientWidth <= 700);
      controls.style.setProperty("--ap-player-height", root.clientHeight + "px");
      corner.style.setProperty("--ap-player-height", root.clientHeight + "px");
      fitPanel();
      fitMenu(qualityMenu);
      fitMenu(speedMenu);
    });
    sized.observe(root);
    lives.add(() => sized.disconnect());
  }
  const pipApi = doc.pictureInPictureEnabled === true && typeof video.requestPictureInPicture === "function";
  const pipWebkit = !pipApi && typeof video.webkitSetPresentationMode === "function"
    && typeof video.webkitSupportsPresentationMode === "function"
    && video.webkitSupportsPresentationMode("picture-in-picture");
  pip.hidden = !(pipApi || pipWebkit) || options.pip === false;
  const togglePip = () => {
    if (pipApi && doc.pictureInPictureElement) doc.exitPictureInPicture().catch(() => {});
    else if (pipApi) video.requestPictureInPicture().catch(() => {});
    else if (pipWebkit) {
      const pipOn = video.webkitPresentationMode === "picture-in-picture";
      video.webkitSetPresentationMode(pipOn ? "inline" : "picture-in-picture");
    }
    showControls();
  };
  on(pip, "click", togglePip);

// instance/08-keys.js
  const KEYS = {
    ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight", ArrowUp: "ArrowUp", ArrowDown: "ArrowDown", " ": "Space",
  };
  const CODES = { KeyF: "KeyF", KeyM: "KeyM" };
  // На delta секунд от показанного времени, в пределах видео (стрелки и двойной тап, часть 11)
  const stepBy = (delta) => {
    const duration = shownDuration();
    const time = shownTime() + delta;
    seekVideo(Math.max(0, duration > 0 ? Math.min(time, duration - 1) : time));
    syncProgress();
  };
  const pressKey = (key) => {
    if (key === "Space") { togglePlay(); return; }
    if (key === "KeyF") { toggleFullscreen(); return; }
    if (key === "KeyM") { toggleMute(); showLevel(); return; }
    if (key === "ArrowUp" || key === "ArrowDown") { stepVolume(key === "ArrowUp" ? 1 : -1); return; }
    stepBy(key === "ArrowRight" ? 5 : -5);
    root.classList.remove("is-controls-hidden");
    scheduleControlsHide(1500);
  };
  if (!bare) on(root, "keydown", (event) => {
    const key = KEYS[event.key] || CODES[event.code];
    if (!key || event.ctrlKey || event.metaKey || event.altKey || menuOpen()) return;
    if (event.repeat && (key === "KeyF" || key === "KeyM")) return;  // зажатая F не мигает полным экраном
    // Ползунок громкости стрелками меняет громкость — его родное дело
    if (key.indexOf("Arrow") === 0 && event.target === volumeRange) return;
    event.preventDefault();
    pressKey(key);
  });
  // Клавиша от хозяина: только из списка выше
  const press = (key) => {
    if (Object.values(KEYS).includes(key) || Object.values(CODES).includes(key)) pressKey(key);
  };

// instance/09-tip.js
  const tip = el.tip;
  const level = el.level;
  // Ползунок input range: его середина ходит от края до края минус половина ширины ползунка с каждой стороны
  const THUMB = 16;
  let levelTimer = 0;
  // Время полосы словами: «4 минуты 35 секунд из 20 минут»; длительности нет (прямой эфир) — только текущее
  const setSpokenTime = (time, duration) => {
    seek.setAttribute("aria-valuetext", duration > 0 ? spoken(time, t) + " " + t.of + " " + spoken(duration, t)
      : spoken(time, t));
  };
  const knownDuration = shownDuration;  // пока показ восстанавливается (часть 13) — последняя известная длительность
  // Доля полосы под точкой x: 0 — начало, 1 — конец
  const fractionAt = (x) => {
    const rect = seek.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - rect.left - THUMB / 2) / Math.max(1, rect.width - THUMB)));
  };
  // Подсказка над полосой: время, куда приведёт нажатие (полоса шагает по 1/1000 длительности); место — от корня
  // (внутри его рамки), у его краёв не вылезает; длительности нет — подсказки нет
  const showTip = (fraction) => {
    const duration = knownDuration();
    if (!duration) { tip.hidden = true; return; }
    const rect = seek.getBoundingClientRect();
    const box = root.getBoundingClientRect();
    tip.textContent = fmt(duration * Math.round(Math.min(1, Math.max(0, fraction)) * 1000) / 1000);
    tip.hidden = false;
    const half = tip.offsetWidth / 2;
    const x = rect.left - box.left - root.clientLeft + THUMB / 2 + fraction * Math.max(1, rect.width - THUMB);
    tip.style.left = Math.min(root.clientWidth - half - 4, Math.max(half + 4, x)) + "px";
    tip.style.top = (rect.top - box.top - root.clientTop - 8) + "px";
  };
  const hideTip = () => { tip.hidden = true; };
  // Мышь — время точки под курсором; палец и перетаскивание — время ползунка, пока его тянут
  on(seek, "pointermove", (event) => {
    if (seeking) showTip(Number(seek.value) / 1000);
    else if (event.pointerType === "mouse") showTip(fractionAt(event.clientX));
  });
  on(seek, "input", () => { if (seeking) showTip(Number(seek.value) / 1000); });
  on(seek, "pointerleave", () => { if (!seeking) hideTip(); });
  on(seek, "pointerup", (event) => { if (event.pointerType !== "mouse") hideTip(); });
  on(seek, "pointercancel", hideTip);
  on(seek, "change", () => { if (!seek.matches(":hover")) hideTip(); });
  // Громкость ±5 % от слышимой (выключенный звук — 0): вверх из «выключено» включает звук, вниз до нуля — выключает
  const stepVolume = (dir) => {
    const heard = video.muted ? 0 : video.volume;
    const next = Math.min(1, Math.max(0, Math.round((heard + dir * 0.05) * 100) / 100));
    video.volume = next;
    video.muted = next <= 0;
    syncVolume();
    showLevel();
  };
  // Слышимая громкость на миг сверху — после ↑ и ↓ и клавиши M (часть 8)
  const showLevel = () => {
    const heard = video.muted ? 0 : video.volume;
    level.textContent = heard > 0 ? fill(t.level, { n: Math.round(heard * 100) }) : t.levelOff;
    level.hidden = false;
    clearTimeout(levelTimer);
    levelTimer = setTimeout(() => { level.hidden = true; }, 1000);
    root.classList.remove("is-controls-hidden");
    scheduleControlsHide(1500);
  };

// instance/10-speed.js
  const goodRate = (value) => Number.isFinite(value) && value >= 0.25 && value <= 4;
  const SPEEDS = options.speeds === false ? [] : !Array.isArray(options.speeds) ? [0.5, 0.75, 1, 1.25, 1.5, 2]
    : options.speeds.filter((value, i, all) => goodRate(value) && all.indexOf(value) === i);
  speedWrap.hidden = !SPEEDS.length;
  // «1,25×»: дробь — знаком словаря
  const speedLabel = (value) => String(Math.round(value * 100) / 100).replace(".", t.decimal) + "×";
  const renderSpeed = () => {
    const now = video.playbackRate;
    speedBtn.textContent = speedLabel(now);
    speedMenu.textContent = "";
    SPEEDS.forEach((value) => {
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = speedLabel(value);
      button.className = value === now ? "is-active" : "";
      button.addEventListener("click", () => selectSpeed(value));
      speedMenu.appendChild(button);
    });
    fitMenu(speedMenu);
  };
  const closeSpeed = () => {
    if (!speedWrap.classList.contains("is-open")) return;
    speedWrap.classList.remove("is-open");
    scheduleControlsHide();
  };
  // Скорость — видео сейчас и восстановлению: после загрузки источника оно ставит rate (часть 14)
  const setRate = (value) => {
    if (!goodRate(value)) return;
    rate = value;
    video.playbackRate = value;
    renderSpeed();
  };
  const selectSpeed = (value) => {
    setRate(value);
    closeSpeed();
    showControls();
  };
  on(speedBtn, "click", () => {
    speedWrap.classList.toggle("is-open");
    root.classList.remove("is-controls-hidden");
    fitMenu(speedMenu);
    if (speedWrap.classList.contains("is-open")) clearTimeout(controlsTimer);
    else scheduleControlsHide();
  });
  on(doc, "pointerdown", (event) => {
    if (!speedWrap.contains(event.target)) closeSpeed();
  }, true);
  on(video, "ratechange", renderSpeed);
  renderSpeed();

// instance/11-touch.js
  const TAP_STEP = 10;  // с за тап
  const TAP_GAP = 300;  // мс: второй тап позже — уже не двойной
  const TAP_SLOP = 12;  // px: палец ушёл дальше — это не тап
  const RIPPLE_MS = 700;  // столько подсказка видна после последнего тапа
  let touchedAt = -Infinity;
  let tapDown = null;  // где палец коснулся видео
  let lastTap = null;  // прошлый тап: время, край (−1 слева, 1 справа, 0 посередине), спрятана ли была панель
  let tapRun = null;  // перемотка тапами: край, сумма и таймер подсказки
  const touched = () => performance.now() - touchedAt < 800;
  const panelHidden = () => root.classList.contains("is-controls-hidden");
  // Спрятать панель — только пока видео идёт и меню закрыты
  const setPanel = (hidden) => {
    if (!hidden || video.paused || video.ended || menuOpen()) { showControls(); return; }
    clearTimeout(controlsTimer);
    root.classList.add("is-controls-hidden");
  };
  const tapSeek = (side) => {
    stepBy(side * TAP_STEP);
    if (!tapRun || tapRun.side !== side) {
      if (tapRun) clearTimeout(tapRun.timer);
      tapRun = { side, total: 0, timer: 0 };
    }
    tapRun.total += TAP_STEP;
    ripple.classList.toggle("is-back", side < 0);
    ripple.classList.toggle("is-fwd", side > 0);
    ripple.setAttribute("data-step", fill(t.step, { sign: side < 0 ? "−" : "+", n: tapRun.total }));
    ripple.hidden = false;
    clearTimeout(tapRun.timer);
    tapRun.timer = setTimeout(() => { ripple.hidden = true; tapRun = null; }, RIPPLE_MS);
  };
  on(video, "pointerdown", (event) => {
    if (event.pointerType === "touch") tapDown = { x: event.clientX, y: event.clientY };
  });
  on(video, "pointercancel", () => { tapDown = null; });
  on(video, "pointerup", (event) => {
    if (bare || event.pointerType !== "touch") return;  // без своих кнопок тапы — хозяину
    touchedAt = performance.now();
    const from = tapDown;
    tapDown = null;
    if (!from || Math.abs(event.clientX - from.x) > TAP_SLOP || Math.abs(event.clientY - from.y) > TAP_SLOP) return;
    const box = root.getBoundingClientRect();
    const x = (event.clientX - box.left) / (box.width || 1);
    const side = x < 0.4 ? -1 : x > 0.6 ? 1 : 0;
    const twin = !!lastTap && touchedAt - lastTap.at < TAP_GAP && lastTap.side === side;
    if (side && (twin || (tapRun && tapRun.side === side))) {
      if (twin) setPanel(lastTap.hidden);  // первый тап двойного панель трогал — как было до него
      lastTap = null;
      tapSeek(side);
      return;
    }
    lastTap = { at: touchedAt, side, hidden: panelHidden() };
    setPanel(!lastTap.hidden);
  });
  // Громкость из страницы не меняется — ползунка нет
  const volumeProbe = doc.createElement("video");
  volumeProbe.volume = 0.5;
  root.classList.toggle("is-fixed-volume", volumeProbe.volume !== 0.5);

// instance/12-shot.js
  const shotError = (code, message) => Object.assign(new Error(message), { code });
  const waitForDrawableFrame = (item) => new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try { item.removeEventListener("loadeddata", finish); } catch (_) {}
      resolve();
    };
    try {
      if (item.readyState < 2) item.addEventListener("loadeddata", finish, { once: true });
      if (typeof item.requestVideoFrameCallback === "function") item.requestVideoFrameCallback(finish);
    } catch (_) {}
    requestAnimationFrame(() => requestAnimationFrame(finish));
    setTimeout(finish, 450);
  });
  const canvasLooksEmpty = (canvas) => {
    const probe = doc.createElement("canvas");
    const width = Math.min(24, Math.max(1, canvas.width));
    const height = Math.min(24, Math.max(1, canvas.height));
    probe.width = width;
    probe.height = height;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(canvas, 0, 0, width, height);
    const data = ctx.getImageData(0, 0, width, height).data;
    let alpha = 0;
    for (let i = 3; i < data.length; i += 4) alpha += data[i];
    return alpha < width * height * 8;
  };
  const drawViaImageCapture = async (item) => {
    try {
      if (!item.captureStream || !window.ImageCapture) return null;
      const stream = item.captureStream();
      const track = stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
      if (!track) return null;
      try {
        const bitmap = await new ImageCapture(track).grabFrame();
        const canvas = doc.createElement("canvas");
        canvas.width = bitmap.width || item.videoWidth;
        canvas.height = bitmap.height || item.videoHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        if (bitmap.close) bitmap.close();
        return canvasLooksEmpty(canvas) ? null : canvas;
      } finally {
        try { track.stop(); } catch (_) {}
      }
    } catch (_) {
      return null;
    }
  };
  const makeFrameCanvas = async (item) => {
    await waitForDrawableFrame(item);
    const canvas = doc.createElement("canvas");
    canvas.width = item.videoWidth;
    canvas.height = item.videoHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("canvas unavailable");
    ctx.drawImage(item, 0, 0, canvas.width, canvas.height);
    if (canvasLooksEmpty(canvas)) {
      const fallback = await drawViaImageCapture(item);
      if (fallback) return fallback;
      throw new Error("blank frame");
    }
    return canvas;
  };
  const canvasToDataUrl = (canvas) => new Promise((resolve, reject) => {
    if (canvas.toBlob && window.FileReader) {
      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error("empty blob")); return; }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("reader failed"));
        reader.readAsDataURL(blob);
      }, "image/png");
    } else {
      try { resolve(canvas.toDataURL("image/png")); } catch (err) { reject(err); }
    }
  });
  const captureScreenshot = async () => {
    if (!video.videoWidth || !video.videoHeight) throw shotError("not_ready", t.shotNotReady);
    try {
      const canvas = await makeFrameCanvas(video);
      const dataUrl = await canvasToDataUrl(canvas);
      return { dataUrl, width: canvas.width, height: canvas.height, time: Number(video.currentTime) || 0 };
    } catch (err) {
      const name = err && err.name ? String(err.name) : "";
      throw name === "SecurityError" ? shotError("not_allowed", t.shotNotAllowed) : shotError("blank", t.shotBlank);
    }
  };

// instance/13-recover.js
  const recoverPlate = el.recover;
  const RETRY_DELAYS = [1000, 3000, 6000];
  const STALL_MS = 15000;
  const START_MS = 45000;  // до первого показа: медленный первый ответ сервера видео
  const SHOWN_RETRY_MS = 20000;  // попытке 1 у плеера, что показывал: источник только что отдавал
  const HEALTHY_MS = 60000;
  let attempts = 0, decodeRetried = false, pending = null, started = false, shown = false, recovery = false;
  let progressAt = performance.now(), restoreStarted = 0, healthySince = 0, retryTimer = 0, rate = video.playbackRate;
  let waitingOnline = false, waitingServer = false, reloadAsked = false, refused = false;
  // Плашка сверху посередине; кнопки угла под ней не видны — в узком плеере она легла бы на них
  const plate = (text) => {
    recoverPlate.textContent = text;
    recoverPlate.hidden = !text;
    corner.classList.toggle("is-hidden", !!text);
    if (!bare) fitStart();  // плашка — тоже над ▶ (часть 3)
  };
  const recovering = (reason) => {
    recovery = true;
    emit("recovering", { reason, attempt: attempts });
  };
  const recovered = () => {
    if (!recovery) return;
    recovery = false;
    emit("recovered");
  };
  // Зависшее видео пошло само, пока ждём попытку (сеть вернулась, зритель перемотал): попытка не нужна
  const healed = () => {
    restoring = false;
    plate("");
    settled();
    syncToggle();
    sendTime();
    recovered();
  };
  // Позиция и движение показа. Пока источник грузится заново (pending), время идёт от нуля — не в счёт; счётчик
  // попыток — сначала после минуты показа
  on(video, "timeupdate", () => {
    if (pending || !Number.isFinite(video.currentTime)) return;
    const now = performance.now(), moved = video.currentTime !== lastTime;
    if (moved) progressAt = now;
    lastTime = video.currentTime;
    if (restoring && moved && !video.paused) healed();
    if (restoring) return;
    if (moved) started = shown = true;  // видео пошло после перемотки — снова 15 с
    if (!healthySince) healthySince = now;
    if (attempts && now - healthySince >= HEALTHY_MS) {
      attempts = 0;
      decodeRetried = false;
    }
  });
  // Перемотка — тоже позиция (во время восстановления её пишет и seekVideo, часть 2): туда и вернёмся. Часы зависания
  // — с её начала, и до первых данных после неё предел — как на старте
  on(video, "seeking", () => {
    if (!Number.isFinite(video.currentTime)) return;
    lastTime = video.currentTime;
    progressAt = performance.now();
    started = false;
  });
  on(video, "play", () => { wantPlay = true; });
  // Пауза браузера после сбоя (у Chrome — сразу за error) и при загрузке не в счёт; паузу зрителя ставит togglePlay
  on(video, "pause", () => { if (!restoring && !video.error) wantPlay = false; });  // и конец видео
  on(video, "playing", () => { started = shown = true; });
  on(video, "ratechange", () => { if (!restoring) rate = video.playbackRate; });
  on(video, "durationchange", () => {
    if (Number.isFinite(video.duration) && video.duration > 0) knownLength = video.duration;
  });
  // Данные приходят — не зависание, даже если позиция стоит: медленный первый байт, медленная сеть. У типов, что
  // грузят сами, — их data() (часть 14): progress при MSE браузеры шлют не все
  const dataCame = () => {
    progressAt = performance.now();
    if (restoring) restoreStarted = progressAt;
  };
  on(video, "progress", dataCame);
  // Без сети попытки не тратим и хозяину не пишем: плашка «Нет сети», с online — заново
  const offline = () => {
    if (navigator.onLine !== false) return false;
    if (!waitingOnline) {
      waitingOnline = true;
      restoring = true;
      plate(t.offline);
      recovering("offline");
      on(window, "online", () => {
        waitingOnline = false;
        plate(t.recovering);
        reloadSource();
      }, { once: true });
    }
    return true;
  };
  // Попытка. Тихо (stall: ни данных, ни ошибки) та же ссылка ещё раз не поможет: после попытки 1 — хозяину за
  // свежими, а плеер, ещё не показавший видео, просит его сразу; ошибки показа приходят сразу — им три
  const retry = (reason) => {
    clearTimeout(retryTimer);
    if (reloadAsked || refused || waitingServer || offline()) return;
    if (!shown && toBackup("retries")) return;
    if (attempts >= RETRY_DELAYS.length || (reason === "stall" && (attempts > 0 || !shown))) {
      return askPage("retries");
    }
    attempts++;
    recovering(reason);
    askCheck();
    restoring = true;
    restoreStarted = performance.now();
    plate(t.recovering);
    syncToggle();
    retryTimer = setTimeout(reloadSource, RETRY_DELAYS[attempts - 1]);
  };
  // Ошибка показа (из части 6): true — её взяли здесь. MediaError: 1 — прервали мы сами (смена источника), 2 — сеть,
  // 3 — разбор, 4 — источник не годится
  const recoverFromError = () => {
    const code = video.error ? video.error.code : 0;
    if (code === 1) return true;
    if (!sources.length) return false;
    if (code === 4 || (code === 3 && decodeRetried)) {
      askPage(code === 4 ? "source" : "decode");
      return true;
    }
    if (code === 3) decodeRetried = true;
    retry(code === 3 ? "decode" : "network");
    return true;
  };
  // Зависание меряем отметками времени: в фоновой вкладке таймеры прореживаются, а отметки — нет. Попытка, которая сама
  // не вернула показ за то же время, — тоже тихое зависание (retry молчит, пока ждём хозяина, сеть или после отказа)
  setInterval(() => {
    // 45 с — показу после загрузки и перемотки до первых данных и первой попытке плеера, что видео ещё не показывал;
    // 20 с — первой попытке после показа; дальше 15 с: сервер жив, видео стоит
    const now = performance.now();
    const limit = started || (restoring && attempts > 1) ? STALL_MS
      : restoring && attempts === 1 && shown ? SHOWN_RETRY_MS : START_MS;
    if (restoring) {
      if (now - restoreStarted >= limit) retry("stall");
      return;
    }
    if (!wantPlay || video.paused) {  // пауза — и конец видео, и ▶, которую браузер не пустил
      progressAt = now;
      return;
    }
    if (now - progressAt >= limit) retry("stall");
  }, 2000);

// instance/14-source.js
  let attached = null, current = null;
  const detach = () => {
    const was = attached;
    attached = current = null;
    if (was) { try { was.destroy(); } catch (_) {} }
  };
  lives.add(detach);
  const typeFailed = (kind) => {
    if (kind === "network") return retry("network");
    if (kind === "media") {
      if (video.error) return;
      if (decodeRetried) return askPage("decode");
      decodeRetried = true;
      return retry("decode");
    }
    askPage("source");
  };
  const setSource = (item) => {
    detach();
    const token = current = {};
    const mine = () => current === token && !dead;
    const ctx = {
      get start() { return lastTime > 0 ? lastTime : 0; },
      get wanted() { return wantPlay; },
      options,
      data() { if (mine()) dataCame(); },
      fail(kind) { if (mine()) typeFailed(kind); },
    };
    let handle = null, threw = false;
    try { handle = item.kind.attach(video, item.url, ctx); } catch (_) { threw = true; }
    const own = handle && typeof handle.destroy === "function" ? handle : null;
    if (current === token) attached = own;
    else if (own) { try { own.destroy(); } catch (_) {} }  // тип уже сам сказал о сбое, и источник сменился
    if (threw) ctx.fail("source");
  };
  // Загрузка, которую ждём, уже не вернёт показ: новый источник, пустой список хозяина или destroy()
  const dropPending = () => {
    if (!pending) return;
    video.removeEventListener("loadedmetadata", pending.loaded);
    video.removeEventListener("seeked", pending.restored);
    pending = null;
  };
  lives.add(dropPending);
  // Видео нет (пустой список хозяина): источник снят, показ стоит
  const stopSource = () => {
    dropPending();
    detach();
    restoring = recovery = false;
    try {
      video.removeAttribute("src");
      video.load();
    } catch (_) {}
  };
  // Тот же источник заново; позицию и желание зрителя берём, когда метаданные пришли: он мог перемотать или
  // поставить паузу. Скорость — как была (load() её сбрасывает), качество — текущее
  const reloadSource = () => {
    const item = sources[currentQuality] || sources[0];
    if (!item || !item.url) return askPage("no-source");
    dropPending();
    restoring = true;
    started = false;
    restoreStarted = performance.now();
    healthySince = 0;
    const restored = () => {
      video.removeEventListener("seeked", restored);
      pending = null;
      restoring = false;
      progressAt = performance.now();
      plate("");
      settled();
      if (wantPlay) tryPlay();
      else showStart();
      syncToggle();  // ▶, которую браузер не пустил, — значок паузы
      sendTime();
      recovered();
    };
    const loaded = () => {
      video.removeEventListener("loadedmetadata", loaded);
      video.playbackRate = rate;
      if (lastTime > 0) {
        video.addEventListener("seeked", restored);
        try { video.currentTime = lastTime; } catch (_) { restored(); }
      } else {
        restored();
      }
    };
    pending = { loaded, restored };
    video.addEventListener("loadedmetadata", loaded);
    setSource(item);
  };
  // Смена качества зрителем (часть 5): с позиции и без нуля хозяину; во время восстановления и после отказа — заново
  // сейчас (часть 16)
  const reloadQuality = () => {
    if (restoring) return restoreNow();
    if (Number.isFinite(video.currentTime) && video.currentTime > 0) lastTime = video.currentTime;
    reloadSource();
  };

// instance/15-backup.js
  let expiresAt = 0, viaBackup = true;
  // Новый список источников: срок его ссылок и переход на запасные адреса — заново
  const freshLinks = (expiresIn) => {
    const left = Number(expiresIn);
    expiresAt = left > 0 ? Date.now() + left * 1000 : 0;
    viaBackup = !sources.some((item) => item.backup);
  };
  freshLinks(options.expiresIn);
  // true — перешли на запасные адреса (показ заново с той же секунды); false — переходить некуда, незачем или срок
  // вышел
  const toBackup = (why) => {
    if (viaBackup || why === "decode" || why === "no-source") return false;
    if (expiresAt && Date.now() >= expiresAt) return false;
    viaBackup = true;
    sources.forEach((item) => { if (item.backup) item.url = item.backup; });
    attempts = 0;
    decodeRetried = false;
    recovering("backup");
    restoreNow();
    return true;
  };

// instance/16-host.js
  const SERVER_WAIT_MS = 30000;  // столько хозяин проверяет сервер; плеер ждёт его ещё SERVER_GRACE_MS
  const SERVER_GRACE_MS = 10000;
  let answerTimer = 0, serverTimer = 0, checked = false;
  // Хозяин отказал или молчит: «Видео не загрузилось» — на плашке сверху, кнопку она не заслоняет
  const giveUp = () => {
    refused = true;
    recovery = waitingServer = wantPlay = false;
    plate(t.failed);
    emit("failed", { reason: "load_failed", played: lastTime > 0 });
    start.setAttribute("aria-label", t.continue);
    start.classList.remove("is-hidden");
    syncToggle();
  };
  // Показ вернулся (часть 13) или пойдёт заново: просьба хозяину снимается, отказ, ожидание сервера и попытка — тоже
  const settled = () => {
    if (reloadAsked) emit("refreshcancel");
    [retryTimer, answerTimer, serverTimer].forEach(clearTimeout);
    reloadAsked = refused = waitingServer = checked = false;
    start.setAttribute("aria-label", t.play);
  };
  // Заново сейчас, с позиции: «Продолжить» после отказа, сервер снова отвечает, качество во время восстановления
  const restoreNow = () => {
    settled();
    hideStart();
    plate(t.recovering);
    reloadSource();
  };
  // ▶, пробел, клик по видео и «Продолжить» после отказа (startPlay, часть 3): заново, попытки — сначала
  const playAfterRefusal = () => {
    if (!refused) return false;
    attempts = 0;
    decodeRetried = false;
    wantPlay = true;
    recovering("continue");
    restoreNow();
    syncToggle();
    return true;
  };
  // Ссылки источника, видимо, не живы — хозяину: новые ссылки и продолжить с позиции. Хозяин молчит — через 10 с
  // сдаёмся сами
  const askPage = (why) => {
    if (reloadAsked || waitingServer || offline() || toBackup(why)) return;
    reloadAsked = restoring = true;
    plate(t.recovering);
    recovering(why);
    emit("refresh", { reason: why, time: lastTime, play: wantPlay,
      quality: sources[currentQuality] ? sources[currentQuality].label : "", rate });
    clearTimeout(answerTimer);
    answerTimer = setTimeout(giveUp, 10000);  // показ вернулся — таймер снят (settled)
  };
  // Новое желание зрителя (▶ или пауза, часть 3), пока показ не вернулся. Ждём хозяина — ему следом: новые ссылки
  // придут с ним; ждём сервер, а это ▶ — проверить его сразу, не дожидаясь очередной проверки
  const wished = () => {
    if (reloadAsked) emit("refreshwish", { play: wantPlay });
    else if (waitingServer && wantPlay) emit("check", { wait: SERVER_WAIT_MS });
  };
  // С первой попыткой (часть 13) — хозяину: проверить сервер, один раз за восстановление
  const askCheck = () => {
    if (checked) return;
    checked = true;
    emit("check", { wait: SERVER_WAIT_MS });
  };
  // Сервер не жив (так сказал хозяин — на проверку или вместо новых ссылок): попытки не тратим, ждём его «отвечает»;
  // не дождались — отказ
  const serverDown = () => {
    if (!restoring || refused || waitingServer) return;
    waitingServer = true;
    reloadAsked = false;  // просьба кончилась: хозяин ответил, что сервер не жив
    [retryTimer, answerTimer].forEach(clearTimeout);
    plate(t.serverDown);
    serverTimer = setTimeout(giveUp, SERVER_WAIT_MS + SERVER_GRACE_MS);
  };
  // Отказ — только на нашу просьбу, пока показ не вернулся: поздний не ставит «Видео не загрузилось» поверх видео
  const refuse = () => { if (reloadAsked) giveUp(); };
  const serverUp = () => { if (waitingServer) restoreNow(); };
  // Поток здесь не сыграть: надпись вместо ▶, панели и кнопок в углу; хозяину — failed (unsupported)
  const setUnsupported = (on) => {
    unsupported = on;
    el.note.textContent = on ? t.unsupported : "";
    el.note.hidden = !on;
    controls.hidden = corner.hidden = on;
    measurePanel();
    if (!on) {
      fitPanel();  // панель снова видна: место под кнопки считается заново (часть 3)
      return;
    }
    hideStart();
    emit("failed", { reason: "unsupported", played: false });
  };
  // Новые ссылки (ответ на refresh) или другое видео: с секунды at (нет — с позиции), игра — play (нет — как хотел
  // зритель), качество — та же подпись, если она есть в списке; попытки, запасные адреса и срок ссылок — сначала.
  // Показ был сломан — плашка «Восстанавливаем видео…» до его возвращения; пустой список — видео нет
  const setSources = (list, how) => {
    const opts = how && typeof how === "object" ? how : {};
    const label = sources[currentQuality] ? sources[currentQuality].label : "";
    const broken = recovery || reloadAsked || refused || waitingServer || waitingOnline;
    sources.splice(0, sources.length, ...pick(list));
    const index = sources.findIndex((item) => item.label === label);
    currentQuality = index >= 0 ? index : 0;
    renderQuality();
    freshLinks(opts.expiresIn);
    attempts = 0;
    decodeRetried = shown = started = reloadAsked = false;  // ответ хозяина: refreshcancel не нужен
    settled();
    if (Number.isFinite(opts.at) && opts.at >= 0) lastTime = opts.at;
    else if (!restoring && Number.isFinite(video.currentTime)) lastTime = video.currentTime;
    if (typeof opts.play === "boolean") wantPlay = opts.play;
    if (!broken) knownLength = 0;
    if (!sources.length) {
      stopSource();
      plate("");
      setUnsupported(listed(list).length > 0);
      return syncToggle();
    }
    setUnsupported(false);
    hideStart();
    plate(broken ? t.recovering : "");
    if (sources[currentQuality].label !== label) emit("qualitychange", { label: sources[currentQuality].label });
    reloadSource();
    syncToggle();
  };
  // Хозяину — видна ли панель (скрыта она, только пока видео идёт). Сначала — как есть, дальше — при каждой смене
  if (!bare && typeof MutationObserver === "function") {
    let controlsShown = null;
    const sendControls = () => {
      const classes = root.classList;
      const shownNow = !(classes.contains("is-playing") && classes.contains("is-controls-hidden"));
      if (shownNow === controlsShown) return;
      controlsShown = shownNow;
      emit("controls", { shown: shownNow });
    };
    const watch = new MutationObserver(sendControls);
    watch.observe(root, { attributes: true, attributeFilter: ["class"] });
    lives.add(() => watch.disconnect());
    sendControls();
  }

// instance/17-api.js
  const alive = (command) => (...args) => (dead ? undefined : command(...args));
  const player = {
    on: events.on,
    once: events.once,
    off: events.off,
    destroy,
    play: () => (dead ? Promise.reject(new DOMException("AsoPlayer: the player is destroyed", "AbortError"))
      : startPlay()),
    pause: alive(pauseNow),
    toggle: alive(togglePlay),
    seek: alive(seekTo),
    setVolume: alive(setVolume),
    setMuted: alive(setMuted),
    setRate: alive((value) => setRate(Number(value))),
    setQuality: alive(setQuality),
    setSources: alive(setSources),
    refuse: alive(refuse),
    serverDown: alive(serverDown),
    serverUp: alive(serverUp),
    snapshot: () => captureScreenshot(),
    requestFullscreen: alive(requestFullscreen),
    exitFullscreen: alive(exitFullscreen),
    fullscreenState: alive(fullscreenState),
    togglePip: alive(togglePip),
    press: alive(press),
    get time() { return shownTime(); },
    get duration() { return shownDuration(); },
    get paused() { return restoring ? !wantPlay : video.paused; },
    get ended() { return video.ended; },
    get volume() { return video.volume; },
    get muted() { return video.muted; },
    get rate() { return rate; },
    get quality() { return sources[currentQuality] ? sources[currentQuality].label : ""; },
    get qualities() { return sources.map((item) => item.label); },
    get version() { return VERSION; },
    get panel() { return readPanel(panelBox); },
    get state() {
      if (unsupported || refused) return "failed";
      if (recovery) return "recovering";
      if (video.ended) return "ended";
      if (restoring) return "loading";
      if (!sources.length || (!shown && video.paused)) return "idle";
      if (video.paused) return "paused";
      return video.readyState < 3 ? "loading" : "playing";
    },
    get can() {
      return { seek: true, keys: true, volumeKeys: true, recover: true, pip: pipApi || pipWebkit, snapshot: true };
    },
  };

// instance/18-start.js
  const handed = typeof options.quality === "string" ? sources.findIndex((item) => item.label === options.quality) : -1;
  if (handed > 0) {
    currentQuality = handed;
    renderQuality();
  }
  if (goodRate(options.rate)) {
    rate = toldRate = video.defaultPlaybackRate = video.playbackRate = options.rate;
  }
  emit("ready", { version: VERSION, protocol: PROTOCOL, can: player.can,
    hostData: options.hostData === undefined ? null : options.hostData });
  const startAt = Number.isFinite(options.start) && options.start > 0 ? options.start : 0;
  const first = sources[currentQuality];
  let firstNative = false;
  try { firstNative = !!first && first.kind.native(first, video) === true; } catch (_) {}
  if (firstNative) {
    setSource(first);
    if (startAt) seekVideo(startAt);
  } else if (first) {
    lastTime = startAt;
    reloadSource();
  } else if (listed(options.sources).length) {
    setUnsupported(true);
  }
  if (options.autoplay === true) tryPlay();
  syncToggle();
  syncProgress();
  setTimeout(() => { if (video.paused) showStart(); }, 500);
  Promise.resolve().then(() => {
    live = true;
    queued.splice(0).forEach((item) => emit(item[0], item[1]));
  });

return player;
}

// frame/frame.js
const PAGE_ORIGIN = /^https?:\/\/[^/?#\s]+$/;
const HOLD = 100;  // событий до первого порта; больше — страница получит ready с состоянием, как подключившаяся поздно

/** Настройки из документа кадра: нет или не JSON — пусто (плеер без видео) */
const frameConfig = (doc) => {
  const node = doc.getElementById("asoplayer-config");
  try {
    const value = node ? JSON.parse(node.textContent) : null;
    return value && typeof value === "object" ? value : {};
  } catch (_) {
    return {};
  }
};

// Ошибка ответа: объект ошибки через postMessage целиком не пройдёт — имя, текст и code (у снимка)
const errorInfo = (err) => ({ name: err && err.name ? String(err.name) : "Error",
  message: err && err.message ? String(err.message) : String(err), code: err && err.code ? String(err.code) : "" });

const startFrame = (given) => {
  const doc = document, win = doc.defaultView;
  const options = given && typeof given === "object" ? given : frameConfig(doc);
  const origins = (Array.isArray(options.origins) ? options.origins : [])
    .filter((item) => typeof item === "string" && PAGE_ORIGIN.test(item));
  if (options.lang === "en" || options.lang === "ru") doc.documentElement.lang = options.lang;
  const player = createInstance(doc.body, options);
  const session = Math.random().toString(36).slice(2) + Date.now().toString(36);
  let port = null, readyData = null, held = origins.length ? [] : null;  // held — события до первого порта
  const deliver = (message) => {
    message.asoplayer = PROTOCOL;
    message.session = session;
    message.state = frameState(player);
    try { port.postMessage(message); } catch (_) {}  // данные, которые не копируются, — мимо
  };
  const send = (message) => {
    if (port) deliver(message);
    else if (held) held = held.push(message) > HOLD ? null : held;
  };
  FRAME_EVENTS.forEach((name) => player.on(name, (data) => {
    if (name === "ready") readyData = data;
    send({ type: "event", name, data: data === undefined ? null : data });
  }));
  const reply = (ask, ok, body) => send(ok ? { type: "reply", name: ask.name, id: ask.id, ok, data: body === undefined
    ? null : body } : { type: "reply", name: ask.name, id: ask.id, ok, error: errorInfo(body) });
  const command = (data) => {
    if (!isFrameMessage(data) || data.type !== "command") return;
    const args = Array.isArray(data.data) ? data.data : [];
    if (FRAME_COMMANDS.indexOf(data.name) >= 0) {
      player[data.name].apply(null, args);
    } else if (FRAME_ASKS.indexOf(data.name) >= 0) {
      Promise.resolve().then(() => player[data.name].apply(null, args))
        .then((value) => reply(data, true, value), (err) => reply(data, false, err));
    }
  };
  // hello окну родителя — на каждый адрес из origins: с другим адресом родитель его не получит
  const hello = () => origins.forEach((origin) => {
    try { win.parent.postMessage({ asoplayer: PROTOCOL, type: "event", name: "hello", session }, origin); } catch (_) {}
  });
  win.addEventListener("message", (event) => {
    const data = event.data, offered = event.ports && event.ports[0];
    if (event.source !== win.parent || origins.indexOf(event.origin) < 0 || !isFrameMessage(data)
      || data.type !== "command" || data.name !== "hello") return;
    if (!offered) { hello(); return; }  // страница подключилась позже: снова hello, порт она пришлёт в ответ
    if (port) port.close();  // новый порт заменяет прежний: кадр говорит с последней страницей
    port = offered;
    port.onmessage = (message) => command(message.data);
    if (held) held.splice(0).forEach(deliver);
    else if (readyData) deliver({ type: "event", name: "ready", data: readyData });
    held = null;
  });
  if (doc.asoplayerEarly) doc.removeEventListener("click", doc.asoplayerEarly, true);
  if (doc.documentElement.getAttribute("data-asoplayer-early") === "1") {
    doc.documentElement.removeAttribute("data-asoplayer-early");
    player.play().catch(() => {});  // отказ браузера уже показан ▶
  }
  hello();
  return player;
};

// frame/connect.js
const CAN_KEYS = ["seek", "keys", "volumeKeys", "recover", "pip", "snapshot"];
const finite = (value, fallback) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);

/** Состояние из сообщения кадра: только известные поля и только своих типов */
const readState = (raw) => {
  const can = {};
  CAN_KEYS.forEach((name) => { can[name] = !!raw.can && raw.can[name] === true; });
  return { time: finite(raw.time, 0), duration: finite(raw.duration, 0), paused: raw.paused !== false,
    ended: raw.ended === true, volume: finite(raw.volume, 1), muted: raw.muted === true, rate: finite(raw.rate, 1),
    quality: typeof raw.quality === "string" ? raw.quality : "",
    qualities: Array.isArray(raw.qualities) ? raw.qualities.filter((item) => typeof item === "string") : [],
    state: PLAYER_STATES.indexOf(raw.state) >= 0 ? raw.state : "idle", can,
    version: typeof raw.version === "string" ? raw.version : "", panel: readPanel(raw.panel) };
};

/** Отказ кадра — ошибкой с тем же именем и code, что во встроенном режиме */
const remoteError = (info) => {
  const source = info && typeof info === "object" ? info : {};
  const err = new Error(typeof source.message === "string" ? source.message : "AsoPlayer: the frame refused");
  err.name = typeof source.name === "string" && source.name ? source.name : "Error";
  if (typeof source.code === "string" && source.code) err.code = source.code;
  return err;
};
const aborted = (why) => new DOMException("AsoPlayer: " + why, "AbortError");

const connectFrame = (iframe) => {
  if (!iframe || iframe.nodeType !== 1 || iframe.tagName !== "IFRAME") {
    throw new TypeError("AsoPlayer.connect: iframe must be an <iframe> element");
  }
  const view = iframe.ownerDocument.defaultView;
  const events = emitter();
  const pending = Object.create(null);
  const held = [];  // команды до ответа кадра через порт
  let state = readState({}), port = null, offered = "", live = false, asked = 0, dead = false;
  const hello = (ports) => {
    const target = iframe.contentWindow, message = { asoplayer: PROTOCOL, type: "command", name: "hello", data: [] };
    try { if (target) target.postMessage(message, "*", ports); } catch (_) {}
  };
  const refuse = (id, err) => {
    const entry = pending[id];
    if (!entry) return;
    delete pending[id];
    entry.reject(err);
  };
  const dropPending = (why) => Object.keys(pending).forEach((id) => refuse(id, aborted(why)));
  // Вопрос, который не ушёл (iframe убран, данные не копируются), — отказ сразу; команда — мимо, как и прежде
  const deliver = (message) => {
    try {
      if (iframe.contentWindow) { port.postMessage(message); return; }
    } catch (_) {}
    if (message.id) refuse(message.id, aborted("the frame is not available"));
  };
  const post = (message) => {
    message.asoplayer = PROTOCOL;
    if (live) deliver(message);
    else held.push(message);
  };
  const toPage = (data) => {
    const box = iframe.getBoundingClientRect();
    return { x: box.left + iframe.clientLeft + finite(data && data.x, 0),
      y: box.top + iframe.clientTop + finite(data && data.y, 0) };
  };
  const hear = (data) => {
    if (dead || !isFrameMessage(data)) return;
    if (!live) {
      live = true;
      held.splice(0).forEach(deliver);
    }
    if (data.state && typeof data.state === "object") state = readState(data.state);
    if (data.type === "reply") {
      const entry = pending[data.id];
      if (!entry) return;
      delete pending[data.id];
      if (data.ok === true) entry.resolve(data.data);
      else entry.reject(remoteError(data.error));
    } else if (data.type === "event" && FRAME_EVENTS.indexOf(data.name) >= 0) {
      events.emit(data.name, data.name === "contextmenu" ? toPage(data.data) : data.data);
    }
  };
  // hello кадра: новый документ — новый порт; ответы, которых ждали от прежнего, уже не придут
  const onMessage = (event) => {
    const data = event.data;
    if (dead || event.source !== iframe.contentWindow || !isFrameMessage(data) || data.type !== "event"
      || data.name !== "hello" || typeof data.session !== "string" || data.session === offered) return;
    if (live) dropPending("the frame was reloaded");
    offered = data.session;
    live = false;
    if (port) port.close();
    const channel = new MessageChannel(), own = port = channel.port1;
    own.onmessage = (message) => { if (own === port) hear(message.data); };
    hello([channel.port2]);
  };
  view.addEventListener("message", onMessage);
  hello([]);  // кадр уже загружен — он снова скажет hello
  const ask = (name) => (...args) => new Promise((resolve, reject) => {
    if (dead) { reject(aborted("the player is destroyed")); return; }
    const id = ++asked;
    pending[id] = { resolve, reject };
    post({ type: "command", name, id, data: args });
  });
  const player = {
    on: events.on,
    once: events.once,
    off: events.off,
    destroy: () => {
      if (dead) return;
      dead = true;
      view.removeEventListener("message", onMessage);
      if (port) port.close();
      held.length = 0;
      dropPending("the player is destroyed");
      events.clear();
    },
    play: ask("play"),
    snapshot: ask("snapshot"),
    get time() { return state.time; },
    get duration() { return state.duration; },
    get paused() { return state.paused; },
    get ended() { return state.ended; },
    get volume() { return state.volume; },
    get muted() { return state.muted; },
    get rate() { return state.rate; },
    get quality() { return state.quality; },
    get qualities() { return state.qualities.slice(); },
    get version() { return state.version; },
    get state() { return state.state; },
    get can() { return Object.assign({}, state.can); },
    get panel() { return readPanel(state.panel); },
  };
  FRAME_COMMANDS.forEach((name) => {
    player[name] = (...args) => { if (!dead) post({ type: "command", name, data: args }); };
  });
  return player;
};

// page/keys.js
const PAGE_KEYS = { ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight", ArrowUp: "ArrowUp", ArrowDown: "ArrowDown",
  " ": "Space" };
const PAGE_CODES = { KeyF: "KeyF", KeyM: "KeyM" };
const TYPING = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
const CONTROL = "a[href], button, summary, [role='button'], [role='link'], [role='menuitem'], [tabindex]";
const LIST = "[role='menu'], [role='listbox']";
const closestOf = (el, selector) => (el && typeof el.closest === "function" ? el.closest(selector) : null);

const bindKeys = (given) => {
  const options = given && typeof given === "object" ? given : {};
  if (typeof options.target !== "function") throw new TypeError("AsoPlayer.keys: target must be a function");
  const doc = document, win = doc.defaultView;
  const box = options.box;
  const inBox = (el) => !!el && (typeof box === "string" ? !!closestOf(el, box)
    : !!box && box.nodeType === 1 && typeof box.contains === "function" && box.contains(el));
  const playing = typeof options.playing === "function" ? options.playing : () => {
    const target = options.target();
    return !!target && target.paused === false;
  };
  const fullscreen = typeof options.fullscreen === "function" ? options.fullscreen
    : () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  // "player" — последним нажимали по блоку плеера или фокус ушёл в его iframe; "page" — по странице; null — ещё нет
  let lastTouch = null;
  let pressed = null;  // где последний раз нажимали мышью или пальцем
  const onPress = (e) => { pressed = e.target; lastTouch = inBox(e.target) ? "player" : "page"; };
  // Фокус, который браузер ставит при нажатии, — на сам элемент или его контейнер, — нажатие не перебивает; в счёт
  // фокус с клавиатуры (Tab) и скриптом в другое место
  const onFocus = (e) => {
    if (pressed && e.target && typeof e.target.contains === "function" && e.target.contains(pressed)) return;
    pressed = null;
    lastTouch = inBox(e.target) ? "player" : "page";
  };
  // Нажатие внутри iframe странице не видно: окно теряет фокус, а фокус страницы — на iframe плеера
  const onBlur = () => setTimeout(() => {
    const el = doc.activeElement;
    if (el && el.tagName === "IFRAME" && inBox(el)) lastTouch = "player";
  }, 0);
  const onKeydown = (e) => {
    const key = PAGE_KEYS[e.key] || PAGE_CODES[e.code];
    if (!key || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.repeat && (key === "KeyF" || key === "KeyM")) return;
    const target = options.target();
    if (!target) return;
    const el = doc.activeElement;
    if (closestOf(el, TYPING) || (el && el.isContentEditable) || doc.querySelector("[aria-modal='true']")) return;
    const onControl = el && el !== doc.body && closestOf(el, CONTROL);
    if (key === "Space" && onControl) return;
    const press = typeof target.press === "function";
    if (key === "ArrowUp" || key === "ArrowDown") {
      if (onControl && closestOf(el, LIST)) return;
      if (!(playing() || fullscreen() || lastTouch === "player")) return;
      if (press && target.can && target.can.volumeKeys) target.press(key);
      else if (typeof target.volumeStep === "function") target.volumeStep(key === "ArrowUp" ? 1 : -1);
      else return;
    } else {
      if (!press) return;
      target.press(key);
    }
    e.preventDefault();
  };
  doc.addEventListener("keydown", onKeydown);
  doc.addEventListener("pointerdown", onPress, true);
  doc.addEventListener("focusin", onFocus, true);
  win.addEventListener("blur", onBlur);
  return () => {
    doc.removeEventListener("keydown", onKeydown);
    doc.removeEventListener("pointerdown", onPress, true);
    doc.removeEventListener("focusin", onFocus, true);
    win.removeEventListener("blur", onBlur);
  };
};

// page/skips.js
const SKIP_GAP = 12;  // зазор над панелью, px
const SKIP_LABELS = { opening: "skipOpening", ending: "skipEnding", skip: "skip" };
const skipNumber = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** Отрезки из данных страницы: from < to; kind — opening, ending или skip (незнакомый — skip) */
const readSkipParts = (list) => (Array.isArray(list) ? list : []).map((item) => {
  const from = item ? skipNumber(item.from) : null, to = item ? skipNumber(item.to) : null;
  if (from === null || to === null || !(from < to)) return null;
  return { from, to, kind: SKIP_LABELS[item.kind] ? item.kind : "skip",
    label: typeof item.label === "string" ? item.label : "" };
}).filter(Boolean);

const readSkipNext = (raw) => {
  const at = raw && typeof raw === "object" ? skipNumber(raw.at) : null;
  return at === null ? null : { at, label: typeof raw.label === "string" ? raw.label : "" };
};

const mountSkips = (box, player, given) => {
  if (!box || box.nodeType !== 1) throw new TypeError("AsoPlayer.skips: box must be an element");
  if (!player || typeof player.on !== "function" || typeof player.seek !== "function") {
    throw new TypeError("AsoPlayer.skips: player must have on() and seek()");
  }
  const options = given && typeof given === "object" ? given : {};
  const t = dictionary(options.lang);
  const icons = options.icons && typeof options.icons === "object" ? options.icons : {};
  const doc = box.ownerDocument;
  const layer = doc.createElement("div");
  layer.className = options.next === "always" ? "ap-skips is-next-always" : "ap-skips";
  // «Дальше» — первой: правило «кнопка одна за раз» прячет кнопку отрезка за ней (~)
  const button = (name) => {
    const node = doc.createElement("button");
    node.type = "button";
    node.className = "ap-skip " + name;
    node.hidden = true;
    return layer.appendChild(node);
  };
  const nextButton = button("ap-skip-next"), partButton = button("ap-skip-part");
  // Подпись и значок: значок — <i> с классами страницы (setAttribute, не HTML): у отрезка — перед подписью, у
  // «дальше» — после
  const dress = (node, label, icon, after) => {
    const text = doc.createElement("span");
    text.className = "ap-skip-label";
    text.textContent = label;
    const mark = typeof icon === "string" && icon.trim() ? doc.createElement("i") : null;
    if (mark) {
      mark.setAttribute("class", icon.trim() + " ap-skip-icon");
      mark.setAttribute("aria-hidden", "true");
    }
    node.textContent = "";
    (after ? [text, mark] : [mark, text]).forEach((part) => { if (part) node.appendChild(part); });
  };
  let parts = [], next = null, shown = null, held = null, nextHeld = false, dead = false;
  const now = () => skipNumber(player.time) || 0;
  const sync = () => {
    if (dead) return;
    const time = now(), duration = skipNumber(player.duration) || 0;
    if (held && (time < held.from || time >= held.to)) held = null;
    const part = parts.filter((item) => time >= item.from && time < item.to && item !== held)[0] || null;
    if (part && part !== shown) dress(partButton, part.label || t[SKIP_LABELS[part.kind]], icons[part.kind], false);
    shown = part;
    if (nextHeld && next && time < next.at) nextHeld = false;
    const showNext = !!(next && !nextHeld && duration > 0 && time > 0 && time >= next.at);
    // Атрибут — только когда видимость меняется: timeupdate идёт несколько раз в секунду
    if (partButton.hidden === !!part) partButton.hidden = !part;
    if (nextButton.hidden === showNext) nextButton.hidden = !showNext;
  };
  // Перемотка зрителя назад, внутрь нажатого отрезка, — кнопка снова нужна; наша перемотка на его конец — нет
  const onSeeking = () => {
    if (held && now() < held.to) held = null;
    sync();
  };
  const place = () => {
    if (dead) return;
    const panel = readPanel(player.panel);
    layer.classList.toggle("is-placed", !!panel);
    if (!panel) return;
    layer.style.setProperty("--ap-skip-right", panel.right + "px");
    layer.style.setProperty("--ap-skip-bottom", panel.bottom + panel.height + SKIP_GAP + "px");
  };
  partButton.addEventListener("click", () => {
    sync();  // позиция могла уйти с отрезка
    if (!shown) return;
    held = shown;
    partButton.hidden = true;
    player.seek(held.to);
  });
  nextButton.addEventListener("click", () => {
    sync();
    if (nextButton.hidden) return;
    nextHeld = true;
    nextButton.hidden = true;
    if (typeof options.onNext === "function") options.onNext();
  });
  const offs = [["timeupdate", sync], ["durationchange", sync], ["ended", sync], ["seeking", onSeeking],
    ["panelchange", place], ["ready", () => { place(); sync(); }]].map((pair) => {
    const off = player.on(pair[0], pair[1]);
    if (typeof off === "function") return off;
    return () => { if (typeof player.off === "function") player.off(pair[0], pair[1]); };
  });
  box.appendChild(layer);
  place();
  return {
    set(data) {
      if (dead) return;
      const source = data && typeof data === "object" ? data : {};
      parts = readSkipParts(source.segments);
      next = readSkipNext(source.next);
      shown = held = null;
      nextHeld = false;
      if (next) dress(nextButton, next.label || t.nextEpisode, icons.next, true);
      sync();
    },
    destroy() {
      if (dead) return;
      dead = true;
      offs.forEach((off) => off());
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    },
  };
};

// export.js
const AsoPlayer = Object.freeze({
  version: VERSION,
  create(root, options) {
    if (!root || root.nodeType !== 1) throw new TypeError("AsoPlayer.create: root must be an element");
    return createInstance(root, options && typeof options === "object" ? options : {});
  },
  frame(options) {
    if (typeof document === "undefined" || !document.body) {
      throw new Error("AsoPlayer.frame: call it in the frame document");
    }
    return startFrame(options);
  },
  connect: (iframe) => connectFrame(iframe),
  keys: (options) => bindKeys(options),
  skips: (box, player, options) => mountSkips(box, player, options),
  sourceType,
});

return AsoPlayer;
})();

export { AsoPlayer };
