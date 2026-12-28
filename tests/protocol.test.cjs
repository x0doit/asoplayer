/*
 * Режим кадра, протокол 1 (src/frame/connect.js, frame.js, protocol.js): страница с AsoPlayer.connect(iframe) и
 * документ кадра с AsoPlayer.frame() в двух окнах; сообщения окон и портов идут копиями и не сразу, как у postMessage.
 * Знакомство: hello кадра, порт страницы — один на документ; команды до ответа кадра ждут его, события несут состояние;
 * play() и snapshot() ждут ответа, отказ — с тем же code. Другой документ в iframe: ждущие ответы отменены, команды
 * после перехода никуда не ушли, новый кадр — новый порт и снова ready. Порт кадр берёт только от окна родителя со
 * своего адреса; окном кадр пишет только hello и только своим адресам, страница окну iframe — тоже только hello.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { SOURCES, sandbox, settle, plain } = require("./player.cjs");

const PAGE = "https://site.test", FRAME = "https://player.test";
const flush = async () => { for (let i = 0; i < 10; i++) await settle(); };

/**
 * Страница с iframe и документ кадра в нём; load() — новый документ в iframe, прежний ушёл (его порты молчат).
 * posted — адресаты, которым кадр писал окном; crossed — что страница слала окну iframe.
 */
function pair() {
  const page = sandbox(), posted = [], crossed = [], now = {};
  const iframe = page.doc.body.appendChild(page.doc.createElement("iframe"));
  const deliver = (win, message, origin, source, ports = []) => setImmediate(() => win.fire("message",
    { data: plain(message), origin, source, ports }));
  iframe.contentWindow = {
    postMessage(message, target, ports = []) {
      crossed.push(message.name + (ports.length ? " + port" : ""));
      ports.forEach((port) => { port.owner = now.inner.win; });  // порт переходит документу в iframe
      deliver(now.inner.win, message, PAGE, now.inner.win.parent, ports);
    },
  };
  const load = () => {
    if (now.inner) now.inner.win.gone = true;
    const inner = now.inner = sandbox();
    inner.win.parent = {
      postMessage(message, target) {
        posted.push(target);
        if (target === PAGE || target === "*") deliver(page.win, message, FRAME, iframe.contentWindow);
      },
    };
    return inner;
  };
  return { page, inner: load(), load, iframe, posted, crossed };
}

test("connect and frame: a port per document, held commands, events with state, asks, another document", async () => {
  const { page, inner, iframe, load, crossed } = pair();
  const remote = page.AsoPlayer.connect(iframe);
  const heard = [], readies = () => heard.filter((item) => item[0] === "ready").length;
  ["ready", "qualitychange", "volumechange"].forEach((name) => remote.on(name, (data) => heard.push([name, data])));
  remote.setQuality("360p");  // кадра ещё нет — команда ждёт порта
  inner.AsoPlayer.frame({ sources: SOURCES, origins: [PAGE] });
  await flush();
  const video = inner.doc.querySelector(".ap-video");
  assert.equal(readies(), 1, "the frame says hello twice, the page hands one port, ready comes once");
  assert.deepEqual([video.src, remote.quality, remote.qualities], [SOURCES[1].url, "360p", ["720p", "360p"]]);
  assert.deepEqual(heard.find((item) => item[0] === "qualitychange")[1], { label: "360p" });
  video.meta();  // метаданные 360p пришли: показ после смены качества вернулся
  remote.setVolume(0.4);
  await flush();
  assert.deepEqual([heard.pop(), remote.volume], [["volumechange", { volume: 0.4, muted: false }], 0.4]);
  assert.equal(await remote.play(), null);
  assert.deepEqual([video.paused, remote.paused], [false, false]);
  await assert.rejects(remote.snapshot(), (err) => err.code === "not_ready");
  const waiting = assert.rejects(remote.snapshot(), (err) => err.name === "AbortError");  // ждёт ответа прежнего
  const next = load();  // в iframe другой документ: прежний порт ведёт в никуда
  remote.setSources([{ url: "/video/other.mp4", label: "720p" }]);
  await flush();
  next.AsoPlayer.frame({ sources: SOURCES, origins: [PAGE] });
  await flush();
  await waiting;
  assert.equal(readies(), 2, "the new document says ready through its own port");
  assert.equal(next.doc.querySelector(".ap-video").src, SOURCES[0].url, "setSources after the move reached no one");
  assert.deepEqual([...new Set(crossed)], ["hello", "hello + port"], "only hello goes into the iframe window");
  remote.destroy();
  assert.equal(page.win.listeners("message"), 0);
});

test("the frame takes a port only from its parent at its origins; a stranger's hello gets none", async () => {
  const { page, inner, iframe, posted, crossed } = pair();
  page.AsoPlayer.connect(iframe);
  inner.AsoPlayer.frame({ sources: SOURCES, origins: [PAGE, "*", PAGE + "/path", 5] });
  await flush();
  assert.deepEqual([...new Set(posted)], [PAGE], "never to «*» or a malformed origin");
  const knock = { asoplayer: 1, type: "event", name: "hello", session: "x" };
  page.win.fire("message", { data: knock, origin: FRAME, source: {} });  // hello окна другого кадра
  const video = inner.doc.querySelector(".ap-video");
  const seek = { asoplayer: 1, type: "command", name: "seek", data: [500] };
  const offer = (origin, source) => {
    const line = new page.win.MessageChannel(), heard = [];
    line.port1.onmessage = (event) => heard.push(event.data.name);
    line.port2.owner = inner.win;
    const hello = { asoplayer: 1, type: "command", name: "hello", data: [] };
    inner.win.fire("message", { data: hello, origin, source, ports: [line.port2] });
    line.port1.postMessage(seek);
    return heard;
  };
  const evil = offer("https://evil.test", inner.win.parent), stranger = offer(PAGE, {});
  inner.win.fire("message", { data: seek, origin: PAGE, source: inner.win.parent });  // команда окном, мимо порта
  await flush();
  const ports = crossed.filter((name) => name === "hello + port").length;
  assert.deepEqual([evil, stranger, video.currentTime, ports], [[], [], 0, 1]);
  const own = offer(PAGE, inner.win.parent);
  await flush();
  assert.deepEqual([own[0], video.currentTime], ["ready", 500], "the parent at its origin gets the port");
});
