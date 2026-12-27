# Изменения · Changelog

Версии по semver, новое сверху. · Versions follow semver, newest first.

## Не выпущено · Unreleased

- Режим кадра: страница и кадр говорят через свой канал `MessageChannel`, и команды, в том числе `setSources` со
  ссылками на видео, уходят только кадру, которому страница отдала порт. Документ, оказавшийся в iframe после
  перехода, их больше не получает. Знакомство кадра со страницей изменилось, номер протокола остался 1: до 0.1.0
  интерфейс может меняться.
- Frame mode: the page and the frame talk over their own `MessageChannel`, and commands, `setSources` with video
  links included, go only to the frame the page handed the port to. A document that ends up in the iframe after a
  navigation no longer gets them. The way the frame and the page introduce themselves changed; the protocol number
  stays 1, since the interface may change until 0.1.0.
- Проверки плеера AsoPlay перенесены в библиотеку и идут без браузера, на поддельных окне, документе и видео:
  восстановление показа, зависания, ожидание сервера, отказ, подсказка над полосой и громкость стрелками, hls.js,
  запасной адрес, касания и свой экран на iPhone, нажатие на ▶ до загрузки кадра, клавиши страницы. Новые: плеер от
  `create()` до `destroy()` и протокол кадра в обе стороны. Подпись «Громкость 40 %» снова с неразрывным пробелом,
  как в AsoPlay. В справочнике: страница со своим экраном говорит о нём заранее,
  `fullscreenState({on: false, own: true})`, иначе на iPhone кнопка откроет системный экран видео.
- The AsoPlay player's checks moved into the library and run without a browser, on a fake window, document and
  video: recovery, stalls, waiting for the server, refusal, the time tip and arrow-key volume, hls.js, backup
  addresses, touch and the page's own screen on iPhone, a press on ▶ before the frame loads, page keys. New ones: the
  player from `create()` to `destroy()` and the frame protocol both ways. The Russian volume label
  ("Громкость 40 %") has its non-breaking space again, as in AsoPlay. In the reference: a page with its own screen
  says so in advance, `fullscreenState({on: false, own: true})`, otherwise on iPhone the button opens the system
  video screen.
- Кнопки пропуска отрезков и «дальше» поверх видео (`AsoPlayer.skips`) и клавиши плеера, когда фокус на странице
  (`AsoPlayer.keys`), как в плеере AsoPlay. Кнопки стоят над панелью по её замеру: у плеера новое поле состояния
  `panel` и событие `panelchange`, в режиме кадра они идут по протоколу. Значки кнопок даёт страница классами.
- Segment skip and next buttons over the video (`AsoPlayer.skips`) and player keys while the focus is on the page
  (`AsoPlayer.keys`), as in the AsoPlay player. The buttons sit above the controls by measurement: the player has a
  new state field, `panel`, and a `panelchange` event, both carried over the protocol in frame mode. The page
  provides the button icons as classes.
- Плеер в iframe: `AsoPlayer.frame(options)` в документе кадра `dist/frame.html` и `AsoPlayer.connect(iframe)` на
  странице, с тем же интерфейсом, что у `create()` (протокол v1). Настройки кадра пишет сервер сайта, `origins`
  называет адреса сайта, на страницах которого стоит кадр. Разметка кадра стоит до скрипта: ▶ и панель видны сразу, а
  нажатие на ▶ до загрузки скрипта не теряется.
- The player in an iframe: `AsoPlayer.frame(options)` in the frame document `dist/frame.html` and
  `AsoPlayer.connect(iframe)` on the page, with the same interface as `create()` (protocol v1). The site's server
  writes the frame's settings, and `origins` names the origins of the site whose pages hold the frame. The frame's
  markup comes before the script: ▶ and the controls show at once, and a press on ▶ before the script loads is not
  lost.
- Кнопка ▶ посередине в низком плеере меньше и не заходит на панель, кнопки сверху и плашку восстановления: не
  меньше 44 px, а где нет места и для такой, её нет (видео пускает ▶ на панели). Последние зазоры через gap во flex
  (значок «Плеер iPhone», громкость, подсказка двойного тапа) тоже сделаны отступами для Safari 14.0.
- In a low player the ▶ button in the middle gets smaller and never covers the controls, the top buttons or the
  recovery notice: never below 44 px, and where even that does not fit, it is not shown (the ▶ in the controls starts
  the video). The last flexbox gaps (the "iPhone player" icon, volume, the double-tap hint) also use margins for
  Safari 14.0.
- Узкий плеер: панель всегда в один ряд и не вылезает за край. Не помещается: кнопки скорости и качества уже,
  поля и зазоры меньше; дальше скорость уходит наверх к снимку и PiP; в самом маленьком плеере нет кнопки качества.
  Меню не шире плеера, сверху меню скорости открывается вниз. Пока видна плашка восстановления, кнопок сверху нет.
  Зазоры панели и кнопок сверху сделаны отступами: в Safari 14.0 нет gap во flex.
- Narrow player: the controls always stay in one row and never go past the edge. When they do not fit, the speed and
  quality buttons get narrower and the spacing smaller; next, speed moves up next to the snapshot and PiP buttons; the
  smallest player has no quality button. Menus are never wider than the player, and at the top the speed menu opens
  downward. While the recovery notice is shown, the top buttons are hidden. Spacing in the controls and between the
  top buttons uses margins: Safari 14.0 has no gap in flexbox.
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
