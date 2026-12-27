# AsoPlayer: programmatic interface

[Русский](api.md)

`AsoPlayer.create(root, options)` puts a player into the page element `root` and returns the player object. A page may
hold any number of players, each with its own state. `destroy()` removes timers, listeners and hls.js and leaves the
element empty. The player can also live in a separate document in an iframe: see "Frame mode"; skip buttons and page
keys are in [page.en.md](page.en.md). The code uses no syntax or API newer than Safari 14. Versions follow semver: while
the version is 0.x, a breaking change bumps the second number.

```html
<link rel="stylesheet" href="asoplayer.css">
<div id="player" style="aspect-ratio: 16 / 9"></div>
<script src="asoplayer.global.js"></script>
<script>
  const player = AsoPlayer.create(document.getElementById("player"), {
    sources: [{ url: "/video/720.mp4", label: "720p" }, { url: "/video/360.mp4", label: "360p" }],
    poster: "/video/poster.jpg",
  });
  player.on("ended", () => { /* the next video */ });
</script>
```

Safari has `aspect-ratio` from version 15: for Safari 14, give the block a height yourself, for example
`height: 360px`.

## Options

| Key | What | Default |
|---|---|---|
| `sources` | `[{url, label, type, backup}]`: qualities, the first one starts. `type`: a type name (`file`, `hls` or your own); without it a `.m3u8` path goes to `hls`, anything else to `file`. `backup`: a backup address | `[]` |
| `poster` | the poster image | none |
| `start` | the second to start from | `0` |
| `autoplay` | play right away; without a viewer's gesture the browser may refuse video with sound | `false` |
| `volume`, `muted` | volume from 0 to 1 and muted sound | `1`, `false` |
| `rate` | speed from 0.25 to 4 | `1` |
| `quality` | the starting quality by its label | the first |
| `speeds` | speeds in the menu; `false`: no speed button | `[0.5, 0.75, 1, 1.25, 1.5, 2]` |
| `controls` | `false`: no own buttons or keys, only the video, its notices and events | `true` |
| `pip`, `snapshot` | the picture-in-picture button (where the browser can) and the snapshot button | `true` |
| `fullscreen` | `"native"`: the player goes fullscreen itself; `"host"`: a `fullscreenrequest` event, the page expands and answers with `fullscreenState`; after 600 ms of silence the player goes fullscreen itself | `"native"` |
| `contextmenu` | `"native"`: the browser's menu; `"host"`: the page's menu, a `contextmenu` event | `"native"` |
| `crossorigin` | `"anonymous"` or `"use-credentials"`: snapshots of video from another address. That video server must send CORS headers, or the video will not load | none |
| `lang` | `"ru"`, `"en"` or an object of strings over Russian | `"ru"` |
| `hls` | `{url, ahead, idle, back}`: the address of hls.js on the site; buffer in seconds ahead while playing, before the first play and behind | without `url`, HLS plays only where the browser can play it itself; `60`, `1`, `90` |
| `expiresIn` | how many seconds the source links stay valid (counted by the site's server: the viewer's clock may be wrong) | `0`: unknown |
| `hostData` | any data of the page: the player returns it in `ready` as it is | `null` |

## Commands

| Command | What |
|---|---|
| `play()` | play; returns a promise. The browser refused video without a viewer's gesture: rejected with its error, ▶ on the video |
| `pause()`, `toggle()` | the viewer's pause; play or pause |
| `seek(t)` | seek, no further than the length minus one second; while playback recovers, this is the return point |
| `setVolume(v)`, `setMuted(on)` | volume from 0 to 1, sound; independent of each other, as on the video element |
| `setRate(r)` | speed from 0.25 to 4, including speeds outside `speeds` |
| `setQuality(label)` | quality by its label, from the same second |
| `setSources(list, {at, play, expiresIn})` | fresh links (the answer to `refresh`) or another video: like a new player with the same options. `at`: the second (none: the current one), `play`: whether to play (none: as the viewer wanted); the quality label is kept if the list has it; an empty list: no video |
| `snapshot()` | a frame snapshot; returns a promise of `{dataUrl, width, height, time}`, rejected with `code`: `not_ready`, `not_allowed`, `blank` |
| `requestFullscreen()`, `exitFullscreen()` | fullscreen and back |
| `fullscreenState({on, own, failed})` | the page's answer to `fullscreenrequest`: expanded (`on`), its own screen without browser fullscreen (`own`), could not (`failed`). If the page has its own screen, say so in advance with `{on: false, own: true}`: otherwise, where the browser expands only the video (Safari on iPhone), the button opens the system video screen |
| `togglePip()` | picture-in-picture |
| `press(key)` | a key from the page: `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Space`, `KeyF`, `KeyM` |
| `refuse()` | refusal of `refresh`: "The video did not load", ▶ becomes "Continue" |
| `serverDown()`, `serverUp()` | the answer to `check`: the video server does not respond (attempts are not spent) or responds again |
| `destroy()` | remove everything; after it commands do nothing and `play()` rejects with `AbortError` |

