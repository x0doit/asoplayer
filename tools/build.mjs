/*
 * Сборка AsoPlayer в dist/: node tools/build.mjs (npm run build). Склейка — tools/bundle.cjs; файл, которого сборка
 * больше не даёт, из dist/ уходит — там только то, что собрано сейчас.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import bundler from "./bundle.cjs";

const DIST = join(import.meta.dirname, "..", "dist");
const files = bundler.bundle();

mkdirSync(DIST, { recursive: true });
for (const name of readdirSync(DIST)) if (!(name in files)) rmSync(join(DIST, name));
for (const [name, text] of Object.entries(files)) writeFileSync(join(DIST, name), text);
console.log(Object.keys(files).map((name) => `dist/${name}`).join("\n"));
