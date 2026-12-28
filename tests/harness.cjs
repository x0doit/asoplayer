/*
 * Обвязка проверок: сборка из src/ той же склейкой, что и dist/ (tools/bundle.cjs), в песочнице vm.
 * load(globals, options) — обычный скрипт сборки в новом контексте с globals (окно, документ, таймеры проверки):
 * ответ — AsoPlayer, контекст и имена, которые сборка добавила в глобальную область (должно быть одно — AsoPlayer).
 * esm(options) — ES-модуль сборки, импортом из data: — его экспорт. options — для проверок самой склейки (bundle).
 * Подделки документа, видео и часов придут сюда вместе с перенесёнными проверками кадра.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const vm = require("node:vm");
const { bundle } = require("../tools/bundle.cjs");

function load(globals = {}, options) {
  const ctx = vm.createContext({ ...globals });
  const before = new Set(Object.getOwnPropertyNames(ctx));
  vm.runInContext(bundle(options)["asoplayer.global.js"], ctx, { filename: "asoplayer.global.js" });
  return { AsoPlayer: ctx.AsoPlayer, ctx, added: Object.getOwnPropertyNames(ctx).filter((name) => !before.has(name)) };
}

const esm = (options) => import(`data:text/javascript,${encodeURIComponent(bundle(options)["asoplayer.js"])}`);

module.exports = { load, esm };
