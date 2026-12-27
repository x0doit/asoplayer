/*
 * Экземпляр, часть 15: запасной адрес источника (backup). У источников с запасным адресом видео сначала идёт по
 * основному. Сбой до первого показа — сразу, а после — когда попытки кончились или источник не годится (просьба
 * хозяину, часть 16): все источники переходят на запасные адреса с той же секунды, попытки — сначала; переход — один
 * на плеер, ошибка разбора (3) его не вызывает. Срок ссылок вышел — запасной адрес не поможет: просьба уходит хозяину
 * за новыми. Срок (expiresIn) — остаток в секундах от загрузки плеера, посчитанный сервером хозяина: часы зрителя могут
 * врать.
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
  const expiresIn = Number(options.expiresIn);
  const expiresAt = expiresIn > 0 ? Date.now() + expiresIn * 1000 : 0;
  let viaBackup = !sources.some((item) => item.backup);
  // true — перешли на запасные адреса (показ заново с той же секунды); false — переходить некуда, незачем или срок
  // вышел
  const toBackup = (why) => {
    if (viaBackup || why === "decode" || why === "no-source") return false;
    if (expiresAt && Date.now() >= expiresAt) return false;
    viaBackup = true;
    sources.forEach((item) => { if (item.backup) item.url = item.backup; });
    attempts = 0;
    decodeRetried = false;
    restoreNow();
    return true;
  };
