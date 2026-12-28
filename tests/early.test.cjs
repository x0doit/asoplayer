/*
 * Режим кадра: ▶ нажали раньше, чем пришла сборка. Разметка кадра (dist/frame.html) приходит по сети раньше сборки в
 * конце документа, ▶ уже видна, обработчиков ещё нет: нажатие терялось бы. Его ловит ранний скрипт сразу за видео,
 * AsoPlayer.frame() пускает показ сам — после первой загрузки источника, иначе та оборвала бы обещанный показ — и
 * снимает ранний слушатель. Здесь ранний скрипт — настоящий, из собранного frame.html. Перенесено из проверок кадра
 * AsoPlay (player-frame-early).
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { bundle } = require("../tools/bundle.cjs");
const { SOURCES, sandbox, settle, plain } = require("./player.cjs");

const PAGE = "https://site.test";
const EARLY = /<script>(\(function\(d\)\{[\s\S]*?)<\/script>/;
let html = "";
const framePage = () => (html = html || bundle()["frame.html"]);

/** Документ кадра: ранний скрипт, нажатие на ▶ до сборки (или нет), потом AsoPlayer.frame(). */
async function frame(click) {
  const b = sandbox();
  const posted = [], heard = [];
  b.win.parent = { postMessage: (message, origin) => posted.push([plain(message), origin]) };
  vm.runInContext(framePage().match(EARLY)[1], b.ctx);
  const early = b.doc.asoplayerEarly;
  if (click) {
    const start = b.doc.body.appendChild(b.doc.createElement("button"));
    start.className = "ap-start";
    start.fire("click");
    start.remove();
  }
  const p = b.AsoPlayer.frame({ sources: SOURCES, origins: [PAGE] });
  await settle();
  const line = new b.win.MessageChannel();  // страница отвечает на hello портом: события до него кадр придержал
  line.port1.onmessage = (event) => heard.push(event.data.name);
  const hello = { asoplayer: 1, type: "command", name: "hello", data: [] };
  b.win.fire("message", { data: hello, origin: PAGE, source: b.win.parent, ports: [line.port2] });
  await settle();
  const video = b.doc.querySelector(".ap-video"), start = b.doc.querySelector(".ap-start");
  return Object.assign(b, { p, posted, video, start,
    caught: () => (b.doc._on.click || []).some((item) => item.fn === early),
    names: () => heard });
}

test("▶ pressed before the bundle came: the frame plays after its first load, the early listener is gone", async () => {
  const f = await frame(true);
  assert.deepEqual([f.video.loads, f.video.paused, f.start.classList.contains("is-hidden")], [1, false, true]);
  assert.ok(f.names().includes("play"), "the page hears the play");
  assert.deepEqual([f.caught(), f.doc.documentElement.getAttribute("data-asoplayer-early")], [false, null]);
  assert.ok(f.posted.every((item) => item[1] === PAGE), "only to the page's origin");
  f.video.meta();
  f.video.fire("canplay");
  assert.equal(f.video.paused, false, "the stream came: plays");
});

test("no early press: the frame waits for ▶ as before", async () => {
  const f = await frame(false);
  assert.deepEqual([f.video.loads, f.video.paused, f.caught()], [1, true, false]);
  assert.equal(f.names().includes("play"), false);
});

test("frame.html: the early script sits in body right after the video, before ▶ and the bundle", () => {
  const page = framePage();
  const at = [page.indexOf("<body"), page.indexOf('class="ap-video'), page.search(EARLY),
    page.indexOf('class="ap-start'), page.indexOf("AsoPlayer.frame();")];
  assert.ok(at.every((value, i) => value > 0 && (i === 0 || value > at[i - 1])), JSON.stringify(at));
});
