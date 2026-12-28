/*
 * Экземпляр, часть 7: полный экран, картинка в картинке, свой экран страницы хозяина, размеры плеера.
 * Полный экран: native (по умолчанию) — корень плеера во весь экран, где браузер раскрывает только само видео (Safari
 * на iPhone), — системный экран видео. host — раскрывает хозяин (свою карточку с плеером): событие
 * fullscreenrequest, ответ — fullscreenState; не смог (failed) или молчит 600 мс — плеер раскрывается сам. Раскрыт ли
 * хозяин, видно и по размеру корня плеера: ответ может не дойти. Рядом с колонкой хозяина плеер уже экрана — в счёт
 * вся высота экрана и больше половины его ширины. Полный экран хозяина снимает хозяин, свой — сам плеер. Где браузер
 * раскрывает только видео, у хозяина может быть свой экран (own в ответе): тогда — кнопка «Плеер iPhone» (системный
 * экран видео, запасной). Во весь экран — свой или хозяина — значок и подпись «Свернуть» (.is-fullscreen).
 * Картинка в картинке: обычный API (Chrome, Edge, Safari) или webkitSetPresentationMode (старый Safari); браузер её не
 * умеет (Firefox: у него своя кнопка поверх видео) или pip: false — кнопки нет.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  const hostScreen = options.fullscreen === "host";
  let pageFullscreen = false;
  let pageOwn = false;
  let askTimer = 0;
  const screenSized = () => {
    const box = root.getBoundingClientRect();
    return Math.abs(box.height - screen.height) < 8 && box.width > screen.width / 2;
  };
  const ownFullscreen = () => {
    if (!doc.fullscreenElement && root.requestFullscreen) root.requestFullscreen().catch(() => {});
  };
  const toggleFullscreen = () => {
    const full = doc.fullscreenElement;
    if (full && (!hostScreen || full === root)) {
      doc.exitFullscreen && doc.exitFullscreen();
    } else if (!root.requestFullscreen && video.webkitEnterFullscreen && !pageOwn) {
      video.webkitEnterFullscreen();
    } else if (!hostScreen) {
      ownFullscreen();
    } else {
      const leaving = pageFullscreen || screenSized();
      emit("fullscreenrequest");
      clearTimeout(askTimer);
      if (!leaving) askTimer = setTimeout(() => { if (!screenSized()) ownFullscreen(); }, 600);
    }
    showControls();
  };
  // Во весь экран сейчас: корень (или блок с ним) раскрыт браузером, или хозяин сказал, что раскрыл свою карточку
  const screenOn = () => pageFullscreen || (!!doc.fullscreenElement && doc.fullscreenElement.contains(root));
  const requestFullscreen = () => { if (!screenOn()) toggleFullscreen(); };
  const exitFullscreen = () => {
    if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) video.webkitExitFullscreen();
    else if (screenOn()) toggleFullscreen();
  };
  on(fullscreen, "click", toggleFullscreen);
  if (!bare) on(video, "dblclick", () => { if (!touched()) toggleFullscreen(); });
  // Свой экран хозяина — «Плеер iPhone»; любой полный экран — «Свернуть»
  const syncScreen = () => {
    const own = pageFullscreen && pageOwn, full = screenOn();
    root.classList.toggle("is-own-screen", own);
    root.classList.toggle("is-fullscreen", full);
    native.hidden = !(own && typeof video.webkitEnterFullscreen === "function");
    fullscreen.setAttribute("aria-label", full ? t.exitFullscreen : t.fullscreen);
  };
  on(doc, "fullscreenchange", syncScreen);
  // Ответ хозяина в режиме host: раскрыл ли он карточку (on), свой ли это экран (own), не смог ли (failed)
  const fullscreenState = (state) => {
    pageFullscreen = !!state && state.on === true;
    pageOwn = !!state && state.own === true;
    clearTimeout(askTimer);
    if (state && state.failed === true) ownFullscreen();
    syncScreen();
  };
  on(native, "click", () => {
    try { video.webkitEnterFullscreen(); } catch (_) {}  // метаданных ещё нет — Safari откажет, панель останется
    showControls();
  });
  // Узкий плеер (до 700 px: без времени и громкости), шаги тесной панели (часть 3), высота меню и их столбцы — по
  // размеру корня: кадр брал их у своего окна, а плеер на странице — лишь её часть. Высота — и углу: туда уходит
  // скорость
  if (typeof ResizeObserver === "function") {
    const sized = new ResizeObserver(() => {
      root.classList.toggle("is-narrow", root.clientWidth <= 700);
      controls.style.setProperty("--ap-player-height", root.clientHeight + "px");
      corner.style.setProperty("--ap-player-height", root.clientHeight + "px");
      fitPanel();
      fitMenu(qualityMenu);
      fitMenu(speedMenu);
    });
    sized.observe(root);
    lives.add(() => sized.disconnect());
  }
  const pipApi = doc.pictureInPictureEnabled === true && typeof video.requestPictureInPicture === "function";
  const pipWebkit = !pipApi && typeof video.webkitSetPresentationMode === "function"
    && typeof video.webkitSupportsPresentationMode === "function"
    && video.webkitSupportsPresentationMode("picture-in-picture");
  pip.hidden = !(pipApi || pipWebkit) || options.pip === false;
  const togglePip = () => {
    if (pipApi && doc.pictureInPictureElement) doc.exitPictureInPicture().catch(() => {});
    else if (pipApi) video.requestPictureInPicture().catch(() => {});
    else if (pipWebkit) {
      const pipOn = video.webkitPresentationMode === "picture-in-picture";
      video.webkitSetPresentationMode(pipOn ? "inline" : "picture-in-picture");
    }
    showControls();
  };
  on(pip, "click", togglePip);
