/*
 * Вид, разметка: видео, ▶, плашка-сообщение, кнопки в углу сверху (слева направо: системный плеер iPhone, картинка в
 * картинке, снимок), подсказка двойного тапа, панель (пуск и пауза, полоса, время, звук и громкость, скорость,
 * качество, полный экран), подсказка над полосой, уровень громкости и плашка восстановления. Порядок узлов — для
 * стилей (skin/*.css). crossorigin у видео ставит экземпляр — только по настройке хозяина.
 * Узел — [тег, свойства, ...дети], текст — строкой; свойство ref — имя ссылки экземпляра и класс ap-<ref> (volumeRange
 * — ap-volume-range). Подписи — из словаря, только текстом и атрибутами: HTML из данных в разметку не попадает.
 * mount — разметка в корень, корень — .asoplayer; unmount — обратно (destroy()). Готовую разметку документа кадра
 * (dist/frame.html: та же skin, русский словарь, у корня data-asoplayer-markup) mount подхватывает, а не строит: ▶,
 * которую нажали до скрипта, — та же; с другим языком — строит заново.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const SVG_NS = "http://www.w3.org/2000/svg";
const PATHS = {
  pip: "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5h-2V6H5v12h6v2H5a2 2 0 0 1-2-2V6Zm10 7h8v7h-8v-7Z",
  shot: "M9 4h6l1.6 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.4L9 4Zm3 5a4 4 0 1 0 0 8 4"
    + " 4 0 0 0 0-8Zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z",
  play: "M8 5.6v12.8a1 1 0 0 0 1.53.85l10.2-6.4a1 1 0 0 0 0-1.7L9.53 4.75A1 1 0 0 0 8 5.6Z",
  pause: "M7 5h3.5v14H7V5Zm6.5 0H17v14h-3.5V5Z",
  sound: "M4 9v6h4l5 4V5L8 9H4Zm12.2-1.2-1.4 1.4A4 4 0 0 1 16 12a4 4 0 0 1-1.2 2.8l1.4 1.4A6 6 0 0 0 18 12a6 6 0 0"
    + " 0-1.8-4.2Zm2.8-2.8-1.4 1.4A8 8 0 0 1 20 12a8 8 0 0 1-2.4 5.6L19 19a10 10 0 0 0 3-7 10 10 0 0 0-3-7Z",
  muted: "M4 9v6h4l5 4V5L8 9H4Zm14.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7"
    + " 2.7 1.4-1.4-2.7-2.7Z",
  enter: "M4 4h6v2H6v4H4V4Zm10 0h6v6h-2V6h-4V4ZM4 14h2v4h4v2H4v-6Zm14 0h2v6h-6v-2h4v-4Z",
  exit: "M8 4h2v6H4V8h4V4Zm6 0h2v4h4v2h-6V4ZM4 14h6v6H8v-4H4v-2Zm10 0h6v2h-4v4h-2v-6Z",
  native: "M10.5 9.2v5.6l4.3-2.8-4.3-2.8Z",
  ripple: "M3 3.2v15.6c0 .9 1 1.4 1.7.9L15 12.1v6.7c0 .9 1 1.4 1.7.9l10.6-7.8a1.1 1.1 0 0 0 0-1.8L16.7 2.3C16 1.8"
    + " 15 2.3 15 3.2v6.7L4.7 2.3C4 1.8 3 2.3 3 3.2Z",
};
const icon = (name, viewBox = "0 0 24 24", ...before) => ["svg", { class: "ap-icon ap-icon-" + name, viewBox,
  "aria-hidden": "true" }, ...before, ["path", { fill: "currentColor", d: PATHS[name] }]];

/** Разметка плеера деревом узлов; t — словарь экземпляра. */
const skin = (t) => [
  ["video", { ref: "video", playsinline: "", preload: "metadata" }],
  ["div", { ref: "note", role: "status", hidden: "" }],
  ["button", { ref: "start", type: "button", "aria-label": t.play }, ["span", {}]],
  ["div", { ref: "corner" },
    ["button", { ref: "native", type: "button", title: t.nativeTitle, hidden: "" },
      icon("native", "0 0 24 24", ["rect", { x: "6.5", y: "2.5", width: "11", height: "19", rx: "2.8", fill: "none",
        stroke: "currentColor", "stroke-width": "2" }]), t.native],
    ["button", { ref: "pip", type: "button", "aria-label": t.pip, title: t.pip, hidden: "" }, icon("pip")],
    ["button", { ref: "shot", type: "button", "aria-label": t.shot, title: t.shot }, icon("shot")]],
  ["div", { ref: "ripple", "aria-hidden": "true", hidden: "" }, icon("ripple", "0 0 30 22")],
  ["div", { ref: "controls" },
    ["button", { ref: "toggle", type: "button", "aria-label": t.toggle }, icon("play"), icon("pause")],
    ["input", { ref: "seek", type: "range", min: "0", max: "1000", value: "0", step: "1", "aria-label": t.seek }],
    ["div", { ref: "time" }, "0:00 / 0:00"],
    ["div", { ref: "volume" },
      ["button", { ref: "mute", type: "button", "aria-label": t.mute }, icon("sound"), icon("muted")],
      ["input", { ref: "volumeRange", type: "range", min: "0", max: "100", value: "100", step: "1",
        "aria-label": t.volume }]],
    ["div", { ref: "speedWrap" },
      ["button", { ref: "speedBtn", type: "button", "aria-label": t.speed }, "1×"],
      ["div", { ref: "speedMenu", role: "menu" }]],
    ["div", { ref: "qualityWrap" },
      ["button", { ref: "qualityBtn", type: "button", "aria-label": t.quality }, t.auto],
      ["div", { ref: "qualityMenu", role: "menu" }]],
    ["button", { ref: "fullscreen", type: "button", "aria-label": t.fullscreen }, icon("enter"), icon("exit")]],
  ["div", { ref: "tip", "aria-hidden": "true", hidden: "" }],
  ["div", { ref: "level", role: "status", hidden: "" }],
  ["div", { ref: "recover", role: "status", hidden: "" }],
];

