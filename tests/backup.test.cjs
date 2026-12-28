/*
 * Запасной адрес источника (src/instance/15-backup.js): сбой до первого показа сразу переводит все качества на запасные
 * адреса, с точкой возврата и без попыток на основном; данные хозяина (hostData) приходят ему с ready. Срок ссылок
 * вышел — запасной адрес не поможет: просьба идёт хозяину. Перенесено из проверок кадра AsoPlay (player-frame-direct).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { player } = require("./player.cjs");

const SOURCES = [
  { label: "720p", url: "https://media.test/720.mp4", backup: "/backup/720.mp4" },
  { label: "480p", url: "https://media.test/480.mp4", backup: "/backup/480.mp4" },
];
const DATA = { opening: [42, 134], ending: [1320, 1410] };

test("the backup at once before the first show, from the return point; the host once the links' term is over",
  async () => {
    const f = await player({ sources: SOURCES, expiresIn: 3600, hostData: DATA });
    assert.deepEqual(f.sent("ready")[0].hostData, DATA);
    f.fail(2);  // основной адрес не ответил, видео ещё не показывали: запасной сейчас, без попыток на основном
    assert.deepEqual([f.video.src, f.plate.hidden, f.pending().includes(1000)], [SOURCES[0].backup, false, false]);
    f.p.seek(300);  // «Продолжить с 5:00», пока восстанавливаемся
    f.meta();
    assert.deepEqual([f.times().pop(), f.plate.hidden], [300, true]);
    f.pick(1);  // другое качество — тоже по запасному адресу
    assert.equal(f.video.src, SOURCES[1].backup);
    assert.deepEqual(f.refreshes(), []);
    // Ссылки на минуту: показ шёл, срок вышел, источник не годится — хозяину, а не на запасной адрес
    const g = await player({ sources: SOURCES, expiresIn: 60 });
    g.playAt(100);
    g.clock.now += 61000;
    g.fail(4);
    assert.deepEqual(g.refreshes().map((m) => [m.time, m.reason]), [[100, "source"]]);
    assert.equal(g.video.src, SOURCES[0].url);
  });
