/*
 * Экземпляр, часть 3: пуск и пауза, ▶ поверх видео, панель (видна, пока видео стоит; идёт — прячется через 4 с
 * покоя; без своих кнопок — не прячется). startPlay — пуск для хозяина (play(), часть 17): ответ — промис, отказ
 * браузера без нажатия зрителя — его отказ, на видео — ▶; tryPlay — то же для своих кнопок, отказ уже показан ▶.
 * Меню качества и скорости не выше плеера: что не влезло в столбец, уходит в соседние, пока меню не шире плеера
 * (fitMenu) — полосы прокрутки на iPhone не видно, и нижний пункт пропадал. Панель — в один ряд и без вылета за край
 * (fitPanel): узкому плееру сначала кнопки уже, потом скорость в угол, последним — без кнопки качества. ▶ — между
 * углом и панелью (fitStart): 72 px, иначе меньше, но не меньше 44 — пальцу; не влезает и так — его нет. Место
 * панели — кнопкам поверх видео (measurePanel, page/skips.js).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  const showStart = () => {
    if (video.paused && !video.ended && !restoring && !unsupported) start.classList.remove("is-hidden");
  };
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
  const fitMenu = (menu) => {
    menu.style.gridTemplateColumns = "";
    const edge = root.getBoundingClientRect().left + 4;
    for (let columns = 2; columns <= menu.children.length && menu.scrollHeight > menu.clientHeight + 1; columns++) {
      menu.style.gridTemplateColumns = "repeat(" + columns + ", auto)";
      if (menu.getBoundingClientRect().left < edge) {  // шире плеера: столбцом меньше, остальное — прокруткой
        menu.style.gridTemplateColumns = columns > 2 ? "repeat(" + (columns - 1) + ", auto)" : "";
        return;
      }
    }
  };
  // Вылезает ли панель за поля: «Во весь экран» — последняя кнопка, она не прячется. scrollWidth тут не годится:
  // Chrome не считает в нём правое поле панели
  const panelOver = () => {
    const pad = parseFloat(doc.defaultView.getComputedStyle(controls).paddingRight) || 0;
    return fullscreen.getBoundingClientRect().right > controls.getBoundingClientRect().right - pad + 0.5;
  };
  const cornerOver = () => corner.scrollWidth > corner.clientWidth + 1 || corner.offsetLeft < 8;
  // Шаги, пока панель не влезет: кнопки и отступы уже (.is-tight); скорость — в угол к снимку и PiP, а не влезает
  // и там — прячется; последнее — без кнопки качества, полосе — сколько осталось (.is-cramped). Каждый раз с начала:
  // плеер мог стать шире
  const stepPanel = () => {
    root.classList.remove("is-tight", "is-cramped");
    speedWrap.classList.remove("is-hidden");
    if (speedWrap.parentNode !== controls) controls.insertBefore(speedWrap, qualityWrap);
    if (!controls.offsetWidth || !panelOver()) return;  // панели не видно (плеер скрыт) — мерить нечего
    root.classList.add("is-tight");
    if (!panelOver()) return;
    if (!speedWrap.hidden) {
      corner.appendChild(speedWrap);
      if (cornerOver()) {
        controls.insertBefore(speedWrap, qualityWrap);
        speedWrap.classList.add("is-hidden");
        speedWrap.classList.remove("is-open");
      }
    }
    if (!panelOver()) return;
    root.classList.add("is-cramped");
    qualityWrap.classList.remove("is-open");
  };
  // ▶ посередине не должен лечь на угол, плашку восстановления и панель (поле 4 px). Первый размер, что влезает; нет
  // такого — ▶ нет: пускают кнопка на панели, щелчок мышью по видео и пробел. Меряется раскладка (offset*), а не
  // прямоугольники на экране: панель и угол, пока видео идёт, уезжают через transform
  const START_SIZES = [72, 56, 52, 48, 44];
  const fitStart = () => {
    const cx = root.clientWidth / 2, cy = root.clientHeight / 2;
    const clear = (half) => (node) => !node.offsetWidth || cx + half <= node.offsetLeft
      || cx - half >= node.offsetLeft + node.offsetWidth || cy + half <= node.offsetTop
      || cy - half >= node.offsetTop + node.offsetHeight;
    const size = START_SIZES.filter((side) => [controls, corner, el.recover].every(clear(side / 2 + 4)))[0];
    start.style.transform = size && size < START_SIZES[0] ? "scale(" + size / START_SIZES[0] + ")" : "";
    start.style.visibility = size ? "" : "hidden";
  };
  // Место панели кнопкам поверх видео (page/skips.js): px от правого и нижнего края корня и высота, по раскладке
  // (transform, которым панель уезжает, не в счёт); панели нет или она скрыта — null. Хозяину — panelchange, только
  // когда числа поменялись
  let panelBox = null;
  const measurePanel = () => {
    const box = !bare && controls.offsetWidth ? { right: root.clientWidth - controls.offsetLeft - controls.offsetWidth,
      bottom: root.clientHeight - controls.offsetTop - controls.offsetHeight, height: controls.offsetHeight } : null;
    if (box === panelBox || (box && panelBox && box.right === panelBox.right && box.bottom === panelBox.bottom
      && box.height === panelBox.height)) return;
    panelBox = box;
    emit("panelchange", readPanel(box));
  };
  // Панель, потом ▶: ему место — между ней и углом; потом её место — кнопкам поверх видео
  const fitPanel = () => {
    if (bare) return;
    stepPanel();
    fitStart();
    measurePanel();
  };
  const scheduleControlsHide = (delay = 4000) => {
    clearTimeout(controlsTimer);
    if (!bare && !video.paused && !video.ended) {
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
  const startPlay = () => {
    if (playAfterRefusal()) return Promise.resolve();  // часть 16: после отказа ▶, пробел и клик — «Продолжить»
    if (!sources.length) return Promise.reject(new DOMException("AsoPlayer: nothing to play", "NotSupportedError"));
    wantPlay = true;
    hideStart();
    if (restoring) {  // пустит часть 13, когда позиция вернётся; ждём хозяина — ему тоже (часть 16)
      wished();
      syncToggle();
      return Promise.resolve();
    }
    const p = video.play();
    scheduleControlsHide();
    if (!p || typeof p.then !== "function") return Promise.resolve();
    return p.catch((err) => {
      showStart();
      throw err;
    });
  };
  const tryPlay = () => { startPlay().catch(() => {}); };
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
  // Пауза по слову хозяина (pause(), часть 17) — та же пауза зрителя
  const pauseNow = () => { if (restoring ? wantPlay : !video.paused) togglePlay(); };
