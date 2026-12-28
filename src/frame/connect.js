/*
 * Режим кадра, страница: AsoPlayer.connect(iframe) — кадр (AsoPlayer.frame в dist/frame.html) как плеер с тем же
 * интерфейсом, что у create(): события, команды и состояние. Состояние — последнее, что прислал кадр (он шлёт его с
 * каждым событием и ответом), до первого его сообщения — пустое; version — версия библиотеки в кадре. Говорят через
 * свой MessageChannel: на hello окна этого iframe страница отдаёт новый порт, один на документ кадра (session), и
 * дальше команды и события идут только через него; в окно iframe уходит лишь hello (адресат "*": у кадра в песочнице
 * адреса нет), команды документу, оказавшемуся в iframe после перехода, не достаются. Команды до ответа кадра через
 * порт придерживаются и уходят следом. play() и snapshot() ждут ответа кадра; другой документ в iframe (кадр
 * перезагрузили) и destroy() их отменяют (AbortError). contextmenu — в координатах окна страницы, как во встроенном
 * режиме. destroy() снимает слушатель, порт и подписки; iframe остаётся — он хозяина.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const CAN_KEYS = ["seek", "keys", "volumeKeys", "recover", "pip", "snapshot"];
const finite = (value, fallback) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);

/** Состояние из сообщения кадра: только известные поля и только своих типов */
const readState = (raw) => {
  const can = {};
  CAN_KEYS.forEach((name) => { can[name] = !!raw.can && raw.can[name] === true; });
  return { time: finite(raw.time, 0), duration: finite(raw.duration, 0), paused: raw.paused !== false,
    ended: raw.ended === true, volume: finite(raw.volume, 1), muted: raw.muted === true, rate: finite(raw.rate, 1),
    quality: typeof raw.quality === "string" ? raw.quality : "",
    qualities: Array.isArray(raw.qualities) ? raw.qualities.filter((item) => typeof item === "string") : [],
    state: PLAYER_STATES.indexOf(raw.state) >= 0 ? raw.state : "idle", can,
    version: typeof raw.version === "string" ? raw.version : "", panel: readPanel(raw.panel) };
};

/** Отказ кадра — ошибкой с тем же именем и code, что во встроенном режиме */
const remoteError = (info) => {
  const source = info && typeof info === "object" ? info : {};
  const err = new Error(typeof source.message === "string" ? source.message : "AsoPlayer: the frame refused");
  err.name = typeof source.name === "string" && source.name ? source.name : "Error";
  if (typeof source.code === "string" && source.code) err.code = source.code;
  return err;
};
const aborted = (why) => new DOMException("AsoPlayer: " + why, "AbortError");

const connectFrame = (iframe) => {
  if (!iframe || iframe.nodeType !== 1 || iframe.tagName !== "IFRAME") {
    throw new TypeError("AsoPlayer.connect: iframe must be an <iframe> element");
  }
  const view = iframe.ownerDocument.defaultView;
  const events = emitter();
  const pending = Object.create(null);
  const held = [];  // команды до ответа кадра через порт
  let state = readState({}), port = null, offered = "", live = false, asked = 0, dead = false;
  const hello = (ports) => {
    const target = iframe.contentWindow, message = { asoplayer: PROTOCOL, type: "command", name: "hello", data: [] };
    try { if (target) target.postMessage(message, "*", ports); } catch (_) {}
  };
  const refuse = (id, err) => {
    const entry = pending[id];
    if (!entry) return;
    delete pending[id];
    entry.reject(err);
  };
  const dropPending = (why) => Object.keys(pending).forEach((id) => refuse(id, aborted(why)));
  // Вопрос, который не ушёл (iframe убран, данные не копируются), — отказ сразу; команда — мимо, как и прежде
  const deliver = (message) => {
    try {
      if (iframe.contentWindow) { port.postMessage(message); return; }
    } catch (_) {}
    if (message.id) refuse(message.id, aborted("the frame is not available"));
  };
  const post = (message) => {
    message.asoplayer = PROTOCOL;
    if (live) deliver(message);
    else held.push(message);
  };
  const toPage = (data) => {
    const box = iframe.getBoundingClientRect();
    return { x: box.left + iframe.clientLeft + finite(data && data.x, 0),
      y: box.top + iframe.clientTop + finite(data && data.y, 0) };
  };
  const hear = (data) => {
    if (dead || !isFrameMessage(data)) return;
    if (!live) {
      live = true;
      held.splice(0).forEach(deliver);
    }
    if (data.state && typeof data.state === "object") state = readState(data.state);
    if (data.type === "reply") {
      const entry = pending[data.id];
      if (!entry) return;
      delete pending[data.id];
      if (data.ok === true) entry.resolve(data.data);
      else entry.reject(remoteError(data.error));
    } else if (data.type === "event" && FRAME_EVENTS.indexOf(data.name) >= 0) {
      events.emit(data.name, data.name === "contextmenu" ? toPage(data.data) : data.data);
    }
  };
  // hello кадра: новый документ — новый порт; ответы, которых ждали от прежнего, уже не придут
  const onMessage = (event) => {
    const data = event.data;
    if (dead || event.source !== iframe.contentWindow || !isFrameMessage(data) || data.type !== "event"
      || data.name !== "hello" || typeof data.session !== "string" || data.session === offered) return;
    if (live) dropPending("the frame was reloaded");
    offered = data.session;
    live = false;
    if (port) port.close();
    const channel = new MessageChannel(), own = port = channel.port1;
    own.onmessage = (message) => { if (own === port) hear(message.data); };
    hello([channel.port2]);
  };
  view.addEventListener("message", onMessage);
  hello([]);  // кадр уже загружен — он снова скажет hello
  const ask = (name) => (...args) => new Promise((resolve, reject) => {
    if (dead) { reject(aborted("the player is destroyed")); return; }
    const id = ++asked;
    pending[id] = { resolve, reject };
    post({ type: "command", name, id, data: args });
  });
  const player = {
    on: events.on,
    once: events.once,
    off: events.off,
    destroy: () => {
      if (dead) return;
      dead = true;
      view.removeEventListener("message", onMessage);
      if (port) port.close();
      held.length = 0;
      dropPending("the player is destroyed");
      events.clear();
    },
    play: ask("play"),
    snapshot: ask("snapshot"),
    get time() { return state.time; },
    get duration() { return state.duration; },
    get paused() { return state.paused; },
    get ended() { return state.ended; },
    get volume() { return state.volume; },
    get muted() { return state.muted; },
    get rate() { return state.rate; },
    get quality() { return state.quality; },
    get qualities() { return state.qualities.slice(); },
    get version() { return state.version; },
    get state() { return state.state; },
    get can() { return Object.assign({}, state.can); },
    get panel() { return readPanel(state.panel); },
  };
  FRAME_COMMANDS.forEach((name) => {
    player[name] = (...args) => { if (!dead) post({ type: "command", name, data: args }); };
  });
  return player;
};