## State

Read-only, at the moment of asking: `time`, `duration`, `paused`, `ended`, `volume`, `muted`, `rate`, `quality`,
`qualities` (labels), `version`, `state`, `can` and `panel`.

- `state`: `idle` (no video, or not played yet), `loading`, `playing`, `paused`, `recovering`, `failed`, `ended`.
- `can`: `{seek, keys, volumeKeys, recover, pip, snapshot}`. The page turns its features on by `can`, not by the
  version number.
- `panel`: where the controls are, `{right, bottom, height}` in px from the player's right and bottom edges, or
  `null` when there are no controls or they are hidden. The buttons over the video follow it ([page.en.md](page.en.md)).

## Events

`player.on(name, fn)` returns an unsubscribe function; there are also `once` and `off`. Events raised during creation
arrive right after `create()`.

| Event | Data | When |
|---|---|---|
| `ready` | `{version, protocol, can, hostData}` | the player is ready |
| `play`, `pause`, `playing`, `waiting`, `ended` | none | as on the video element |
| `timeupdate` | `{time, duration}` | on video events and once a second; not while playback recovers |
| `durationchange` | `{duration}` | a new duration is known |
| `seeking` | `{time}` | seeking |
| `volumechange`, `ratechange`, `qualitychange` | `{volume, muted}`, `{rate}`, `{label}` | the viewer's choice, the page may keep it |
| `controls` | `{shown}` | whether the controls are visible: the page hides its own icons over the player with them |
| `panelchange` | `{right, bottom, height}` or `null` | the controls moved: another player size, the narrow controls |
| `snapshot`, `snapshoterror` | `{dataUrl, width, height, time}`, `{code, message}` | a snapshot by the player's button |
| `contextmenu` | `{x, y}` | a right click, only with `contextmenu: "host"` |
| `fullscreenrequest` | none | the fullscreen button, only with `fullscreen: "host"` |
| `pointerdown` | none | a press in the player |
| `recovering` | `{reason, attempt}` | playback broke and the player is bringing it back: the "Restoring the video…" notice |
| `recovered` | none | playback is back, the notice is gone |
| `refresh` | `{reason, time, play, quality, rate}` | fresh links are needed: answer with `setSources` or `refuse()`; 10 s of silence means refusal |
| `refreshwish`, `refreshcancel` | `{play}`, none | the viewer changed their mind while we wait for links; playback came back by itself, the request is withdrawn |
| `check` | `{wait}` | check the video server; answer with `serverDown()` or `serverUp()`, silence means it is alive |
| `failed` | `{reason, played}` | `load_failed`: playback did not come back; `unsupported`: this stream cannot play here |

`reason` of `recovering`: `network`, `decode`, `stall` (no data), `offline`, `source`, `retries`, `no-source`,
`backup` (switch to the backup address), `continue` ("Continue" after a refusal).

## Source types

Built in: `file` (the browser's own player) and `hls` (the browser's own HLS, otherwise hls.js from `hls.url`, which
needs MSE with H.264 and AAC). hls.js loads once per page, however many players wait for it; if the page has already
loaded it (`window.Hls`), that one is used. A custom type is registered before `create()`:

```js
AsoPlayer.sourceType("my", {
  test: (source) => source.url.endsWith(".my"),  // does a source without type fit
  supported: (source, video, options) => true,   // can it play here
  native: (source, video) => false,              // attach sets video.src right away
  attach(video, url, ctx) {                      // required
    // ctx.start, ctx.wanted, ctx.options; ctx.data(): data arrived; ctx.fail("network" | "media" | "source")
    return { destroy() {} };
  },
});
```

A type with the same name is replaced; when choosing by `test`, custom types go before the built-in ones. A source
that cannot play here is not taken; if none can play: a notice and `failed` with `unsupported`. A failure reported
through `ctx.fail` goes into the shared playback recovery. `native: true` lets ▶ start the video before metadata in
the same gesture: otherwise an iPhone will not allow sound.

## Frame mode

