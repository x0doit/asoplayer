/*
 * Клавиши плеера с фокусом на странице (src/page/keys.js, AsoPlayer.keys): ← → пробел, F и M — плееру; ↑ и ↓ — по
 * правилу YouTube: играет или во весь экран — громкость; на паузе — громкость, если последним нажимали по блоку плеера
 * или фокус ушёл в его iframe, иначе страница листается. Поля ввода, открытое окно, Ctrl/Alt/Meta, взятая клавиша,
 * пробел на кнопке и стрелки в меню — мимо плеера; страница не листается, только когда клавиша ушла ему. Перенесено из
 * проверок страницы AsoPlay (page-player-keys).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { sandbox } = require("./player.cjs");

/** Страница: блок плеера #card с iframe, заголовок вне блока; target — плеер, старый кадр, свой плеер или нет. */
function page({ target = "player", playing = false, fullscreen = false } = {}) {
  const b = sandbox();
  const doc = b.doc;
  const add = (parent, tag, attrs = {}) => {
    const el = parent.appendChild(doc.createElement(tag));
    Object.keys(attrs).forEach((name) => el.setAttribute(name, attrs[name]));
    return el;
  };
  const card = add(doc.body, "section", { id: "card" });
  const iframe = add(card, "iframe"), outside = add(doc.body, "h1");
  const sent = [], steps = [], state = { playing, fullscreen };
  const targets = {
    player: { press: (key) => sent.push(key), can: { volumeKeys: true } },
    old: { press: (key) => sent.push(key), can: { volumeKeys: false } },
    own: { volumeStep: (dir) => steps.push(dir) },
    none: null,
  };
  const unbind = b.AsoPlayer.keys({ target: () => targets[target], box: "#card, .ep-panel",
    playing: () => state.playing, fullscreen: () => state.fullscreen });
  const press = (key, mods = {}) => !doc.activeElement.fire("keydown", Object.assign({ key }, mods));
  // Нажатие в iframe странице не видно: окно теряет фокус, фокус страницы — на iframe
  const focusFrame = () => {
    doc.activeElement = iframe;
    b.win.fire("blur");
    b.run(0);
    doc.activeElement = doc.body;
  };
  return Object.assign(b, { add, card, outside, sent, steps, state, unbind, press, focusFrame,
    touch: (el) => el.fire("pointerdown"), focus: (el) => el.fire("focusin") });
}

test("← → space, F and M go to the player whatever the state; ↑ ↓ after load on a paused page scroll it", () => {
  const p = page();
  for (const key of ["ArrowLeft", "ArrowRight", " "]) assert.equal(p.press(key), true, key);
  assert.equal(p.press("а", { code: "KeyF" }), true, "F by its place, in the Russian layout too");
  p.press("ь", { code: "KeyM" });
  p.press("ь", { code: "KeyM", repeat: true });
  assert.equal(p.press("ArrowUp"), false, "after load, paused, nothing pressed: the page scrolls");
  assert.deepEqual(p.sent, ["ArrowLeft", "ArrowRight", "Space", "KeyF", "KeyM"]);
});

test("paused: a press on the player block gives ↑ ↓ to it, a press on the page takes them back", () => {
  const p = page();
  p.touch(p.card);
  assert.equal(p.press("ArrowUp"), true);
  p.touch(p.outside);
  assert.equal(p.press("ArrowDown"), false);
  const episodes = p.add(p.add(p.doc.body, "section", { class: "ep-panel" }), "button");
  p.touch(episodes);
  assert.equal(p.press("ArrowDown"), true, "the episode list is part of the player block");
  p.focus(p.outside);
  assert.equal(p.press("ArrowUp"), false, "keyboard focus outside the block counts as the page");
  assert.deepEqual(p.sent, ["ArrowUp", "ArrowDown"]);
});

test("a press on the player block keeps ↑ ↓ with it when the browser moves focus to the page container", () => {
  // Был в кадре, нажал по месту без фокуса (заголовок списка серий): фокус падает на контейнер вне блока
  const p = page();
  p.focusFrame();
  const head = p.add(p.add(p.doc.body, "section", { class: "ep-panel" }), "div");
  p.touch(head);
  p.focus(p.doc.body);
  assert.equal(p.press("ArrowDown"), true, "the press, not the focus it caused, decides");
  p.focus(p.outside);
  assert.equal(p.press("ArrowUp"), false, "a later keyboard focus outside the block is the page again");
});

test("paused: focus that went into the player frame gives ↑ ↓ to the player; playing or full screen — always", () => {
  const p = page();
  p.touch(p.outside);
  p.focusFrame();
  assert.equal(p.press("ArrowUp"), true);
  const q = page({ playing: true });
  q.touch(q.outside);
  assert.equal(q.press("ArrowDown"), true);
  q.state.playing = false;
  q.state.fullscreen = true;
  assert.equal(q.press("ArrowUp"), true);
  assert.deepEqual(q.sent, ["ArrowDown", "ArrowUp"]);
});

test("a page's own player gets ↑ ↓ as volumeStep and none of ← → space; a player without volume keys — none", () => {
  const own = page({ target: "own", playing: true });
  assert.deepEqual([own.press("ArrowUp"), own.press("ArrowDown"), own.press("ArrowLeft")], [true, true, false]);
  assert.deepEqual(own.steps, [1, -1]);
  const old = page({ target: "old", playing: true });
  assert.equal(old.press("ArrowDown"), false);
  const none = page({ target: "none", playing: true });
  for (const key of ["ArrowUp", "ArrowLeft", " "]) assert.equal(none.press(key), false, key);
});

test("typing, a dialog, Ctrl/Alt/Meta, a taken key, space on a button and arrows in a menu stay away", () => {
  const p = page({ playing: true });
  for (const [tag, attrs] of [["input"], ["textarea"], ["select"], ["div", { contenteditable: "true" }]]) {
    p.doc.activeElement = p.add(p.doc.body, tag, attrs);
    assert.equal(p.press("ArrowUp"), false, tag);
  }
  p.doc.activeElement = p.doc.body;
  const dialog = p.add(p.doc.body, "div", { "aria-modal": "true" });
  assert.equal(p.press("ArrowDown"), false);
  dialog.remove();
  for (const mods of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
    assert.equal(p.press("ArrowUp", mods), false, JSON.stringify(mods));
  }
  const taken = (event) => event.preventDefault();  // клавишу уже взял кто-то на странице
  p.doc.body.addEventListener("keydown", taken);
  p.press("ArrowUp");
  p.doc.body.removeEventListener("keydown", taken);
  p.doc.activeElement = p.add(p.doc.body, "button");
  assert.equal(p.press(" "), false);
  assert.equal(p.press("ArrowUp"), true, "↑ on a plain button still goes to the player");
  p.doc.activeElement = p.add(p.add(p.doc.body, "div", { role: "menu" }), "button", { role: "menuitem" });
  assert.equal(p.press("ArrowDown"), false);
  p.doc.activeElement = p.add(p.add(p.doc.body, "div", { role: "listbox" }), "div", { role: "option", tabindex: "0" });
  assert.equal(p.press("ArrowDown"), false);
  assert.deepEqual(p.sent, ["ArrowUp"]);
});

test("unbinding removes every listener", () => {
  const p = page({ playing: true });
  p.unbind();
  assert.deepEqual([p.doc.listeners(), p.win.listeners()], [0, 0]);
});
