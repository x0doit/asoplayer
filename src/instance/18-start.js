/*
 * Экземпляр, часть 18, первый показ. Качество и скорость пересозданного хозяином плеера — из настроек quality и rate;
 * ready хозяину; секунда старта — start. Первая загрузка: тип, что отдаёт адрес браузеру сам (native), — сразу, и ▶ до
 * метаданных пускает показ в том же нажатии; тип, что грузит сам (hls.js), — тем же путём, что восстановление (часть
 * 14): время хозяину пойдёт с метаданными, ▶ до них пустит показ, когда они придут. Источников, которые здесь
 * сыграть, нет — надпись и failed (unsupported). autoplay — пуск сразу. События, сказанные до конца create(), уходят
 * хозяину сразу после него.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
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