The player can live in a separate document inside an `<iframe>`: the page's styles and scripts do not touch it, and
the frame runs in a sandbox. The frame document is `dist/frame.html`. Its styles and player markup come before the
script, so ▶ and the controls show at once, and a press on ▶ while the script is still loading is not lost. The site's
server writes the settings into the document in place of `{}` in the line

```html
<script type="application/json" id="asoplayer-config">{}</script>
```

It is JSON with the keys of `create()` plus `origins`: the origins of the site whose pages hold the frame, with no path
(scheme, host and a port if it is not the default one), for example `["https://example.com"]`. The frame introduces
itself only to them and takes the port for events and commands only from the parent window at those origins; without
`origins` it talks to no one. Inside HTML, replace `<`, `>`, `&`, U+2028 and U+2029 in the JSON with `\u003c`, `\u003e`,
`\u0026`, `\u2028` and `\u2029`. The document's markup is in Russian: with another `lang`, the player rebuilds it once
the script loads.

On the page:

```html
<iframe id="video" src="/player/frame.html" sandbox="allow-scripts" allow="autoplay; fullscreen"></iframe>
<script src="asoplayer.global.js"></script>
<script>
  const player = AsoPlayer.connect(document.getElementById("video"));
  player.on("ended", () => { /* the next video */ });
</script>
```

`connect(iframe)` returns a player with the same interface as `create()`. Its state is whatever the frame sent last:
the frame sends it with every event, `timeupdate` included. `version` here is the library version in the frame.
Commands given before the frame answers are held and sent right after. `play()` and `snapshot()` wait for the
frame's answer; when another document loads in the iframe, waiting answers are cancelled with `AbortError`, and the
new frame sends `ready` again. `contextmenu` comes in page window coordinates. `destroy()` removes the subscriptions;
the iframe stays. The browser may refuse fullscreen and picture-in-picture on a command without a press inside the
frame: for fullscreen there is `fullscreen: "host"`.

The page and the frame talk over their own `MessageChannel`. Into the iframe's window `connect()` sends only the
introduction, `hello`, with the target `"*"`: a sandboxed frame has no origin of its own. Commands, `setSources` with
video links included, go only through the port, and the page hands the port to the frame document that said `hello`
to it. So a document that ends up in the iframe after a navigation gets no commands until it says `hello` itself. The
port does not protect against a document that knows the protocol: keep the frame's address (`src`) under your
control.

Protocol v1, if you write the other side yourself. Messages: `{asoplayer: 1, type, name, …}`. The introduction goes
through window messages. Once loaded, the frame sends the parent window an `event` named `hello` with `session`, the
frame document's number, to each origin in `origins`. The page answers with a `command` named `hello`, the target
`"*"` and a `MessageChannel` port in the transfer list, one port per `session`. A page that connects later sends
`hello` without a port, and the frame says `hello` again. A new port replaces the old one: the frame talks to the
latest page. From then on everything goes through the port. The frame sends `event` with `data` (player events) and
`reply` (the answer to `play` and `snapshot`: the question's `id`, `ok` and `data` or `error` with `name`,
`message` and `code`); every message carries `session` and `state`, the player's state. The frame holds events until
the first port and sends them through it (if more than 100 pile up, it sends only `ready`), and repeats `ready` to
any later port. The page sends `command`: `data` holds the arguments as an array, and `play` and `snapshot` also
carry an `id`. Unknown messages are skipped. From 0.1.0 on, the protocol only grows by additions; its number changes
only with a breaking change.

## Look

The root is `.asoplayer`, classes are `ap-*`. Colours and the font are variables on `.asoplayer`: `--ap-media`,
`--ap-panel`, `--ap-panel-2`, `--ap-hover`, `--ap-text`, `--ap-muted`, `--ap-brand`, `--ap-brand-hover`, `--ap-focus`,
`--ap-ripple`, `--ap-shadow`, `--ap-font`. The layer of buttons over the video (`.ap-skips`, buttons `.ap-skip`) takes
the same variables: inside the player from `.asoplayer`, on a page with an iframe from any of its ancestors. A player
up to 700 px wide gets the narrow controls. If the buttons still do not fit, the speed and quality buttons get
narrower first, then speed moves up next to the snapshot and PiP buttons (or hides if it does not fit there either),
and only in the smallest player does the quality button disappear. Menus are never taller or wider than the player.
While the recovery notice is shown, the top buttons are hidden: in a narrow player it would cover them. The ▶ button
in the middle never covers the top buttons, the notice or the controls. In a low player it gets smaller, but not below
44 px; where even that does not fit, it is not shown: the ▶ in the controls starts the video.
