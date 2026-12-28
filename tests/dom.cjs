/*
 * Обвязка проверок: поддельный документ — столько DOM, сколько берёт библиотека. Узлы и текст, атрибуты, классы,
 * hidden и value, стиль, фокус; события с погружением и всплытием (у событий видео всплытия нет), once и capture;
 * простые селекторы: тег, #id, .класс, [атрибут], [атрибут='значение'], :not(…), список через запятую — без
 * комбинаторов (другой селектор — ошибка, а не тихий промах), :hover — флаг hover узла. Раскладки нет: размеры узла —
 * box (offsetWidth, clientWidth, scrollWidth…) и rect (getBoundingClientRect), их ставит проверка; по умолчанию 0.
 * Видео — tests/media.cjs. MutationObserver — по смене атрибута, микрозадачей, как в браузере.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";

/** Событие по узлу: погружение от окна, сам узел, всплытие (bubbles: false — без него); ответ — не отменено ли. */
function dispatch(target, event) {
  const path = [];
  for (let node = target; node; node = node.parentNode) path.push(node);
  const top = path[path.length - 1];
  if (top.nodeType === 9 && top.defaultView) path.push(top.defaultView);
  let stopped = false;
  Object.assign(event, { target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; },
    stopPropagation() { stopped = true; } });
  const call = (node, phase) => {
    const list = ((node._on || {})[event.type] || []).slice();
    for (const item of list) {
      if (stopped || (phase !== "target" && item.capture !== (phase === "capture"))) continue;
      if (item.once) node.removeEventListener(event.type, item.fn, item.capture);
      event.currentTarget = node;
      item.fn.call(node, event);
    }
  };
  for (let i = path.length - 1; i > 0 && !stopped; i--) call(path[i], "capture");
  if (!stopped) call(target, "target");
  if (event.bubbles !== false) for (let i = 1; i < path.length && !stopped; i++) call(path[i], "bubble");
  return !event.defaultPrevented;
}

const capture = (options) => options === true || !!(options && options.capture);
/** Слушатели узла, документа и окна. */
const listening = {
  addEventListener(type, fn, options) {
    const list = (this._on[type] = this._on[type] || []);
    if (!list.some((item) => item.fn === fn && item.capture === capture(options))) {
      list.push({ fn, capture: capture(options), once: !!(options && options.once) });
    }
  },
  removeEventListener(type, fn, options) {
    this._on[type] = (this._on[type] || []).filter((item) => item.fn !== fn || item.capture !== capture(options));
  },
  dispatchEvent(event) { return dispatch(this, event); },
  /** Событие из проверки: fire("click"), fire("pointermove", {clientX: 10}). */
  fire(type, props) {
    return dispatch(this, Object.assign({ type, bubbles: !this.quiet || !this.quiet(type) }, props));
  },
  /** Сколько слушателей у узла — проверка уборки. */
  listeners(type) { return type ? (this._on[type] || []).length : Object.values(this._on).flat().length; },
};

const SIMPLE = /#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:=(?:'([^']*)'|"([^"]*)"|([\w-]+)))?\]|:not\(([^)]*)\)|:hover/g;
/** Один составной селектор без комбинаторов. */
function matchOne(el, selector) {
  const sel = selector.trim();
  const tag = /^([a-zA-Z][\w-]*|\*)?/.exec(sel)[0];
  const rest = sel.slice(tag.length);
  if (rest.replace(SIMPLE, "") !== "") throw new Error("tests/dom.cjs: unsupported selector " + selector);
  if (tag && tag !== "*" && el.localName !== tag.toLowerCase()) return false;
  for (const m of rest.matchAll(SIMPLE)) {
    const value = m[4] !== undefined ? m[4] : m[5] !== undefined ? m[5] : m[6];
    const ok = m[0] === ":hover" ? !!el.hover : m[1] ? el.getAttribute("id") === m[1]
      : m[2] ? el.classList.contains(m[2]) : m[3] ? el.hasAttribute(m[3]) && (value === undefined
        || el.getAttribute(m[3]) === value) : !matchOne(el, m[7]);
    if (!ok) return false;
  }
  return true;
}
const matches = (el, list) => el.nodeType === 1 && list.split(",").some((sel) => matchOne(el, sel));

