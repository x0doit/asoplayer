/*
 * Экземпляр, часть 16: хозяин (страница с плеером). Источник не годится или попытки кончились (часть 13) — у
 * источника с запасным адресом сначала он (часть 15), иначе хозяину событие refresh с позицией, игрой (play — хотел
 * ли зритель показ), качеством и скоростью: ему нужны свежие ссылки. Пока просьба ждёт, новое желание зрителя уходит
 * следом (refreshwish); показ вернулся сам — просьба снимается (refreshcancel), и поздний отказ или молчание уже не в
 * счёт. Отказ хозяина (refuse) или молчание 10 с — «Видео не загрузилось» на плашке и «Продолжить», а хозяину — failed
 * (load_failed; played — было ли видео до сбоя); ▶ в панели, пробел и клик по видео — тоже «Продолжить». С первой
 * попыткой — хозяину проверить сервер видео (check со сроком): не жив (serverDown; так же хозяин может ответить и
 * вместо новых ссылок) — «Нет связи с сервером» без попыток, ▶ — проверить сразу, жив (serverUp) — заново; хозяин
 * проверяет 30 с, плеер ждёт его ещё 10 с — и отказ. Время хозяину не идёт, пока показ не вернулся. Видна ли панель —
 * хозяину (controls): свои значки поверх плеера он гасит вместе с ней. В конце — ready и первый показ: качество и
 * скорость пересозданного хозяином плеера — из настроек quality и rate; autoplay — пуск сразу.
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
  const SERVER_WAIT_MS = 30000;  // столько хозяин проверяет сервер; плеер ждёт его ещё SERVER_GRACE_MS
  const SERVER_GRACE_MS = 10000;
  let answerTimer = 0, serverTimer = 0, checked = false;
  // Хозяин отказал или молчит: «Видео не загрузилось» — на плашке сверху, кнопку она не заслоняет
  const giveUp = () => {
    refused = true;
    waitingServer = wantPlay = false;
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
  // ▶, пробел, клик по видео и «Продолжить» после отказа (tryPlay, часть 3): заново, попытки — сначала
  const playAfterRefusal = () => {
    if (!refused) return false;
    attempts = 0;
    decodeRetried = false;
    wantPlay = true;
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
  // Хозяину — видна ли панель (скрыта она, только пока видео идёт). Сначала — как есть, дальше — при каждой смене
  if (typeof MutationObserver === "function") {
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
  // Плеер, пересозданный хозяином: качество — по подписи, скорость — как была
  const handed = typeof options.quality === "string" ? sources.findIndex((item) => item.label === options.quality) : -1;
  if (handed > 0) {
    currentQuality = handed;
    renderQuality();
  }
  if (Number.isFinite(options.rate) && options.rate >= 0.25 && options.rate <= 4) {
    rate = video.defaultPlaybackRate = video.playbackRate = options.rate;
  }
  // Хозяину: плеер умеет перематывать, принимает клавиши, ↑ и ↓ тоже, и возвращает показ после сбоя сам (при нужде
  // просит refresh); hostData — данные хозяина как есть
  emit("ready", { version: VERSION, can: { seek: true, keys: true, volumeKeys: true, recover: true },
    hostData: options.hostData === undefined ? null : options.hostData });
  // Первая загрузка: у своего плеера браузера — адрес и load(), у hls.js — тем же путём, что восстановление (часть 13):
  // время хозяину пойдёт с метаданными, ▶ до них пустит показ, когда они придут
  if (viaHls) reloadSource();
  else if (sources.length) {
    video.src = sources[currentQuality].url;
    try { video.load(); } catch (_) {}
  }
  if (options.autoplay === true) tryPlay();
  syncToggle();
  syncProgress();
  setTimeout(() => { if (video.paused) showStart(); }, 500);
  Promise.resolve().then(() => {
    live = true;
    queued.splice(0).forEach((item) => emit(item[0], item[1]));
  });
