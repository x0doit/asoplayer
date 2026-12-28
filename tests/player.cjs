/*
 * Обвязка проверок: плеер библиотеки — сборка из src/ (tools/bundle.cjs) в песочнице vm на поддельном окне
 * (tests/browser.cjs). player(options, env) — AsoPlayer.create на корне в body и ручки к нему (await: события,
 * сказанные при создании, приходят хозяину микрозадачей):
 * - events — всё, что плеер сказал хозяину, [имя, данные] копиями здешними объектами (у песочницы свои прототипы);
 *   sent(имя), times() — время timeupdate, refreshes() — просьбы refresh;
 * - el(имя) — узел ap-<имя>; video, plate (плашка восстановления), start (▶); shown() — ▶ видна, playing() — значок
 *   показа на панели (is-playing);
 * - run(ms), tick(ms), pending() — задержки таймеров, кроме скрытия панели (4000 и 1500 мс);
 * - meta(), playAt(t), fail(code), bar(доля), pick(i) — качество из меню, speed(i) — скорость из меню, toggle() — ▶ и
 *   пауза панели, key(свойства) — клавиша в плеере (ответ — взял ли плеер), online().
 * Первый таймер (▶ через 500 мс после создания) снят, как в прежней обвязке кадра.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const vm = require("node:vm");
const { bundle } = require("../tools/bundle.cjs");
const { browser } = require("./browser.cjs");

const SOURCES = [{ label: "720p", url: "/video/720.mp4" }, { label: "360p", url: "/video/360.mp4" }];
const HIDE = [4000, 1500];
const EVENTS = ["ready", "play", "pause", "playing", "waiting", "ended", "timeupdate", "durationchange", "seeking",
  "volumechange", "ratechange", "qualitychange", "controls", "panelchange", "snapshot", "snapshoterror",
  "contextmenu", "fullscreenrequest", "pointerdown", "recovering", "recovered", "refresh", "refreshwish",
  "refreshcancel", "check", "failed"];
let script = null;  // сборка — одна на прогон

const plain = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
/** Все микрозадачи песочницы и проверки — позади. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** Сборка в новом окне: AsoPlayer, контекст и ручки окна (browser()). */
function sandbox(env = {}) {
  const b = browser(env);
  b.win.window = b.win;
  const ctx = vm.createContext(b.win);
  vm.runInContext("Date.now = function () { return performance.now(); };", ctx);
  script = script || bundle()["asoplayer.global.js"];
  vm.runInContext(script, ctx, { filename: "asoplayer.global.js" });
  return Object.assign(b, { AsoPlayer: ctx.AsoPlayer, ctx });
}

async function player(options = {}, env = {}) {
  const b = sandbox(env);
  const root = b.doc.body.appendChild(b.doc.createElement("div"));
  if (env.prepare) env.prepare(b, root);
  const p = b.AsoPlayer.create(root, Object.assign({ sources: SOURCES }, options));
  const events = [];
  EVENTS.forEach((name) => p.on(name, (data) => events.push([name, plain(data)])));
  b.timers.length = 0;
  await settle();
  const el = (name) => root.querySelector(".ap-" + name);
  const video = el("video"), start = el("start");
  const sent = (name) => events.filter((item) => item[0] === name).map((item) => item[1]);
  return Object.assign(b, {
    p, root, video, start, plate: el("recover"), events, el, sent,
    times: () => sent("timeupdate").map((data) => data.time),
    refreshes: () => sent("refresh"),
    pending: () => b.timers.filter((t) => !HIDE.includes(t.ms)).map((t) => t.ms),
    shown: () => !start.classList.contains("is-hidden"),
    playing: () => root.classList.contains("is-playing"),
    meta: (duration) => video.meta(duration),
    playAt(time) {
      video.meta();
      video.play();
      video._t = time;
      video.fire("playing");
      video.fire("timeupdate");
    },
    fail: (code) => video.fail(code),
    bar(fraction) {
      const seek = el("seek");
      seek.value = String(Math.round(fraction * 1000));
      seek.fire("input");
    },
    pick: (index) => el("quality-menu").children[index].fire("click"),
    speed: (index) => el("speed-menu").children[index].fire("click"),
    toggle: () => el("toggle").fire("click"),
    key: (props, target = root) => !target.fire("keydown", props),
  });
}

module.exports = { SOURCES, player, sandbox, settle, plain };
