/*
 * Экземпляр, часть 6: кнопки и полоса, движение и нажатия (панель видна), нажатие и контекстное меню — хозяину,
 * события видео — хозяину и в панель, время раз в секунду. Палец по видео — часть 11: щелчки мыши, которые браузер шлёт
 * вслед за тапом (touched), здесь не в счёт. Снимок по кнопке — хозяину событием snapshot или snapshoterror (часть 12):
 * сохранить файл — его дело.
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
  on(start, "click", tryPlay);
  on(shot, "click", () => {
    captureScreenshot().then((frame) => emit("snapshot", frame),
      (err) => emit("snapshoterror", { code: err.code, message: err.message }));
    showControls();
  });
  on(toggle, "click", togglePlay);
  on(video, "click", () => { if (!touched()) togglePlay(); });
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
  // Меню по правому клику — у хозяина: координаты от окна документа плеера
  on(root, "contextmenu", (event) => {
    event.preventDefault();
    emit("contextmenu", { x: event.clientX, y: event.clientY });
  }, true);
  on(video, "loadedmetadata", sendTime);
  on(video, "durationchange", sendTime);
  on(video, "canplay", () => { sendTime(); if (video.paused) showStart(); });
  on(video, "timeupdate", sendTime);
  on(video, "volumechange", () => {
    syncVolume();
    emit("volumechange", { volume: video.volume, muted: video.muted });
  });
  on(video, "playing", () => { hideStart(); syncToggle(); scheduleControlsHide(); });
  on(video, "play", () => { syncToggle(); scheduleControlsHide(); emit("play"); });
  on(video, "pause", () => { syncToggle(); emit("pause"); showStart(); });
  on(video, "ended", () => emit("ended"));
  on(video, "error", () => {
    if (recoverFromError()) return;  // часть 13: показ возвращается сам
    showStart();
    root.classList.remove("is-controls-hidden");
  });
  setInterval(sendTime, 1000);
