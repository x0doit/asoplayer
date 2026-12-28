/*
 * Тихое зависание (src/instance/13-recover.js) на ручных часах: ни данных, ни ошибки — одна попытка с теми же
 * ссылками, дальше refresh за свежими, без попыток 2 и 3; у плеера, что уже показывал видео, попытке — 20 с; плеер,
 * ещё не показавший видео (новый, пересозданный хозяином с качеством и скоростью), просит хозяина сразу после 45 с
 * тишины, без попытки; перемотка показа не отменяет — после неё до первых данных 45 с и попытка; данные, что приходят
 * понемногу, — не тишина; второе тихое зависание меньше чем через минуту после восстановления — сразу к хозяину, после
 * минуты показа — снова попытка. Перенесено из проверок кадра AsoPlay (player-frame-silent).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { player } = require("./player.cjs");

const asked = (f) => f.refreshes().map((m) => [m.time, m.reason]);
// Плеер, который хозяин пересоздал после смены источника: качество и скорость зрителя
const AFTER_SWITCH = { quality: "720p", rate: 1, volume: 0.5 };
const playFor = (f, seconds) => {
  for (let s = 0; s < seconds; s++) {
    f.clock.now += 1000;
    f.video._t += 1;
    f.video.fire("timeupdate");
  }
};
// ▶ нажат, а первых данных нет
const waiting = async (options) => {
  const f = await player(options);
  f.meta();
  f.video.play();
  return f;
};

test("a silent stall in the middle of a show: one attempt with 20 s, then the host, no attempts 2 and 3", async () => {
  const f = await player();
  f.playAt(40);
  f.tick(16000);
  assert.deepEqual(f.pending(), [1000]);
  f.run(1000);  // попытка 1: повтор повис — ни метаданных, ни ошибки
  f.tick(18000);
  assert.deepEqual([f.pending(), f.refreshes()], [[], []]);
  f.tick(2000);
  assert.deepEqual([asked(f), f.pending()], [[[40, "retries"]], [10000]]);
});

test("a player that has shown nothing asks the host after 45 s of silence, with no attempt", async () => {
  const f = await waiting();
  f.tick(44000);
  assert.deepEqual([f.pending(), f.refreshes()], [[], []]);
  f.tick(2000);
  assert.deepEqual([asked(f), f.pending()], [[[0, "retries"]], [10000]], "no attempt with the same links");
});

test("a player recreated after a switch that has shown nothing does the same; after a show it has its attempt",
  async () => {
    const f = await waiting(AFTER_SWITCH);
    f.tick(44000);
    assert.deepEqual([f.pending(), f.refreshes()], [[], []]);
    f.tick(2000);
    assert.deepEqual([asked(f), f.pending()], [[[0, "retries"]], [10000]]);
    const g = await player(AFTER_SWITCH);
    g.playAt(300);
    g.tick(16000);
    assert.deepEqual([g.pending(), g.refreshes()], [[1000], []], "after a show it is a stall like any other");
  });

test("a seek does not undo a show: 45 s to the first data after it, then the attempt, not the host", async () => {
  const f = await player();
  f.playAt(40);
  f.bar(600 / 1440);  // зритель перемотал, с новой точки данных нет
  f.tick(44000);
  assert.deepEqual([f.pending(), f.refreshes()], [[], []]);
  f.tick(2000);
  assert.deepEqual([f.pending(), f.refreshes()], [[1000], []]);
});

test("an error of a player that has shown nothing gets an attempt; the attempt has 45 s", async () => {
  const f = await waiting();
  f.fail(2);
  assert.deepEqual([f.pending(), f.refreshes()], [[1000], []]);
  f.run(1000);  // попытка повисла молча
  f.tick(44000);
  assert.deepEqual(f.refreshes(), []);
  f.tick(2000);
  assert.deepEqual(asked(f), [[0, "retries"]]);
});

test("data coming in bit by bit is no silence: no attempt and no request until 45 s after the last data", async () => {
  const f = await waiting();
  for (let i = 0; i < 6; i++) {  // минута медленного первого байта: данные каждые 10 с, позиция стоит
    f.tick(10000);
    f.video.fire("progress");
  }
  assert.deepEqual([f.pending(), f.refreshes()], [[], []]);
  f.tick(44000);
  assert.deepEqual([f.pending(), f.refreshes()], [[], []]);
  f.tick(2000);
  assert.deepEqual([asked(f), f.pending()], [[[0, "retries"]], [10000]]);
});

test("a second silent stall within a minute of a restore asks the host; after a minute of show it is attempt 1",
  async () => {
    const f = await player();
    f.playAt(40);
    f.tick(16000);
    f.run(1000);
    f.meta();  // попытка вернула показ
    f.video.fire("playing");
    f.tick(16000);  // и снова тихо, меньше минуты спустя
    assert.deepEqual(asked(f), [[40, "retries"]]);
    const g = await player();
    g.playAt(40);
    g.tick(16000);
    g.run(1000);
    g.meta();
    g.video.fire("playing");
    playFor(g, 61);  // минута показа после восстановления: счёт попыток сначала
    g.tick(16000);
    assert.deepEqual([g.pending(), g.refreshes()], [[1000], []]);
  });

test("an error after a silent attempt still gets the error's attempts", async () => {
  const f = await player();
  f.playAt(40);
  f.tick(16000);
  f.run(1000);
  f.fail(2);  // повтор упал ошибкой: это не тихо — попытка 2
  assert.deepEqual([f.pending(), f.refreshes()], [[3000], []]);
});
