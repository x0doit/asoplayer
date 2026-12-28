/*
 * dist/frame.html — документ кадра для режима кадра (AsoPlayer.frame): стили и разметка плеера до скрипта (▶ и панель
 * видны сразу), настройки — <script type="application/json" id="asoplayer-config">{}</script> (вместо {} сервер хозяина
 * пишет свои), сборка — inline в конце. Разметка — из той же skin(), что строит плеер (src/skin/markup.js), на
 * русском: плеер её подхватывает, а с другим языком строит заново. Ранний скрипт сразу за видео (ES5, он идёт до
 * сборки): нажатие на ▶ или видео, пока сборка идёт по сети, — отметка для frame(); обложка из настроек и узкая панель
 * в кадре до 700 px — сразу, до первой отрисовки.
 *
 * Автор: Чепела Даниэль Максимович.
 * AsoPlayer: пользоваться можно, менять и выдавать за своё нельзя (см. /LICENSE).
 */
"use strict";
const vm = require("node:vm");

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

/** Узел дерева skin() строкой HTML — как его строит build(): класс ap-<ref>, остальные свойства — атрибутами. */
function html(spec, refClass) {
  if (typeof spec === "string") return esc(spec);
  const props = spec[1];
  const classes = [props.ref && refClass(props.ref), props.class].filter(Boolean);
  let attrs = classes.length ? ` class="${esc(classes.join(" "))}"` : "";
  for (const name of Object.keys(props)) {
    if (name !== "ref" && name !== "class") attrs += props[name] === "" ? ` ${name}` : ` ${name}="${esc(props[name])}"`;
  }
  if (spec[0] === "input") return `<input${attrs}>`;
  return `<${spec[0]}${attrs}>${spec.slice(2).map((child) => html(child, refClass)).join("")}</${spec[0]}>`;
}

const EARLY = "(function(d){var f=function(e){var t=e.target;if(t&&t.closest&&t.closest('.ap-start,.ap-video'))"
  + "d.documentElement.setAttribute('data-asoplayer-early','1')};d.addEventListener('click',f,true);"
  + "d.asoplayerEarly=f;if(d.documentElement.clientWidth<=700)d.body.classList.add('is-narrow');"
  + "try{var c=JSON.parse(d.getElementById('asoplayer-config').textContent),v=d.querySelector('.ap-video');"
  + "if(c&&typeof c.poster==='string'&&c.poster&&v)v.poster=c.poster}catch(_){}})(document);";

/** Документ кадра. parts — тексты частей разметки по порядку (manifest.frame.markup), css и js — готовая сборка. */
function framePage({ parts, css, js }) {
  const markup = vm.runInNewContext(`${parts.join("\n")}\n;({ tree: skin(RU), refClass })`, {});
  if (markup.tree[0][1].ref !== "video") throw new Error("frame.html: skin() must start with the video");
  for (const text of [css, js]) {
    if (/<\/(script|style)/i.test(text) || text.includes("<!--")) {
      throw new Error("frame.html: </script>, </style> or <!-- inside the inline bundle");
    }
  }
  const nodes = markup.tree.map((spec) => html(spec, markup.refClass));
  return "<!DOCTYPE html>\n<html lang=\"ru\"><head><meta charset=\"utf-8\">\n"
    + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>AsoPlayer</title>\n"
    + `<style>html,body{width:100%;height:100%;margin:0}\n${css}</style>\n`
    + "<script type=\"application/json\" id=\"asoplayer-config\">{}</script>\n"
    + "</head><body class=\"asoplayer\" data-asoplayer-markup>\n"
    + `${nodes[0]}\n<script>${EARLY}</script>\n${nodes.slice(1).join("\n")}\n`
    + `<script>\n${js}AsoPlayer.frame();\n</script>\n</body></html>\n`;
}

module.exports = { framePage };
