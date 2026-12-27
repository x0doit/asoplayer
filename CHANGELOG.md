# Изменения · Changelog

Версии по semver, новое сверху. · Versions follow semver, newest first.

## Не выпущено · Unreleased

- Интерфейс плеера: команды (`play()` промисом, `pause`, `seek`, `setVolume`, `setMuted`, `setRate`,
  `setQuality`, `setSources`, `snapshot()`, полный экран, картинка в картинке, `press`), состояние только для
  чтения (`time`, `duration`, `state`, `can` и другие), новые события (`playing`, `waiting`, `durationchange`,
  `seeking`, `ratechange`, `qualitychange`, `recovering`, `recovered`, `failed` с `unsupported`). Настройки
  `start`, `controls: false`, `speeds`, `pip`, `snapshot`, `contextmenu`, `crossorigin`, запас hls.js. Свои
  типы источников `AsoPlayer.sourceType`, встроены `file` и `hls`; hls.js грузится один раз на страницу.
  `crossorigin` ставится только по настройке; меню браузера по правому клику остаётся, пока страница не попросит своё.
  Во весь экран кнопка показывает «Свернуть». Меню в низком плеере переносит пункты в соседние столбцы, а не
  прокручивается. Справочник: `docs/api.md`.
- The player interface: commands (`play()` as a promise, `pause`, `seek`, `setVolume`, `setMuted`, `setRate`,
  `setQuality`, `setSources`, `snapshot()`, fullscreen, picture-in-picture, `press`), read-only state (`time`,
  `duration`, `state`, `can` and more), new events (`playing`, `waiting`, `durationchange`, `seeking`,
  `ratechange`, `qualitychange`, `recovering`, `recovered`, `failed` with `unsupported`). Options `start`,
  `controls: false`, `speeds`, `pip`, `snapshot`, `contextmenu`, `crossorigin`, the hls.js buffer. Custom source
  types through `AsoPlayer.sourceType`, with `file` and `hls` built in; hls.js loads once per page. `crossorigin`
  is set only when asked for; the browser's right-click menu stays unless the page asks for its own. In fullscreen
  the button shows "Exit fullscreen". Menus in a low player move items into more columns instead of scrolling.
  Reference: `docs/api.en.md`.
- Плеер AsoPlay перенесён в библиотеку: `AsoPlayer.create(root, options)` ставит его в элемент страницы, у каждого
  плеера своё состояние. События `on`, `once`, `off`; сказанные при создании приходят сразу после него. `destroy()`
  снимает таймеры и слушатели и возвращает элемент пустым. Вид `dist/asoplayer.css` с переменными `--ap-*`, подписи на
  русском и английском (`lang`). Узкая панель и высота меню считаются по размеру самого плеера, а не окна.
- The AsoPlay player moved into the library: `AsoPlayer.create(root, options)` puts it into an element of the page,
  and every player has its own state. Events through `on`, `once`, `off`; those raised during creation arrive right
  after it. `destroy()` removes timers and listeners and leaves the element empty. The look is `dist/asoplayer.css`
  with `--ap-*` variables, labels in Russian and English (`lang`). The narrow controls and the menu height follow the
  size of the player itself, not of the window.
- Каркас: сборка `tools/build.mjs` без зависимостей: части `src/` по `src/manifest.json` в одну обёртку, ES-модуль и
  обычный скрипт; проверки `node --test` по исходникам той же склейкой.
- Skeleton: dependency-free build `tools/build.mjs`: the parts of `src/` in the order of `src/manifest.json` in one
  wrapper, an ES module and a classic script; `node --test` checks against the sources through the same bundler.
