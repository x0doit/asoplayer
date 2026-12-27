/*
 * Объект AsoPlayer — последняя часть сборки: всё, что библиотека отдаёт наружу. Остальные части лежат в той же
 * обёртке и снаружи не видны; VERSION ставит сборка из package.json.
 * create(root, options) — плеер в элементе страницы root: разметка, панель, клавиши, восстановление показа; ответ —
 * плеер: on(имя, fn) и once — события (ответ — отписка), off, destroy() — снять всё и вернуть элемент пустым.
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
const AsoPlayer = Object.freeze({
  version: VERSION,
  create(root, options) {
    if (!root || root.nodeType !== 1) throw new TypeError("AsoPlayer.create: root must be an element");
    return createInstance(root, options && typeof options === "object" ? options : {});
  },
});
