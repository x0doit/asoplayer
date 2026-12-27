# Изменения · Changelog

Версии по semver, новое сверху. · Versions follow semver, newest first.

## Не выпущено · Unreleased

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
