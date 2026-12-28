/*
 * Экземпляр, часть 9: время над полосой перемотки, время словами для чтецов экрана, громкость стрелками ↑ и ↓ с
 * коротким показом уровня (он же — после клавиши M). Скорость — часть 10.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
  const tip = el.tip;
  const level = el.level;
  // Ползунок input range: его середина ходит от края до края минус половина ширины ползунка с каждой стороны
  const THUMB = 16;
  let levelTimer = 0;
  // Время полосы словами: «4 минуты 35 секунд из 20 минут»; длительности нет (прямой эфир) — только текущее
  const setSpokenTime = (time, duration) => {
    seek.setAttribute("aria-valuetext", duration > 0 ? spoken(time, t) + " " + t.of + " " + spoken(duration, t)
      : spoken(time, t));
  };
  const knownDuration = shownDuration;  // пока показ восстанавливается (часть 13) — последняя известная длительность
  // Доля полосы под точкой x: 0 — начало, 1 — конец
  const fractionAt = (x) => {
    const rect = seek.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - rect.left - THUMB / 2) / Math.max(1, rect.width - THUMB)));
  };
  // Подсказка над полосой: время, куда приведёт нажатие (полоса шагает по 1/1000 длительности); место — от корня
  // (внутри его рамки), у его краёв не вылезает; длительности нет — подсказки нет
  const showTip = (fraction) => {
    const duration = knownDuration();
    if (!duration) { tip.hidden = true; return; }
    const rect = seek.getBoundingClientRect();
    const box = root.getBoundingClientRect();
    tip.textContent = fmt(duration * Math.round(Math.min(1, Math.max(0, fraction)) * 1000) / 1000);
    tip.hidden = false;
    const half = tip.offsetWidth / 2;
    const x = rect.left - box.left - root.clientLeft + THUMB / 2 + fraction * Math.max(1, rect.width - THUMB);
    tip.style.left = Math.min(root.clientWidth - half - 4, Math.max(half + 4, x)) + "px";
    tip.style.top = (rect.top - box.top - root.clientTop - 8) + "px";
  };
  const hideTip = () => { tip.hidden = true; };
  // Мышь — время точки под курсором; палец и перетаскивание — время ползунка, пока его тянут
  on(seek, "pointermove", (event) => {
    if (seeking) showTip(Number(seek.value) / 1000);
    else if (event.pointerType === "mouse") showTip(fractionAt(event.clientX));
  });
  on(seek, "input", () => { if (seeking) showTip(Number(seek.value) / 1000); });
  on(seek, "pointerleave", () => { if (!seeking) hideTip(); });
  on(seek, "pointerup", (event) => { if (event.pointerType !== "mouse") hideTip(); });
  on(seek, "pointercancel", hideTip);
  on(seek, "change", () => { if (!seek.matches(":hover")) hideTip(); });
  // Громкость ±5 % от слышимой (выключенный звук — 0): вверх из «выключено» включает звук, вниз до нуля — выключает
  const stepVolume = (dir) => {
    const heard = video.muted ? 0 : video.volume;
    const next = Math.min(1, Math.max(0, Math.round((heard + dir * 0.05) * 100) / 100));
    video.volume = next;
    video.muted = next <= 0;
    syncVolume();
    showLevel();
  };
  // Слышимая громкость на миг сверху — после ↑ и ↓ и клавиши M (часть 8)
  const showLevel = () => {
    const heard = video.muted ? 0 : video.volume;
    level.textContent = heard > 0 ? fill(t.level, { n: Math.round(heard * 100) }) : t.levelOff;
    level.hidden = false;
    clearTimeout(levelTimer);
    levelTimer = setTimeout(() => { level.hidden = true; }, 1000);
    root.classList.remove("is-controls-hidden");
    scheduleControlsHide(1500);
  };
