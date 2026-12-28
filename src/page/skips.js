/*
 * Страница: кнопки поверх видео — AsoPlayer.skips(box, player, options). Кнопка отрезка (опенинг, эндинг, свой)
 * видна на [from, to) и перематывает на to; «дальше» видна с секунды at до конца и зовёт onNext() (переход — дело
 * страницы), по умолчанию только во весь экран (next: "always" — всегда). Пока «дальше» видна, кнопки отрезка нет:
 * кнопка одна за раз. Какие отрезки показывать, решает страница (set); здесь — только кнопки. player — плеер
 * библиотеки, AsoPlayer.connect или свой объект с time, duration, seek(t) и on(имя, fn); panel и panelchange — по
 * желанию: по ним кнопки стоят по правому краю панели, на 12 px выше неё, а без них — как в плеере AsoPlay (12 и
 * 80 px, слой до 700 px — 8 и 70). Нажатая кнопка отрезка не возвращается, пока позиция не уйдёт с отрезка: старое
 * время, пришедшее после нажатия, её не мигнёт. Значки даёт страница — классами (icons), не HTML; без них у кнопки
 * одна подпись. Слой кнопок — во весь box, box лежит над видео во всю его площадь.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const SKIP_GAP = 12;  // зазор над панелью, px
const SKIP_LABELS = { opening: "skipOpening", ending: "skipEnding", skip: "skip" };
const skipNumber = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** Отрезки из данных страницы: from < to; kind — opening, ending или skip (незнакомый — skip) */
const readSkipParts = (list) => (Array.isArray(list) ? list : []).map((item) => {
  const from = item ? skipNumber(item.from) : null, to = item ? skipNumber(item.to) : null;
  if (from === null || to === null || !(from < to)) return null;
  return { from, to, kind: SKIP_LABELS[item.kind] ? item.kind : "skip",
    label: typeof item.label === "string" ? item.label : "" };
}).filter(Boolean);

const readSkipNext = (raw) => {
  const at = raw && typeof raw === "object" ? skipNumber(raw.at) : null;
  return at === null ? null : { at, label: typeof raw.label === "string" ? raw.label : "" };
};

const mountSkips = (box, player, given) => {
  if (!box || box.nodeType !== 1) throw new TypeError("AsoPlayer.skips: box must be an element");
  if (!player || typeof player.on !== "function" || typeof player.seek !== "function") {
    throw new TypeError("AsoPlayer.skips: player must have on() and seek()");
  }
  const options = given && typeof given === "object" ? given : {};
  const t = dictionary(options.lang);
  const icons = options.icons && typeof options.icons === "object" ? options.icons : {};
  const doc = box.ownerDocument;
  const layer = doc.createElement("div");
  layer.className = options.next === "always" ? "ap-skips is-next-always" : "ap-skips";
  // «Дальше» — первой: правило «кнопка одна за раз» прячет кнопку отрезка за ней (~)
  const button = (name) => {
    const node = doc.createElement("button");
    node.type = "button";
    node.className = "ap-skip " + name;
    node.hidden = true;
    return layer.appendChild(node);
  };
  const nextButton = button("ap-skip-next"), partButton = button("ap-skip-part");
  // Подпись и значок: значок — <i> с классами страницы (setAttribute, не HTML): у отрезка — перед подписью, у
  // «дальше» — после
  const dress = (node, label, icon, after) => {
    const text = doc.createElement("span");
    text.className = "ap-skip-label";
    text.textContent = label;
    const mark = typeof icon === "string" && icon.trim() ? doc.createElement("i") : null;
    if (mark) {
      mark.setAttribute("class", icon.trim() + " ap-skip-icon");
      mark.setAttribute("aria-hidden", "true");
    }
    node.textContent = "";
    (after ? [text, mark] : [mark, text]).forEach((part) => { if (part) node.appendChild(part); });
  };
  let parts = [], next = null, shown = null, held = null, nextHeld = false, dead = false;
  const now = () => skipNumber(player.time) || 0;
  const sync = () => {
    if (dead) return;
    const time = now(), duration = skipNumber(player.duration) || 0;
    if (held && (time < held.from || time >= held.to)) held = null;
    const part = parts.filter((item) => time >= item.from && time < item.to && item !== held)[0] || null;
    if (part && part !== shown) dress(partButton, part.label || t[SKIP_LABELS[part.kind]], icons[part.kind], false);
    shown = part;
    if (nextHeld && next && time < next.at) nextHeld = false;
    const showNext = !!(next && !nextHeld && duration > 0 && time > 0 && time >= next.at);
    // Атрибут — только когда видимость меняется: timeupdate идёт несколько раз в секунду
    if (partButton.hidden === !!part) partButton.hidden = !part;
    if (nextButton.hidden === showNext) nextButton.hidden = !showNext;
  };
  // Перемотка зрителя назад, внутрь нажатого отрезка, — кнопка снова нужна; наша перемотка на его конец — нет
  const onSeeking = () => {
    if (held && now() < held.to) held = null;
    sync();
  };
  const place = () => {
    if (dead) return;
    const panel = readPanel(player.panel);
    layer.classList.toggle("is-placed", !!panel);
    if (!panel) return;
    layer.style.setProperty("--ap-skip-right", panel.right + "px");
    layer.style.setProperty("--ap-skip-bottom", panel.bottom + panel.height + SKIP_GAP + "px");
  };
  partButton.addEventListener("click", () => {
    sync();  // позиция могла уйти с отрезка
    if (!shown) return;
    held = shown;
    partButton.hidden = true;
    player.seek(held.to);
  });
  nextButton.addEventListener("click", () => {
    sync();
    if (nextButton.hidden) return;
    nextHeld = true;
    nextButton.hidden = true;
    if (typeof options.onNext === "function") options.onNext();
  });
  const offs = [["timeupdate", sync], ["durationchange", sync], ["ended", sync], ["seeking", onSeeking],
    ["panelchange", place], ["ready", () => { place(); sync(); }]].map((pair) => {
    const off = player.on(pair[0], pair[1]);
    if (typeof off === "function") return off;
    return () => { if (typeof player.off === "function") player.off(pair[0], pair[1]); };
  });
  box.appendChild(layer);
  place();
  return {
    set(data) {
      if (dead) return;
      const source = data && typeof data === "object" ? data : {};
      parts = readSkipParts(source.segments);
      next = readSkipNext(source.next);
      shown = held = null;
      nextHeld = false;
      if (next) dress(nextButton, next.label || t.nextEpisode, icons.next, true);
      sync();
    },
    destroy() {
      if (dead) return;
      dead = true;
      offs.forEach((off) => off());
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    },
  };
};
