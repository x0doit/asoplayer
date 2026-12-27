/*
 * Экземпляр, часть 4: громкость и звук — кнопка и ползунок в панели, клавиша M (часть 8). Начальные громкость и звук —
 * из настроек (volume от 0 до 1, muted): хранит выбор зрителя хозяин, по событию volumechange (часть 6).
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
  const syncVolume = () => {
    volumeRange.value = String(Math.round((video.muted ? 0 : video.volume) * 100));
    root.classList.toggle("is-muted", video.muted || video.volume <= 0);
    mute.setAttribute("aria-label", video.muted || video.volume <= 0 ? t.unmute : t.mute);
  };
  if (typeof options.volume === "number" && options.volume >= 0 && options.volume <= 1) video.volume = options.volume;
  if (options.muted === true) video.muted = true;
  syncVolume();
  const toggleMute = () => {
    video.muted = !video.muted;
    if (!video.muted && video.volume <= 0) video.volume = 0.75;
    syncVolume();
    showControls();
  };
  on(mute, "click", toggleMute);
  on(volumeRange, "input", () => {
    const value = Math.min(100, Math.max(0, Number(volumeRange.value) || 0)) / 100;
    video.volume = value;
    video.muted = value <= 0;
    syncVolume();
    showControls();
  });
