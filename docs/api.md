# AsoPlayer: программный интерфейс

[English](api.en.md)

`AsoPlayer.create(root, options)` ставит плеер в элемент страницы `root` и отвечает объектом плеера. Плееров на
странице сколько угодно, у каждого своё состояние. `destroy()` снимает таймеры, слушатели и hls.js и возвращает
элемент пустым. Код не новее Safari 14 ни синтаксисом, ни API. До 0.1.0 интерфейс может меняться.

```html
<link rel="stylesheet" href="asoplayer.css">
<div id="player" style="aspect-ratio: 16 / 9"></div>
<script src="asoplayer.global.js"></script>
<script>
  const player = AsoPlayer.create(document.getElementById("player"), {
    sources: [{ url: "/video/720.mp4", label: "720p" }, { url: "/video/360.mp4", label: "360p" }],
    poster: "/video/poster.jpg",
  });
  player.on("ended", () => { /* следующее видео */ });
</script>
```

В Safari `aspect-ratio` есть с 15-й версии: для Safari 14 задайте блоку высоту сами, например
`height: 360px`.

## Настройки

| Ключ | Что | По умолчанию |
|---|---|---|
| `sources` | `[{url, label, type, backup}]`: качества, первое стартовое. `type`: имя типа (`file`, `hls` или свой); без него путь `.m3u8` идёт в `hls`, остальное в `file`. `backup`: запасной адрес | `[]` |
| `poster` | обложка | нет |
| `start` | секунда, с которой начать | `0` |
| `autoplay` | пуск сразу; без нажатия зрителя браузер может не пустить видео со звуком | `false` |
| `volume`, `muted` | громкость от 0 до 1 и выключенный звук | `1`, `false` |
| `rate` | скорость от 0,25 до 4 | `1` |
| `quality` | стартовое качество по подписи | первое |
| `speeds` | скорости в меню; `false`: без кнопки | `[0.5, 0.75, 1, 1.25, 1.5, 2]` |
| `controls` | `false`: без своих кнопок и клавиш, только видео, плашки и события | `true` |
| `pip`, `snapshot` | кнопки «Картинка в картинке» (где браузер умеет) и снимка кадра | `true` |
| `fullscreen` | `"native"`: плеер раскрывается сам; `"host"`: событие `fullscreenrequest`, раскрывает страница и отвечает `fullscreenState`, молчит 600 мс: плеер раскрывается сам | `"native"` |
| `contextmenu` | `"native"`: меню браузера; `"host"`: меню страницы, событие `contextmenu` | `"native"` |
| `crossorigin` | `"anonymous"` или `"use-credentials"`: снимок кадра видео с другого адреса. Такой сервер видео должен отдавать заголовки CORS, иначе видео не загрузится | нет |
| `lang` | `"ru"`, `"en"` или объект строк поверх русского | `"ru"` |
| `hls` | `{url, ahead, idle, back}`: адрес hls.js на сайте; запас в секундах вперёд в показе, до первого пуска и назад | без `url` HLS играет только там, где браузер умеет сам; `60`, `1`, `90` |
| `expiresIn` | сколько секунд ещё живут ссылки источников (считает сервер сайта: часы зрителя могут врать) | `0`: неизвестно |
| `hostData` | любые данные страницы: плеер вернёт их в `ready` как есть | `null` |

## Команды

| Команда | Что |
|---|---|
| `play()` | пуск; ответ промис. Браузер не пустил видео без нажатия зрителя: отказ с его ошибкой, на видео ▶ |
| `pause()`, `toggle()` | пауза зрителя; пуск или пауза |
| `seek(t)` | перемотка, не дальше длины без секунды; пока показ восстанавливается, это точка возврата |
| `setVolume(v)`, `setMuted(on)` | громкость от 0 до 1, звук; друг друга не трогают, как у видео |
| `setRate(r)` | скорость от 0,25 до 4, и вне списка `speeds` тоже |
| `setQuality(label)` | качество по подписи, с той же секунды |
| `setSources(list, {at, play, expiresIn})` | новые ссылки (ответ на `refresh`) или другое видео: как новый плеер с теми же настройками. `at`: секунда (нет: текущая), `play`: пускать ли (нет: как хотел зритель); подпись качества сохраняется, если она есть в списке; пустой список: видео нет |
| `snapshot()` | снимок кадра; ответ промис `{dataUrl, width, height, time}`, отказ с `code`: `not_ready`, `not_allowed`, `blank` |
| `requestFullscreen()`, `exitFullscreen()` | во весь экран и обратно |
| `fullscreenState({on, own, failed})` | ответ страницы на `fullscreenrequest`: раскрыла (`on`), это её свой экран без полного экрана браузера (`own`), не смогла (`failed`) |
| `togglePip()` | картинка в картинке |
| `press(key)` | клавиша со страницы: `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Space`, `KeyF`, `KeyM` |
| `refuse()` | отказ на `refresh`: «Видео не загрузилось», ▶ становится «Продолжить» |
| `serverDown()`, `serverUp()` | ответ на `check`: сервер видео не отвечает (попытки не тратятся) или снова отвечает |
| `destroy()` | снять всё; после него команды ничего не делают, `play()` отвечает отказом `AbortError` |

