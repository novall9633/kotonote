/* 규칙. 화면을 모른다. S = 저장되는 것(레벨 · 장비 · 할 일), B = 지금 싸움. 일어난 일은 B.log에 쌓인다 */
(function () {
  "use strict";
  var D = window.DATA, rnd = Math.random;
  var TUNE = { hp: 26, hpG: 1.28, atk: 2.6, atkG: 1.23, gold: 2, goldG: 1.058, sackG: 1.8, item: 5.5, itemG: 1.135, boss: 10, bossAtk: 2.3, drop: .3, piece: .007, bossPiece: .15, bend: 50, soft: .74 };

  var BORN = Date.UTC(2026, 11, 1);                    // 게임이 생기기 전 시각이 저장돼 있으면 잘못된 값이다
  function fresh(cls) { return { v: 3, lead: cls, party: (function () { var p = {}; p[cls] = 1; return p; })(), gold: 0, rice: 0, sacks: 5, sackLv: 1, stage: 1, best: 1, push: true, fail: 0, train: { atk: 0, hp: 0, crit: 0, critd: 0, gold: 0 }, gear: {}, count: { open: 0, tap: 0, train: 0, skill: 0, ally: 0, spirit: 0, kill: 0, piece: 0, guard: 0, gob: 0, lap: 0, wr: 0, forge: 0, meal: 0, cave: 0, pair: 0, crop: 0 }, pairs: {}, masks: {}, mask: "", plots: [null, null, null, null], seed: "bean", shop: null, day: { d: "", ids: [], base: {}, got: [], stamp: 0 }, hush: false, iron: 0, forge: {}, talent: {}, food: {}, tix: { cave: { n: 1, t: 0 }, wr: { n: 3, t: 0 } }, deep: 0, kills: {}, pets: {}, pet: "", luck: 0, born: 0, top: 1, prizes: {}, yut: { n: 3, t: 0, pos: 0 }, study: false, folds: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], coats: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ink: 0, screen: false, visit: -1, quest: 0, told: {}, auto: false, self: false, pend: null, done: false, time: 0, seen: Date.now() }; }
  function num(v, d, lo, hi) { return typeof v === "number" && isFinite(v) ? Math.max(lo === undefined ? -1e300 : lo, Math.min(hi === undefined ? 1e300 : hi, v)) : d; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function safe(k, i) { if (!i || !own(D.SLOTS, k) || !D.GRADES[i.g] || !(i.lv >= 1) || !isFinite(i.lv)) return null; var it = { slot: k, g: i.g | 0, lv: Math.min(9999, Math.floor(i.lv)), q: num(i.q, 1, .8, 1.2) }; if (i.sub && own(D.SUBS, i.sub)) { it.sub = i.sub; it.sv = num(i.sv, 1, 0, 60); } return it; }
  // v1은 엽전이 판마다 15%씩 불어나 "해"까지 갔다. 그때 모은 엽전은 살 수 있던 수련 수가 같도록 새 값으로 바꾼다
  function mint(s) { var T = D.TRAIN.atk, lv = s.train.atk, n = Math.log(1 + s.gold / (T.cost * Math.pow(1.092, lv)) * .092) / Math.log(1.092); return num(T.cost * Math.pow(T.grow, lv) * (Math.pow(T.grow, n) - 1) / (T.grow - 1), 0, 0); }
  // v3에서 낚시가 빠졌다. 상장 · 심부름 · 장터는 목록의 번호로 저장되므로 번호를 당기고, 낚시 자리에는 다른 것을 넣는다. 모은 물고기는 한 가지에 떡 10개
  function dry(r) {
    var o = {}, k; for (k in r) o[k] = r[k]; o.prizes = {}; for (k in r.prizes || {}) if (k < 33) o.prizes[k] = r.prizes[k]; else if (k > 34) o.prizes[k - 2] = r.prizes[k];
    function pull(l) { if (!Array.isArray(l)) return l; l = l.map(function (x) { return x > 10 ? x - 1 : x === 10 ? -1 : x; }); return l.map(function (x) { if (x !== -1) return x; for (var i = 0; l.indexOf(i) >= 0;) i++; return i; }); }
    ["day", "shop"].forEach(function (n) { if (r[n] && typeof r[n] === "object") { var c = {}, i; for (i in r[n]) c[i] = r[n][i]; if (n === "day") c.ids = pull(c.ids); else c.l = pull(c.l); o[n] = c; } });
    if (r.fish && typeof r.fish === "object") o.rice = num(r.rice, 0, 0) + 10 * Math.min(12, Object.keys(r.fish).length); return o;
  }
  // 저장된 것을 믿지 않고 하나씩 확인해서 옮긴다
  function load(r) {
    if (!r || typeof r !== "object" || D.ORDER.indexOf(r.lead) < 0 || !r.party || typeof r.party !== "object") return null; if (r.v !== 3) r = dry(r); var s = fresh(r.lead), k;
    D.ORDER.forEach(function (c) { if (r.party[c]) s.party[c] = Math.floor(num(r.party[c], 1, 1, 9999)); });
    ["gold", "rice", "sacks", "fail", "time"].forEach(function (n) { s[n] = num(r[n], s[n], 0); }); s.sacks = Math.floor(s.sacks); s.rice = Math.floor(s.rice); s.sackLv = Math.floor(num(r.sackLv, 1, 1, 15)); s.best = Math.floor(num(r.best, 1, 1, 9999)); s.stage = Math.floor(num(r.stage, 1, 1, s.best)); s.quest = Math.floor(num(r.quest, 0, 0, 1e6));
    s.push = r.push !== false; s.screen = r.screen === true; s.ink = Math.floor(num(r.ink, 0, 0));
    // 병풍이 생기기 전 기록이면, 이미 이긴 우두머리마다 한 조각씩 준다
    if (Array.isArray(r.folds)) s.folds = s.folds.map(function (z, i) { return num(r.folds[i], 0, 0, 63) & 63; }); else for (k = 0; k < Math.min(12, passOf(s.best)); k++) { s.folds[k] = 1 << k % 6; }
    s.coats = s.coats.map(function (z, i) { return s.folds[i] === 63 && Array.isArray(r.coats) ? Math.floor(num(r.coats[i], 0, 0, D.COAT_MAX)) : 0; });
    s.top = Math.max(s.best, Math.floor(num(r.top, 1, 1, 9999))); s.visit = Math.floor(num(r.visit, -1, -1, 11)); if (!canVisit(s, s.visit)) s.visit = -1; if (s.visit >= 0 && passOf(s.stage) !== s.visit) s.stage = s.visit * D.STEPS + 1; s.auto = r.auto === true; s.self = r.self === true; s.done = r.done === true; s.seen = r.seen > BORN ? num(r.seen, Date.now()) : Date.now();
    for (k in s.train) s.train[k] = Math.floor(num(r.train && r.train[k], 0, 0, D.TRAIN[k].max || 1e5)); for (k in s.count) s.count[k] = Math.floor(num(r.count && r.count[k], 0, 0)); if (!(r.v >= 2)) s.gold = mint(s);
    for (k in D.SLOTS) { var i = safe(k, r.gear && r.gear[k]); if (i) s.gear[k] = i; } if (r.pend) s.pend = safe(r.pend.slot, r.pend);
    s.top = Math.max(s.best, Math.floor(num(r.top, 1, 1, 9999))); s.luck = Math.floor(num(r.luck, 0, 0, 1e6)); s.born = Math.floor(num(r.born, 0, 0, 1e5)); s.study = r.study === true; for (k in D.FOES) { var kk = Math.floor(num(r.kills && r.kills[k], 0, 0)); if (kk) s.kills[k] = kk; } for (k in D.PETS) { var pl = Math.floor(num(r.pets && r.pets[k], 0, 0, D.PET_MAX)); if (pl) s.pets[k] = pl; } s.pet = typeof r.pet === "string" && own(s.pets, r.pet) ? r.pet : Object.keys(s.pets)[0] || "";
    D.PRIZES.forEach(function (p, i) { if (r.prizes && r.prizes[i] === true) s.prizes[i] = true; }); if (r.yut) s.yut = { n: Math.floor(num(r.yut.n, 3, 0, D.YUT_MAX)), t: num(r.yut.t, 0, 0, D.YUT_SEC), pos: Math.floor(num(r.yut.pos, 0, 0, 19)) };
    s.iron = Math.floor(num(r.iron, 0, 0)); s.deep = Math.floor(num(r.deep, 0, 0, 9999)); for (k in D.SLOTS) { var fl = Math.floor(num(r.forge && r.forge[k], 0, 0, D.FORGE_MAX)); if (fl) s.forge[k] = fl; } for (k in D.FOODS) { var fd = num(r.food && r.food[k], 0, 0, D.FOOD_MAX); if (fd) s.food[k] = fd; } for (k in D.TIX) { var tx = r.tix && r.tix[k]; if (tx) s.tix[k] = { n: Math.floor(num(tx.n, 1, 0, D.TIX[k].max)), t: num(tx.t, 0, 0, D.TIX[k].sec) }; }
    D.ORDER.forEach(function (c) { var t = r.talent && r.talent[c]; if (Array.isArray(t)) s.talent[c] = D.TALENT_AT.map(function (z, i) { return t[i] === 0 || t[i] === 1 ? t[i] : -1; }); });
    s.hush = r.hush === true; for (k in D.PAIRS) { var pn = Math.floor(num(r.pairs && r.pairs[k], 0, 0)); if (pn) s.pairs[k] = pn; } for (k in D.MASKS) { var mn = Math.floor(num(r.masks && r.masks[k], 0, 0, D.MASK_MAX)); if (mn) s.masks[k] = mn; } if (typeof r.mask === "string" && own(s.masks, r.mask)) s.mask = r.mask;
    if (typeof r.seed === "string" && own(D.CROPS, r.seed)) s.seed = r.seed;
    if (Array.isArray(r.plots)) s.plots = s.plots.map(function (z, i) { var p = r.plots[i]; return p && own(D.CROPS, p.k) ? { k: p.k, at: num(p.at, s.time, 0, s.time) } : null; });
    if (r.shop && Array.isArray(r.shop.l) && r.shop.l.length === 3 && r.shop.l.every(function (x) { return own(D.SHOP, x) && x === Math.floor(x); })) s.shop = { at: num(r.shop.at, s.time, 0, s.time), l: r.shop.l.slice(), got: [0, 1, 2].map(function (i) { return !!(r.shop.got && r.shop.got[i]); }), seen: r.shop.seen === true };
    if (r.day && typeof r.day === "object") { var dy = r.day; s.day.stamp = Math.floor(num(dy.stamp, 0, 0, 1e5)); if (/^\d{4}-\d\d-\d\d$/.test(dy.d) && Array.isArray(dy.ids) && dy.ids.length === 3 && dy.ids.every(function (x) { return typeof x === "number" && own(D.ERRANDS, x); })) { s.day.d = dy.d; s.day.ids = dy.ids.slice(); s.day.got = [0, 1, 2].map(function (i) { return !!(dy.got && dy.got[i]); }); dy.ids.forEach(function (x) { var c = D.ERRANDS[x][0]; s.day.base[c] = Math.floor(num(dy.base && dy.base[c], s.count[c], 0, s.count[c])); }); } }
    if (r.told && typeof r.told === "object") for (k in r.told) if (r.told[k] === true) s.told[k] = true; return s;
  }

  /* ---------- 힘 계산 ---------- */
  function base(it) { return TUNE.item * Math.pow(TUNE.itemG, it.lv - 1) * D.GRADES[it.g].mul * it.q; }
  // 비법: 동료 c가 고른 것 가운데 k 열쇠의 값을 더한다. 단계가 모자라면 없는 셈
  // 한 번 더해 둔 값을 쓰고, 비법을 고르거나 동료가 자라면 다시 더한다. 자리 비운 며칠 치를 돌릴 때 이 셈이 가장 잦다
  var memo = null;
  function sums(S) { if (memo && memo.S === S && memo.t === S.talent) return memo; memo = { S: S, t: S.talent, by: {}, all: {} }; D.ORDER.forEach(function (c) { var t = S.talent[c], o = memo.by[c] = {}; if (t && S.party[c]) D.TALENT_AT.forEach(function (at, i) { if (!(t[i] >= 0) || S.party[c] < at) return; var g = D.TALENTS[c][i][t[i]][2]; for (var k in g) { o[k] = (o[k] || 0) + g[k]; memo.all[k] = (memo.all[k] || 0) + g[k]; } }); }); return memo; }
  function tal(S, c, k) { var o = sums(S).by[c]; return o && o[k] || 0; }
  function tals(S, k) { return sums(S).all[k] || 0; }
  function wears(S, id) { return S.mask === id && S.masks[id] ? D.MASKS[id].v * (1 + .2 * (S.masks[id] - 1)) / 100 : 0; }
  // 날씨는 게임 시간으로 정해진다. 같은 때에는 늘 같은 날씨
  function sky(S) { if (S.top < 11) return ""; var n = Math.sin(Math.floor(S.time / D.SKY_SEC) * 127.1 + 3.3) * 43758.5453; n -= Math.floor(n); return n < .45 ? "sun" : n < .64 ? "rain" : n < .83 ? "wind" : "fog"; }
  function fed(S, k) { return S.food[k] > 0; }
  // 대장간은 물건이 아니라 자리를 벼린다. 그래서 갈아입어도 남는다
  function worth(it, S) { var T = D.SLOTS[it.slot], b = base(it) * (1 + D.FORGE / 100 * (S && S.forge[it.slot] || 0)); return { atk: b * T.atk, hp: b * T.hp * 9 }; }
  function sub(S, k) { var n = 0; for (var s in S.gear) if (S.gear[s].sub === k) n += S.gear[s].sv; return n; }
  function stats(S, swap) {
    var a = 9, h = 110, k, g = S.gear; if (swap) { g = {}; for (k in S.gear) g[k] = S.gear[k]; g[swap.slot] = swap; } var T = S.train, x = { crit: 0, critd: 0, gold: 0, skill: 0, boss: 0 };
    for (k in g) { var w = worth(g[k], S); a += w.atk; h += w.hp; if (g[k].sub) x[g[k].sub] += g[k].sv; }
    a *= 1 + T.atk * D.TRAIN.atk.unit / 100; h *= 1 + T.hp * D.TRAIN.hp.unit / 100; var F = { atk: 0, hp: 0 }; D.FOLDS.forEach(function (f, i) { if (S.folds[i] === 63) { var v = foldV(S, i); if (f.k in F) F[f.k] += v; else x[f.k] += v; } }); for (k in S.pets) { var q = D.PETS[k]; if (q.k in F) F[q.k] += q.v * S.pets[k]; else if (q.k !== "sack") x[q.k] += q.v * S.pets[k]; } F.atk += 2 * bookAll(S); a *= 1 + .2 * S.luck; h *= 1 + .2 * S.luck; a *= (1 + F.atk / 100) * (1 + tals(S, "team") / 100) * (fed(S, "gukbap") ? 1.5 : 1) * (S.mask === "yangban" ? .85 : 1); h *= (1 + F.hp / 100) * (1 + tals(S, "hp") / 100); var crit = Math.min(.8, Math.min(.75, .05 + T.crit * .005 + x.crit / 100) + wears(S, "bune")), critd = 1.8 + T.critd * .04 + x.critd / 100, team = 0, dps = 0;
    for (k in S.party) { var C = D.CLASSES[k], m = 1 + .15 * (S.party[k] - 1); team += .2 * m; dps += C.mul / C.every * m * (C.all ? 1.8 : 1) * (1 + (tal(S, k, "atk") + tal(S, k, "spd") + tal(S, k, "dbl") + tal(S, k, "splash") * .5 + tal(S, k, "crit") + tal(S, k, "boss") * .4 + tal(S, k, "sk") * .3 + tal(S, k, "cd") * 4) / 100); }
    h *= .8 + team; return { atk: a, hp: h, crit: crit, critd: critd, gold: (fed(S, "pajeon") ? 2 : 1) * (1 + wears(S, "yangban")) * ((1 + .01 * S.luck) * (1 + T.gold * D.TRAIN.gold.unit / 100 + x.gold / 100) + (S.party.gwangdae ? D.CLASSES.gwangdae.gold * (1 + .1 * (S.party.gwangdae - 1)) : 0)), skill: 1 + x.skill / 100, boss: (1 + x.boss / 100) * (1 + wears(S, "baekjeong")), power: Math.round(a * dps * (1 + crit * (critd - 1)) * (1 + x.boss / 500 + x.skill / 500 + x.gold / 900) * 3 + h * .5) };
  }
  function bookTier(S, id) { var n = S.kills[id] || 0, l = id === "imugi" || id === "chief" || id === "gumiho" || id === "tiger" ? D.BOOK_BOSS : D.BOOK_AT, i = 0; while (i < 4 && n >= l[i]) i++; return i; }
  function bookAll(S) { var n = 0; for (var id in S.kills) n += bookTier(S, id); return n; }
  function passOf(s) { return Math.floor((s - 1) / D.STEPS); }                 // 0부터
  function stepOf(s) { return (s - 1) % D.STEPS + 1; }
  function info(s) { var p = passOf(s); return { pass: p % 12, lap: Math.floor(p / 12), step: stepOf(s), boss: stepOf(s) === D.STEPS, P: D.PASSES[p % 12] }; }
  // 지금 싸우는 곳. 도깨비 굴에서는 층이 곧 판이고, 다섯 층마다 우두머리가 지킨다
  function here(S, B) { if (!B.cave) return info(S.stage); var f = B.cave.floor, I = info(B.cave.lv), b = f % 5 === 0; return { pass: I.pass, lap: I.lap, step: f, boss: b, cave: true, P: D.PASSES[b ? (f / 5 - 1) % 12 : I.pass] }; }
  function lvOf(S, B) { return B.cave ? B.cave.lv : S.stage; }
  function goldAt(s) { return TUNE.gold * Math.pow(TUNE.goldG, s - 1); }

  /* ---------- 싸움 ---------- */
  function battle(S) { var B = { log: [], foes: [], wave: 0, phase: "walk", t: 0, cds: {}, sk: {}, skT: {}, dance: 0, spirit: 0, spirited: 0, limit: 0, combo: 0, comboT: 0, uid: 1, tapT: 0, autoT: 0, held: 0, slow: 0, charm: "", charmT: 0, studyT: 0, petT: 1, gob: null, gobT: 40, live: false, cave: null, who: "", last: null, saved: false, sky: "" }; D.ORDER.forEach(function (c) { B.cds[c] = .3 + D.ORDER.indexOf(c) * .13; B.sk[c] = 2; }); begin(S, B); return B; }
  function begin(S, B) { B.cave = null; B.saved = false; var st = stats(S); B.max = st.hp; B.hp = st.hp; B.wave = 0; B.foes = []; B.phase = "walk"; B.t = 1.1; B.limit = 0; B.stage = S.stage; B.log.push({ t: "stage", s: S.stage }); }
  // 적은 고개마다 곱으로 세진다. 뒤로 갈수록 벽이 너무 높지 않게 살짝 눕힌다
  function rise(g, s) { var k = TUNE.bend; return s <= k ? Math.pow(g, s - 1) : Math.pow(g, k - 1) * Math.pow(1 + (g - 1) * TUNE.soft, s - k); }
  function spawn(S, B) {
    var I = here(S, B), L = lvOf(S, B), n = I.boss ? 1 : Math.min(4, 2 + Math.floor(rnd() * 2) + (L > 3 ? 1 : 0)), h = TUNE.hp * rise(TUNE.hpG, L), a = TUNE.atk * rise(TUNE.atkG, L); B.foes = [];
    for (var i = 0; i < n; i++) { var id = I.boss ? I.P.boss : I.P.foes[Math.floor(rnd() * I.P.foes.length)], F = D.FOES[id], hp = h * (I.boss ? (I.cave ? 4.5 : TUNE.boss) : F.hp); B.foes.push({ id: id, n: B.uid++, slot: i, hp: hp, max: hp, atk: a * (I.boss ? TUNE.bossAtk : F.atk), cd: 1 + i * .35 + rnd() * .5, every: I.boss ? 1.5 : 1.9, boss: I.boss, next: 4, cast: null, weak: 0, guard: 0, stun: 0, poison: 0, pd: 0, pt: 0 }); }
    if (I.boss) { B.limit = I.cave ? 0 : D.BOSS_TIME; B.log.push({ t: "boss", id: I.P.boss, name: I.P.title, cave: I.cave }); } B.log.push({ t: "wave" });
  }
  function alive(B) { return B.foes.filter(function (f) { return f.hp > 0; }); }
  function hit(S, B, f, mul, by, st, sure) {
    if (!f || f.hp <= 0) return; var who = by === "skill" ? B.who : by, c = sure || rnd() < st.crit + tal(S, who, "crit") / 100, n = st.atk * mul * (f.weak > 0 ? 1.3 : 1) * (f.guard > 0 ? .4 : 1) * (c ? st.critd : 1) * (f.boss ? st.boss * (1 + tal(S, who, "boss") / 100) : 1) * (B.sky === "rain" && who === "dosa" ? 1.3 : 1) * (.92 + rnd() * .16); f.hp -= n; B.log.push({ t: "hit", f: f.n, n: n, crit: c, by: by });
    if (f.hp <= 0) { var I = here(S, B), two = fed(S, "yakgwa") ? 2 : 1, g = goldAt(lvOf(S, B)) * (f.boss ? 12 : 1) * st.gold * (B.dance > 0 ? 2 : 1) * (B.sky === "sun" ? 1.1 : 1); S.gold += g; S.count.kill++; var tier = bookTier(S, f.id); S.kills[f.id] = (S.kills[f.id] || 0) + 1; if (bookTier(S, f.id) > tier) B.log.push({ t: "book", id: f.id, tier: tier + 1 }); B.log.push({ t: "die", f: f.n, id: f.id, gold: g, boss: f.boss }); if (!f.boss && rnd() < TUNE.drop * (1 + (S.pets.kkachi || 0) * .03)) { S.sacks += two; B.log.push({ t: "sack", f: f.n }); } if (I.cave) { if (f.boss) S.sacks += 3 * two; } else if (f.boss) { S.sacks += 5 * two; if (S.stage === S.best || rnd() < TUNE.bossPiece) piece(S, B, I.pass, f.n, S.stage === S.best); } else if (rnd() < TUNE.piece) piece(S, B, I.pass, f.n); }
  }
  /* ---------- 병풍 조각 ---------- */
  function lack(S, p) { var l = [], i; for (i = 0; i < 6; i++) if (!(S.folds[p] >> i & 1)) l.push(i); return l; }
  // 이미 있는 조각이 또 나오면 먹이 된다. 우두머리를 처음 이기면 꼭 없는 조각이 나온다
  function piece(S, B, p, n, sure) { var l = lack(S, p), i = sure && l.length ? l[Math.floor(rnd() * l.length)] : Math.floor(rnd() * 6), fresh = l.indexOf(i) >= 0; S.count.piece++; if (fresh) S.folds[p] |= 1 << i; else S.ink++; B.log.push({ t: "piece", p: p, i: i, dup: !fresh, f: n, full: fresh && S.folds[p] === 63 }); }
  function reached(S, p) { return passOf(S.top) >= p; }
  function brush(S, p) { var l = lack(S, p); if (!l.length || S.ink < D.INK_COST || !reached(S, p)) return false; S.ink -= D.INK_COST; S.folds[p] |= 1 << l[Math.floor(rnd() * l.length)]; return true; }
  // 덧칠: 다 채운 폭에 먹을 더 바른다. 한 겹마다 처음 보너스의 절반씩 커지고, 겹칠수록 먹이 더 든다
  function foldV(S, p, add) { return Math.round(D.FOLDS[p].v * (1 + D.COAT * (S.coats[p] + (add || 0))) * 10) / 10; }
  function coatCost(S, p) { return S.folds[p] === 63 && S.coats[p] < D.COAT_MAX ? D.COAT_COST + 2 * S.coats[p] : Infinity; }
  function coat(S, p) { var c = coatCost(S, p); if (S.ink < c) return false; S.ink -= c; S.coats[p]++; return true; }
  // 가장 싼 폭부터 골고루. 몇 겹 칠했는지 돌려준다
  function coatNext(S) { var b = -1, i; for (i = 0; i < 12; i++) if (coatCost(S, i) < (b < 0 ? Infinity : coatCost(S, b))) b = i; return b; }
  function coatAll(S) { var n = 0, p; while ((p = coatNext(S)) >= 0 && coat(S, p)) n++; return n; }
  function canVisit(S, p) { return p >= 0 && p < 12 && passOf(S.top) > p; }
  // 넘은 고개로 돌아가 1판부터 10판까지 되풀이한다
  function visit(S, B, p) { if (!canVisit(S, p)) return false; S.visit = p; S.stage = p * D.STEPS + 1; begin(S, B); return true; }
  function mulOf(S, c) { return D.CLASSES[c].mul * (1 + .15 * (S.party[c] - 1)) * (1 + tal(S, c, "atk") / 100); }
  function strike(S, B, c, st) {
    var C = D.CLASSES[c], l = alive(B); if (!l.length) return; B.log.push({ t: "act", c: c, f: l[0].n });
    var m = mulOf(S, c), sp = tal(S, c, "splash") / 100, n = rnd() < tal(S, c, "dbl") / 100 ? 2 : 1; while (n--) { if (C.all) l.forEach(function (f) { hit(S, B, f, m, c, st); }); else { var one = c === "gungsu" ? l[Math.floor(rnd() * l.length)] : l[0]; hit(S, B, one, m, c, st); if (sp) l.forEach(function (f) { if (f !== one) hit(S, B, f, m * sp, c, st); }); } l = alive(B); if (!l.length) break; }
    if (C.heal) heal(B, B.max * C.heal * (1 + .06 * (S.party[c] - 1)));
  }
  function heal(B, n) { var b = B.hp; B.hp = Math.min(B.max, B.hp + n); if (B.hp - b > B.max * .01) B.log.push({ t: "heal", n: B.hp - b }); }
  function cdOf(S, c) { return (D.CLASSES[c].skill.cd - tal(S, c, "cd")) * (fed(S, "sikhye") ? .7 : 1) * (1 - wears(S, "gaksi")); }
  // 기술. 직접 누르면 30% 더 세다
  function skill(S, B, c, byHand) {
    if (!S.party[c] || B.sk[c] > 0 || B.phase !== "fight") return false; var l = alive(B), st = stats(S), k = (1 + .15 * (S.party[c] - 1)) * st.skill * (byHand ? 1.3 : 1) * (1 + tal(S, c, "sk") / 100); if (!l.length) return false; B.who = c; B.sk[c] = cdOf(S, c); S.count.skill++; poke(S, B, l[0], c === "dosa" ? 99 : byHand ? 3 : 0); B.log.push({ t: "skill", c: c, hand: !!byHand, f: l[0].n });
    if (c === "musa") hit(S, B, l[0], 7 * k, "skill", st, true); else if (c === "gungsu") for (var i = 0; i < 3; i++) l.forEach(function (f) { hit(S, B, f, 1.5 * k, "skill", st); });
    else if (c === "dosa") { var t = l.slice().sort(function (a, b) { return b.hp - a.hp; })[0]; hit(S, B, t, 9 * k, "skill", st, true); l.forEach(function (f) { f.stun = Math.max(f.stun, f.boss ? 1.5 : 2.5); }); }
    else if (c === "uiwon") { heal(B, B.max * .35 * Math.min(2, k)); l.forEach(function (f) { f.poison = 6; f.pd = 1.1 * k; f.pt = .5; }); } else B.dance = 8 * (byHand ? 1.3 : 1) * (1 + tal(S, c, "sk") / 100);
    var P = B.last; B.last = { c: c, t: D.PAIR_SEC }; if (byHand && P && P.t > 0 && P.c !== c && openTo(S, "pair")) { B.last = null; duo(S, B, P.c, c, st); }
    return true;
  }
  /* ---------- 합동 기술 ---------- */
  function pairOf(a, b) { return D.ORDER.indexOf(a) < D.ORDER.indexOf(b) ? a + "+" + b : b + "+" + a; }
  function duo(S, B, a, b, st) {
    var id = pairOf(a, b), k = (1 + .15 * ((S.party[a] + S.party[b]) / 2 - 1)) * st.skill, l = alive(B), i, isNew = !S.pairs[id]; S.pairs[id] = (S.pairs[id] || 0) + 1; S.count.pair++; if (isNew) S.rice += 5; B.who = ""; B.log.push({ t: "duo", id: id, a: a, b: b, isNew: isNew });
    function each(m, sure) { l.forEach(function (f) { hit(S, B, f, m * k, "skill", st, sure); }); } function sick(s, m) { l.forEach(function (f) { f.poison = Math.max(f.poison, s); f.pd = Math.max(f.pd, m * k); f.pt = .5; }); }
    if (id === "musa+gungsu") each(4); else if (id === "musa+dosa") { l.sort(function (x, y) { return y.hp - x.hp; }); hit(S, B, l[0], 12 * k, "skill", st, true); } else if (id === "musa+uiwon") sick(8, 1.6);
    else if (id === "musa+gwangdae") for (i = 0; i < 6; i++) { l = alive(B); if (l.length) hit(S, B, l[Math.floor(rnd() * l.length)], 2 * k, "skill", st); } else if (id === "gungsu+dosa") { each(2.6); sick(5, 1); } else if (id === "gungsu+uiwon") { each(1.6); l.forEach(function (f) { f.stun = Math.max(f.stun, f.boss ? 1.8 : 3); }); }
    else if (id === "gungsu+gwangdae") { each(1.8); var g = goldAt(lvOf(S, B)) * 14 * st.gold; S.gold += g; B.log.push({ t: "rainGold", gold: g }); } else if (id === "dosa+uiwon") { heal(B, B.max); B.spirit = Math.min(.98, B.spirit + .3); } else if (id === "dosa+gwangdae") { for (i in B.sk) B.sk[i] = Math.max(0, B.sk[i] - 4); }
    else { B.spirit = 0; B.spirited = Math.max(B.spirited, 6); B.log.push({ t: "spirit" }); }
  }
  // 화면 두드리기: 나도 한 대 때리고, 신명이 찬다
  function tap(S, B) {
    if (B.tapT > 0) return null; if (B.gob) return knock(S, B); if (B.phase !== "fight") return null; var l = alive(B); if (!l.length) return null; B.tapT = .07; S.count.tap++; B.combo++; B.comboT = 1.2; var st = stats(S), f = l[0]; hit(S, B, f, .3 * (1 + Math.min(1, B.combo / 60)) * (1 + wears(S, "malttugi")), "tap", st); poke(S, B, f, 1);
    if (B.spirited <= 0) { B.spirit = Math.min(1, B.spirit + (1 + wears(S, "sajatal")) / 45); if (B.spirit >= 1) { B.spirit = 0; B.spirited = 8; S.count.spirit++; B.log.push({ t: "spirit" }); } } return f;
  }
  /* ---------- 우두머리 기술: 예고 → 막거나 맞거나 ---------- */
  function poke(S, B, f, n) { if (!n || !f || !f.cast) return; f.cast.got += n * (1 + wears(S, "cheoyong")); if (f.cast.got >= f.cast.need) { f.cast = null; f.next = 7; f.stun = 1.6; f.weak = 4; S.count.guard++; B.log.push({ t: "guard", f: f.n }); } }
  function hurt(S, B, f, k) { var n = f.atk * k * (B.sky === "fog" ? .85 : 1); B.hp -= n; B.log.push({ t: "ouch", f: f.n, n: n }); }
  function cast(S, B, f) {
    var k, l; B.log.push({ t: "cast", f: f.n, id: f.id }); switch (f.id) {
      case "egg": hurt(S, B, f, 3); break; case "boar": hurt(S, B, f, 3.5); break; case "imugi": hurt(S, B, f, 2.5); B.spirit = 0; break;
      case "broom": for (k in B.sk) B.sk[k] += 4; break; case "chief": B.held = 2.5; break; case "drowned": B.slow = 5; break;
      case "dark": f.atk *= 1.3; f.grow = (f.grow || 0) + 1; break; case "jangseung": f.guard = 4; break;
      case "gumiho": l = Object.keys(S.party).sort(function (a, b) { return S.party[b] - S.party[a]; }); B.charm = l[0]; B.charmT = 5; break;
      case "reaper": B.hp *= .7; break; case "iron": f.hp = Math.min(f.max, f.hp + f.max * .08); break;
      case "tiger": if (S.rice > 0) { S.rice--; f.hp = Math.min(f.max, f.hp + f.max * .05); f.atk *= 1.15; } else hurt(S, B, f, 4); break;
    }
  }
  /* ---------- 금도깨비: 보고 있을 때만 지나간다 ---------- */
  function knock(S, B) { var g = B.gob, st = stats(S), n = goldAt(S.stage) * 4 * st.gold; B.tapT = .07; S.count.tap++; g.hp--; S.gold += n; B.log.push({ t: "knock" }); if (g.hp <= 0) { n = goldAt(S.stage) * 40 * st.gold; S.gold += n; S.sacks += 6; S.count.gob++; B.gob = null; B.log.push({ t: "gob", gold: n, sacks: 6 }); } return g; }
  /* ---------- 저절로 수련: 보따리 등급을 올릴 돈은 남겨 둔다 ---------- */
  function study(S) {
    for (var i = 0; i < 40; i++) { var b = null, c = Infinity; for (var k in D.TRAIN) { if (D.TRAIN[k].max && S.train[k] >= D.TRAIN[k].max) continue; var n = trainCost(S, k); if (n < c) { c = n; b = k; } } if (S.sackLv < 15 && c * 30 > sackCost(S.sackLv)) { if (!upSack(S)) return; continue; } if (!b || !train(S, b)) return; }
  }
  function step(S, B, dt) {
    S.time += dt; if (S.yut.n < D.YUT_MAX) { S.yut.t += dt; if (S.yut.t >= D.YUT_SEC) { S.yut.t = 0; S.yut.n++; } } var air = B.cave ? "" : sky(S); if (air !== B.sky) { if (air && B.sky) B.log.push({ t: "sky", k: air }); if (!B.cave) B.seenSky = air; B.sky = air; } if (B.last) { B.last.t -= dt; if (B.last.t <= 0) B.last = null; } if (!S.shop || S.time - S.shop.at >= D.SHOP_SEC) stock(S);
    for (var x in S.tix) { var tk = S.tix[x]; if (tk.n < D.TIX[x].max) { tk.t += dt; if (tk.t >= D.TIX[x].sec) { tk.t = 0; tk.n++; } } } for (x in S.food) { S.food[x] -= dt; if (S.food[x] <= 0) { delete S.food[x]; if (x === "gukbap") S.fail /= 1.5; B.log.push({ t: "hungry", k: x }); } }
    if (S.study) { B.studyT -= dt; if (B.studyT <= 0) { B.studyT = 1; study(S); } }
    B.held = Math.max(0, B.held - dt); B.slow = Math.max(0, B.slow - dt); B.charmT = Math.max(0, B.charmT - dt); if (B.live && S.top > 10 && !B.cave) { if (B.gob) { B.gob.t -= dt; if (B.gob.t <= 0) { B.gob = null; B.log.push({ t: "gobrun" }); } } else { B.gobT -= dt; if (B.gobT <= 0 && B.phase === "fight" && !info(S.stage).boss) { B.gob = { t: 7, full: 7, hp: 10 }; B.gobT = 100 + rnd() * 120; B.log.push({ t: "gobin" }); } } } var st = stats(S), k; if (Math.abs(st.hp - B.max) > .5) { B.hp *= st.hp / B.max; B.max = st.hp; }
    B.tapT = Math.max(0, B.tapT - dt); B.autoT = Math.max(0, B.autoT - dt); B.dance = Math.max(0, B.dance - dt); B.spirited = Math.max(0, B.spirited - dt); if (B.comboT > 0) { B.comboT -= dt; if (B.comboT <= 0) B.combo = 0; }
    for (k in B.sk) B.sk[k] = Math.max(0, B.sk[k] - dt);
    if (B.cave) { B.cave.t -= dt; if (B.cave.t <= 0) return caveOut(S, B); }
    if (B.phase === "walk") { B.t -= dt; if (B.t <= 0) { spawn(S, B); B.phase = "come"; B.t = B.cave ? .35 : .7; } return; } if (B.phase === "come") { B.t -= dt; if (B.t <= 0) B.phase = "fight"; return; }
    if (B.phase === "rest") { B.t -= dt; if (B.t <= 0) begin(S, B); return; }
    var fast = (B.dance > 0 ? 1.5 : 1) * (B.spirited > 0 ? 2 : 1) * (B.slow > 0 ? .5 : 1) * (B.held > 0 ? 0 : 1);
    if (S.pet && B.held <= 0) { B.petT -= dt; if (B.petT <= 0) { B.petT = 1.8; var pf = alive(B)[0]; if (pf) { B.log.push({ t: "petact", f: pf.n }); hit(S, B, pf, .4 * (1 + .1 * S.pets[S.pet]), "pet", st); } } }
    D.ORDER.forEach(function (c) { if (!S.party[c] || (B.charmT > 0 && B.charm === c)) return; B.cds[c] -= dt * fast; if (B.cds[c] <= 0) { B.cds[c] += D.CLASSES[c].every / (1 + tal(S, c, "spd") / 100) / (B.sky === "wind" && c === "gungsu" ? 1.2 : 1); if (B.cds[c] < 0) B.cds[c] = .1; strike(S, B, c, st); } if (S.auto && B.sk[c] <= 0 && B.autoT <= 0 && B.held <= 0 && skill(S, B, c, false)) B.autoT = .7; });
    B.foes.forEach(function (f) {
      if (f.hp <= 0) return; if (f.poison > 0) { f.poison -= dt; f.pt -= dt; if (f.pt <= 0) { f.pt += .6; hit(S, B, f, f.pd, "poison", st); if (f.hp <= 0) return; } } if (f.weak > 0) f.weak -= dt; if (f.guard > 0) f.guard -= dt; if (f.stun > 0) { f.stun -= dt; return; }
      if (f.boss) { if (f.cast) { f.cast.t -= dt; if (f.cast.t <= 0) { f.cast = null; f.next = 7; cast(S, B, f); } return; } f.next -= dt; if (f.next <= 0) { f.cast = { t: 2.4, need: 8, got: 0 }; B.log.push({ t: "warn", f: f.n, id: f.id }); return; } }
      f.cd -= dt; if (f.cd <= 0) { f.cd = f.every; var n = f.atk * (.9 + rnd() * .2) * (B.sky === "fog" ? .85 : 1); B.hp -= n; B.log.push({ t: "ouch", f: f.n, n: n }); }
    });
    if (B.limit > 0) B.limit -= dt;
    if (B.hp <= 0 && !B.saved && wears(S, "halmi")) { B.saved = true; B.hp = B.max * wears(S, "halmi"); B.log.push({ t: "saved" }); }
    if (B.cave) { if (B.hp <= 0) caveOut(S, B); else if (!alive(B).length) deeper(S, B); return; }
    if (B.hp <= 0 || (info(S.stage).boss && B.limit <= 0 && alive(B).length)) return lose(S, B);
    if (!alive(B).length) { B.wave++; if (info(S.stage).boss || B.wave >= 3) clear(S, B); else { heal(B, B.max * .12); B.phase = "walk"; B.t = .9; B.log.push({ t: "go" }); } }
  }
  /* ---------- 도깨비 굴: 60초 동안 한 층씩 깊이. 쇠는 층마다 바로 받는다 ---------- */
  function caveGo(S, B) { if (B.cave || !openTo(S, "cave") || S.tix.cave.n < 1) return false; S.tix.cave.n--; S.count.cave++; begin(S, B); B.log.pop(); B.gob = null; B.cave = { t: D.CAVE_SEC, floor: 1, lv: Math.max(1, S.best - 15), iron: 0, old: S.deep }; B.t = .8; for (var k in B.sk) B.sk[k] = 0; B.log.push({ t: "cavein" }); return true; }
  function deeper(S, B) { var C = B.cave, n = 3 + C.floor; S.iron += n; C.iron += n; if (C.floor > S.deep) S.deep = C.floor; B.log.push({ t: "floor", n: C.floor, iron: n }); if (C.floor % 5 === 0 && openTo(S, "mask") && rnd() < .12) { var mk = giveMask(S); if (mk) B.log.push({ t: "mask", got: mk }); } C.floor++; C.lv++; heal(B, B.max * .15); B.phase = "walk"; B.t = .3; }
  function caveOut(S, B) { var C = B.cave; if (!C) return; B.log.push({ t: "caveout", floor: C.floor - 1, iron: C.iron, record: C.floor - 1 > C.old, dead: B.hp <= 0 }); begin(S, B); }
  // 바로 다녀오기: 같은 60초를 화면 없이 한꺼번에 돌린다. 기술은 저절로 쓰고 두드리기는 없어서, 직접 하는 것보다 조금 덜 깊다
  function caveQuick(S, B, times) {
    var r = { runs: [], floor: 0, iron: 0, sacks: S.sacks, masks: [], record: false }, keep = [], auto = S.auto, last = null, n = Math.min(times || 1, S.tix.cave.n); if (B.cave) return null; S.auto = true; B.live = false;
    while (n-- > 0 && caveGo(S, B)) { while (B.cave) { step(S, B, .05); B.log.splice(0).forEach(function (e) { if (e.t === "caveout") { r.runs.push(e.floor); r.floor = Math.max(r.floor, e.floor); r.iron += e.iron; r.record = r.record || e.record; } else if (e.t === "mask") r.masks.push(e.got); else if (e.t === "book") keep.push(e); else if (e.t === "stage") last = e; }); } }
    S.auto = auto; r.sacks = S.sacks - r.sacks; if (!r.runs.length) return null; if (last) keep.push(last); keep.forEach(function (e) { B.log.push(e); }); return r;
  }
  function lose(S, B) { var I = info(S.stage); B.log.push({ t: "lose", time: B.hp > 0, boss: I.boss }); if (S.visit >= 0) { S.stage = Math.max(S.visit * D.STEPS + 1, S.stage - 1); B.hp = Math.max(0, B.hp); B.phase = "rest"; B.t = 1.6; return; } S.push = false; S.fail = stats(S).power; S.stage = Math.max(1, S.stage - 1); if (info(S.stage).boss && S.stage > 1) S.stage--; B.hp = Math.max(0, B.hp); B.phase = "rest"; B.t = 1.6; }
  function clear(S, B) {
    var I = info(S.stage), first = S.stage === S.best; B.log.push({ t: "clear", s: S.stage, first: first, boss: I.boss });
    if (first) { S.best++; if (S.best > S.top) { S.top = S.best; for (var o in D.OPEN_AT) if (D.OPEN_AT[o] === S.top) B.log.push({ t: "open", k: o }); } if (I.boss) { S.rice += 10 + 4 * passOf(S.stage); B.log.push({ t: "passed", pass: I.pass, lap: I.lap }); if (I.pass === 11) S.done = true; if (I.lap === 0 && D.JOIN[I.pass + 1] !== undefined) join(S, B); } else if (I.step === 5) S.rice += 4; }
    if (S.visit >= 0) S.stage = I.boss ? S.visit * D.STEPS + 1 : S.stage + 1; else if (S.push) S.stage = Math.min(S.best, S.stage + 1); else if (stats(S).power > S.fail * 1.12) { S.push = true; S.stage = S.best; } B.phase = "rest"; B.t = I.boss ? 1.4 : .5;
  }
  function join(S, B) { var c = D.ORDER.filter(function (k) { return !S.party[k]; })[0]; if (c) { memo = null; S.party[c] = 1; B.sk[c] = 1; B.log.push({ t: "join", c: c }); } }
  function challenge(S, B) { S.visit = -1; S.push = true; S.stage = S.best; begin(S, B); }

  /* ---------- 보따리 ---------- */
  function odds(l) { var w = [Math.max(6, 74 - 6.2 * l), 22 + 1.2 * l, 3.4 + 2.6 * l, l < 4 ? 0 : (l - 3) * 1.1, l < 8 ? 0 : (l - 7) * .35], s = w.reduce(function (a, b) { return a + b; }, 0); return w.map(function (x) { return x / s; }); }
  function sackCost(l) { return 400 * Math.pow(TUNE.sackG, l - 1); }
  function open(S) {
    if (S.sacks < 1) return null; S.sacks--; S.count.open++; var ks = Object.keys(D.SLOTS), k = ks[Math.floor(rnd() * ks.length)]; if (S.count.open <= 5) { var none = ks.filter(function (x) { return !S.gear[x]; }); if (none.length) k = none[0]; }
    var o = odds(S.sackLv), v = rnd(), g = 0; while (g < 4 && v > o[g]) { v -= o[g]; g++; } if (S.count.open === 3) g = Math.max(g, 1);
    var it = { slot: k, g: g, lv: Math.max(1, S.best - Math.floor(rnd() * 3)), q: .92 + rnd() * .16 }; if (g >= 2) { var sk = Object.keys(D.SUBS), x = sk[Math.floor(rnd() * sk.length)]; it.sub = x; it.sv = Math.round(D.SUBS[x].max * (.3 + .175 * g) * (.7 + rnd() * .3) * 10) / 10; } return it;
  }
  function melt(S, it) { var n = D.SELL_IRON[it.g]; S.iron += n; return n; }
  function gain(S, it) { return stats(S, it).power - stats(S).power; }
  function price(S, it) { return goldAt(it.lv) * 3 * D.GRADES[it.g].mul; }
  function wear(S, it) { var old = S.gear[it.slot]; S.gear[it.slot] = it; var g = old ? price(S, old) : 0; if (old) melt(S, old); S.gold += g; return g; }
  function sell(S, it) { var g = price(S, it); melt(S, it); S.gold += g; return g; }
  function upSack(S) { var c = sackCost(S.sackLv); if (S.sackLv >= 15 || S.gold < c) return false; S.gold -= c; S.sackLv++; return true; }

  /* ---------- 수련 · 동료 · 할 일 ---------- */
  function trainCost(S, k) { var T = D.TRAIN[k]; return T.cost * Math.pow(T.grow, S.train[k]); }
  function train(S, k) { var T = D.TRAIN[k], c = trainCost(S, k); if (S.gold < c || (T.max && S.train[k] >= T.max)) return false; S.gold -= c; S.train[k]++; S.count.train++; return true; }
  function allyCost(S, c) { return 4 + 3 * S.party[c]; }
  function ally(S, c) { if (!S.party[c]) return false; var n = allyCost(S, c); if (S.rice < n) return false; S.rice -= n; S.party[c]++; S.count.ally++; memo = null; return true; }
  /* ---------- 대장간 · 비법 · 주막 · 씨름 ---------- */
  function forgeCost(S, k) { return 10 + 6 * (S.forge[k] || 0); }
  function forge(S, k) { var c = forgeCost(S, k); if (!own(D.SLOTS, k) || S.iron < c || (S.forge[k] || 0) >= D.FORGE_MAX) return false; S.iron -= c; S.forge[k] = (S.forge[k] || 0) + 1; S.count.forge++; return true; }
  function pick(S, c, i, v) { if (!S.party[c] || S.party[c] < D.TALENT_AT[i] || (v !== 0 && v !== 1)) return false; if (!S.talent[c]) S.talent[c] = [-1, -1, -1]; S.talent[c][i] = v; S.fail = 0; memo = null; return true; }
  function unpicked(S, c) { var n = 0; D.TALENT_AT.forEach(function (a, i) { if (S.party[c] >= a && !(S.talent[c] && S.talent[c][i] >= 0)) n++; }); return n; }
  function eat(S, k) { var F = D.FOODS[k]; if (!F || S.rice < F.cost || (S.food[k] || 0) + D.FOOD_SEC > D.FOOD_MAX + 5) return false; S.rice -= F.cost; S.food[k] = Math.min(D.FOOD_MAX, (S.food[k] || 0) + D.FOOD_SEC); S.count.meal++; return true; }
  // 이길수록 대장이 빨라진다. 놀이는 화면이 맡고 여기서는 표와 상만 셈한다
  function wrGo(S) { if (!openTo(S, "wr") || S.tix.wr.n < 1) return null; S.tix.wr.n--; var k = Math.min(1, S.count.wr / 40); return { speed: .75 + .65 * k, zone: .3 - .12 * k }; }
  function wrEnd(S, win) { var n = win ? 6 : 2; S.rice += n; if (win) { S.count.wr++; S.sacks += 5; } return n; }
  /* ---------- 탈 · 텃밭 · 장터 · 심부름 ---------- */
  function giveMask(S) { var l = Object.keys(D.MASKS).filter(function (k) { return (S.masks[k] || 0) < D.MASK_MAX; }); if (!l.length) { S.iron += 40; return null; } var id = l[Math.floor(rnd() * l.length)], isNew = !S.masks[id]; S.masks[id] = (S.masks[id] || 0) + 1; if (!S.mask) S.mask = id; return { id: id, isNew: isNew, lv: S.masks[id] }; }
  function wearMask(S, id) { if (id && !S.masks[id]) return false; S.mask = S.mask === id ? "" : id; S.fail = 0; return true; }
  function maskText(S, id) { var M = D.MASKS[id]; return M.text.replace("N", Math.round(M.v * (1 + .2 * (Math.max(1, S.masks[id] || 1) - 1)))); }
  // 여러 가지를 한꺼번에 주고받는다. 장터와 텃밭이 같이 쓴다
  function worthOf(S, k, n) { return k === "gold" ? goldAt(S.best) * n : n; }
  function gift(S, get) { var o = {}, k; for (k in get) { var n = worthOf(S, k, get[k]); if (k === "piece") o.piece = givePiece(S); else if (k === "mask") o.mask = giveMask(S); else if (k === "yut") S.yut.n = Math.min(D.YUT_MAX, S.yut.n + n); else if (own(D.TIX, k)) S.tix[k].n = Math.min(D.TIX[k].max, S.tix[k].n + n); else S[k] += n; } return o; }
  function afford(S, cost) { for (var k in cost) if (S[k] < worthOf(S, k, cost[k])) return false; return true; }
  function grown(S, i) { var p = S.plots[i]; return p ? Math.min(1, (S.time - p.at) / D.CROPS[p.k].sec) : 0; }
  function sow(S, i, k) { if (!openTo(S, "garden") || S.plots[i] !== null || !own(D.CROPS, k)) return false; S.seed = k; S.plots[i] = { k: k, at: S.time }; return true; }
  function reap(S, i) { var p = S.plots[i]; if (!p || grown(S, i) < 1) return null; S.plots[i] = null; S.count.crop++; var r = gift(S, D.CROPS[p.k].get); r.k = p.k; return r; }
  function stock(S) { var l = [], n = D.SHOP.map(function (o, i) { return i; }).filter(function (i) { return !D.SHOP[i].need || openTo(S, D.SHOP[i].need); }); while (l.length < 3) l.push(n.splice(Math.floor(rnd() * n.length), 1)[0]); S.shop = { at: S.time, l: l, got: [false, false, false], seen: false }; }
  function deal(S, i) { var s = S.shop, o = s && D.SHOP[s.l[i]], k; if (!o || s.got[i] || !openTo(S, "shop") || !afford(S, o.cost)) return null; for (k in o.cost) S[k] -= worthOf(S, k, o.cost[k]); s.got[i] = true; var r = gift(S, o.get); r.get = o.get; return r; }
  // 날짜가 바뀌면 심부름 세 가지를 새로 고르고, 그때까지 센 수를 적어 둔다
  function newDay(S, d) { if (!openTo(S, "errand") || S.day.d === d) return false; var n = D.ERRANDS.map(function (e, i) { return i; }).filter(function (i) { return !D.ERRANDS[i][3] || openTo(S, D.ERRANDS[i][3]); }), l = []; while (l.length < 3) l.push(n.splice(Math.floor(rnd() * n.length), 1)[0]); S.day = { d: d, ids: l, base: {}, got: [false, false, false], stamp: S.day.stamp }; l.forEach(function (i) { var c = D.ERRANDS[i][0]; S.day.base[c] = S.count[c]; }); return true; }
  function errand(S, i) { var e = D.ERRANDS[S.day.ids[i]]; if (!e) return null; var n = Math.min(e[1], S.count[e[0]] - (S.day.base[e[0]] || 0)); return { text: e[2], need: e[1], have: n, got: S.day.got[i], ok: !S.day.got[i] && n >= e[1] }; }
  function errandGet(S, i) { var e = errand(S, i); if (!e || !e.ok) return null; S.day.got[i] = true; S.rice += 6; var r = { rice: 6 }; if (S.day.got.every(Boolean)) { S.day.stamp++; S.sacks += 20; S.ink += 2; r.stamp = S.day.stamp; if (S.day.stamp % 7 === 0) { S.rice += 40; r.week = true; r.mask = openTo(S, "mask") ? giveMask(S) : null; } } return r; }
  /* ---------- 길벗 · 윷 · 상장 · 새 출발 ---------- */
  function openTo(S, k) { return S.top >= D.OPEN_AT[k]; }
  function wishCost(S) { var n = 0; for (var k in S.pets) n += S.pets[k]; return D.WISH + 3 * n; }
  function wish(S) { var l = Object.keys(D.PETS).filter(function (k) { return (S.pets[k] || 0) < D.PET_MAX; }), t = 0, v, i; if (!l.length || S.rice < wishCost(S)) return null; S.rice -= wishCost(S); l.forEach(function (k) { t += D.PETS[k].w; }); v = rnd() * t; for (i = 0; i < l.length - 1 && v >= D.PETS[l[i]].w; i++) v -= D.PETS[l[i]].w; var id = l[i], isNew = !S.pets[id]; S.pets[id] = (S.pets[id] || 0) + 1; if (!S.pet) S.pet = id; return { id: id, isNew: isNew, lv: S.pets[id] }; }
  function givePiece(S) { var l = [], p, i; for (p = 0; p < 12; p++) if (reached(S, p) && S.folds[p] !== 63) l.push(p); if (!l.length) { S.ink += 5; return null; } p = l[Math.floor(rnd() * l.length)]; l = lack(S, p); i = l[Math.floor(rnd() * l.length)]; S.folds[p] |= 1 << i; S.count.piece++; return { p: p, full: S.folds[p] === 63 }; }
  // 윷가락 넷. 배(납작한 쪽)가 나온 수로 도개걸윷, 하나도 없으면 모. 윷과 모는 한 번 더
  function yut(S) {
    if (S.yut.n < 1) return null; var st = [0, 0, 0, 0].map(function () { return rnd() < .55 ? 1 : 0; }), c = st[0] + st[1] + st[2] + st[3], go = c || 5, more = c === 0 || c === 4, from = S.yut.pos, to = (from + go) % 20, lap = from + go >= 20, kind = D.YUT[to], got = { kind: kind }, gold = goldAt(S.best) * 60 * stats(S).gold; if (!more) S.yut.n--; S.yut.pos = to;
    if (kind === "gold") S.gold += got.n = gold; else if (kind === "sack") S.sacks += got.n = 8; else if (kind === "ink") S.ink += got.n = 2; else if (kind === "rice") S.rice += got.n = 6; else if (kind === "piece") got.piece = givePiece(S); if (lap) { S.count.lap++; S.rice += 12; S.sacks += 10; }
    return { sticks: st, go: go, more: more, from: from, to: to, lap: lap, got: got };
  }
  function prizeHave(S, k) { return k === "fold" ? S.folds.filter(function (b) { return b === 63; }).length : k === "coat" ? S.coats.reduce(function (a, b) { return a + b; }, 0) : k === "pet" ? Object.keys(S.pets).length : k === "book" ? bookAll(S) : k === "top" ? S.top : k === "born" ? S.born : k === "deep" ? S.deep : k === "pairs" || k === "masks" ? Object.keys(S[k]).length : k === "stamp" ? S.day.stamp : S.count[k]; }
  function prizeRice(i) { return 10 + Math.floor(i % 3) * 5 + (D.PRIZES[i][1] >= 1000 || D.PRIZES[i][0] === "born" ? 15 : 0); }
  function prize(S, i) { var p = D.PRIZES[i]; if (!p || S.prizes[i] || prizeHave(S, p[0]) < p[1]) return 0; S.prizes[i] = true; S.rice += prizeRice(i); return prizeRice(i); }
  // 새 출발: 장비 · 수련 · 엽전 · 판을 내려놓고 복을 받는다. 멀리 갈수록 많이
  function luckAt(b) { return b < 61 ? 0 : Math.floor(5 * Math.pow((b - 41) / 20, 1.5)); }
  function rebirth(S, B) { var n = luckAt(S.best); if (!n) return 0; S.luck += n; S.born++; S.gold = 0; S.sacks = 10; S.stage = S.best = 1; S.push = true; S.fail = 0; S.visit = -1; S.gear = {}; S.pend = null; for (var k in S.train) S.train[k] = 0; begin(S, B); return n; }
  function quest(S) {
    var i = S.quest, q, need, r = 8; if (i < D.QUESTS.length) { q = D.QUESTS[i][0]; need = D.QUESTS[i][1]; r = 5 + Math.floor(i / 3); } else { var n = i - D.QUESTS.length, c = Math.floor(n / 4) + 1; q = ["stage", "open", "train", "skill"][n % 4]; need = q === "stage" ? 31 + c * 5 : q === "open" ? 25 + c * 40 : q === "train" ? 25 + c * 25 : 20 + c * 30; r = 8 + c; }
    var have = q === "stage" ? S.top : q === "sack" ? S.sackLv : S.count[q]; return { k: q, need: need, have: Math.min(have, need), ok: have >= need, rice: r, sacks: 3 };
  }
  function claim(S) { var q = quest(S); if (!q.ok) return null; S.rice += q.rice; S.sacks += q.sacks; S.quest++; return q; }
  window.GAME = { TUNE: TUNE, sky: sky, pairOf: pairOf, giveMask: giveMask, wearMask: wearMask, maskText: maskText, worthOf: worthOf, afford: afford, grown: grown, sow: sow, reap: reap, stock: stock, deal: deal, newDay: newDay, errand: errand, errandGet: errandGet, here: here, tal: tal, fed: fed, forgeCost: forgeCost, forge: forge, pick: pick, unpicked: unpicked, eat: eat, wrGo: wrGo, wrEnd: wrEnd, caveGo: caveGo, caveOut: caveOut, caveQuick: caveQuick, bookTier: bookTier, bookAll: bookAll, openTo: openTo, wish: wish, wishCost: wishCost, yut: yut, prizeHave: prizeHave, prizeRice: prizeRice, prize: prize, luckAt: luckAt, rebirth: rebirth, passOf: passOf, lack: lack, brush: brush, foldV: foldV, coatCost: coatCost, coat: coat, coatNext: coatNext, coatAll: coatAll, reached: reached, canVisit: canVisit, visit: visit, seed: function (f) { rnd = f; }, fresh: fresh, load: load, stats: stats, worth: worth, info: info, battle: battle, begin: begin, step: step, tap: tap, skill: skill, cdOf: cdOf, challenge: challenge, odds: odds, sackCost: sackCost, open: open, gain: gain, price: price, wear: wear, sell: sell, upSack: upSack, trainCost: trainCost, train: train, allyCost: allyCost, ally: ally, quest: quest, claim: claim, alive: alive };
})();
