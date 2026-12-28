/*
 * Экземпляр, часть 10, скорость: кнопка «1×» в панели и меню, как у качества. Список — настройка speeds (по умолчанию
 * 0,5–2×; от 0,25 до 4), speeds: false или пустой список — кнопки нет. Выбранную скорость держат и восстановление
 * после сбоя (часть 14, rate), и плеер, пересозданный хозяином (настройка rate, часть 18); по слову хозяина —
 * setRate (часть 17), и скорость вне списка тоже.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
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
