/*
 * Режим кадра, протокол 1 (src/frame/connect.js, frame.js, protocol.js): страница с AsoPlayer.connect(iframe) и
 * документ кадра с AsoPlayer.frame() в двух окнах; сообщения идут копиями и не сразу, как у postMessage. Команды,
 * отданные до первого сообщения кадра, ждут его; hello повторяет ready, страница берёт его один раз; события несут
 * состояние; play() и snapshot() ждут ответа, отказ — с тем же code. Чужое окно и чужой адрес не слышны ни там, ни там;
 * кадр пишет только своим адресам из origins.
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { SOURCES, sandbox, settle, plain } = require("./player.cjs");

const PAGE = "https://site.test", FRAME = "https://player.test";
const flush = async () => { for (let i = 0; i < 6; i++) await settle(); };

/** Страница с iframe и документ кадра в нём; posted — адресаты, которым писал кадр. */
function pair() {
  const page = sandbox(), inner = sandbox();
  const iframe = page.doc.body.appendChild(page.doc.createElement("iframe"));
  const posted = [];
  const deliver = (win, message, origin, source) => setImmediate(() => win.fire("message",
    { data: plain(message), origin, source }));
  iframe.contentWindow = { postMessage: (message) => deliver(inner.win, message, PAGE, inner.win.parent) };
  inner.win.parent = {
    postMessage(message, target) {
      posted.push(target);
      if (target === PAGE || target === "*") deliver(page.win, message, FRAME, iframe.contentWindow);
    },
  };
  return { page, inner, iframe, posted };
}

test("connect and frame: held commands, events with state, asks answered, a refusal keeps its code", async () => {
  const { page, inner, iframe } = pair();
  const remote = page.AsoPlayer.connect(iframe);
  const heard = [];
  ["ready", "qualitychange", "volumechange"].forEach((name) => remote.on(name, (data) => heard.push([name, data])));
  remote.setQuality("360p");  // кадра ещё нет — команда ждёт его первого сообщения
  inner.AsoPlayer.frame({ sources: SOURCES, origins: [PAGE] });
  await flush();
  const video = inner.doc.querySelector(".ap-video");
  assert.equal(heard.filter((item) => item[0] === "ready").length, 1, "hello repeats ready, the page takes it once");
  assert.deepEqual([video.src, remote.quality, remote.qualities], [SOURCES[1].url, "360p", ["720p", "360p"]]);
  assert.deepEqual(heard.find((item) => item[0] === "qualitychange")[1], { label: "360p" });
  video.meta();  // метаданные 360p пришли: показ после смены качества вернулся
  remote.setVolume(0.4);
  await flush();
  assert.deepEqual([heard.pop(), remote.volume], [["volumechange", { volume: 0.4, muted: false }], 0.4]);
  assert.equal(await remote.play(), null);
  assert.deepEqual([video.paused, remote.paused], [false, false]);
  await assert.rejects(remote.snapshot(), (err) => err.code === "not_ready");
  remote.destroy();
  assert.equal(page.win.listeners("message"), 0);
});

test("a foreign window or origin is heard by neither side; the frame writes only to its own origins", async () => {
  const { page, inner, iframe, posted } = pair();
  const remote = page.AsoPlayer.connect(iframe);
  const heard = [];
  remote.on("play", () => heard.push("play"));
  inner.AsoPlayer.frame({ sources: SOURCES, origins: [PAGE, "*", PAGE + "/path", 5] });
  await flush();
  assert.deepEqual([...new Set(posted)], [PAGE], "never to «*» or a malformed origin");
  const event = { asoplayer: 1, type: "event", name: "play", data: null, session: "x" };
  page.win.fire("message", { data: event, origin: FRAME, source: {} });  // окно другого кадра
  const video = inner.doc.querySelector(".ap-video");
  const command = { asoplayer: 1, type: "command", name: "seek", data: [500] };
  inner.win.fire("message", { data: command, origin: "https://evil.test", source: inner.win.parent });
  inner.win.fire("message", { data: command, origin: PAGE, source: {} });
  assert.deepEqual([heard, video.currentTime], [[], 0]);
  inner.win.fire("message", { data: command, origin: PAGE, source: inner.win.parent });
  assert.equal(video.currentTime, 500, "the same command from the page itself works");
});
