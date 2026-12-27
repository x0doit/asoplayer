/*
 * Объект AsoPlayer — последняя часть сборки: всё, что библиотека отдаёт наружу. Остальные части лежат в той же
 * обёртке и снаружи не видны; VERSION ставит сборка из package.json, PROTOCOL — номер протокола кадра (меняется лишь
 * при ломающем; хозяин видит его в ready).
 * create(root, options) — плеер в элементе страницы root: разметка, панель, клавиши, восстановление показа; ответ —
 * плеер: события, команды и состояние (instance/17-api.js), destroy() — снять всё и вернуть элемент пустым.
 * sourceType(name, spec) — свой тип источника (sources/types.js).
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
const PROTOCOL = 1;

const AsoPlayer = Object.freeze({
  version: VERSION,
  create(root, options) {
    if (!root || root.nodeType !== 1) throw new TypeError("AsoPlayer.create: root must be an element");
    return createInstance(root, options && typeof options === "object" ? options : {});
  },
  sourceType,
});
