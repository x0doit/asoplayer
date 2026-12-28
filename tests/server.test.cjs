/*
 * Плеер ждёт сервер (src/instance/16-host.js): check — с первой попыткой, раз за восстановление и со сроком; «Нет связи
 * с сервером» (serverDown) — без попыток; serverUp — сразу заново; плеер ждёт хозяина на 10 с дольше срока, потом
 * отказ, и поздний serverUp после отказа ничего не меняет; serverDown вместо новых ссылок — тот же путь; ▶ во время
 * ожидания — проверить сразу; поздние ответы после возврата показа — ничто; повисший повтор второй попытки — 15 с,
 * потом refresh. Перенесено из проверок кадра AsoPlay (player-frame-server).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { player } = require("./player.cjs");

test("the check goes with the first attempt, once per restore, with a deadline; serverDown spends no attempts",
  async () => {
    const f = await player();
    f.playAt(100);
    f.fail(2);
    f.run(1000);
    f.fail(2);
    assert.deepEqual(f.sent("check"), [{ wait: 30000 }]);
    f.p.serverDown();
    assert.deepEqual([f.plate.textContent, f.pending()], ["Нет связи с сервером", [40000]]);
    f.tick(50000);
    assert.deepEqual([f.pending(), f.video.loads], [[40000], 2], "no attempts while the server is away");
    f.p.serverUp();
    assert.deepEqual([f.video.loads, f.plate.textContent, f.pending()], [3, "Восстанавливаем видео…", []]);
    f.meta();
    assert.deepEqual([f.video.currentTime, f.video.paused, f.plate.hidden], [100, false, true]);
    f.fail(2);
    assert.equal(f.sent("check").length, 2, "a new restore asks again");
  });

test("the player waits 10 s past the host's deadline, then refuses; a late serverUp after that is nothing",
  async () => {
    const f = await player();
    f.playAt(100);
    f.fail(2);
    f.p.serverDown();
    f.run(40000);
    assert.deepEqual([f.plate.textContent, f.shown(), f.start.getAttribute("aria-label"), f.p.state],
      ["Видео не загрузилось", true, "Продолжить", "failed"]);
    const loads = f.video.loads;
    f.p.serverUp();
    assert.deepEqual([f.video.loads, f.plate.textContent], [loads, "Видео не загрузилось"]);
  });

test("serverDown instead of fresh links (error 4 while the server restarts) takes the same wait", async () => {
  const f = await player();
  f.playAt(200);
  f.fail(4);
  f.p.serverDown();
  assert.deepEqual([f.plate.textContent, f.pending()], ["Нет связи с сервером", [40000]], "the 10 s silence went");
  f.p.refuse();  // просьбы больше нет — и отказа нет
  assert.equal(f.plate.textContent, "Нет связи с сервером");
  f.p.serverUp();
  assert.deepEqual([f.video.loads, f.plate.textContent], [2, "Восстанавливаем видео…"]);
  f.meta();
  assert.deepEqual([f.video.currentTime, f.video.paused], [200, false]);
});

test("▶ while waiting for the server asks the host to check now; a pause does not; without a wait nothing goes",
  async () => {
    const f = await player();
    f.playAt(100);
    f.fail(2);
    f.p.serverDown();
    f.toggle();
    assert.equal(f.sent("check").length, 1);
    f.toggle();
    assert.deepEqual(f.sent("check").slice(1), [{ wait: 30000 }]);
    const g = await player();
    g.playAt(100);
    g.fail(2);
    g.toggle();
    g.toggle();
    assert.equal(g.sent("check").length, 1);
  });

test("late answers after the show is back are nothing; a source error while waiting asks no fresh links",
  async () => {
    const f = await player();
    f.playAt(100);
    f.fail(2);
    f.run(1000);
    f.meta();
    f.p.serverDown();
    f.p.serverUp();
    assert.deepEqual([f.plate.hidden, f.video.loads], [true, 2]);
    const g = await player();
    g.playAt(100);
    g.fail(2);
    g.run(1000);
    g.p.serverDown();
    g.fail(4);  // повтор, начатый до ответа хозяина, не открылся — сервера нет, новые ссылки не помогут
    assert.deepEqual([g.refreshes(), g.plate.textContent], [[], "Нет связи с сервером"]);
  });

test("a hanging reload of the second attempt has 15 s, not 45 s, and then asks the host", async () => {
  const f = await player();
  f.playAt(40);
  f.fail(2);
  f.run(1000);
  f.fail(2);  // повтор упал ошибкой сразу: попытка 2
  assert.deepEqual(f.pending(), [3000]);
  f.run(3000);
  f.tick(14000);
  assert.deepEqual([f.pending(), f.refreshes()], [[], []]);
  f.tick(2000);
  assert.deepEqual(f.refreshes().map((m) => m.reason), ["retries"], "silent: no third attempt with the same links");
});
