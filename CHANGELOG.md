# Изменения · Changelog

Версии по semver, новое сверху. · Versions follow semver, newest first.

## 0.1.3 · 2026-12-29

Сайт автора в COPYRIGHT, пре-релиз; AsoPlayer работает так же, как в 0.1.2. · The author's site in COPYRIGHT,
a pre-release; AsoPlayer works the same as in 0.1.2.

- Сайт автора теперь https://x0do.it/, в обеих частях COPYRIGHT, русской и английской.
- The author's site is now https://x0do.it/, in both the Russian and the English part of COPYRIGHT.

## 0.1.2 · 2026-12-28

Исправлено имя автора в лицензии и подписях, пре-релиз; AsoPlayer работает так же, как в 0.1.1. · The author's
name is corrected in the license and the credits, a pre-release; AsoPlayer works the same as in 0.1.1.

- Автор: Чепела Даниэль Максимович. Так теперь в LICENSE, COPYRIGHT, README, package.json, шапках файлов и строке
  авторства сборки.
- The author is Чепела Даниэль Максимович. LICENSE, COPYRIGHT, README, package.json, the file headers and the
  build's credit line now say so.

## 0.1.1 · 2026-12-28

Своя лицензия, пре-релиз; AsoPlayer работает так же, как в 0.1.0. · Its own license, a pre-release; AsoPlayer works
the same as in 0.1.0.

- Лицензия в файле LICENSE: пользоваться AsoPlayer можно бесплатно и для любых целей; менять код, распространять
  изменённые версии и выдавать AsoPlayer за своё нельзя; автора и ссылку на репозиторий указывать обязательно.
  Действует с этой версии, 0.1.0 вышла под прежним текстом COPYRIGHT.
- The license is in the LICENSE file: you may use AsoPlayer free of charge and for any purpose; you may not change
  the code, distribute changed versions or pass AsoPlayer off as your own; crediting the author and linking to the
  repository is required. It applies from this version on; 0.1.0 was released under the previous COPYRIGHT text.

## 0.1.0 · 2026-12-27

Первый выпуск, пре-релиз: плеер сайта AsoPlay один к одному и программный интерфейс к нему. · The first release, a
pre-release: the AsoPlay site's player as it is, plus a programmatic interface to it.

- Плеер на странице: `AsoPlayer.create(root, options)`, у каждого плеера своё состояние; `destroy()` снимает таймеры и
  слушатели и возвращает элемент пустым. Видео из файлов и HLS: hls.js грузится с адреса сайта один раз на страницу и
  только там, где браузер не играет HLS сам. Свои типы источников: `AsoPlayer.sourceType`.
- A player on a page: `AsoPlayer.create(root, options)`, every player with its own state; `destroy()` removes timers
  and listeners and leaves the element empty. Video from files and HLS: hls.js loads from the site's own address, once
  per page and only where the browser cannot play HLS itself. Custom source types: `AsoPlayer.sourceType`.
- Панель плеера AsoPlay: пуск, перемотка с подсказкой времени, громкость, качество, скорость, картинка в картинке,
  полный экран, снимок кадра, клавиши, касания на телефоне. Узкий и низкий плеер держит панель в один ряд. Подписи на
  русском и английском, цвета и шрифт меняются переменными `--ap-*`.
- The AsoPlay player's controls: play, seeking with a time tip, volume, quality, speed, picture-in-picture,
  fullscreen, a frame snapshot, keys, touch on phones. A narrow or low player keeps the controls in one row. Labels in
  Russian and English; colours and font change through `--ap-*` variables.
- Восстановление показа после сбоев сети, ожидание сервера и запасной адрес видео.
- Playback recovery after network failures, waiting for the server, and a backup video address.
- Команды (`play()` промисом, `seek`, `setSources`, `snapshot()` и другие), состояние только для чтения и события.
- Commands (`play()` as a promise, `seek`, `setSources`, `snapshot()` and more), read-only state, and events.
- Плеер в iframe в песочнице: `AsoPlayer.frame(options)` в документе `dist/frame.html` и `AsoPlayer.connect(iframe)` на
  странице, с тем же интерфейсом (протокол v1, свой канал `MessageChannel`). Разметка кадра стоит до скрипта: ▶ и
  панель видны сразу, нажатие на ▶ до загрузки скрипта не теряется.
- A player in a sandboxed iframe: `AsoPlayer.frame(options)` in the `dist/frame.html` document and
  `AsoPlayer.connect(iframe)` on the page, with the same interface (protocol v1, over its own `MessageChannel`). The
  frame's markup comes before the script: ▶ and the controls show at once, and a press on ▶ before the script loads is
  not lost.
- Виджеты страницы: кнопки пропуска отрезков и «дальше» поверх видео (`AsoPlayer.skips`) и клавиши плеера, когда
  фокус на странице (`AsoPlayer.keys`).
- Page widgets: segment skip and next buttons over the video (`AsoPlayer.skips`) and the player's keys while the focus
  is on the page (`AsoPlayer.keys`).
- Синтаксис и API кода не новее Safari 14. Сборка без зависимостей, одна байт в байт на любой машине; проверки
  `node --test` без браузера, на поддельных окне, документе и видео.
- The code uses no syntax or API newer than Safari 14. A dependency-free build, byte-identical on any machine;
  `node --test` checks without a browser, on a fake window, document and video.