class FakeNode {
  constructor(doc, nodeType) {
    Object.assign(this, { ownerDocument: doc, nodeType, parentNode: null, childNodes: [], _on: {} });
  }
  get children() { return this.childNodes.filter((node) => node.nodeType === 1); }
  get textContent() {
    return this.nodeType === 3 ? this.data : this.childNodes.map((node) => node.textContent).join("");
  }
  set textContent(value) {
    if (this.nodeType === 3) { this.data = String(value); return; }
    this.childNodes.splice(0).forEach((node) => { node.parentNode = null; });
    if (value !== "" && value !== null && value !== undefined) this.appendChild(this.doc().createTextNode(value));
  }
  doc() { return this.nodeType === 9 ? this : this.ownerDocument; }
  appendChild(node) { return this.insertBefore(node, null); }
  insertBefore(node, ref) {
    if (node.parentNode) node.parentNode.removeChild(node);
    const at = ref ? this.childNodes.indexOf(ref) : -1;
    this.childNodes.splice(at < 0 ? this.childNodes.length : at, 0, node);
    node.parentNode = this;
    return node;
  }
  removeChild(node) {
    const at = this.childNodes.indexOf(node);
    if (at >= 0) this.childNodes.splice(at, 1);
    node.parentNode = null;
    return node;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  contains(other) {
    for (let node = other; node; node = node.parentNode) if (node === this) return true;
    return false;
  }
  querySelectorAll(selector) {
    const found = [];
    const walk = (node) => node.children.forEach((child) => {
      if (matches(child, selector)) found.push(child);
      walk(child);
    });
    walk(this);
    return found;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}
Object.assign(FakeNode.prototype, listening);

const BOX = ["offsetWidth", "offsetHeight", "offsetLeft", "offsetTop", "clientWidth", "clientHeight", "clientLeft",
  "clientTop", "scrollWidth", "scrollHeight"];
const REFLECT = { id: "id", title: "title", type: "type", className: "class" };

class FakeElement extends FakeNode {
  constructor(doc, tag) {
    super(doc, 1);
    Object.assign(this, { localName: tag.toLowerCase(), tagName: tag.toUpperCase(), _attrs: new Map(), box: {},
      rect: null, hover: false, style: style() });
  }
  setAttribute(name, value) { this._attrs.set(name, String(value)); this.ownerDocument.mutated(this, name); }
  getAttribute(name) { return this._attrs.has(name) ? this._attrs.get(name) : null; }
  hasAttribute(name) { return this._attrs.has(name); }
  removeAttribute(name) { if (this._attrs.delete(name)) this.ownerDocument.mutated(this, name); }
  get hidden() { return this.hasAttribute("hidden"); }
  set hidden(on) { if (on) this.setAttribute("hidden", ""); else this.removeAttribute("hidden"); }
  get value() { return this._value !== undefined ? this._value : this.getAttribute("value") || ""; }
  set value(text) { this._value = String(text); }
  get isContentEditable() { return this.getAttribute("contenteditable") === "true"; }
  get classList() {
    const read = () => (this.getAttribute("class") || "").split(/\s+/).filter(Boolean);
    const write = (list) => this.setAttribute("class", list.join(" "));
    const list = {
      add: (...names) => write(read().concat(names.filter((name) => !read().includes(name)))),
      remove: (...names) => {
        if (read().some((name) => names.includes(name))) write(read().filter((name) => !names.includes(name)));
      },
      contains: (name) => read().includes(name),
      toggle: (name, force) => {
        const on = force === undefined ? !read().includes(name) : !!force;
        if (on) list.add(name);
        else list.remove(name);
        return on;
      },
    };
    return list;
  }
  getBoundingClientRect() {
    const r = Object.assign({ left: 0, top: 0, width: 0, height: 0 }, this.rect);
    return Object.assign(r, { right: r.left + r.width, bottom: r.top + r.height, x: r.left, y: r.top });
  }
  matches(selector) { return matches(this, selector); }
  closest(selector) {
    for (let node = this; node && node.nodeType === 1; node = node.parentNode) if (matches(node, selector)) return node;
    return null;
  }
  focus() {
    const doc = this.ownerDocument;
    if (doc.activeElement === this) return;
    doc.activeElement = this;
    this.fire("focusin");
  }
  blur() { if (this.ownerDocument.activeElement === this) this.ownerDocument.activeElement = this.ownerDocument.body; }
}
BOX.forEach((name) => Object.defineProperty(FakeElement.prototype, name, { get() { return this.box[name] || 0; } }));
Object.keys(REFLECT).forEach((name) => Object.defineProperty(FakeElement.prototype, name, {
  get() { return this.getAttribute(REFLECT[name]) || ""; },
  set(value) { this.setAttribute(REFLECT[name], value); },
}));

/** Стиль узла: свойства как есть, setProperty и getPropertyValue — для переменных. */
function style() {
  const vars = {};
  return { setProperty: (name, value) => { vars[name] = String(value); }, getPropertyValue: (name) => vars[name] || "",
    removeProperty: (name) => { delete vars[name]; } };
}

class FakeText extends FakeNode {
  constructor(doc, text) {
    super(doc, 3);
    this.data = String(text);
  }
}

module.exports = { FakeNode, FakeElement, FakeText, dispatch, listening, matches };