const refClass = (ref) => "ap-" + ref.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

/** Узел дерева в DOM документа doc; ссылки по ref — в refs. */
const build = (doc, spec, refs, svg) => {
  if (typeof spec === "string") return doc.createTextNode(spec);
  const tag = spec[0], props = spec[1];
  const inSvg = svg || tag === "svg";
  const node = inSvg ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
  const classes = [props.ref && refClass(props.ref), props.class].filter(Boolean);
  if (props.ref) refs[props.ref] = node;
  if (classes.length) node.setAttribute("class", classes.join(" "));
  Object.keys(props).forEach((name) => {
    if (name !== "ref" && name !== "class") node.setAttribute(name, props[name]);
  });
  for (let i = 2; i < spec.length; i++) node.appendChild(build(doc, spec[i], refs, inSvg));
  return node;
};

// Корни с плеером: true — tabindex поставил плеер (клавиши ловит корень, щелчок по видео должен давать ему фокус)
const MOUNTED = new WeakMap();

/** Готовая разметка в корне — элементы по ref (классы ap-<ref>); не на русском или не хватает узла — null. */
const adopt = (root, t) => {
  if (!root.hasAttribute("data-asoplayer-markup") || t !== RU) return null;
  const refs = {};
  const found = (spec) => typeof spec === "string" || ((!spec[1].ref
    || !!(refs[spec[1].ref] = root.querySelector("." + refClass(spec[1].ref)))) && spec.slice(2).every(found));
  return skin(t).every(found) ? refs : null;
};

/** Разметка в корень (его прежнее содержимое уходит; готовая — остаётся, adopt); ответ — элементы по ref. */
const mount = (root, t) => {
  if (MOUNTED.has(root)) throw new Error("AsoPlayer: the element already holds a player, destroy() it first");
  const ready = adopt(root, t);
  const refs = ready || {};
  const nodes = ready ? [] : skin(t).map((spec) => build(root.ownerDocument, spec, refs, false));
  root.removeAttribute("data-asoplayer-markup");
  MOUNTED.set(root, !root.hasAttribute("tabindex"));
  if (MOUNTED.get(root)) root.setAttribute("tabindex", "-1");
  root.classList.add("asoplayer");
  if (ready) return refs;
  root.textContent = "";
  nodes.forEach((node) => root.appendChild(node));
  return refs;
};

/** Корень — как до mount: пустой, без класса плеера и его состояний (states), без своего tabindex. */
const unmount = (root, states) => {
  root.textContent = "";
  root.classList.remove("asoplayer", ...states);
  if (MOUNTED.get(root)) root.removeAttribute("tabindex");
  MOUNTED.delete(root);
};
