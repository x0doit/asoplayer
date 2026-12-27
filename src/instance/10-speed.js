/*
 * Экземпляр, часть 10, скорость: кнопка «1×» в панели и меню 0,5–2×, как у качества. Выбранную скорость держат и
 * восстановление после сбоя (часть 13, rate), и плеер, пересозданный хозяином (настройка rate, часть 16).
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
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
  };
  const closeSpeed = () => {
    if (!speedWrap.classList.contains("is-open")) return;
    speedWrap.classList.remove("is-open");
    scheduleControlsHide();
  };
  // Скорость — видео сейчас и восстановлению: после загрузки источника оно ставит rate (часть 13)
  const selectSpeed = (value) => {
    rate = value;
    video.playbackRate = value;
    renderSpeed();
    closeSpeed();
    showControls();
  };
  on(speedBtn, "click", () => {
    speedWrap.classList.toggle("is-open");
    root.classList.remove("is-controls-hidden");
    if (speedWrap.classList.contains("is-open")) clearTimeout(controlsTimer);
    else scheduleControlsHide();
  });
  on(doc, "pointerdown", (event) => {
    if (!speedWrap.contains(event.target)) closeSpeed();
  }, true);
  on(video, "ratechange", renderSpeed);
  renderSpeed();
