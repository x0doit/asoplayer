/*
 * Зритель, пока показ возвращается (src/instance/02-time.js, 03-play.js, 13-recover.js, 16-host.js). Пауза зрителя — и
 * во время плашки, и до сбоя — остаётся паузой, хозяину — play: false; ▶ во время плашки пускает только после
 * возврата позиции и сама не видна; полоса показывает точку возврата; перемотка ползунком, стрелками и хозяином во
 * время плашки и после отказа — точка возврата, и до метаданных нового плеера тоже; качество во время
 * восстановления; качество и скорость пересозданного плеера — из настроек. Перенесено из проверок кадра AsoPlay
 * (player-frame-viewer).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { SOURCES, player } = require("./player.cjs");

test("the viewer's pause during the plate stays a pause; ▶ then plays only once the position is back", async () => {
  const f = await player();
  f.playAt(100);
  f.fail(2);
  assert.deepEqual([f.playing(), f.shown(), f.p.paused, f.p.state], [true, false, false, "recovering"],
    "the wish shows, ▶ does not");
  f.video.fire("canplay");
  assert.equal(f.shown(), false, "▶ stays hidden while restoring");
  f.toggle();
  assert.deepEqual([f.playing(), f.p.paused], [false, true]);
  f.run(1000);
  f.tick(1000);
  assert.equal(f.el("time").textContent, "1:40 / 24:00", "the bar shows the return point, not the 0 of load()");
  f.meta();
  assert.deepEqual([f.video.currentTime, f.video.paused, f.shown(), f.plate.hidden], [100, true, true, true]);
  const g = await player();
  g.playAt(100);
  g.fail(2);
  g.toggle();
  g.toggle();  // передумал: снова ▶
  assert.deepEqual([g.video.paused, g.playing()], [true, true], "the wish is back, but no play before the position");
  g.run(1000);
  g.meta();
  assert.deepEqual([g.video.currentTime, g.video.paused], [100, false]);
});

test("a pause before the failure stays a pause, and the host hears play: false", async () => {
  const f = await player();
  f.playAt(100);
  f.toggle();
  f.fail(2);
  f.run(1000);
  f.meta();
  assert.deepEqual([f.video.paused, f.shown()], [true, true]);
  const g = await player();
  g.playAt(50);
  g.toggle();
  g.fail(4);
  assert.equal(g.refreshes()[0].play, false);
});

test("a seek during the plate, after a refusal or from the host while restoring becomes the return point",
  async () => {
    const f = await player();
    f.playAt(150);
    f.fail(2);
    f.bar(400 / 1440);  // ползунок во время плашки
    f.run(1000);
    f.meta();
    assert.equal(Math.round(f.video.currentTime), 400);
    const g = await player();
    g.playAt(150);
    g.fail(2);
    g.run(1000);
    g.fail(4);
    g.p.refuse();
    g.bar(500 / 1440);  // метаданных нет — полоса меряет последней известной длительностью
    g.tick(1000);
    assert.equal(g.el("time").textContent, "8:19 / 24:00");
    g.el("seek").fire("pointermove", { pointerType: "mouse", clientX: 258 });
    assert.equal(g.el("tip").hidden, false, "the time tip works without metadata too");
    g.start.fire("click");
    g.meta();
    assert.deepEqual([Math.round(g.video.currentTime), g.video.paused], [500, false]);
    const h = await player();
    h.playAt(150);
    h.fail(2);
    h.run(1000);
    h.p.seek(754);  // минута из чата, пока источник грузится заново
    h.p.press("ArrowRight");  // и стрелка со страницы
    h.meta();
    assert.equal(h.video.currentTime, 759);
    const k = await player();
    k.playAt(150);
    k.fail(2);
    k.run(1000);
    k.p.press("ArrowRight");  // стрелка от точки возврата, не от 0 после load()
    k.meta();
    assert.equal(k.video.currentTime, 155);
  });

test("a new player seeked by the host before its metadata asks with that second if its source fails", async () => {
  const f = await player();
  f.p.seek(754);  // «Продолжить с» или пересоздание: seeking нет
  f.fail(4);
  assert.deepEqual(f.refreshes().map((m) => m.time), [754]);
});

test("a quality picked while the show is being restored loads at once from the same position", async () => {
  const f = await player();
  f.playAt(321);
  f.fail(2);
  f.pick(1);
  assert.deepEqual([f.video.src, f.pending()], [SOURCES[1].url, []]);
  f.meta();
  assert.deepEqual([f.video.currentTime, f.video.paused, f.plate.hidden], [321, false, true]);
});

test("a player recreated by the host takes the quality by its label and the speed", async () => {
  const f = await player({ quality: "360p", rate: 1.5, volume: 0.4 });
  assert.deepEqual([f.video.src, f.video.playbackRate, f.video.defaultPlaybackRate, f.video.volume, f.p.quality],
    [SOURCES[1].url, 1.5, 1.5, 0.4, "360p"]);
  const g = await player({ quality: "4K", rate: 9 });
  assert.deepEqual([g.video.src, g.video.playbackRate], [SOURCES[0].url, 1],
    "an unknown label and a wild speed are ignored");
});
