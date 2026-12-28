/*
 * Экземпляр, часть 8: клавиши, как в привычных плеерах: ← и → — на 5 с назад и вперёд (панель видна миг), пробел —
 * пауза и пуск, ↑ и ↓ — громкость (часть 9), F — во весь экран, M — звук; F и M — по месту клавиши (event.code), и в
 * русской раскладке. Фокус внутри плеера — ловит он сам (корень берёт фокус по щелчку); фокус на странице хозяина —
 * клавишу передаёт хозяин (press). Открыто меню — клавиши молчат. Без своих кнопок (controls: false) плеер клавиш
 * не ловит: только press хозяина.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  const KEYS = {
    ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight", ArrowUp: "ArrowUp", ArrowDown: "ArrowDown", " ": "Space",
  };
  const CODES = { KeyF: "KeyF", KeyM: "KeyM" };
  // На delta секунд от показанного времени, в пределах видео (стрелки и двойной тап, часть 11)
  const stepBy = (delta) => {
    const duration = shownDuration();
    const time = shownTime() + delta;
    seekVideo(Math.max(0, duration > 0 ? Math.min(time, duration - 1) : time));
    syncProgress();
  };
  const pressKey = (key) => {
    if (key === "Space") { togglePlay(); return; }
    if (key === "KeyF") { toggleFullscreen(); return; }
    if (key === "KeyM") { toggleMute(); showLevel(); return; }
    if (key === "ArrowUp" || key === "ArrowDown") { stepVolume(key === "ArrowUp" ? 1 : -1); return; }
    stepBy(key === "ArrowRight" ? 5 : -5);
    root.classList.remove("is-controls-hidden");
    scheduleControlsHide(1500);
  };
  if (!bare) on(root, "keydown", (event) => {
    const key = KEYS[event.key] || CODES[event.code];
    if (!key || event.ctrlKey || event.metaKey || event.altKey || menuOpen()) return;
    if (event.repeat && (key === "KeyF" || key === "KeyM")) return;  // зажатая F не мигает полным экраном
    // Ползунок громкости стрелками меняет громкость — его родное дело
    if (key.indexOf("Arrow") === 0 && event.target === volumeRange) return;
    event.preventDefault();
    pressKey(key);
  });
  // Клавиша от хозяина: только из списка выше
  const press = (key) => {
    if (Object.values(KEYS).includes(key) || Object.values(CODES).includes(key)) pressKey(key);
  };
