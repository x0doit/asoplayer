/*
 * Экземпляр, часть 15: запасной адрес источника (backup). У источников с запасным адресом видео сначала идёт по
 * основному. Сбой до первого показа — сразу, а после — когда попытки кончились или источник не годится (просьба
 * хозяину, часть 16): все источники переходят на запасные адреса с той же секунды, попытки — сначала; переход — один
 * на плеер (и на каждый новый список хозяина, часть 17), ошибка разбора (3) его не вызывает. Срок ссылок вышел —
 * запасной адрес не поможет: просьба уходит хозяину за новыми. Срок (expiresIn) — остаток в секундах от загрузки
 * плеера или от нового списка, посчитанный сервером хозяина: часы зрителя могут врать.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  let expiresAt = 0, viaBackup = true;
  // Новый список источников: срок его ссылок и переход на запасные адреса — заново
  const freshLinks = (expiresIn) => {
    const left = Number(expiresIn);
    expiresAt = left > 0 ? Date.now() + left * 1000 : 0;
    viaBackup = !sources.some((item) => item.backup);
  };
  freshLinks(options.expiresIn);
  // true — перешли на запасные адреса (показ заново с той же секунды); false — переходить некуда, незачем или срок
  // вышел
  const toBackup = (why) => {
    if (viaBackup || why === "decode" || why === "no-source") return false;
    if (expiresAt && Date.now() >= expiresAt) return false;
    viaBackup = true;
    sources.forEach((item) => { if (item.backup) item.url = item.backup; });
    attempts = 0;
    decodeRetried = false;
    recovering("backup");
    restoreNow();
    return true;
  };
