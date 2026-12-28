/*
 * hls.js и скорость с клавишами (src/sources/types.js, loader.js, src/instance/08-keys.js, 10-speed.js). Поток HLS,
 * своего HLS у браузера нет: своей загрузки видео нет, hls.js грузится с адреса хозяина один раз, источник ставится с
 * позиции возврата и до пуска берёт один кусок; сбой сети hls.js — попытка новым плеером hls.js, события снятого — не
 * в счёт; смена качества — новый плеер с той же секунды. Скорость из меню держится после смены источника; F и M — по
 * месту клавиши (русская раскладка), зажатая M — один раз; M от хозяина — тоже. Перенесено из проверок кадра AsoPlay
 * (player-frame-hls).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { SOURCES, player, settle } = require("./player.cjs");

const HLS = [{ label: "720p", url: "/video/720.m3u8" }, { label: "360p", url: "/video/360.m3u8" }];
const HLS_SRC = "/static/hls.min.js";

/** Подделка hls.js: настройки, обработчики событий, источник, видео; made — все созданные плееры по порядку. */
function fakeHls() {
  const made = [];
  class Hls {
    constructor(config) {
      Object.assign(this, { config, handlers: {}, destroyed: false });
      made.push(this);
    }
    static isSupported() { return true; }
    on(name, fn) { this.handlers[name] = fn; }
    loadSource(url) { this.url = url; }
    attachMedia(media) { this.media = media; }
    destroy() { this.destroyed = true; }
    fire(name, data) { this.handlers[name](name, data); }
  }
  Hls.Events = { FRAG_LOADED: "hlsFragLoaded", ERROR: "hlsError" };
  Hls.ErrorTypes = { NETWORK_ERROR: "networkError", MEDIA_ERROR: "mediaError", OTHER_ERROR: "otherError" };
  return { Hls, made };
}
const withMse = { prepare: (b) => { b.win.MediaSource = { isTypeSupported: () => true }; } };

test("an HLS stream the browser cannot play goes through hls.js from the host's address, from the return point",
  async () => {
    const f = await player({ sources: HLS, hls: { url: HLS_SRC } }, withMse);
    const { Hls, made } = fakeHls();
    const scripts = f.doc.head.children.filter((node) => node.localName === "script");
    assert.deepEqual([f.video.loads, f.video.src, scripts.map((node) => node.src)], [0, "", [HLS_SRC]]);
    f.p.seek(300);  // «Продолжить с 5:00», пока hls.js в пути
    f.win.Hls = Hls;
    scripts[0].onload();
    await settle();
    assert.equal(made.length, 1);
    assert.deepEqual([made[0].url, made[0].media === f.video, made[0].config.startPosition,
      made[0].config.maxMaxBufferLength], [HLS[0].url, true, 300, 1]);
    f.meta();
    assert.equal(f.times().pop(), 300);
    f.toggle();  // ▶ — запас вперёд на минуту
    assert.equal(made[0].config.maxMaxBufferLength, 60);
    // Сбой сети, после которого hls.js сам не грузит: плашка и попытка через 1 с — новый плеер с той же секунды
    made[0].fire("hlsError", { fatal: true, type: "networkError" });
    assert.deepEqual([f.plate.hidden, f.plate.textContent], [false, "Восстанавливаем видео…"]);
    f.run(1000);
    await settle();
    assert.deepEqual([made.length, made[0].destroyed, made[1].config.startPosition, made[1].config.maxMaxBufferLength],
      [2, true, 300, 60]);
    made[0].fire("hlsError", { fatal: true, type: "networkError" });  // снятый плеер — не в счёт
    assert.equal(f.pending().includes(3000), false);
    f.meta();
    assert.equal(f.plate.hidden, true);
    // Смена качества — новый плеер с другим адресом и той же секундой; своей загрузки видео так и не было
    f.pick(1);
    await settle();
    assert.deepEqual([made.length, made[1].destroyed, made[2].url, made[2].config.startPosition],
      [3, true, HLS[1].url, 300]);
    assert.deepEqual([f.video.loads, f.video.src, f.doc.head.children.length], [0, "", 1]);
  });

test("without hls.js and the browser's own HLS the stream is unsupported: a note instead of ▶, failed", async () => {
  const f = await player({ sources: HLS });
  assert.deepEqual([f.el("note").hidden, f.el("controls").hidden, f.shown(), f.p.state, f.sent("failed")],
    [false, true, false, "failed", [{ reason: "unsupported", played: false }]]);
  const g = await player({ sources: HLS }, { nativeHls: true });  // Safari: свой HLS — как файл
  assert.deepEqual([g.video.src, g.video.loads, g.sent("failed")], [HLS[0].url, 1, []]);
});

test("the speed from the menu survives a quality switch; F and M work by key position, a held M once", async () => {
  const f = await player({ volume: 0.4, fullscreen: "host" });
  f.playAt(100);
  const speedBtn = f.el("speed-btn"), level = f.el("level");
  assert.equal(speedBtn.textContent, "1×");
  f.speed(4);
  assert.deepEqual([f.video.playbackRate, speedBtn.textContent, f.el("speed-menu").children[4].className],
    [1.5, "1,5×", "is-active"]);
  f.pick(1);  // load() сбрасывает скорость — восстановление возвращает выбранную
  f.meta();
  assert.deepEqual([f.video.src, f.video.playbackRate, f.sent("ratechange")], [SOURCES[1].url, 1.5, [{ rate: 1.5 }]]);
  assert.equal(f.el("pip").hidden, true);  // браузер без картинки в картинке — кнопки нет
  assert.equal(f.key({ key: "а", code: "KeyF" }), true);
  assert.equal(f.sent("fullscreenrequest").length, 1);
  f.key({ key: "ь", code: "KeyM" });
  f.key({ key: "ь", code: "KeyM", repeat: true });
  assert.deepEqual([f.video.muted, level.hidden, level.textContent], [true, false, "Звук выключен"]);
  f.p.press("KeyM");
  assert.deepEqual([f.video.muted, level.textContent], [false, "Громкость 40\u00a0%"]);
});
