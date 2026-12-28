/*
 * Время: «m:ss» и «h:mm:ss» — панели и подсказке над полосой; словами — чтецу экрана («4 минуты 35 секунд»): слова и
 * их формы — из словаря (shared/i18n), правило числа — plural.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const fmt = (value) => {
  value = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  const h = Math.floor(value / 3600);
  const m = Math.floor((value % 3600) / 60);
  const ss = String(value % 60).padStart(2, "0");
  return h ? h + ":" + String(m).padStart(2, "0") + ":" + ss : m + ":" + ss;
};

const spoken = (value, t) => {
  value = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  const h = Math.floor(value / 3600), m = Math.floor((value % 3600) / 60), s = value % 60;
  const parts = [];
  if (h) parts.push(h + " " + plural(h, t.hours));
  if (m) parts.push(m + " " + plural(m, t.minutes));
  if (s || !parts.length) parts.push(s + " " + plural(s, t.seconds));
  return parts.join(" ");
};
