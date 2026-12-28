/*
 * Склейка AsoPlayer из частей src/ по src/manifest.json, без зависимостей. Её берут и сборка (tools/build.mjs), и
 * проверки (tests/harness.cjs): проверяется ровно то, что уходит в dist/.
 *
 * Манифест: {"js": [...], "css": [...], "frame": {"markup": [...]}}. Элемент js — имя части от src/ или группа
 * {"function": "имя(параметры)", "parts": [...], "return": "выражение"}: её части становятся телом функции — так у
 * каждого экземпляра плеера своя область. Все части js живут в одной общей области внутри обёртки, наружу выходит
 * одно имя AsoPlayer — его объявляет последняя часть. Шапка части (комментарий в начале файла) в сборку не идёт,
 * вместо неё — строка с именем части. Переводы строк — LF, версия — из package.json, времени сборки нет: сборка одна
 * байт в байт на любой машине.
 * frame.markup — части, из которых tools/frame.cjs собирает разметку документа кадра dist/frame.html.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { framePage } = require("./frame.cjs");

const ROOT = join(__dirname, "..");
const json = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const readPart = (name) => readFileSync(join(ROOT, "src", name), "utf8");
const banner = (version) => `/*! AsoPlayer ${version} | Copyright © 2026 Чепела Даниэль Максимович (x0doit)`
  + " | https://github.com/x0doit/asoplayer | LICENSE */\n";

/** Часть без шапки, с LF и строкой-именем (mark) в начале; отступ первой строки остаётся. */
function part(name, read, mark) {
  let text = read(name).replace(/\r\n?/g, "\n");
  if (text.startsWith("/*")) text = text.slice(text.indexOf("*/") + 2);
  return `${mark(name)}\n${text.replace(/^(?:[ \t]*\n)+/, "").trimEnd()}\n`;
}

/** Тело обёртки: версия, части и группы по манифесту, в конце — ответ AsoPlayer. */
function jsBody(manifest, version, read) {
  const mark = (name) => `// ${name}`;
  const item = (entry) => (typeof entry === "string" ? part(entry, read, mark)
    : `function ${entry.function} {\n${entry.parts.map((name) => part(name, read, mark)).join("\n")}\n`
      + `return ${entry.return};\n}\n`);
  return `"use strict";\nconst VERSION = ${JSON.stringify(version)};\n\n${manifest.js.map(item).join("\n")}\n`
    + "return AsoPlayer;\n";
}

/** Файлы dist/ по имени. manifest, version, read — для проверок самой склейки; по умолчанию — src/ и package.json. */
function bundle({ manifest = json("src/manifest.json"), version = json("package.json").version,
  read = readPart } = {}) {
  const body = jsBody(manifest, version, read);
  const files = {
    "asoplayer.js": `${banner(version)}const AsoPlayer = (function () {\n${body}})();\n\nexport { AsoPlayer };\n`,
    "asoplayer.global.js": `${banner(version)}var AsoPlayer = (function () {\n${body}})();\n`,
  };
  if (manifest.css.length) {
    const css = manifest.css.map((name) => part(name, read, (n) => `/* ${n} */`));
    files["asoplayer.css"] = banner(version) + css.join("\n");
  }
  if (manifest.frame) {
    files["frame.html"] = framePage({ parts: manifest.frame.markup.map((name) => read(name)),
      css: files["asoplayer.css"] || "", js: files["asoplayer.global.js"] });
  }
  return files;
}

module.exports = { bundle };
