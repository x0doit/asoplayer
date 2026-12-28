/*
 * Хозяин решает, а показ восстанавливается (src/instance/16-host.js): показ вернулся сам — refreshcancel, поздний отказ
 * и молчание не ставят «Видео не загрузилось» поверх видео; смена качества во время просьбы — тоже; новое желание
 * зрителя уходит следом за просьбой (refreshwish); повисший повтор, вернувшийся сам, второго не даёт; значок ▶ и
 * паузы — по желанию зрителя. Ожидание сервера — server.test.cjs. Перенесено из проверок кадра AsoPlay
 * (player-frame-ask).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { player } = require("./player.cjs");

test("the show back by itself while the host decides: the request is taken back, a late refusal is nothing",
  async () => {
    const f = await player();
    f.playAt(100);
    for (const ms of [1000, 3000, 6000]) {
      f.fail(2);
      f.run(ms);
      f.meta();
      f.video.fire("playing");
    }
    f.tick(16000);  // четвёртое зависание: попытки кончились — просьба хозяину
    assert.deepEqual(f.refreshes().map((m) => m.reason), ["retries"]);
    f.video._t += 1;  // и видео пошло само
    f.video.fire("timeupdate");
    assert.equal(f.sent("refreshcancel").length, 1);
    f.p.refuse();
    f.run(10000);
    assert.deepEqual([f.plate.hidden, f.shown(), f.video.paused, f.p.state], [true, false, false, "playing"]);
    f.events.length = 0;
    f.fail(2);
    assert.equal(f.refreshes().length, 1, "attempts are not switched off");
  });

test("a quality picked while the host decides takes the request back", async () => {
  const f = await player();
  f.playAt(200);
  f.fail(4);
  f.pick(1);
  assert.equal(f.sent("refreshcancel").length, 1);
  f.meta();
  f.p.refuse();
  assert.deepEqual([f.plate.hidden, f.video.paused, f.video.currentTime], [true, false, 200]);
});

test("the viewer's new wish follows a waiting request; without a request nothing goes", async () => {
  const f = await player();
  f.fail(4);  // ссылка мертва уже при открытии: просьба ушла, а ▶ ещё не нажимали
  assert.equal(f.refreshes()[0].play, false);
  f.toggle();
  f.toggle();
  assert.deepEqual(f.sent("refreshwish"), [{ play: true }, { play: false }]);
  const g = await player();
  g.playAt(10);
  g.toggle();
  g.toggle();
  assert.deepEqual(g.sent("refreshwish"), []);
});

test("a hung reload that answers while the host decides takes the request back and leaves no second reload",
  async () => {
    const f = await player();
    f.playAt(40);
    f.fail(2);
    f.run(1000);
    f.tick(22000);  // повтор повис: плеер уже показывал — 20 с, потом просьба хозяину, без попытки 2
    assert.deepEqual([f.refreshes().length, f.pending()], [1, [10000]]);
    f.meta();
    assert.deepEqual([f.sent("refreshcancel").length, f.pending(), f.video.loads, f.video.currentTime],
      [1, [], 2, 40]);
  });

test("the ▶/pause icon follows the wish: an attempt, a refusal, «Продолжить», a play the browser blocks",
  async () => {
    const f = await player();
    f.meta();
    f.video.play = () => Promise.reject(new Error("NotAllowedError"));  // браузер не пускает видео со звуком
    f.start.fire("click");
    assert.equal(f.playing(), false);
    f.fail(2);
    assert.equal(f.playing(), true, "the attempt shows the wish");
    f.run(1000);
    f.meta();
    assert.equal(f.playing(), false, "blocked again after the restore: the icon says pause");
    const g = await player();
    g.playAt(300);
    g.fail(4);
    g.p.refuse();
    assert.equal(g.playing(), false);
    g.start.fire("click");
    assert.equal(g.playing(), true);
  });
