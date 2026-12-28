/*
 * Экземпляр, часть 2: время и прогресс хозяину, позиция и длительность для полосы и клавиш, перемотка. Часть 3 —
 * пуск, пауза и панель, 4 — громкость, 5 — качество; 6–8 — кнопки, полоса и события видео, полный экран и картинка в
 * картинке, клавиши; 9–12 — время над полосой и уровень громкости, скорость, палец, снимок; 13–15 — показ после
 * сбоя, источник через его тип и запасной адрес; 16 — просьбы хозяину; 17 — команды и состояние; 18 — первый показ.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  // Время хозяину — по событиям видео и раз в секунду (часть 6); длительность 0 — ещё неизвестна
  const sendTime = () => {
    syncProgress();  // полоса — и во время восстановления: там точка возврата (часть 13)
    if (restoring) return;  // позиция ещё не вернулась: ноль после загрузки затёр бы прогресс
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const time = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    emit("timeupdate", { time, duration });
  };
  // Позиция и длительность для полосы и клавиш: пока показ восстанавливается (часть 13), у видео метаданных нет —
  // точка возврата и последняя известная длительность
  const shownTime = () => (restoring ? lastTime : Number.isFinite(video.currentTime) ? video.currentTime : 0);
  const shownDuration = () => {
    if (Number.isFinite(video.duration) && video.duration > 0) return video.duration;
    return restoring ? knownLength : 0;
  };
  // Перемотка зрителя и хозяина. Пока показ восстанавливается или метаданных нет, seeking может не быть — точку
  // возврата пишем сами: туда часть 13 и вернёт («Продолжить с», пересозданный плеер)
  const seekVideo = (time) => {
    if (restoring || video.readyState < 1) lastTime = time;
    try { video.currentTime = time; } catch (_) {}
  };
  const syncProgress = () => {
    const duration = shownDuration();
    const time = shownTime();
    if (!seeking) {
      seek.value = duration > 0 ? String(Math.min(1000, Math.max(0, Math.round(time / duration * 1000)))) : "0";
    }
    timeText.textContent = fmt(time) + " / " + fmt(duration);
    setSpokenTime(time, duration);
  };
  // Перемотка по слову хозяина: не дальше длины − 1 с, панель видна миг
  const seekTo = (time) => {
    if (!Number.isFinite(time) || time < 0) return;
    const duration = shownDuration();
    seekVideo(duration > 0 ? Math.min(time, Math.max(0, duration - 1)) : time);
    syncProgress();
    showControls();
  };
