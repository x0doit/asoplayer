/*
 * Обвязка проверок: документ и окно на подделках (tests/dom.cjs, tests/media.cjs). Часы ручные: clock.now — и
 * performance.now(), и Date.now(); таймеры с отменой — списком timers (run(ms) — таймеры этой задержки), интервалы —
 * списком intervals (tick(ms) — часы вперёд и каждый интервал один раз, как у прежней обвязки кадра). Сеть —
 * navigator.onLine, online() — событие окна. ResizeObserver зовёт проверка (resized()), MutationObserver — атрибуты
 * микрозадачей. MessageChannel — порты с копиями сообщений через setImmediate; закрытый порт и порт ушедшего документа
 * (owner.gone) не шлют и не слышат. requestAnimationFrame не зовётся никогда.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const { FakeNode, FakeElement, FakeText, listening } = require("./dom.cjs");
const { FakeVideo } = require("./media.cjs");

class FakeDocument extends FakeNode {
  constructor(env) {
    super(null, 9);
    Object.assign(this, { env, baseURI: "https://site.test/watch/1", fullscreenElement: null, watchers: [] });
    this.documentElement = this.appendChild(this.createElement("html"));
    this.head = this.documentElement.appendChild(this.createElement("head"));
    this.body = this.documentElement.appendChild(this.createElement("body"));
    this.activeElement = this.body;
  }
  createElement(tag) {
    return tag.toLowerCase() === "video" ? new FakeVideo(this, this.env) : new FakeElement(this, tag);
  }
  createElementNS(ns, tag) { return Object.assign(new FakeElement(this, tag), { namespaceURI: ns }); }
  createTextNode(text) { return new FakeText(this, text); }
  getElementById(id) { return this.querySelector("#" + id); }
  /** Атрибут узла поменялся: наблюдателям — микрозадачей, одной на пачку. */
  mutated(el, name) {
    this.watchers.forEach((w) => {
      if (w.target !== el || (w.filter && !w.filter.includes(name))) return;
      w.records.push({ type: "attributes", target: el, attributeName: name });
      if (w.records.length === 1) Promise.resolve().then(() => w.flush());
    });
  }
}

/** Окно с документом: globals для vm-контекста сборки и ручки часов, таймеров и наблюдателей. */
function browser(env = {}) {
  const doc = new FakeDocument(env);
  const clock = { now: 1000 }, timers = [], intervals = [], resizers = [];
  let lastId = 0;
  const drop = (list, id) => { const at = list.findIndex((t) => t.id === id); if (at >= 0) list.splice(at, 1); };
  const win = Object.assign({ _on: {} }, listening);
  class MutationObserver {
    constructor(fn) { this.fn = fn; }
    observe(target, options) {
      const watch = { observer: this, target, filter: options && options.attributeFilter, records: [],
        flush: () => { if (watch.records.length) this.fn(watch.records.splice(0), this); } };
      doc.watchers.push(watch);
    }
    disconnect() { doc.watchers = doc.watchers.filter((w) => w.observer !== this); }
  }
  class ResizeObserver {
    constructor(fn) { this.fn = fn; this.targets = []; resizers.push(this); }
    observe(target) { this.targets.push(target); }
    disconnect() { this.targets = []; }
  }
  const dead = (port) => port.closed || !!port.owner.gone;
  const port = () => ({ owner: win, other: null, closed: false, onmessage: null,
    postMessage(message) {
      const to = this.other, data = JSON.parse(JSON.stringify(message));
      if (!dead(this)) setImmediate(() => { if (!dead(to) && to.onmessage) to.onmessage({ data, target: to }); });
    },
    close() { this.closed = true; } });
  class MessageChannel {
    constructor() {
      Object.assign(this, { port1: port(), port2: port() });
      [this.port1.other, this.port2.other] = [this.port2, this.port1];
    }
  }
  Object.assign(win, {
    document: doc, navigator: { onLine: true, userAgent: "AsoPlayer tests" }, screen: { width: 1920, height: 1080 },
    performance: { now: () => clock.now }, console, URL, DOMException, MutationObserver, ResizeObserver,
    MessageChannel, getComputedStyle: () => ({ paddingRight: "0px", getPropertyValue: () => "" }),
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    setTimeout: (fn, ms = 0) => { timers.push({ fn, ms, id: ++lastId }); return lastId; },
    clearTimeout: (id) => drop(timers, id),
    setInterval: (fn, ms = 0) => { intervals.push({ fn, ms, id: ++lastId }); return lastId; },
    clearInterval: (id) => drop(intervals, id),
  });
  doc.defaultView = win;
  return {
    win, doc, clock, timers, intervals,
    /** Таймеры задержки ms — по порядку постановки. */
    run: (ms) => timers.filter((t) => t.ms === ms).forEach((t) => {
      const at = timers.indexOf(t);
      if (at < 0) return;  // снят таймером раньше в этом же проходе
      timers.splice(at, 1);
      t.fn();
    }),
    tick: (ms) => { clock.now += ms; intervals.slice().forEach((t) => { if (intervals.includes(t)) t.fn(); }); },
    online: () => win.fire("online"),
    /** Новый размер узла: box и rect, потом наблюдатели размера. */
    resized: (el, box) => {
      Object.assign(el.box, box);
      el.rect = Object.assign({}, el.rect, { width: box.clientWidth, height: box.clientHeight });
      resizers.forEach((r) => { if (r.targets.includes(el)) r.fn([{ target: el }], r); });
    },
  };
}

module.exports = { browser, FakeDocument };
