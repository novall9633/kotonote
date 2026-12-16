// js/words.js 와 js/kana.js 를 읽어 음성 만들기에 쓸 words.json 을 만든다 (node tools/words_json.js)
global.window = {};
require("../js/words.js");
require("../js/kana.js");
const out = [];
let n = 0;
for (const set of window.KN_SETS) for (const w of set.words) {
  const num = String(++n).padStart(2, "0");
  out.push({ file: "w" + num, text: w.parts.map(p => p[0]).join(""), want: w.parts.map(p => p[1]).join("") });
  out.push({ file: "e" + num, text: w.ex.replace(/\[[ぁ-ん]+\]/g, ""), want: w.ex.replace(/[一-龯々]+\[([ぁ-ん]+)\]/g, "$1") });
}
// 한 글자 소리. は를 ‘와’로 읽는 일이 없게 가타카나로 읽히고, 글자까지 똑같은지 본다
const seen = {};
for (const k of window.KN_KANA.list) if (k.kata && !seen[k.file]) { seen[k.file] = 1; out.push({ file: k.file, text: k.id, want: k.id, exact: true }); }
require("fs").writeFileSync("words.json", JSON.stringify(out));
