/*
 * Экземпляр, часть 11, палец. Тап по видео — панель: спрятана — показать, видна — спрятать (пока видео стоит, она
 * видна всегда). Двойной тап слева или справа — на 10 с назад или вперёд, у того края подсказка «−10 с» или «+10 с»;
 * пока она видна, каждый тап у того же края — ещё 10 с. Двойной тап панель не меняет, посередине — не перематывает.
 * Мышь и перо — как прежде (часть 6): щелчок — пауза и пуск, двойной — во весь экран; события мыши, которые браузер
 * шлёт вслед за тапом (touched), — не мышь. Края — доли ширины плеера.
 * Громкость, которую браузер из страницы не меняет (iPhone и iPad: только кнопками устройства, volume всегда 1), — без
 * ползунка, звук — кнопкой.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  const TAP_STEP = 10;  // с за тап
  const TAP_GAP = 300;  // мс: второй тап позже — уже не двойной
  const TAP_SLOP = 12;  // px: палец ушёл дальше — это не тап
  const RIPPLE_MS = 700;  // столько подсказка видна после последнего тапа
  let touchedAt = -Infinity;
  let tapDown = null;  // где палец коснулся видео
  let lastTap = null;  // прошлый тап: время, край (−1 слева, 1 справа, 0 посередине), спрятана ли была панель
  let tapRun = null;  // перемотка тапами: край, сумма и таймер подсказки
  const touched = () => performance.now() - touchedAt < 800;
  const panelHidden = () => root.classList.contains("is-controls-hidden");
  // Спрятать панель — только пока видео идёт и меню закрыты
  const setPanel = (hidden) => {
    if (!hidden || video.paused || video.ended || menuOpen()) { showControls(); return; }
    clearTimeout(controlsTimer);
    root.classList.add("is-controls-hidden");
  };
  const tapSeek = (side) => {
    stepBy(side * TAP_STEP);
    if (!tapRun || tapRun.side !== side) {
      if (tapRun) clearTimeout(tapRun.timer);
      tapRun = { side, total: 0, timer: 0 };
    }
    tapRun.total += TAP_STEP;
    ripple.classList.toggle("is-back", side < 0);
    ripple.classList.toggle("is-fwd", side > 0);
    ripple.setAttribute("data-step", fill(t.step, { sign: side < 0 ? "−" : "+", n: tapRun.total }));
    ripple.hidden = false;
    clearTimeout(tapRun.timer);
    tapRun.timer = setTimeout(() => { ripple.hidden = true; tapRun = null; }, RIPPLE_MS);
  };
  on(video, "pointerdown", (event) => {
    if (event.pointerType === "touch") tapDown = { x: event.clientX, y: event.clientY };
  });
  on(video, "pointercancel", () => { tapDown = null; });
  on(video, "pointerup", (event) => {
    if (bare || event.pointerType !== "touch") return;  // без своих кнопок тапы — хозяину
    touchedAt = performance.now();
    const from = tapDown;
    tapDown = null;
    if (!from || Math.abs(event.clientX - from.x) > TAP_SLOP || Math.abs(event.clientY - from.y) > TAP_SLOP) return;
    const box = root.getBoundingClientRect();
    const x = (event.clientX - box.left) / (box.width || 1);
    const side = x < 0.4 ? -1 : x > 0.6 ? 1 : 0;
    const twin = !!lastTap && touchedAt - lastTap.at < TAP_GAP && lastTap.side === side;
    if (side && (twin || (tapRun && tapRun.side === side))) {
      if (twin) setPanel(lastTap.hidden);  // первый тап двойного панель трогал — как было до него
      lastTap = null;
      tapSeek(side);
      return;
    }
    lastTap = { at: touchedAt, side, hidden: panelHidden() };
    setPanel(!lastTap.hidden);
  });
  // Громкость из страницы не меняется — ползунка нет
  const volumeProbe = doc.createElement("video");
  volumeProbe.volume = 0.5;
  root.classList.toggle("is-fixed-volume", volumeProbe.volume !== 0.5);
