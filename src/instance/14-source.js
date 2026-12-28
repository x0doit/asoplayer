/*
 * Экземпляр, часть 14, источник показу — через его тип (sources/types.js): attach ставит адрес, прежний источник
 * снимается его destroy(). Тип видит секунду возврата и желание зрителя такими, какие они в миг, когда он их читает
 * (hls.js — когда скрипт пришёл). Сбои, после которых тип сам уже не грузит, идут в путь части 13: сеть — попытка,
 * разбор — как MediaError 3 (если видео само не в ошибке: её разберёт обработчик error), прочее — источник не годится;
 * attach с исключением — тоже. Данные типа — для сторожа зависания (dataCame). Ответы снятого источника не в счёт.
 * Загрузка заново (reloadSource) — тот же источник с позиции: и попытки, и смена качества, и новые ссылки хозяина.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  let attached = null, current = null;
  const detach = () => {
    const was = attached;
    attached = current = null;
    if (was) { try { was.destroy(); } catch (_) {} }
  };
  lives.add(detach);
  const typeFailed = (kind) => {
    if (kind === "network") return retry("network");
    if (kind === "media") {
      if (video.error) return;
      if (decodeRetried) return askPage("decode");
      decodeRetried = true;
      return retry("decode");
    }
    askPage("source");
  };
  const setSource = (item) => {
    detach();
    const token = current = {};
    const mine = () => current === token && !dead;
    const ctx = {
      get start() { return lastTime > 0 ? lastTime : 0; },
      get wanted() { return wantPlay; },
      options,
      data() { if (mine()) dataCame(); },
      fail(kind) { if (mine()) typeFailed(kind); },
    };
    let handle = null, threw = false;
    try { handle = item.kind.attach(video, item.url, ctx); } catch (_) { threw = true; }
    const own = handle && typeof handle.destroy === "function" ? handle : null;
    if (current === token) attached = own;
    else if (own) { try { own.destroy(); } catch (_) {} }  // тип уже сам сказал о сбое, и источник сменился
    if (threw) ctx.fail("source");
  };
  // Загрузка, которую ждём, уже не вернёт показ: новый источник, пустой список хозяина или destroy()
  const dropPending = () => {
    if (!pending) return;
    video.removeEventListener("loadedmetadata", pending.loaded);
    video.removeEventListener("seeked", pending.restored);
    pending = null;
  };
  lives.add(dropPending);
  // Видео нет (пустой список хозяина): источник снят, показ стоит
  const stopSource = () => {
    dropPending();
    detach();
    restoring = recovery = false;
    try {
      video.removeAttribute("src");
      video.load();
    } catch (_) {}
  };
  // Тот же источник заново; позицию и желание зрителя берём, когда метаданные пришли: он мог перемотать или
  // поставить паузу. Скорость — как была (load() её сбрасывает), качество — текущее
  const reloadSource = () => {
    const item = sources[currentQuality] || sources[0];
    if (!item || !item.url) return askPage("no-source");
    dropPending();
    restoring = true;
    started = false;
    restoreStarted = performance.now();
    healthySince = 0;
    const restored = () => {
      video.removeEventListener("seeked", restored);
      pending = null;
      restoring = false;
      progressAt = performance.now();
      plate("");
      settled();
      if (wantPlay) tryPlay();
      else showStart();
      syncToggle();  // ▶, которую браузер не пустил, — значок паузы
      sendTime();
      recovered();
    };
    const loaded = () => {
      video.removeEventListener("loadedmetadata", loaded);
      video.playbackRate = rate;
      if (lastTime > 0) {
        video.addEventListener("seeked", restored);
        try { video.currentTime = lastTime; } catch (_) { restored(); }
      } else {
        restored();
      }
    };
    pending = { loaded, restored };
    video.addEventListener("loadedmetadata", loaded);
    setSource(item);
  };
  // Смена качества зрителем (часть 5): с позиции и без нуля хозяину; во время восстановления и после отказа — заново
  // сейчас (часть 16)
  const reloadQuality = () => {
    if (restoring) return restoreNow();
    if (Number.isFinite(video.currentTime) && video.currentTime > 0) lastTime = video.currentTime;
    reloadSource();
  };
