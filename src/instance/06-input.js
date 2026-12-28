/*
 * Экземпляр, часть 6: кнопки и полоса, движение и нажатия (панель видна), нажатие — хозяину, события видео — хозяину и
 * в панель, время раз в секунду. Палец по видео — часть 11: щелчки мыши, которые браузер шлёт вслед за тапом
 * (touched), здесь не в счёт. Снимок по кнопке — хозяину событием snapshot или snapshoterror (часть 12): сохранить
 * файл — его дело; snapshot: false — кнопки нет. Меню по правому клику — браузера, а с contextmenu: "host" — хозяина:
 * своё браузер не покажет, хозяину — событие с местом нажатия. Длительность, перемотка и скорость, пока показ
 * загружается заново (части 13–14), — его собственные шаги: хозяину не идут, длительность — только новая.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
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
