/*
 * Экземпляр, часть 3: пуск и пауза, ▶ поверх видео, панель (видна, пока видео стоит; идёт — прячется через 4 с
 * покоя).
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
  const showStart = () => { if (video.paused && !video.ended && !restoring) start.classList.remove("is-hidden"); };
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
  const scheduleControlsHide = (delay = 4000) => {
    clearTimeout(controlsTimer);
    if (!video.paused && !video.ended) {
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
  const tryPlay = () => {
    if (playAfterRefusal()) return;  // часть 16: после отказа ▶, пробел и клик по видео — это «Продолжить»
    wantPlay = true;
    hideStart();
    if (restoring) {  // пустит часть 13, когда позиция вернётся; ждём хозяина — ему тоже (часть 16)
      wished();
      return syncToggle();
    }
    const p = video.play();
    if (p && typeof p.catch === "function") p.catch(showStart);
    scheduleControlsHide();
  };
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
