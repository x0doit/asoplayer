/*
 * Объект AsoPlayer — последняя часть сборки: всё, что библиотека отдаёт наружу. Остальные части лежат в той же
 * обёртке и снаружи не видны; VERSION ставит сборка из package.json, PROTOCOL — номер протокола кадра
 * (frame/protocol.js: меняется лишь при ломающем; хозяин видит его в ready).
 * create(root, options) — плеер в элементе страницы root: разметка, панель, клавиши, восстановление показа; ответ —
 * плеер: события, команды и состояние (instance/17-api.js), destroy() — снять всё и вернуть элемент пустым.
 * frame(options) — плеер в документе кадра (dist/frame.html) и протокол к странице (frame/frame.js); connect(iframe) —
 * на странице: кадр как плеер с тем же интерфейсом (frame/connect.js). keys(options) — клавиши плеера, когда фокус на
 * странице (page/keys.js); skips(box, player, options) — кнопки пропуска отрезков и «дальше» поверх видео
 * (page/skips.js).
 * sourceType(name, spec) — свой тип источника (sources/types.js).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const AsoPlayer = Object.freeze({
  version: VERSION,
  create(root, options) {
    if (!root || root.nodeType !== 1) throw new TypeError("AsoPlayer.create: root must be an element");
    return createInstance(root, options && typeof options === "object" ? options : {});
  },
  frame(options) {
    if (typeof document === "undefined" || !document.body) {
      throw new Error("AsoPlayer.frame: call it in the frame document");
    }
    return startFrame(options);
  },
  connect: (iframe) => connectFrame(iframe),
  keys: (options) => bindKeys(options),
  skips: (box, player, options) => mountSkips(box, player, options),
  sourceType,
});
