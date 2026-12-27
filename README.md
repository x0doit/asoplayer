# AsoPlayer

[Русский](#русский) · [English](#english)

## Русский

Видеоплеер для сайтов на обычном JavaScript: без зависимостей, без фреймворков, сайту не нужен свой сборщик. Это плеер
сайта AsoPlay, выделенный в отдельную библиотеку, чтобы его мог подключить любой сайт.

### Статус

В разработке, выпусков ещё нет. Первый выпуск, 0.1.0: плеер AsoPlay один к одному и программный интерфейс к нему. Уже
есть плеер на странице: `AsoPlayer.create(root, options)` с настройками, командами, состоянием, событиями и своими
типами источников, плеер в iframe (`AsoPlayer.frame` в документе `dist/frame.html` и `AsoPlayer.connect` на странице),
кнопки пропуска отрезков (`AsoPlayer.skips`) и клавиши страницы (`AsoPlayer.keys`). Справочник:
[docs/api.md](docs/api.md), виджеты страницы: [docs/page.md](docs/page.md). Все части 0.1.0 и проверки к ним уже
есть; до выпуска интерфейс ещё может меняться.

### Что будет в 0.1.0

- Видео из файлов и HLS; hls.js подгружается с адреса сайта только там, где браузер не играет HLS сам.
- Своя панель: пуск, перемотка с подсказкой времени, громкость, качество, скорость, картинка в картинке, полный экран,
  снимок кадра, клавиши.
- Восстановление показа после сбоев сети и запасной адрес видео.
- Три способа подключить: плеер на странице (`AsoPlayer.create(root, options)`), плеер в отдельном документе, в iframe
  в песочнице (`AsoPlayer.frame(options)`), и тот же интерфейс у плеера в iframe (`AsoPlayer.connect(iframe)`).
- Команды, события и свои типы источников; кнопки пропуска отрезков и перехода дальше; клавиши страницы.

Синтаксис и API кода не новее Safari 14.

```html
<link rel="stylesheet" href="asoplayer.css">
<div id="player" style="aspect-ratio: 16 / 9"></div>
<script src="asoplayer.global.js"></script>
<script>
  const player = AsoPlayer.create(document.getElementById("player"), {
    sources: [{ url: "/video/720.mp4", label: "720p" }, { url: "/video/360.mp4", label: "360p" }],
  });
  player.on("ended", () => { /* следующее видео */ });
</script>
```

В Safari `aspect-ratio` есть с 15-й версии: для Safari 14 задайте блоку высоту сами, например
`height: 360px`.

### Сборка и проверки

Нужен Node.js 22 или новее, зависимостей нет.

```sh
npm test        # проверки node --test по исходникам той же склейкой, что и сборка
npm run build   # сборка в dist/
```

`tools/build.mjs` склеивает части `src/` в порядке `src/manifest.json` в одну обёртку: внутри общая область, наружу
одно имя `AsoPlayer`. Группа манифеста `{"function": "имя(параметры)", "parts": [...], "return": "…"}` становится
функцией со своей областью: так у каждого экземпляра плеера своё состояние. Шапки частей в сборку не идут, версия
берётся из `package.json`, переводы строк LF: сборка одна байт в байт на любой машине.

| Файл | Что |
|---|---|
| `dist/asoplayer.js` | ES-модуль: `import { AsoPlayer } from "./asoplayer.js"` |
| `dist/asoplayer.global.js` | обычный скрипт: глобальное имя `AsoPlayer` |
| `dist/asoplayer.css` | вид плеера; цвета и шрифт меняются переменными `--ap-*` на `.asoplayer` |
| `dist/frame.html` | документ плеера для iframe, с 0.1.0 |

Папки `dist/` в репозитории пока нет: она появится с выпуском 0.1.0 и дальше будет меняться только коммитами выпусков.
До него соберите плеер сами: `npm run build`.

### Устройство

```text
src/manifest.json   состав и порядок частей сборки
src/shared/         общее: жизнь экземпляра (таймеры и слушатели), события, время, словари ru и en
src/skin/           вид: разметка (markup.js) и стили (*.css)
src/sources/        типы источников (file, hls, свои) и загрузчик hls.js, один на страницу
src/instance/       экземпляр плеера: части одной функции createInstance(root, options)
src/frame/          режим кадра: протокол v1, документ кадра (frame.js) и страница (connect.js)
src/page/           виджеты страницы: клавиши (keys.js) и кнопки пропуска (skips.js)
src/export.js       объект AsoPlayer, последняя часть
tools/bundle.cjs    склейка: её берут и сборка, и проверки
tools/frame.cjs     документ кадра dist/frame.html: разметка плеера до скрипта
tools/build.mjs     запись dist/
tests/harness.cjs   сборка из src/ в песочнице vm
tests/player.cjs    плеер в песочнице на поддельных окне, документе и видео (browser.cjs, dom.cjs, media.cjs)
tests/*.test.cjs    проверки
docs/api.md         программный интерфейс
docs/page.md        виджеты страницы: кнопки пропуска и клавиши
```

### Лицензия

Все права защищены, см. [COPYRIGHT](COPYRIGHT).

---

## English

A web video player in plain JavaScript: no dependencies, no frameworks, no build step on the site's side. It is the
player of the AsoPlay site, extracted into a library so that any site can use it.

### Status

In development, no releases yet. The first release, 0.1.0, is the AsoPlay player as it is plus a programmatic
interface to it. The player on a page is already here: `AsoPlayer.create(root, options)` with options, commands,
state, events and custom source types, and so are the player in an iframe (`AsoPlayer.frame` in the `dist/frame.html`
document and `AsoPlayer.connect` on the page), segment skip buttons (`AsoPlayer.skips`) and page keys
(`AsoPlayer.keys`). See the reference in [docs/api.en.md](docs/api.en.md) and the page widgets in
[docs/page.en.md](docs/page.en.md). All parts of 0.1.0 and their checks are here; until the release the interface
may change.

### Coming in 0.1.0

- Video from files and HLS; hls.js is loaded from the site's own address only where the browser cannot play HLS itself.
- Its own controls: play, seeking with a time tip, volume, quality, speed, picture-in-picture, fullscreen, a frame
  snapshot, keyboard keys.
- Playback recovery after network failures and a backup video address.
- Three ways to use it: a player on the page (`AsoPlayer.create(root, options)`), a player in its own document, a
  sandboxed iframe (`AsoPlayer.frame(options)`), and the same interface for a player in an iframe
  (`AsoPlayer.connect(iframe)`).
- Commands, events and custom source types; buttons to skip segments and to go on; page keys.

The code uses no syntax or API newer than Safari 14.

```html
<link rel="stylesheet" href="asoplayer.css">
<div id="player" style="aspect-ratio: 16 / 9"></div>
<script src="asoplayer.global.js"></script>
<script>
  const player = AsoPlayer.create(document.getElementById("player"), {
    sources: [{ url: "/video/720.mp4", label: "720p" }, { url: "/video/360.mp4", label: "360p" }],
  });
  player.on("ended", () => { /* the next video */ });
</script>
```

Safari has `aspect-ratio` from version 15: for Safari 14, give the block a height yourself, for example
`height: 360px`.

### Build and checks

Node.js 22 or newer, no dependencies.

```sh
npm test        # node --test checks against the sources through the same bundler as the build
npm run build   # build into dist/
```

`tools/build.mjs` glues the parts of `src/` in the order of `src/manifest.json` into one wrapper: one shared scope
inside, one name outside, `AsoPlayer`. A manifest group `{"function": "name(params)", "parts": [...], "return": "…"}`
becomes a function with its own scope, so every player instance has its own state. Part headers stay out of the build,
the version comes from `package.json`, line endings are LF: the build is byte-identical on any machine.

| File | What |
|---|---|
| `dist/asoplayer.js` | ES module: `import { AsoPlayer } from "./asoplayer.js"` |
| `dist/asoplayer.global.js` | classic script: the global name `AsoPlayer` |
| `dist/asoplayer.css` | the player's look; colours and font are `--ap-*` variables on `.asoplayer` |
| `dist/frame.html` | the player document for an iframe, from 0.1.0 |

There is no `dist/` folder in the repository yet: it arrives with the 0.1.0 release and from then on changes with
release commits only. Until then, build the player yourself with `npm run build`.

### Layout

```text
src/manifest.json   parts of the build and their order
src/shared/         shared code: instance lifetime (timers and listeners), events, time, ru and en dictionaries
src/skin/           the look: markup (markup.js) and styles (*.css)
src/sources/        source types (file, hls, custom) and the hls.js loader, one per page
src/instance/       a player instance: the parts of one function, createInstance(root, options)
src/frame/          frame mode: protocol v1, the frame document (frame.js) and the page (connect.js)
src/page/           page widgets: keys (keys.js) and skip buttons (skips.js)
src/export.js       the AsoPlayer object, the last part
tools/bundle.cjs    the bundler, used by both the build and the checks
tools/frame.cjs     the frame document dist/frame.html: the player markup before the script
tools/build.mjs     writes dist/
tests/harness.cjs   the build from src/ in a vm sandbox
tests/player.cjs    the player in a sandbox on a fake window, document and video (browser.cjs, dom.cjs, media.cjs)
tests/*.test.cjs    checks
docs/api.en.md      the programmatic interface
docs/page.en.md     page widgets: skip buttons and keys
```

### License

All rights reserved, see [COPYRIGHT](COPYRIGHT).
