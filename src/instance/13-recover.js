/*
 * Экземпляр, часть 13: показ после сбоя возвращается сам. Сеть (MediaError 2) или зависание — зритель хочет показ (не
 * пауза и не конец), а позиция 15 с не идёт и данные не приходят, или перемотка столько же не кончается; до первого
 * показа после загрузки, до первых данных после перемотки и для первой попытки — 45 с, а у плеера, что уже показывал
 * видео, первой попытке — 20 с. Тогда тот же источник заново с позиции через 1, 3 и 6 с с плашкой «Восстанавливаем
 * видео…», с первой попытки — хозяину проверить сервер видео (событие check, часть 16): ошибкам до трёх попыток,
 * тихому зависанию одна, а плеер, ещё не показавший видео, сразу просит хозяина. Разбор (3) — одна попытка; источник
 * не годится (4) или попытки кончились — просьба хозяину (refresh). Ошибка 1 — наши же смены источника; без сети
 * попытки не тратятся — ждём online. Позиция — последняя секунда показа или точка перемотки, и во время
 * восстановления (часть 2, seekVideo); пошло само, пока ждём попытку или хозяина, — их нет. Пауза зрителя остаётся
 * паузой, пауза браузера после сбоя — нет. Пока показ не вернулся, время хозяину не идёт; звук, скорость и качество
 * остаются. Источник ставит часть 14 через его тип, сбои типа приходят сюда же. Источник с запасным адресом до
 * первого показа вместо попытки переходит на него (часть 15).
 * Хозяину: recovering {reason, attempt} — плашка встала или пошла новая попытка (reason: network, decode, stall —
 * данных нет, offline, source, retries, no-source, backup, continue — «Продолжить» после отказа); recovered — показ
 * вернулся и плашка снята; не вернулся — failed (часть 16).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  const recoverPlate = el.recover;
  const RETRY_DELAYS = [1000, 3000, 6000];
  const STALL_MS = 15000;
  const START_MS = 45000;  // до первого показа: медленный первый ответ сервера видео
  const SHOWN_RETRY_MS = 20000;  // попытке 1 у плеера, что показывал: источник только что отдавал
  const HEALTHY_MS = 60000;
  let attempts = 0, decodeRetried = false, pending = null, started = false, shown = false, recovery = false;
  let progressAt = performance.now(), restoreStarted = 0, healthySince = 0, retryTimer = 0, rate = video.playbackRate;
  let waitingOnline = false, waitingServer = false, reloadAsked = false, refused = false;
  // Плашка сверху посередине; кнопки угла под ней не видны — в узком плеере она легла бы на них
  const plate = (text) => {
    recoverPlate.textContent = text;
    recoverPlate.hidden = !text;
    corner.classList.toggle("is-hidden", !!text);
    if (!bare) fitStart();  // плашка — тоже над ▶ (часть 3)
  };
  const recovering = (reason) => {
    recovery = true;
    emit("recovering", { reason, attempt: attempts });
  };
  const recovered = () => {
    if (!recovery) return;
    recovery = false;
    emit("recovered");
  };
  // Зависшее видео пошло само, пока ждём попытку (сеть вернулась, зритель перемотал): попытка не нужна
  const healed = () => {
    restoring = false;
    plate("");
    settled();
    syncToggle();
    sendTime();
    recovered();
  };
  // Позиция и движение показа. Пока источник грузится заново (pending), время идёт от нуля — не в счёт; счётчик
  // попыток — сначала после минуты показа
  on(video, "timeupdate", () => {
    if (pending || !Number.isFinite(video.currentTime)) return;
    const now = performance.now(), moved = video.currentTime !== lastTime;
    if (moved) progressAt = now;
    lastTime = video.currentTime;
    if (restoring && moved && !video.paused) healed();
    if (restoring) return;
    if (moved) started = shown = true;  // видео пошло после перемотки — снова 15 с
    if (!healthySince) healthySince = now;
    if (attempts && now - healthySince >= HEALTHY_MS) {
      attempts = 0;
      decodeRetried = false;
    }
  });
  // Перемотка — тоже позиция (во время восстановления её пишет и seekVideo, часть 2): туда и вернёмся. Часы зависания
  // — с её начала, и до первых данных после неё предел — как на старте
  on(video, "seeking", () => {
    if (!Number.isFinite(video.currentTime)) return;
    lastTime = video.currentTime;
    progressAt = performance.now();
    started = false;
  });
  on(video, "play", () => { wantPlay = true; });
  // Пауза браузера после сбоя (у Chrome — сразу за error) и при загрузке не в счёт; паузу зрителя ставит togglePlay
  on(video, "pause", () => { if (!restoring && !video.error) wantPlay = false; });  // и конец видео
  on(video, "playing", () => { started = shown = true; });
  on(video, "ratechange", () => { if (!restoring) rate = video.playbackRate; });
  on(video, "durationchange", () => {
    if (Number.isFinite(video.duration) && video.duration > 0) knownLength = video.duration;
  });
  // Данные приходят — не зависание, даже если позиция стоит: медленный первый байт, медленная сеть. У типов, что
  // грузят сами, — их data() (часть 14): progress при MSE браузеры шлют не все
  const dataCame = () => {
    progressAt = performance.now();
    if (restoring) restoreStarted = progressAt;
  };
  on(video, "progress", dataCame);
  // Без сети попытки не тратим и хозяину не пишем: плашка «Нет сети», с online — заново
  const offline = () => {
    if (navigator.onLine !== false) return false;
    if (!waitingOnline) {
      waitingOnline = true;
      restoring = true;
      plate(t.offline);
      recovering("offline");
      on(window, "online", () => {
        waitingOnline = false;
        plate(t.recovering);
        reloadSource();
      }, { once: true });
    }
    return true;
  };
  // Попытка. Тихо (stall: ни данных, ни ошибки) та же ссылка ещё раз не поможет: после попытки 1 — хозяину за
  // свежими, а плеер, ещё не показавший видео, просит его сразу; ошибки показа приходят сразу — им три
  const retry = (reason) => {
    clearTimeout(retryTimer);
    if (reloadAsked || refused || waitingServer || offline()) return;
    if (!shown && toBackup("retries")) return;
    if (attempts >= RETRY_DELAYS.length || (reason === "stall" && (attempts > 0 || !shown))) {
      return askPage("retries");
    }
    attempts++;
    recovering(reason);
    askCheck();
    restoring = true;
    restoreStarted = performance.now();
    plate(t.recovering);
    syncToggle();
    retryTimer = setTimeout(reloadSource, RETRY_DELAYS[attempts - 1]);
  };
  // Ошибка показа (из части 6): true — её взяли здесь. MediaError: 1 — прервали мы сами (смена источника), 2 — сеть,
  // 3 — разбор, 4 — источник не годится
  const recoverFromError = () => {
    const code = video.error ? video.error.code : 0;
    if (code === 1) return true;
    if (!sources.length) return false;
    if (code === 4 || (code === 3 && decodeRetried)) {
      askPage(code === 4 ? "source" : "decode");
      return true;
    }
    if (code === 3) decodeRetried = true;
    retry(code === 3 ? "decode" : "network");
    return true;
  };
  // Зависание меряем отметками времени: в фоновой вкладке таймеры прореживаются, а отметки — нет. Попытка, которая сама
  // не вернула показ за то же время, — тоже тихое зависание (retry молчит, пока ждём хозяина, сеть или после отказа)
  setInterval(() => {
    // 45 с — показу после загрузки и перемотки до первых данных и первой попытке плеера, что видео ещё не показывал;
    // 20 с — первой попытке после показа; дальше 15 с: сервер жив, видео стоит
    const now = performance.now();
    const limit = started || (restoring && attempts > 1) ? STALL_MS
      : restoring && attempts === 1 && shown ? SHOWN_RETRY_MS : START_MS;
    if (restoring) {
      if (now - restoreStarted >= limit) retry("stall");
      return;
    }
    if (!wantPlay || video.paused) {  // пауза — и конец видео, и ▶, которую браузер не пустил
      progressAt = now;
      return;
    }
    if (now - progressAt >= limit) retry("stall");
  }, 2000);
