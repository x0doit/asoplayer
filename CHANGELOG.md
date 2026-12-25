# Изменения · Changelog

Версии — по semver, новое сверху. · Versions follow semver, newest first.

## Не выпущено · Unreleased

- Каркас: сборка `tools/build.mjs` без зависимостей — части `src/` по `src/manifest.json` в одну обёртку, ES-модуль и
  обычный скрипт; проверки `node --test` по исходникам той же склейкой.
- Skeleton: dependency-free build `tools/build.mjs` — the parts of `src/` in the order of `src/manifest.json` in one
  wrapper, an ES module and a classic script; `node --test` checks against the sources through the same bundler.
