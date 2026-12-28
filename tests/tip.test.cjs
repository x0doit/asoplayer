/*
 * Подсказка и громкость клавишами (src/instance/09-tip.js, 08-keys.js): время над полосой при наведении и
 * перетаскивании, в рамке корня; время словами для чтецов экрана; громкость стрелками ↑ и ↓ — шаг 5 %, пределы,
 * включение звука, показ уровня на секунду; Ctrl, Alt, Meta, открытое меню и ползунок громкости оставляют стрелки
 * браузеру; клавиша от хозяина (press) — то же. Перенесено из проверок кадра AsoPlay (player-frame-tip).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { player } = require("./player.cjs");

// Корень 800 × 450 в начале страницы, полоса 516 px от x 100, подсказка шириной 40 px
const framed = {
  prepare(b, root) {
    root.rect = { left: 0, top: 0, width: 800, height: 450 };
    root.box = { clientWidth: 800, clientHeight: 450 };
  },
};
const sized = async (duration) => {
  const f = await player({}, framed);
  f.el("seek").rect = { left: 100, top: 300, width: 516, height: 16 };
  f.el("tip").box = { offsetWidth: 40 };
  if (duration !== undefined) f.meta(duration);
  return f;
};
const hover = (f, clientX) => f.el("seek").fire("pointermove", { pointerType: "mouse", clientX });

test("the bar shows the time under the mouse: minute 16 of a 20-minute episode, clamped at both ends", async () => {
  const f = await sized(1200);
  const tip = f.el("tip");
  // Дорожка 516 px с ползунком 16: середина ползунка ходит от 108 до 608, доля 0,8 — на 508 px
  hover(f, 508);
  assert.deepEqual([tip.hidden, tip.textContent], [false, "16:00"]);
  hover(f, 20);
  assert.equal(tip.textContent, "0:00");
  f.root.box.clientWidth = 620;  // узкий плеер: конец полосы у самого края
  hover(f, 900);
  assert.deepEqual([tip.textContent, tip.style.left], ["20:00", `${620 - 20 - 4}px`], "inside the root at the right");
  f.el("seek").rect = { left: 0, top: 300, width: 516, height: 16 };  // полоса у самого левого края
  hover(f, 0);
  assert.equal(tip.style.left, `${20 + 4}px`, "and at the left edge");
  f.el("seek").fire("pointerleave");
  assert.equal(tip.hidden, true);
});

test("hours read h:mm:ss; no tip without a known duration (NaN, live)", async () => {
  const f = await sized(2 * 3600);
  hover(f, 108 + 0.503 * 500);
  assert.equal(f.el("tip").textContent, "1:00:21", "503/1000 of two hours: where a press lands");
  for (const duration of [NaN, Infinity, 0]) {
    f.video.duration = duration;
    hover(f, 300);
    assert.equal(f.el("tip").hidden, true, String(duration));
  }
});

test("at screen scale 125 % and 150 % the tip shows where Chrome put a press at that fractional point", async () => {
  // Замер в Chrome 25.11: полоса 326 px от x 80, серия 1560.128 с, мышь шагом настоящей (0,8 и 0,667 px). clientX
  // берётся как есть: округлённый или без дроби показал бы на 2–5 с мимо места нажатия
  const f = await sized(1560.128);
  f.el("seek").rect = { left: 80, top: 300, width: 326, height: 16 };
  const measured = [[96.6, "0:43"], [152.6, "5:24"], [276.6, "15:48"], [289.4, "16:54"],  // 125 %
    [90.3333, "0:12"], [115.6667, "2:18"], [276.3333, "15:48"], [301.6667, "17:54"]];  // 150 %
  for (const [clientX, landed] of measured) {
    hover(f, clientX);
    assert.equal(f.el("tip").textContent, landed, String(clientX));
  }
});

test("while the thumb is dragged (mouse or finger) the tip shows its time and leaves with the finger", async () => {
  const f = await sized(1200);
  const seek = f.el("seek"), tip = f.el("tip");
  seek.fire("pointerdown", { pointerType: "touch" });
  seek.value = "250";
  seek.fire("input");
  assert.equal(tip.textContent, "5:00");
  seek.fire("pointermove", { pointerType: "touch", clientX: 600 });
  assert.equal(tip.textContent, "5:00", "a dragged thumb shows its own time, not the finger's");
  seek.fire("pointerup", { pointerType: "touch" });
  assert.equal(tip.hidden, true);
});

test("the bar speaks the time in words", async () => {
  const f = await sized(1200);
  f.video._t = 275;
  f.video.fire("timeupdate");
  assert.equal(f.el("seek").getAttribute("aria-valuetext"), "4 минуты 35 секунд из 20 минут");
  f.video.duration = 3721;
  f.video._t = 61;
  f.video.fire("timeupdate");
  assert.equal(f.el("seek").getAttribute("aria-valuetext"), "1 минута 1 секунда из 1 час 2 минуты 1 секунда");
});

test("↑ and ↓ step the volume by 5 %, stop at 0 and 100 %, ↑ unmutes; the level shows for a second", async () => {
  const f = await player({ volume: 0.5 });
  const level = f.el("level");
  assert.equal(f.key({ key: "ArrowUp" }), true);
  assert.deepEqual([f.video.volume, level.hidden, level.textContent, f.el("volume-range").value],
    [0.55, false, "Громкость 55\u00a0%", "55"]);
  f.run(1000);
  assert.equal(level.hidden, true);
  f.video.volume = 1;
  f.key({ key: "ArrowUp" });
  assert.equal(f.video.volume, 1);
  f.video.volume = 0.05;
  f.key({ key: "ArrowDown" });
  assert.deepEqual([f.video.volume, f.video.muted, level.textContent], [0, true, "Звук выключен"]);
  f.key({ key: "ArrowDown" });
  assert.deepEqual([f.video.volume, f.video.muted], [0, true]);
  f.video.volume = 0.7;
  f.video.muted = true;
  f.key({ key: "ArrowUp" });
  assert.deepEqual([f.video.volume, f.video.muted], [0.05, false], "up from muted turns the sound on at 5 %");
  assert.deepEqual(f.sent("volumechange").pop(), { volume: 0.05, muted: false }, "the host can save it");
});

test("arrows with Ctrl, Alt or Meta, with a menu open or on the volume slider stay with the browser", async () => {
  const f = await player({ volume: 0.5 });
  for (const mods of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
    assert.equal(f.key(Object.assign({ key: "ArrowUp" }, mods)), false);
  }
  assert.equal(f.key({ key: "ArrowDown" }, f.el("volume-range")), false, "the volume slider keeps its own arrows");
  f.el("quality-wrap").classList.add("is-open");
  assert.equal(f.key({ key: "ArrowUp" }), false);
  assert.equal(f.video.volume, 0.5);
});

test("the host passes ↑ and ↓ with press(); keys it does not know are nothing", async () => {
  const f = await player({ volume: 0.5 });
  f.p.press("ArrowDown");
  assert.equal(f.video.volume, 0.45);
  f.p.press("KeyQ");
  f.p.press("Enter");
  assert.deepEqual([f.video.volume, f.video.muted, f.video.paused], [0.45, false, true]);
});
