/*
 * Словарь экземпляра по настройке lang: "ru" (по умолчанию), "en" или объект строк поверх русского. fill — числа в
 * места {имя}; plural — форма слова по числу: три формы — правило русского (1, 2–4, 5 и больше; 11–14 — много), две —
 * английского.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const LANGS = { ru: RU, en: EN };

const dictionary = (lang) => {
  if (lang && typeof lang === "object") return Object.assign({}, RU, lang);
  return LANGS[lang] || RU;
};

const fill = (text, values) => String(text).replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));

const plural = (n, forms) => {
  if (!Array.isArray(forms)) return String(forms);
  if (forms.length < 3) return n === 1 ? forms[0] : forms[forms.length - 1];
  const tens = n % 100, ones = n % 10;
  if (ones === 1 && tens !== 11) return forms[0];
  return ones >= 2 && ones <= 4 && (tens < 12 || tens > 14) ? forms[1] : forms[2];
};
