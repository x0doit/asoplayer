/*
 * Экземпляр, часть 5: качество — кнопка с подписью источника и меню (одно качество — меню нет, источников нет —
 * кнопки нет). Смена — с той же секунды, тем же путём, что восстановление (часть 14), хозяину — qualitychange; по
 * слову хозяина — setQuality(подпись) (часть 17). Нажатие мимо меню его закрывает.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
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
