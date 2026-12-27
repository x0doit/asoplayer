# AsoPlayer: page widgets

[Русский](page.md)

Two widgets for a page with a player: segment skip buttons over the video and player keys while the focus is on the
page. They work the same with a player from `create()` and from `connect()` (frame mode). The rest of the interface:
[api.en.md](api.en.md).

## Skip buttons

```js
const skips = AsoPlayer.skips(box, player, { next: "fullscreen", onNext, icons, lang });
skips.set({ segments: [{ from: 85, to: 175, kind: "opening" }], next: { at: 1290 } });
```

Buttons over the video: "Skip opening" and the same for other segments, and "Next episode". A segment button shows
from `from` to `to` and seeks to `to`; `kind` is `opening`, `ending` or `skip`, and `label` gives a label of your
own. The next button shows from second `at` to the end, and a press calls `onNext()`: the page does the switch. By
default the next button shows only in fullscreen: when the box with the buttons or one of its ancestors is fullscreen
(`:fullscreen`) or has the `is-fullscreen` class; with `next: "always"` it always shows. While the next button shows,
there is no segment button. The page decides which segments to show: `set()` replaces the old data with the new.

`box` covers the whole video and sets `position: relative`: the widget puts the `.ap-skips` layer into it. In embedded
mode it can be the player root itself; in frame mode it is the block around the iframe, and fullscreen there needs
`fullscreen: "host"`, or else the fullscreen iframe would show the frame without the page's buttons. `player` is a
player from `create()` or `connect()`, or an object of your own with `time`, `duration`, `seek(t)` and
`on(name, fn)`. The buttons sit at the right edge of the controls, 12 px above them (`panel` and `panelchange`);
without `panel` they sit 12 px from the right edge and 80 px from the bottom, and in a layer narrower than 700 px,
8 and 70 px. The page provides the icons: `icons` holds classes for an `<i>` per kind (`opening`, `ending`, `skip`,
`next`), for example `{ opening: "fas fa-forward" }`; without them a button has just its label. A segment button has
its icon before the label, the next button after it. Labels come from the `lang` dictionary: "Skip opening", "Skip
ending", "Skip", "Next episode". `destroy()` removes the layer and the subscriptions.

## Page keys

```js
const off = AsoPlayer.keys({ target: () => player, box: document.getElementById("video") });
```

Player keys while the focus is on the page rather than in the player: ← and → by 5 s, Space, F (fullscreen) and M
(sound); F and M go by key position, so they work in other layouts too. ↑ and ↓ change the volume while the video
plays or the player is fullscreen; when paused, only after a press on the `box` block (an element or a selector),
otherwise they scroll the page. `target()` returns a player from `create()` or `connect()`, or an object with
`volumeStep(dir)` (the volume of your own player by one step: `1` up, `-1` down); `null` means there is no player.
Typing and an open dialog (`aria-modal`) keep the keys. You can give your own `playing()` and `fullscreen()`.
`keys()` returns a function that removes the listeners.
