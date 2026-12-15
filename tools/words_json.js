// js/words.js 를 읽어 음성 만들기에 쓸 words.json 을 만든다 (node tools/words_json.js)
global.window = {};
require("../js/words.js");
const out = [];
for (const set of window.KN_SETS) for (const w of set.words) {
  out.push({ n: String(out.length + 1).padStart(2, "0"), id: w.id, kana: w.parts.map(p => p[1]).join(""),
    ex: w.ex.replace(/\[[ぁ-ん]+\]/g, ""), exk: w.ex.replace(/[一-龯々]+\[([ぁ-ん]+)\]/g, "$1") });
}
require("fs").writeFileSync("words.json", JSON.stringify(out));
