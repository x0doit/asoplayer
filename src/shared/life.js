/*
 * Жизнь экземпляра: всё, что destroy() должен снять, — слушатели корня, документа, окна и видео, таймеры, наблюдатели
 * и прочие хвосты (add). После end() ничего из этого не срабатывает и новое не ставится: поздние ответы видео,
 * браузера и сети приходят в пустоту.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const life = () => {
  const timers = new Set(), intervals = new Set(), ends = [];
  let over = false;
  return {
    timeout(fn, ms) {
      if (over) return 0;
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    },
    interval(fn, ms) {
      if (over) return 0;
      const id = setInterval(fn, ms);
      intervals.add(id);
      return id;
    },
    clear(id) {
      if (timers.delete(id)) clearTimeout(id);
      else if (intervals.delete(id)) clearInterval(id);
    },
    on(target, type, fn, options) {
      if (over) return;
      target.addEventListener(type, fn, options);
      ends.push(() => target.removeEventListener(type, fn, options));
    },
    add(fn) {
      if (over) fn();
      else ends.push(fn);
    },
    end() {
      if (over) return;
      over = true;
      timers.forEach((id) => clearTimeout(id));
      intervals.forEach((id) => clearInterval(id));
      timers.clear();
      intervals.clear();
      ends.splice(0).reverse().forEach((fn) => {
        try { fn(); } catch (_) {}
      });
    },
  };
};
