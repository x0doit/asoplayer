/*
 * Показ после сбоя: ошибки и попытки (src/instance/13-recover.js, 14-source.js). Ошибка сети — тот же источник с той
 * же секунды без нуля хозяину и с той же скоростью; ошибка 1 — не в счёт; 4 — сразу refresh, и после него новых
 * попыток нет; разбор — одна попытка; без сети — ждём online; три неудачи — refresh; счёт попыток сначала — после
 * минуты показа с последнего восстановления; смена качества — тем же путём (и у Firefox, где load() шлёт время 0).
 * Перенесено из проверок кадра AsoPlay (player-frame-recover): сообщения странице — события хозяину.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { SOURCES, player } = require("./player.cjs");

const asked = (f) => f.refreshes().map((m) => [m.time, m.reason]);
// Показ идёт: позиция — секунда за секундой
const playFor = (f, seconds) => {
  for (let s = 0; s < seconds; s++) {
    f.clock.now += 1000;
    f.video._t += 1;
    f.video.fire("timeupdate");
  }
};

test("a network error reloads the same source and returns to the same second, without a zero to the host", async () => {
  const f = await player();
  f.playAt(100);
  f.video.playbackRate = 1.5;
  f.events.length = 0;
  f.fail(2);
  assert.deepEqual([f.plate.hidden, f.plate.textContent, f.pending()], [false, "Восстанавливаем видео…", [1000]]);
  f.run(1000);
  assert.deepEqual([f.video.src, f.video.loads, f.video.currentTime, f.video.playbackRate], [SOURCES[0].url, 2, 0, 1]);
  f.meta();
  assert.deepEqual([f.video.currentTime, f.video.paused, f.plate.hidden, f.video.playbackRate],
    [100, false, true, 1.5]);
  assert.deepEqual(f.times(), [100], "only the restored second goes to the host");
  assert.deepEqual([f.refreshes(), f.sent("recovering"), f.sent("recovered").length],
    [[], [{ reason: "network", attempt: 1 }], 1]);
  const g = await player();
  g.playAt(100);
  g.fail(2);
  g.fail(2);  // ещё одна ошибка, пока ждём попытку: одна попытка, не две
  assert.deepEqual(g.pending(), [3000]);
});

test("error 1 is not a failure; error 4 asks the host at once with the wish, quality and speed, then waits",
  async () => {
    const f = await player();
    f.playAt(50);
    f.fail(1);
    assert.deepEqual([f.pending(), f.refreshes(), f.plate.hidden], [[], [], true]);
    f.fail(4);
    assert.deepEqual(f.refreshes(), [{ reason: "source", time: 50, play: true, quality: "720p", rate: 1 }]);
    assert.deepEqual(f.pending(), [10000]);
    f.fail(2);
    assert.deepEqual([f.pending(), f.refreshes().length], [[10000], 1], "no attempt while the host decides");
    const g = await player();
    g.playAt(60);
    g.fail(2);
    g.run(1000);
    g.fail(4);  // наш же повтор не открылся
    assert.deepEqual(asked(g), [[60, "source"]]);
  });

test("a decode error gets one attempt; the second one asks the host", async () => {
  const f = await player();
  f.playAt(200);
  f.fail(3);
  assert.deepEqual(f.pending(), [1000]);
  f.run(1000);
  f.meta();
  f.fail(3);
  assert.deepEqual(asked(f), [[200, "decode"]]);
});

test("offline spends no attempt and does not ask the host: it waits for online, then the same second", async () => {
  const f = await player();
  f.playAt(70);
  f.win.navigator.onLine = false;
  f.fail(2);
  assert.deepEqual([f.pending(), f.plate.textContent, f.plate.hidden], [[], "Нет сети", false]);
  f.events.length = 0;
  f.tick(3000);
  assert.deepEqual([f.shown(), f.times()], [false, []], "waiting: no ▶ and no time");
  f.win.navigator.onLine = true;
  f.online();
  assert.equal(f.video.loads, 2);
  f.meta();
  assert.equal(f.video.currentTime, 70);
  f.online();  // сеть мигнула ещё раз — посреди показа заново не грузим
  assert.equal(f.video.loads, 2);
  f.fail(2);
  assert.deepEqual(f.pending(), [1000], "the first attempt is still the first");
  const g = await player();
  g.playAt(80);
  g.win.navigator.onLine = false;
  g.fail(4);
  assert.deepEqual([g.refreshes(), g.plate.textContent], [[], "Нет сети"]);
});

test("three attempts that break again ask the host for fresh links with the position", async () => {
  const f = await player();
  f.playAt(300);
  for (const ms of [1000, 3000, 6000]) {
    f.fail(2);
    assert.deepEqual(f.pending(), [ms]);
    f.run(ms);
    f.meta();  // источник открылся, позиция вернулась — и снова обрыв
    assert.equal(f.video.currentTime, 300);
  }
  f.fail(2);
  assert.deepEqual(asked(f), [[300, "retries"]]);
});

test("the attempts start over after a minute of playback since the last restore, not since the start", async () => {
  const f = await player();
  f.playAt(10);
  f.fail(2);
  f.run(1000);
  f.meta();
  playFor(f, 61);
  f.fail(2);
  assert.deepEqual(f.pending(), [1000]);
  const g = await player();
  g.playAt(10);
  playFor(g, 30);
  g.fail(2);
  g.run(1000);
  g.meta();
  playFor(g, 40);  // 70 с с начала, но 40 с с восстановления
  g.fail(2);
  assert.deepEqual(g.pending(), [3000]);
});

test("a quality switch keeps the exact position and the pause, no zero; a failed one asks with that second",
  async () => {
    const f = await player({}, { firefox: true });
    f.playAt(500);
    f.video._t = 503;  // видео ушло вперёд после последнего timeupdate
    f.events.length = 0;
    f.pick(1);  // у Firefox load() шлёт timeupdate с 0
    assert.deepEqual([f.video.src, f.times(), f.plate.hidden, f.sent("qualitychange")],
      [SOURCES[1].url, [], true, [{ label: "360p" }]]);
    f.fail(4);  // новое качество не открылось
    assert.deepEqual(f.refreshes().map((m) => [m.time, m.quality]), [[503, "360p"]]);
    const g = await player();
    g.playAt(200);
    g.toggle();
    g.pick(1);
    g.meta();
    assert.deepEqual([g.video.currentTime, g.video.paused, g.shown()], [200, true, true]);
  });
