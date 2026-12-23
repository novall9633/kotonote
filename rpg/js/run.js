/* 여정: 열두 고개의 갈림길, 성장, 주막, 저장 */
(function () {
  "use strict";
  var D = window.DATA, LAST = 12;
  function start(cls) {
    var c = D.CLASSES[cls], r = { cls: cls, hp: c.hp, max: c.hp, atk: c.atk, maxEn: c.max, extra: 0, ups: {}, tteok: 3, coin: 20, pass: 1, roads: null, seen: [], wins: 0, given: 0 };
    r.roads = roads(r); return r;
  }
  function zone(pass) { return Math.min(2, Math.floor((pass - 1) / 4)); }
  function pick(list) { return list.splice(Math.floor(Math.random() * list.length), 1)[0]; }
  function roads(r) {
    var z = D.ZONES[zone(r.pass)], foes = z.foes.slice(), out;
    if (r.pass % 4 === 0) return [{ type: "boss", foe: z.boss }];
    if (r.pass === 1) return [{ type: "fight", foe: pick(foes) }, { type: "fight", foe: pick(foes) }];
    out = [{ type: "fight", foe: pick(foes) }];
    var event = { type: "event", id: nextEvent(r) };
    if (r.pass % 4 === 3) out.push({ type: "strong", foe: pick(foes) }, { type: "inn" }); // 우두머리 앞에는 늘 주막이 있다
    else out.push(event, Math.random() < .5 ? { type: "strong", foe: pick(foes) } : { type: "inn" });
    return out;
  }
  function nextEvent(r) { var left = D.EVENTS.map(function (e) { return e.id; }).filter(function (id) { return r.seen.indexOf(id) < 0; }); if (!left.length) { r.seen = []; return nextEvent(r); } return left[Math.floor(Math.random() * left.length)]; }
  function next(r) { r.pass++; r.roads = r.pass > LAST ? [] : roads(r); }

  /* 싸움이 끝나면 고르는 성장. 기술 강화는 한 번씩, 나머지는 여러 번 */
  var GROW = {
    atk: { name: "힘 +2", text: "모든 기술이 세져요", run: function (r) { r.atk += 2; } },
    hp: { name: "최대 체력 +12", text: "체력도 12 돌아와요", run: function (r) { r.max += 12; r.hp += 12; } },
    en: { name: "기력 +1", text: "싸움을 기력 1 더 가지고 시작하고, 최대치도 1 늘어요", run: function (r) { r.maxEn++; r.extra++; } },
    tteok: { name: "떡 2개", text: "먹어도 되고, 주어도 돼요", run: function (r) { r.tteok += 2; } }
  };
  function growth(r) {
    var ups = D.CLASSES[r.cls].skills.filter(function (s) { return !r.ups[s.id]; }).map(function (s) { return { key: "up:" + s.id, name: s.name + " 강화", text: s.up }; });
    var base = Object.keys(GROW).filter(function (k) { return k !== "en" || r.extra < 3; }).map(function (k) { return { key: k, name: GROW[k].name, text: GROW[k].text }; });
    var out = []; if (ups.length) out.push(pick(ups)); if (ups.length && Math.random() < .5) out.push(pick(ups));
    while (out.length < 3) out.push(pick(base));
    return out;
  }
  function grow(r, key) { if (key.slice(0, 3) === "up:") r.ups[key.slice(3)] = true; else GROW[key].run(r); }
  // 싸움 결과를 여정에 옮긴다
  function settle(r, b) {
    r.hp = b.hero.hp; r.tteok = b.hero.tteok; r.coin += b.hero.coin;
    if (b.over === "peace") { r.given++; return { coin: 0, picks: 0 }; }
    var coin = 10 + r.pass * 2 + (b.foe.strong ? 14 : 0) + (b.foe.boss ? 25 : 0), tteok = b.foe.boss ? 2 : b.foe.strong ? 1 : 0;
    r.coin += coin; r.tteok += tteok; r.wins++;
    if (b.foe.boss) r.hp = Math.min(r.max, r.hp + Math.round(r.max * .4));
    return { coin: coin, tteok: tteok, picks: b.foe.strong || b.foe.boss ? 2 : 1 };
  }
  var INN = [
    { key: "sleep", name: "하룻밤 묵기", price: 0, once: true, text: function (r) { return "체력 +" + Math.round(r.max * .4); }, run: function (r) { r.hp = Math.min(r.max, r.hp + Math.round(r.max * .4)); } },
    { key: "soup", name: "국밥", price: 18, text: function (r) { return "체력 +" + Math.round(r.max * .4); }, run: function (r) { r.hp = Math.min(r.max, r.hp + Math.round(r.max * .4)); } },
    { key: "tteok", name: "떡", price: 14, text: function () { return "하나"; }, run: function (r) { r.tteok++; } },
    { key: "smith", name: "대장간", price: 32, text: function () { return "힘 +2"; }, run: function (r) { r.atk += 2; } }
  ];
  window.RUN = { LAST: LAST, start: start, zone: zone, next: next, growth: growth, grow: grow, settle: settle, INN: INN };
})();
