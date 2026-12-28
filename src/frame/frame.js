/*
 * Режим кадра, документ кадра: AsoPlayer.frame(options) в dist/frame.html. Плеер — во всё окно кадра, корень — body;
 * разметка уже в документе (▶ видна до скрипта, skin/markup.js её подхватывает), а нажатие на ▶ или видео, пока
 * скрипт шёл по сети, поймал ранний скрипт документа — показ пойдёт сейчас. Настройки — объектом или из
 * <script type="application/json" id="asoplayer-config"> (его пишет сервер хозяина). origins — точные адреса страниц
 * хозяина: только им кадр говорит hello и только от окна родителя с этих адресов берёт порт MessageChannel; события,
 * ответы и команды — только через порт (протокол — frame/protocol.js). Без origins кадр ни с кем не говорит. Ответ —
 * плеер, как у create().
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
const PAGE_ORIGIN = /^https?:\/\/[^/?#\s]+$/;
const HOLD = 100;  // событий до первого порта; больше — страница получит ready с состоянием, как подключившаяся поздно

/** Настройки из документа кадра: нет или не JSON — пусто (плеер без видео) */
const frameConfig = (doc) => {
  const node = doc.getElementById("asoplayer-config");
  try {
    const value = node ? JSON.parse(node.textContent) : null;
    return value && typeof value === "object" ? value : {};
  } catch (_) {
    return {};
  }
};

// Ошибка ответа: объект ошибки через postMessage целиком не пройдёт — имя, текст и code (у снимка)
const errorInfo = (err) => ({ name: err && err.name ? String(err.name) : "Error",
  message: err && err.message ? String(err.message) : String(err), code: err && err.code ? String(err.code) : "" });

const startFrame = (given) => {
  const doc = document, win = doc.defaultView;
  const options = given && typeof given === "object" ? given : frameConfig(doc);
  const origins = (Array.isArray(options.origins) ? options.origins : [])
    .filter((item) => typeof item === "string" && PAGE_ORIGIN.test(item));
  if (options.lang === "en" || options.lang === "ru") doc.documentElement.lang = options.lang;
  const player = createInstance(doc.body, options);
  const session = Math.random().toString(36).slice(2) + Date.now().toString(36);
  let port = null, readyData = null, held = origins.length ? [] : null;  // held — события до первого порта
  const deliver = (message) => {
    message.asoplayer = PROTOCOL;
    message.session = session;
    message.state = frameState(player);
    try { port.postMessage(message); } catch (_) {}  // данные, которые не копируются, — мимо
  };
  const send = (message) => {
    if (port) deliver(message);
    else if (held) held = held.push(message) > HOLD ? null : held;
  };
  FRAME_EVENTS.forEach((name) => player.on(name, (data) => {
    if (name === "ready") readyData = data;
    send({ type: "event", name, data: data === undefined ? null : data });
  }));
  const reply = (ask, ok, body) => send(ok ? { type: "reply", name: ask.name, id: ask.id, ok, data: body === undefined
    ? null : body } : { type: "reply", name: ask.name, id: ask.id, ok, error: errorInfo(body) });
  const command = (data) => {
    if (!isFrameMessage(data) || data.type !== "command") return;
    const args = Array.isArray(data.data) ? data.data : [];
    if (FRAME_COMMANDS.indexOf(data.name) >= 0) {
      player[data.name].apply(null, args);
    } else if (FRAME_ASKS.indexOf(data.name) >= 0) {
      Promise.resolve().then(() => player[data.name].apply(null, args))
        .then((value) => reply(data, true, value), (err) => reply(data, false, err));
    }
  };
  // hello окну родителя — на каждый адрес из origins: с другим адресом родитель его не получит
  const hello = () => origins.forEach((origin) => {
    try { win.parent.postMessage({ asoplayer: PROTOCOL, type: "event", name: "hello", session }, origin); } catch (_) {}
  });
  win.addEventListener("message", (event) => {
    const data = event.data, offered = event.ports && event.ports[0];
    if (event.source !== win.parent || origins.indexOf(event.origin) < 0 || !isFrameMessage(data)
      || data.type !== "command" || data.name !== "hello") return;
    if (!offered) { hello(); return; }  // страница подключилась позже: снова hello, порт она пришлёт в ответ
    if (port) port.close();  // новый порт заменяет прежний: кадр говорит с последней страницей
    port = offered;
    port.onmessage = (message) => command(message.data);
    if (held) held.splice(0).forEach(deliver);
    else if (readyData) deliver({ type: "event", name: "ready", data: readyData });
    held = null;
  });
  if (doc.asoplayerEarly) doc.removeEventListener("click", doc.asoplayerEarly, true);
  if (doc.documentElement.getAttribute("data-asoplayer-early") === "1") {
    doc.documentElement.removeAttribute("data-asoplayer-early");
    player.play().catch(() => {});  // отказ браузера уже показан ▶
  }
  hello();
  return player;
};
