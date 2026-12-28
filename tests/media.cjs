/*
 * Обвязка проверок: видео — как в Chrome (из прежней обвязки кадра AsoPlay). load() — пауза без события, скорость по
 * умолчанию, позиция 0 без timeupdate (firefox: с timeupdate, если позиция была не 0), сброс ошибки и длительности;
 * перемотка до метаданных только запоминает точку, после — seeking и seeked; громкость, звук и скорость — событием,
 * если поменялись; события видео не всплывают. env.ios — Safari на iPhone: громкость из страницы не меняется, всегда 1;
 * env.nativeHls — свой HLS у браузера (canPlayType), иначе его нет. Ручки проверки: meta() — метаданные пришли
 * (duration, 24 минуты по умолчанию), fail(code) — сбой, как у Chrome: пауза, error и сразу pause, если шло.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const { FakeElement } = require("./dom.cjs");

const HLS_MIME = "application/vnd.apple.mpegurl";
const MEDIA_EVENTS = new Set(["abort", "canplay", "durationchange", "emptied", "ended", "error", "loadeddata",
  "loadedmetadata", "pause", "play", "playing", "progress", "ratechange", "seeked", "seeking", "stalled",
  "timeupdate", "volumechange", "waiting"]);

class FakeVideo extends FakeElement {
  constructor(doc, env) {
    super(doc, "video");
    Object.assign(this, { env, paused: true, ended: false, seeking: false, duration: NaN, defaultPlaybackRate: 1,
      error: null, poster: "", videoWidth: 0, videoHeight: 0, loads: 0, _meta: false, _t: 0, _volume: 1,
      _muted: false, _rate: 1 });
  }
  quiet(type) { return MEDIA_EVENTS.has(type); }
  get readyState() { return this._meta ? 4 : 0; }
  get currentTime() { return this._t; }
  set currentTime(value) {
    this._t = value;
    if (!this._meta) return;  // до метаданных — только точка начала
    this.fire("seeking");
    this.fire("seeked");
  }
  get volume() { return this.env.ios ? 1 : this._volume; }
  set volume(value) {
    if (this.env.ios || value === this._volume) return;
    this._volume = value;
    this.fire("volumechange");
  }
  get muted() { return this._muted; }
  set muted(value) {
    if (!!value === this._muted) return;
    this._muted = !!value;
    this.fire("volumechange");
  }
  get playbackRate() { return this._rate; }
  set playbackRate(value) {
    if (value === this._rate) return;
    this._rate = value;
    this.fire("ratechange");
  }
  get src() { return this.getAttribute("src") || ""; }
  set src(url) { this.setAttribute("src", url); }
  canPlayType(type) { return type === HLS_MIME && !this.env.nativeHls ? "" : "maybe"; }
  load() {
    const moved = this._t !== 0;
    Object.assign(this, { loads: this.loads + 1, paused: true, ended: false, error: null, _meta: false, duration: NaN,
      _t: 0, _rate: this.defaultPlaybackRate });
    if (this.env.firefox && moved) this.fire("timeupdate");
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    this.fire("pause");
  }
  play() {
    if (this.paused) {
      this.paused = false;
      this.fire("play");
    }
    return Promise.resolve();
  }
  meta(duration = 1440) {
    Object.assign(this, { _meta: true, duration });
    this.fire("durationchange");
    this.fire("loadedmetadata");
  }
  fail(code) {
    const was = this.paused;
    Object.assign(this, { error: { code }, paused: true });
    this.fire("error");
    if (!was) this.fire("pause");  // у Chrome pause — только если видео шло
  }
}

module.exports = { FakeVideo, HLS_MIME };
