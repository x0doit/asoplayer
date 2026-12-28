/*
 * Отказ хозяина (src/instance/16-host.js): «Видео не загрузилось» — на плашке над ▶, а не заметкой поверх неё; ▶ на
 * панели, клик по видео и «Продолжить» — заново с позиции, попытки и разбор сначала; время хозяину после отказа не
 * идёт; до отказа ▶ — просто ▶; молчание хозяина 10 с — тоже отказ, а смена качества, пока он решает, его отменяет.
 * Плеер сдался — failed {reason: load_failed, played}: было ли видео до сбоя; до отказа и при вернувшемся показе его
 * нет. Перенесено из проверок кадра AsoPlay (player-frame-refusal, player-frame-error).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { player } = require("./player.cjs");

const refused = (f) => [f.plate.hidden, f.plate.textContent, f.shown(), f.start.getAttribute("aria-label")];

test("after a refusal the message is on the plate above ▶; ▶ in the panel, the video or «Продолжить» restore",
  async () => {
    for (const how of ["start", "toggle", "video"]) {
      const f = await player();
      f.playAt(300);
      f.fail(4);
      f.p.refuse();
      assert.deepEqual(refused(f), [false, "Видео не загрузилось", true, "Продолжить"], how);
      assert.equal(f.el("note").hidden, true, "the note would cover ▶");
      f.events.length = 0;
      f.tick(3000);
      assert.deepEqual(f.times(), [], "a failed source is no zero for the host");
      const loads = f.video.loads;
      if (how === "start") f.start.fire("click");
      else if (how === "toggle") f.toggle();
      else f.video.fire("click");
      assert.deepEqual([f.video.loads, f.plate.textContent, f.start.getAttribute("aria-label"), f.shown()],
        [loads + 1, "Восстанавливаем видео…", "Смотреть", false], how);
      assert.deepEqual(f.sent("recovering"), [{ reason: "continue", attempt: 0 }], how);
      f.meta();
      assert.deepEqual([f.video.currentTime, f.video.paused, f.plate.hidden], [300, false, true], how);
    }
  });

test("«Продолжить» starts the attempts and the decode retry over; before a refusal ▶ is just ▶", async () => {
  const f = await player();
  f.playAt(300);
  for (const ms of [1000, 3000, 6000]) {
    f.fail(2);
    f.run(ms);
    f.meta();
  }
  f.fail(2);
  f.p.refuse();
  f.start.fire("click");
  f.meta();
  f.fail(2);
  assert.deepEqual(f.pending(), [1000]);
  const g = await player();
  g.playAt(200);
  g.fail(3);
  g.run(1000);
  g.meta();
  g.fail(3);  // второй разбор — просьба хозяину
  g.p.refuse();
  g.start.fire("click");
  g.meta();
  g.fail(3);
  assert.deepEqual(g.pending(), [1000], "the decode retry is there again");
  const h = await player();
  h.playAt(100);
  h.start.fire("click");
  assert.deepEqual([h.video.loads, h.plate.hidden], [1, true]);
});

test("ten seconds of silence from the host is a refusal; a quality picked meanwhile cancels it", async () => {
  const f = await player();
  f.playAt(200);
  f.fail(4);
  f.run(10000);
  assert.deepEqual(refused(f), [false, "Видео не загрузилось", true, "Продолжить"]);
  const g = await player();
  g.playAt(200);
  g.fail(4);
  g.pick(1);  // зритель сменил качество, пока хозяин решал
  g.meta();
  g.run(10000);
  assert.deepEqual([g.plate.hidden, g.video.paused, g.video.currentTime], [true, false, 200]);
});

test("a refusal after the video played tells the host load_failed with played: true", async () => {
  const f = await player();
  f.playAt(300);
  f.fail(4);
  assert.deepEqual(f.sent("failed"), [], "no failed while the host may still send links");
  f.p.refuse();
  assert.deepEqual(f.sent("failed"), [{ reason: "load_failed", played: true }]);
});

test("a source that never played says played: false, also when the host stays silent for 10 s", async () => {
  for (const how of ["refusal", "silence"]) {
    const f = await player();
    f.meta();
    f.fail(4);
    if (how === "refusal") f.p.refuse();
    else f.run(10000);
    assert.deepEqual(f.sent("failed"), [{ reason: "load_failed", played: false }], how);
  }
});

test("a video that comes back by itself sends no failed and takes the request back", async () => {
  const f = await player();
  f.playAt(120);
  f.fail(4);
  f.playAt(121);
  f.run(10000);
  assert.deepEqual([f.sent("failed"), f.sent("refreshcancel").length], [[], 1]);
});
