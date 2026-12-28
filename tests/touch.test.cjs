/*
 * Палец и свой экран хозяина на iPhone (src/instance/11-touch.js, 07-screen.js): тап — панель, двойной тап у края —
 * 10 с, пока подсказка видна — ещё 10 с, посередине — без перемотки; щелчок вслед за тапом — не пауза. iPhone:
 * громкость только кнопками телефона (is-fixed-volume); с fullscreen: "host" кнопка ведёт в системный экран видео,
 * пока хозяин не сказал, что у него свой экран (fullscreenState с own), потом — fullscreenrequest; на своём экране —
 * «Плеер iPhone» и «Свернуть». Перенесено из проверок кадра AsoPlay (player-frame-phone); сторона страницы — у AsoPlay.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { player } = require("./player.cjs");

const framed = { prepare: (b, root) => { root.rect = { left: 0, top: 0, width: 800, height: 450 }; } };
const hidden = (f) => f.root.classList.contains("is-controls-hidden");
// Палец по видео в x (плеер 800 px шириной) в at мс по часам
const tap = (f, x, at) => {
  f.clock.now = at;
  f.video.fire("pointerdown", { pointerType: "touch", clientX: x, clientY: 200 });
  f.video.fire("pointerup", { pointerType: "touch", clientX: x, clientY: 200 });
};

test("a tap shows and hides the panel; a double tap at an edge seeks 10 s and keeps the panel; the middle never seeks",
  async () => {
    const f = await player({}, framed);
    f.playAt(600);
    f.run(4000);
    assert.equal(hidden(f), true);
    tap(f, 400, 10000);
    assert.equal(hidden(f), false);
    f.video.fire("click");  // щелчок, который браузер шлёт вслед за тапом, — не пауза
    assert.equal(f.video.paused, false);
    tap(f, 400, 11000);
    assert.equal(hidden(f), true);
    const ripple = f.el("ripple");
    tap(f, 700, 20000);
    tap(f, 700, 20200);
    assert.deepEqual([f.video.currentTime, hidden(f), ripple.hidden, ripple.getAttribute("data-step")],
      [610, true, false, "+10 с"]);
    tap(f, 700, 20600);  // ещё тап у того же края, пока подсказка видна, — ещё 10 с
    assert.deepEqual([f.video.currentTime, ripple.getAttribute("data-step")], [620, "+20 с"]);
    f.run(700);
    assert.equal(ripple.hidden, true);
    tap(f, 100, 30000);
    tap(f, 100, 30200);
    assert.deepEqual([f.video.currentTime, ripple.classList.contains("is-back"), ripple.getAttribute("data-step")],
      [610, true, "−10 с"]);
    tap(f, 400, 40000);
    tap(f, 400, 40200);
    assert.deepEqual([f.video.currentTime, hidden(f)], [610, true]);
    assert.equal(f.root.classList.contains("is-fixed-volume"), false);
  });

test("iPhone: the system player until the host says it has its own screen, then «Плеер iPhone» and «Свернуть»",
  async () => {
    const f = await player({ fullscreen: "host" }, { ios: true });
    let natives = 0;
    f.video.webkitEnterFullscreen = () => { natives += 1; };
    const press = () => f.el("fullscreen").fire("click");
    const asked = () => f.sent("fullscreenrequest").length;
    const shown = () => [f.root.classList.contains("is-own-screen"), f.el("native").hidden,
      f.el("fullscreen").getAttribute("aria-label"), f.root.classList.contains("is-fullscreen")];
    assert.equal(f.root.classList.contains("is-fixed-volume"), true, "the volume is the phone's buttons");
    press();  // хозяин о своём экране молчит: системный экран видео
    assert.deepEqual([natives, asked()], [1, 0]);
    f.p.fullscreenState({ on: false, own: true });  // хозяин: свой экран у меня есть
    press();
    assert.deepEqual([natives, asked()], [1, 1]);
    f.p.fullscreenState({ on: true, own: true });
    assert.deepEqual(shown(), [true, false, "Свернуть", true]);
    f.el("native").fire("click");
    assert.equal(natives, 2);
    press();
    assert.equal(asked(), 2);
    f.p.fullscreenState({ on: false, own: true });
    assert.deepEqual(shown(), [false, true, "Во весь экран", false]);
  });
