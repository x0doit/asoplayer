/*
 * Страница: клавиши плеера, когда фокус на странице, — AsoPlayer.keys(options), ответ — отписка. ← и → — на 5 с назад
 * и вперёд, пробел — пауза и пуск, ↑ и ↓ — громкость, F — во весь экран, M — звук (F и M — по месту клавиши, e.code:
 * и в русской раскладке; зажатые — один раз). target() — куда клавиша: плеер библиотеки или AsoPlayer.connect
 * (press; ↑ и ↓ — если can.volumeKeys), или объект с volumeStep(dir) — громкость своего плеера на шаг вверх (1) или
 * вниз (-1); null — плеера нет. С фокусом в плеере клавиши ловит он сам. Набор текста (поле ввода, textarea, select,
 * contenteditable) и открытое окно (aria-modal) клавиш не отдают; пробел на кнопке или ссылке нажимает её, ↑ и ↓ в
 * меню и списке ходят по пунктам. ↑ и ↓ — по правилу YouTube: видео играет или плеер во весь экран — громкость; на
 * паузе — громкость, если последним нажимали по блоку плеера (box: элемент или селектор) или фокус ушёл в его iframe,
 * а после нажатия по странице и до первого нажатия — листают страницу. Страница не листается от клавиши, только
 * когда та ушла плееру. playing() и fullscreen() — по желанию: по умолчанию «не на паузе» и полный экран документа.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const PAGE_KEYS = { ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight", ArrowUp: "ArrowUp", ArrowDown: "ArrowDown",
  " ": "Space" };
const PAGE_CODES = { KeyF: "KeyF", KeyM: "KeyM" };
const TYPING = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
const CONTROL = "a[href], button, summary, [role='button'], [role='link'], [role='menuitem'], [tabindex]";
const LIST = "[role='menu'], [role='listbox']";
const closestOf = (el, selector) => (el && typeof el.closest === "function" ? el.closest(selector) : null);

const bindKeys = (given) => {
  const options = given && typeof given === "object" ? given : {};
  if (typeof options.target !== "function") throw new TypeError("AsoPlayer.keys: target must be a function");
  const doc = document, win = doc.defaultView;
  const box = options.box;
  const inBox = (el) => !!el && (typeof box === "string" ? !!closestOf(el, box)
    : !!box && box.nodeType === 1 && typeof box.contains === "function" && box.contains(el));
  const playing = typeof options.playing === "function" ? options.playing : () => {
    const target = options.target();
    return !!target && target.paused === false;
  };
  const fullscreen = typeof options.fullscreen === "function" ? options.fullscreen
    : () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  // "player" — последним нажимали по блоку плеера или фокус ушёл в его iframe; "page" — по странице; null — ещё нет
  let lastTouch = null;
  let pressed = null;  // где последний раз нажимали мышью или пальцем
  const onPress = (e) => { pressed = e.target; lastTouch = inBox(e.target) ? "player" : "page"; };
  // Фокус, который браузер ставит при нажатии, — на сам элемент или его контейнер, — нажатие не перебивает; в счёт
  // фокус с клавиатуры (Tab) и скриптом в другое место
  const onFocus = (e) => {
    if (pressed && e.target && typeof e.target.contains === "function" && e.target.contains(pressed)) return;
    pressed = null;
    lastTouch = inBox(e.target) ? "player" : "page";
  };
  // Нажатие внутри iframe странице не видно: окно теряет фокус, а фокус страницы — на iframe плеера
  const onBlur = () => setTimeout(() => {
    const el = doc.activeElement;
    if (el && el.tagName === "IFRAME" && inBox(el)) lastTouch = "player";
  }, 0);
  const onKeydown = (e) => {
    const key = PAGE_KEYS[e.key] || PAGE_CODES[e.code];
    if (!key || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.repeat && (key === "KeyF" || key === "KeyM")) return;
    const target = options.target();
    if (!target) return;
    const el = doc.activeElement;
    if (closestOf(el, TYPING) || (el && el.isContentEditable) || doc.querySelector("[aria-modal='true']")) return;
    const onControl = el && el !== doc.body && closestOf(el, CONTROL);
    if (key === "Space" && onControl) return;
    const press = typeof target.press === "function";
    if (key === "ArrowUp" || key === "ArrowDown") {
      if (onControl && closestOf(el, LIST)) return;
      if (!(playing() || fullscreen() || lastTouch === "player")) return;
      if (press && target.can && target.can.volumeKeys) target.press(key);
      else if (typeof target.volumeStep === "function") target.volumeStep(key === "ArrowUp" ? 1 : -1);
      else return;
    } else {
      if (!press) return;
      target.press(key);
    }
    e.preventDefault();
  };
  doc.addEventListener("keydown", onKeydown);
  doc.addEventListener("pointerdown", onPress, true);
  doc.addEventListener("focusin", onFocus, true);
  win.addEventListener("blur", onBlur);
  return () => {
    doc.removeEventListener("keydown", onKeydown);
    doc.removeEventListener("pointerdown", onPress, true);
    doc.removeEventListener("focusin", onFocus, true);
    win.removeEventListener("blur", onBlur);
  };
};