## Состояние

Только чтение, в миг вопроса: `time`, `duration`, `paused`, `ended`, `volume`, `muted`, `rate`, `quality`,
`qualities` (подписи), `version`, `state` и `can`.

- `state`: `idle` (видео нет или его ещё не пускали), `loading`, `playing`, `paused`, `recovering`, `failed`, `ended`.
- `can`: `{seek, keys, volumeKeys, recover, pip, snapshot}`. Страница включает свои функции по `can`, а не по номеру
  версии.

## События

`player.on(name, fn)` отвечает функцией отписки; есть `once` и `off`. События, сказанные при создании, приходят сразу
после `create()`.

| Событие | Данные | Когда |
|---|---|---|
| `ready` | `{version, protocol, can, hostData}` | плеер готов |
| `play`, `pause`, `playing`, `waiting`, `ended` | нет | как у видео |
| `timeupdate` | `{time, duration}` | по событиям видео и раз в секунду; пока показ восстанавливается, не идёт |
| `durationchange` | `{duration}` | известна новая длительность |
| `seeking` | `{time}` | перемотка |
| `volumechange`, `ratechange`, `qualitychange` | `{volume, muted}`, `{rate}`, `{label}` | выбор зрителя, страница может его сохранить |
| `controls` | `{shown}` | видна ли панель: свои значки поверх плеера страница гасит вместе с ней |
| `snapshot`, `snapshoterror` | `{dataUrl, width, height, time}`, `{code, message}` | снимок по кнопке плеера |
| `contextmenu` | `{x, y}` | правый клик, только с `contextmenu: "host"` |
| `fullscreenrequest` | нет | кнопка полного экрана, только с `fullscreen: "host"` |
| `pointerdown` | нет | нажатие в плеере |
| `recovering` | `{reason, attempt}` | показ сломался, плеер возвращает его сам: плашка «Восстанавливаем видео…» |
| `recovered` | нет | показ вернулся, плашка снята |
| `refresh` | `{reason, time, play, quality, rate}` | нужны свежие ссылки: ответ `setSources` или `refuse()`; молчание 10 с означает отказ |
| `refreshwish`, `refreshcancel` | `{play}`, нет | зритель передумал, пока ждём ссылки; показ вернулся сам, просьба снята |
| `check` | `{wait}` | проверить сервер видео; ответ `serverDown()` или `serverUp()`, молчание: сервер жив |
| `failed` | `{reason, played}` | `load_failed`: показ не вернулся; `unsupported`: поток здесь не сыграть |

`reason` у `recovering`: `network`, `decode`, `stall` (данных нет), `offline`, `source`, `retries`, `no-source`,
`backup` (переход на запасной адрес), `continue` («Продолжить» после отказа).

## Типы источников

Встроены `file` (свой плеер браузера) и `hls` (свой HLS браузера, иначе hls.js с адреса `hls.url`; ему нужен MSE с
H.264 и AAC). hls.js грузится один раз на страницу, сколько бы плееров его ни ждали; если страница уже подключила
его сама (`window.Hls`), берётся он. Свой тип регистрируется до `create()`:

```js
AsoPlayer.sourceType("my", {
  test: (source) => source.url.endsWith(".my"),  // подходит ли источник без type
  supported: (source, video, options) => true,   // можно ли сыграть его здесь
  native: (source, video) => false,              // attach сразу ставит video.src
  attach(video, url, ctx) {                      // обязателен
    // ctx.start, ctx.wanted, ctx.options; ctx.data(): пришли данные; ctx.fail("network" | "media" | "source")
    return { destroy() {} };
  },
});
```

Тип с тем же именем заменяется; при выборе по `test` свои типы идут раньше встроенных. Источник, который здесь не
сыграть, плеер не берёт; не сыграть ни один: надпись и `failed` с `unsupported`. Сбой, о котором тип сказал
`ctx.fail`, идёт в общее восстановление показа. `native: true` нужен, чтобы ▶ до метаданных пускала видео в том же
нажатии: иначе iPhone не даст звук.

## Вид

Корень `.asoplayer`, классы `ap-*`. Цвета и шрифт меняются переменными на `.asoplayer`: `--ap-media`, `--ap-panel`,
`--ap-panel-2`, `--ap-hover`, `--ap-text`, `--ap-muted`, `--ap-brand`, `--ap-brand-hover`, `--ap-focus`, `--ap-ripple`,
`--ap-shadow`, `--ap-font`. Плеер шириной до 700 px получает узкую панель. Не помещаются кнопки и в ней: сначала
кнопки скорости и качества становятся уже, потом скорость уходит наверх к снимку и PiP (не помещается и там:
прячется), и только в самом маленьком плеере пропадает кнопка качества. Меню не выше и не шире плеера. Пока видна
плашка восстановления, кнопок сверху нет: в узком плеере она легла бы на них.
