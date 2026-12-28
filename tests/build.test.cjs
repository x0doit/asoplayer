/*
 * Сборка: обычный скрипт и ES-модуль отдают одно имя AsoPlayer с версией из package.json; группа манифеста — функция
 * со своей областью на каждый вызов; шапки частей и CR в сборку не идут.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { version } = require("../package.json");
const { bundle } = require("../tools/bundle.cjs");
const { load, esm } = require("./harness.cjs");

test("наружу одно имя AsoPlayer с версией из package.json — и скриптом, и модулем", async () => {
  const { AsoPlayer, added } = load();
  assert.deepEqual(added, ["AsoPlayer"]);
  assert.equal(AsoPlayer.version, version);
  assert.ok(Object.isFrozen(AsoPlayer));
  const mod = await esm();
  assert.deepEqual(Object.keys(mod), ["AsoPlayer"]);
  assert.equal(mod.AsoPlayer.version, version);
});

test("группа манифеста — функция со своей областью; шапки частей и CR в сборку не идут", () => {
  const parts = {
    "a.js": "/*\n * Шапка a.\n */\nconst shared = 1;\n",
    "b.js": "/* Шапка b. */\r\nconst own = shared + x;\r\n",
    "c.js": "const AsoPlayer = { make: make };\n",
  };
  const options = { version: "9.9.9", read: (name) => parts[name],
    manifest: { js: ["a.js", { function: "make(x)", parts: ["b.js"], return: "own" }, "c.js"], css: [] } };
  const { AsoPlayer } = load({}, options);
  assert.equal(AsoPlayer.make(2), 3);
  assert.equal(AsoPlayer.make(5), 6);
  const text = bundle(options)["asoplayer.global.js"];
  assert.ok(!text.includes("Шапка") && !text.includes("\r"));
});
