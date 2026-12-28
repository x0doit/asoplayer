/*
 * Типы источников. Тип — {attach, test, supported, native}; обязателен только attach:
 * - attach(video, url, ctx) — поставить адрес показу; ответ — {destroy()}: его зовут перед следующим источником и при
 *   destroy() плеера. ctx: start — секунда, с которой начать (0 — с начала), wanted — хочет ли зритель показ сейчас,
 *   options — настройки плеера как есть, data() — пришли данные (для сторожа зависания), fail(kind) — сбой, после
 *   которого тип сам уже не грузит: network, media или source. Сбой идёт в общее восстановление плеера;
 * - test(source) — подходит ли источник без type (по адресу); нет функции — не подходит;
 * - supported(source, video, options) — можно ли сыграть его здесь; нет функции — можно. Источник, который не сыграть,
 *   плеер не берёт; не сыграть ни один — надпись и failed (unsupported);
 * - native(source, video) — attach сразу отдаёт адрес браузеру (video.src): тогда ▶ до метаданных пускает показ в
 *   том же нажатии (иначе iPhone не даст звук). Нет функции — тип грузит сам, и первый показ ждёт метаданных.
 * Встроены file (свой плеер браузера) и hls (свой HLS браузера или hls.js с адреса options.hls.url: нужен MSE с H.264
 * и AAC). Свой тип хозяин регистрирует до create(): AsoPlayer.sourceType(name, spec); тип с тем же именем
 * заменяется, при выборе по test свои типы идут раньше встроенных.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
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
