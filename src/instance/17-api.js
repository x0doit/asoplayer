/*
 * Экземпляр, часть 17: плеер для хозяина — ответ create(). События: on(имя, fn) и once — ответ отписка, off.
 * Команды — те же пути, что у кнопок и клавиш зрителя; после destroy() они ничего не делают, а play() отвечает отказом
 * (AbortError). play() — промис: браузер не пустил показ без нажатия зрителя — его отказ, на видео — ▶; пока показ
 * восстанавливается, промис выполнен сразу, а показ пойдёт, когда позиция вернётся. snapshot() — промис снимка
 * (часть 12). Состояние — только чтение, в миг вопроса: state — idle (видео нет или его ещё не пускали), loading,
 * playing, paused, recovering, failed, ended; can — что плеер умеет: хозяин включает свои функции по нему, а не по
 * номеру версии; panel — место панели для кнопок поверх видео (часть 3) или null.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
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
