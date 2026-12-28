/*
 * Жизнь плеера (src/export.js, src/instance/01-dom.js, 17-api.js, src/shared/life.js): create — команды — события —
 * destroy. После destroy корень пуст и без классов и tabindex плеера, слушатели корня, документа и окна, таймеры,
 * интервалы и наблюдатель размера сняты, видео отпустило источник, команды ничего не делают, play() — отказ AbortError.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { player } = require("./player.cjs");

test("create → command → event → destroy leaves nothing behind", async () => {
  const f = await player();
  assert.deepEqual([f.root.classList.contains("asoplayer"), f.root.getAttribute("tabindex")], [true, "-1"]);
  f.playAt(100);
  f.p.seek(200);
  f.p.setVolume(0.3);
  assert.deepEqual([f.sent("seeking").pop(), f.sent("volumechange").pop(), f.p.time],
    [{ time: 200 }, { volume: 0.3, muted: false }, 200]);
  const heard = f.events.length;
  f.p.destroy();
  assert.deepEqual([f.root.children.length, f.root.className, f.root.getAttribute("tabindex")], [0, "", null]);
  assert.deepEqual([f.root.listeners(), f.doc.listeners(), f.win.listeners(), f.timers.length, f.intervals.length],
    [0, 0, 0, 0, 0]);
  assert.deepEqual([f.video.paused, f.video.getAttribute("src")], [true, null], "the video let its source go");
  f.resized(f.root, { clientWidth: 500, clientHeight: 280 });
  assert.equal(f.root.classList.contains("is-narrow"), false, "no size watcher is left");
  f.video.fire("timeupdate");
  f.p.seek(500);
  f.p.setVolume(1);
  f.p.press("Space");
  f.p.toggle();
  f.p.destroy();
  assert.deepEqual([f.events.length, f.video.paused, f.video.volume], [heard, true, 0.3]);
  await assert.rejects(f.p.play(), (err) => err.name === "AbortError");
});
