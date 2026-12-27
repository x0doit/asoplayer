/*
 * Протокол кадра v1: документ кадра (AsoPlayer.frame, dist/frame.html) и страница (AsoPlayer.connect) говорят
 * сообщениями {asoplayer: 1, type, name, …}. Кадр шлёт события плеера (type "event", FRAME_EVENTS) и ответы на вопросы
 * (type "reply" с id вопроса), в каждом — номер своего документа (session) и состояние плеера (state): по нему
 * страница отвечает на вопросы о времени и прочем сразу. Страница шлёт команды (type "command": FRAME_COMMANDS — без
 * ответа, FRAME_ASKS — с ответом reply), аргументы — массивом data; hello — кадр повторит ready (страница подключилась
 * позже, чем он загрузился). Неизвестное — мимо; новое — только добавлением, номер протокола меняется лишь при
 * ломающем. readPanel — место панели {right, bottom, height} из чужих данных (сообщение кадра, объект страницы).
 *
 * Автор: Чепела Даниил Максимович.
 * AsoPlayer — proprietary, все права защищены (см. /COPYRIGHT).
 */
const PROTOCOL = 1;
const FRAME_EVENTS = ["ready", "play", "pause", "playing", "waiting", "ended", "timeupdate", "durationchange",
  "seeking", "volumechange", "ratechange", "qualitychange", "controls", "snapshot", "snapshoterror", "contextmenu",
  "fullscreenrequest", "pointerdown", "recovering", "recovered", "refresh", "refreshwish", "refreshcancel", "check",
  "failed", "panelchange"];
const FRAME_COMMANDS = ["pause", "toggle", "seek", "setVolume", "setMuted", "setRate", "setQuality", "setSources",
  "refuse", "serverDown", "serverUp", "requestFullscreen", "exitFullscreen", "fullscreenState", "togglePip", "press"];
const FRAME_ASKS = ["play", "snapshot"];
const PLAYER_STATES = ["idle", "loading", "playing", "paused", "recovering", "failed", "ended"];

const isFrameMessage = (data) => !!data && typeof data === "object" && data.asoplayer === PROTOCOL
  && typeof data.type === "string" && typeof data.name === "string";

/** Состояние плеера для страницы — те же геттеры, что у плеера (instance/17-api.js) */
const frameState = (player) => ({ time: player.time, duration: player.duration, paused: player.paused,
  ended: player.ended, volume: player.volume, muted: player.muted, rate: player.rate, quality: player.quality,
  qualities: player.qualities, state: player.state, can: player.can, version: player.version, panel: player.panel });

/** Место панели: три конечных числа — копия, иначе null (панели нет) */
const readPanel = (raw) => (raw && typeof raw === "object" && [raw.right, raw.bottom, raw.height].every(
  (value) => typeof value === "number" && Number.isFinite(value)) ? { right: raw.right, bottom: raw.bottom,
  height: raw.height } : null);
