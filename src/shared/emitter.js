/*
 * События экземпляра: on(имя, fn) — подписка, ответ — отписка; once — на один раз; off; emit. Обработчик, снятый во
 * время рассылки, событие уже не получает. Ошибка в обработчике хозяина плеер не ломает: остальные получают событие,
 * а она уходит в консоль отдельной задачей.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const emitter = () => {
  let map = Object.create(null);
  const off = (name, fn) => {
    if (map[name]) map[name] = map[name].filter((entry) => entry.fn !== fn);
  };
  const add = (name, fn, once) => {
    if (typeof fn !== "function") throw new TypeError("AsoPlayer: an event handler must be a function");
    (map[name] = map[name] || []).push({ fn, once });
    return () => off(name, fn);
  };
  const emit = (name, data) => {
    (map[name] || []).slice().forEach((entry) => {
      if (!map[name] || map[name].indexOf(entry) < 0) return;
      if (entry.once) off(name, entry.fn);
      try {
        entry.fn(data);
      } catch (err) {
        setTimeout(() => { throw err; }, 0);
      }
    });
  };
  return {
    on: (name, fn) => add(name, fn, false),
    once: (name, fn) => add(name, fn, true),
    off,
    emit,
    clear: () => { map = Object.create(null); },
  };
};
