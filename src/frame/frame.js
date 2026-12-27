/*
 * Режим кадра, документ кадра: AsoPlayer.frame(options) в dist/frame.html. Плеер — во всё окно кадра, корень — body;
 * разметка уже в документе (▶ видна до скрипта, skin/markup.js её подхватывает), а нажатие на ▶ или видео, пока
 * скрипт шёл по сети, поймал ранний скрипт документа — показ пойдёт сейчас. Настройки — объектом или из
 * <script type="application/json" id="asoplayer-config"> (его пишет сервер хозяина). origins — точные адреса страниц
 * хозяина: только им кадр шлёт события и только от окна родителя с этих адресов берёт команды (протокол —
 * frame/protocol.js); без origins кадр ни с кем не говорит. Ответ — плеер, как у create().
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
const PAGE_ORIGIN = /^https?:\/\/[^/?#\s]+$/;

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
  let readyData = null;
  const send = (message) => {
    message.asoplayer = PROTOCOL;
    message.session = session;
    message.state = frameState(player);
    origins.forEach((origin) => {
      try { win.parent.postMessage(message, origin); } catch (_) {}  // родитель с другим адресом сообщение не получит
    });
  };
  FRAME_EVENTS.forEach((name) => player.on(name, (data) => {
    if (name === "ready") readyData = data;
    send({ type: "event", name, data: data === undefined ? null : data });
  }));
  const reply = (ask, ok, body) => send(ok ? { type: "reply", name: ask.name, id: ask.id, ok, data: body === undefined
    ? null : body } : { type: "reply", name: ask.name, id: ask.id, ok, error: errorInfo(body) });
  win.addEventListener("message", (event) => {
    const data = event.data;
    if (event.source !== win.parent || origins.indexOf(event.origin) < 0 || !isFrameMessage(data)
      || data.type !== "command") return;
    const args = Array.isArray(data.data) ? data.data : [];
    if (data.name === "hello") {
      if (readyData) send({ type: "event", name: "ready", data: readyData });
    } else if (FRAME_COMMANDS.indexOf(data.name) >= 0) {
      player[data.name].apply(null, args);
    } else if (FRAME_ASKS.indexOf(data.name) >= 0) {
      Promise.resolve().then(() => player[data.name].apply(null, args))
        .then((value) => reply(data, true, value), (err) => reply(data, false, err));
    }
  });
  if (doc.asoplayerEarly) doc.removeEventListener("click", doc.asoplayerEarly, true);
  if (doc.documentElement.getAttribute("data-asoplayer-early") === "1") {
    doc.documentElement.removeAttribute("data-asoplayer-early");
    player.play().catch(() => {});  // отказ браузера уже показан ▶
  }
  return player;
};
