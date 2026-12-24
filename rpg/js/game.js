/* 규칙. 화면을 모른다. S = 저장되는 것(레벨 · 장비 · 할 일), B = 지금 싸움. 일어난 일은 B.log에 쌓인다 */
(function () {
  "use strict";
  var D = window.DATA, rnd = Math.random;
  var TUNE = { hp: 26, hpG: 1.27, atk: 2.6, atkG: 1.22, gold: 2, goldG: 1.15, item: 5.5, itemG: 1.135, boss: 10, bossAtk: 2.3, drop: .3, piece: .007, bossPiece: .15, bend: 50, soft: .71 };

  var BORN = Date.UTC(2026, 11, 1);                    // 게임이 생기기 전 시각이 저장돼 있으면 잘못된 값이다
  function fresh(cls) { return { v: 1, lead: cls, party: (function () { var p = {}; p[cls] = 1; return p; })(), gold: 0, rice: 0, sacks: 5, sackLv: 1, stage: 1, best: 1, push: true, fail: 0, train: { atk: 0, hp: 0, crit: 0, critd: 0, gold: 0 }, gear: {}, count: { open: 0, tap: 0, train: 0, skill: 0, ally: 0, spirit: 0, kill: 0, piece: 0 }, folds: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ink: 0, screen: false, visit: -1, quest: 0, told: {}, auto: false, self: false, pend: null, done: false, time: 0, seen: Date.now() }; }
  function num(v, d, lo, hi) { return typeof v === "number" && isFinite(v) ? Math.max(lo === undefined ? -1e300 : lo, Math.min(hi === undefined ? 1e300 : hi, v)) : d; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function safe(k, i) { if (!i || !own(D.SLOTS, k) || !D.GRADES[i.g] || !(i.lv >= 1) || !isFinite(i.lv)) return null; var it = { slot: k, g: i.g | 0, lv: Math.min(9999, Math.floor(i.lv)), q: num(i.q, 1, .8, 1.2) }; if (i.sub && own(D.SUBS, i.sub)) { it.sub = i.sub; it.sv = num(i.sv, 1, 0, 60); } return it; }
  // 저장된 것을 믿지 않고 하나씩 확인해서 옮긴다
  function load(r) {
    if (!r || typeof r !== "object" || D.ORDER.indexOf(r.lead) < 0 || !r.party || typeof r.party !== "object") return null; var s = fresh(r.lead), k;
    D.ORDER.forEach(function (c) { if (r.party[c]) s.party[c] = Math.floor(num(r.party[c], 1, 1, 9999)); });
    ["gold", "rice", "sacks", "fail", "time"].forEach(function (n) { s[n] = num(r[n], s[n], 0); }); s.sacks = Math.floor(s.sacks); s.rice = Math.floor(s.rice); s.sackLv = Math.floor(num(r.sackLv, 1, 1, 15)); s.best = Math.floor(num(r.best, 1, 1, 9999)); s.stage = Math.floor(num(r.stage, 1, 1, s.best)); s.quest = Math.floor(num(r.quest, 0, 0, 1e6));
    s.push = r.push !== false; s.screen = r.screen === true; s.ink = Math.floor(num(r.ink, 0, 0));
    // 병풍이 생기기 전 기록이면, 이미 이긴 우두머리마다 한 조각씩 준다
    if (Array.isArray(r.folds)) s.folds = s.folds.map(function (z, i) { return num(r.folds[i], 0, 0, 63) & 63; }); else for (k = 0; k < Math.min(12, passOf(s.best)); k++) { s.folds[k] = 1 << k % 6; }
    s.visit = Math.floor(num(r.visit, -1, -1, 11)); if (!canVisit(s, s.visit)) s.visit = -1; if (s.visit >= 0 && passOf(s.stage) !== s.visit) s.stage = s.visit * D.STEPS + 1; s.auto = r.auto === true; s.self = r.self === true; s.done = r.done === true; s.seen = r.seen > BORN ? num(r.seen, Date.now()) : Date.now();
    for (k in s.train) s.train[k] = Math.floor(num(r.train && r.train[k], 0, 0, D.TRAIN[k].max || 1e5)); for (k in s.count) s.count[k] = Math.floor(num(r.count && r.count[k], 0, 0));
    for (k in D.SLOTS) { var i = safe(k, r.gear && r.gear[k]); if (i) s.gear[k] = i; } if (r.pend) s.pend = safe(r.pend.slot, r.pend);
    if (r.told && typeof r.told === "object") for (k in r.told) if (r.told[k] === true) s.told[k] = true; return s;
  }

  /* ---------- 힘 계산 ---------- */
  function base(it) { return TUNE.item * Math.pow(TUNE.itemG, it.lv - 1) * D.GRADES[it.g].mul * it.q; }
  function worth(it) { var T = D.SLOTS[it.slot], b = base(it); return { atk: b * T.atk, hp: b * T.hp * 9 }; }
  function sub(S, k) { var n = 0; for (var s in S.gear) if (S.gear[s].sub === k) n += S.gear[s].sv; return n; }
  function stats(S, swap) {
    var a = 9, h = 110, k, g = S.gear; if (swap) { g = {}; for (k in S.gear) g[k] = S.gear[k]; g[swap.slot] = swap; } var T = S.train, x = { crit: 0, critd: 0, gold: 0, skill: 0, boss: 0 };
    for (k in g) { var w = worth(g[k]); a += w.atk; h += w.hp; if (g[k].sub) x[g[k].sub] += g[k].sv; }
    a *= 1 + T.atk * D.TRAIN.atk.unit / 100; h *= 1 + T.hp * D.TRAIN.hp.unit / 100; var F = { atk: 0, hp: 0 }; D.FOLDS.forEach(function (f, i) { if (S.folds[i] === 63) { if (f.k in F) F[f.k] += f.v; else x[f.k] += f.v; } }); a *= 1 + F.atk / 100; h *= 1 + F.hp / 100; var crit = Math.min(.75, .05 + T.crit * .005 + x.crit / 100), critd = 1.8 + T.critd * .04 + x.critd / 100, team = 0, dps = 0;
    for (k in S.party) { var C = D.CLASSES[k], m = 1 + .15 * (S.party[k] - 1); team += .2 * m; dps += C.mul / C.every * m * (C.all ? 1.8 : 1); }
    h *= .8 + team; return { atk: a, hp: h, crit: crit, critd: critd, gold: 1 + T.gold * .05 + x.gold / 100 + (S.party.gwangdae ? D.CLASSES.gwangdae.gold * (1 + .1 * (S.party.gwangdae - 1)) : 0), skill: 1 + x.skill / 100, boss: 1 + x.boss / 100, power: Math.round(a * dps * (1 + crit * (critd - 1)) * (1 + x.boss / 500 + x.skill / 500 + x.gold / 900) * 3 + h * .5) };
  }
  function passOf(s) { return Math.floor((s - 1) / D.STEPS); }                 // 0부터
  function stepOf(s) { return (s - 1) % D.STEPS + 1; }
  function info(s) { var p = passOf(s); return { pass: p % 12, lap: Math.floor(p / 12), step: stepOf(s), boss: stepOf(s) === D.STEPS, P: D.PASSES[p % 12] }; }
  function goldAt(s) { return TUNE.gold * Math.pow(TUNE.goldG, s - 1); }

  /* ---------- 싸움 ---------- */
  function battle(S) { var B = { log: [], foes: [], wave: 0, phase: "walk", t: 0, cds: {}, sk: {}, skT: {}, dance: 0, spirit: 0, spirited: 0, limit: 0, combo: 0, comboT: 0, uid: 1, tapT: 0, autoT: 0 }; D.ORDER.forEach(function (c) { B.cds[c] = .3 + D.ORDER.indexOf(c) * .13; B.sk[c] = 2; }); begin(S, B); return B; }
  function begin(S, B) { var st = stats(S); B.max = st.hp; B.hp = st.hp; B.wave = 0; B.foes = []; B.phase = "walk"; B.t = 1.1; B.limit = 0; B.stage = S.stage; B.log.push({ t: "stage", s: S.stage }); }
  // 적은 고개마다 곱으로 세진다. 뒤로 갈수록 벽이 너무 높지 않게 살짝 눕힌다
  function rise(g, s) { var k = TUNE.bend; return s <= k ? Math.pow(g, s - 1) : Math.pow(g, k - 1) * Math.pow(1 + (g - 1) * TUNE.soft, s - k); }
  function spawn(S, B) {
    var I = info(S.stage), n = I.boss ? 1 : Math.min(4, 2 + Math.floor(rnd() * 2) + (S.stage > 3 ? 1 : 0)), h = TUNE.hp * rise(TUNE.hpG, S.stage), a = TUNE.atk * rise(TUNE.atkG, S.stage); B.foes = [];
    for (var i = 0; i < n; i++) { var id = I.boss ? I.P.boss : I.P.foes[Math.floor(rnd() * I.P.foes.length)], F = D.FOES[id], hp = h * (I.boss ? TUNE.boss : F.hp); B.foes.push({ id: id, n: B.uid++, slot: i, hp: hp, max: hp, atk: a * (I.boss ? TUNE.bossAtk : F.atk), cd: 1 + i * .35 + rnd() * .5, every: I.boss ? 1.5 : 1.9, boss: I.boss, stun: 0, poison: 0, pd: 0, pt: 0 }); }
    if (I.boss) { B.limit = D.BOSS_TIME; B.log.push({ t: "boss", id: I.P.boss, name: I.P.title }); } B.log.push({ t: "wave" });
  }
  function alive(B) { return B.foes.filter(function (f) { return f.hp > 0; }); }
  function hit(S, B, f, mul, by, st, sure) {
    if (!f || f.hp <= 0) return; var c = sure || rnd() < st.crit, n = st.atk * mul * (c ? st.critd : 1) * (f.boss ? st.boss : 1) * (.92 + rnd() * .16); f.hp -= n; B.log.push({ t: "hit", f: f.n, n: n, crit: c, by: by });
    if (f.hp <= 0) { var I = info(S.stage), g = goldAt(S.stage) * (f.boss ? 12 : 1) * st.gold * (B.dance > 0 ? 2 : 1); S.gold += g; S.count.kill++; B.log.push({ t: "die", f: f.n, id: f.id, gold: g, boss: f.boss }); if (!f.boss && rnd() < TUNE.drop) { S.sacks++; B.log.push({ t: "sack", f: f.n }); } if (f.boss) { S.sacks += 5; if (S.stage === S.best || rnd() < TUNE.bossPiece) piece(S, B, I.pass, f.n, S.stage === S.best); } else if (rnd() < TUNE.piece) piece(S, B, I.pass, f.n); }
  }
  /* ---------- 병풍 조각 ---------- */
  function lack(S, p) { var l = [], i; for (i = 0; i < 6; i++) if (!(S.folds[p] >> i & 1)) l.push(i); return l; }
  // 이미 있는 조각이 또 나오면 먹이 된다. 우두머리를 처음 이기면 꼭 없는 조각이 나온다
  function piece(S, B, p, n, sure) { var l = lack(S, p), i = sure && l.length ? l[Math.floor(rnd() * l.length)] : Math.floor(rnd() * 6), fresh = l.indexOf(i) >= 0; S.count.piece++; if (fresh) S.folds[p] |= 1 << i; else S.ink++; B.log.push({ t: "piece", p: p, i: i, dup: !fresh, f: n, full: fresh && S.folds[p] === 63 }); }
  function reached(S, p) { return passOf(S.best) >= p; }
  function brush(S, p) { var l = lack(S, p); if (!l.length || S.ink < D.INK_COST || !reached(S, p)) return false; S.ink -= D.INK_COST; S.folds[p] |= 1 << l[Math.floor(rnd() * l.length)]; return true; }
  function canVisit(S, p) { return p >= 0 && p < 12 && passOf(S.best) > p; }
  // 넘은 고개로 돌아가 1판부터 10판까지 되풀이한다
  function visit(S, B, p) { if (!canVisit(S, p)) return false; S.visit = p; S.stage = p * D.STEPS + 1; begin(S, B); return true; }
  function mulOf(S, c) { return D.CLASSES[c].mul * (1 + .15 * (S.party[c] - 1)); }
  function strike(S, B, c, st) {
    var C = D.CLASSES[c], l = alive(B); if (!l.length) return; B.log.push({ t: "act", c: c, f: l[0].n });
    if (C.all) l.forEach(function (f) { hit(S, B, f, mulOf(S, c), c, st); }); else hit(S, B, c === "gungsu" ? l[Math.floor(rnd() * l.length)] : l[0], mulOf(S, c), c, st);
    if (C.heal) heal(B, B.max * C.heal * (1 + .06 * (S.party[c] - 1)));
  }
  function heal(B, n) { var b = B.hp; B.hp = Math.min(B.max, B.hp + n); if (B.hp - b > B.max * .01) B.log.push({ t: "heal", n: B.hp - b }); }
  function cdOf(c) { return D.CLASSES[c].skill.cd; }
  // 기술. 직접 누르면 30% 더 세다
  function skill(S, B, c, byHand) {
    if (!S.party[c] || B.sk[c] > 0 || B.phase !== "fight") return false; var l = alive(B), st = stats(S), k = (1 + .15 * (S.party[c] - 1)) * st.skill * (byHand ? 1.3 : 1); if (!l.length) return false; B.sk[c] = cdOf(c); S.count.skill++; B.log.push({ t: "skill", c: c, hand: !!byHand, f: l[0].n });
    if (c === "musa") hit(S, B, l[0], 7 * k, "skill", st, true); else if (c === "gungsu") for (var i = 0; i < 3; i++) l.forEach(function (f) { hit(S, B, f, 1.5 * k, "skill", st); });
    else if (c === "dosa") { var t = l.slice().sort(function (a, b) { return b.hp - a.hp; })[0]; hit(S, B, t, 9 * k, "skill", st, true); l.forEach(function (f) { f.stun = Math.max(f.stun, f.boss ? 1.5 : 2.5); }); }
    else if (c === "uiwon") { heal(B, B.max * .35 * Math.min(1.6, k)); l.forEach(function (f) { f.poison = 6; f.pd = 1.1 * k; f.pt = .5; }); } else B.dance = 8 * (byHand ? 1.3 : 1);
    return true;
  }
  // 화면 두드리기: 나도 한 대 때리고, 신명이 찬다
  function tap(S, B) {
    if (B.phase !== "fight" || B.tapT > 0) return null; var l = alive(B); if (!l.length) return null; B.tapT = .07; S.count.tap++; B.combo++; B.comboT = 1.2; var st = stats(S), f = l[0]; hit(S, B, f, .3 * (1 + Math.min(1, B.combo / 60)), "tap", st);
    if (B.spirited <= 0) { B.spirit = Math.min(1, B.spirit + 1 / 45); if (B.spirit >= 1) { B.spirit = 0; B.spirited = 8; S.count.spirit++; B.log.push({ t: "spirit" }); } } return f;
  }
  function step(S, B, dt) {
    S.time += dt; var st = stats(S), k; if (Math.abs(st.hp - B.max) > .5) { B.hp *= st.hp / B.max; B.max = st.hp; }
    B.tapT = Math.max(0, B.tapT - dt); B.autoT = Math.max(0, B.autoT - dt); B.dance = Math.max(0, B.dance - dt); B.spirited = Math.max(0, B.spirited - dt); if (B.comboT > 0) { B.comboT -= dt; if (B.comboT <= 0) B.combo = 0; }
    for (k in B.sk) B.sk[k] = Math.max(0, B.sk[k] - dt);
    if (B.phase === "walk") { B.t -= dt; if (B.t <= 0) { spawn(S, B); B.phase = "come"; B.t = .7; } return; } if (B.phase === "come") { B.t -= dt; if (B.t <= 0) B.phase = "fight"; return; }
    if (B.phase === "rest") { B.t -= dt; if (B.t <= 0) begin(S, B); return; }
    var fast = (B.dance > 0 ? 1.5 : 1) * (B.spirited > 0 ? 2 : 1);
    D.ORDER.forEach(function (c) { if (!S.party[c]) return; B.cds[c] -= dt * fast; if (B.cds[c] <= 0) { B.cds[c] += D.CLASSES[c].every; if (B.cds[c] < 0) B.cds[c] = .1; strike(S, B, c, st); } if (S.auto && B.sk[c] <= 0 && B.autoT <= 0 && skill(S, B, c, false)) B.autoT = .7; });
    B.foes.forEach(function (f) {
      if (f.hp <= 0) return; if (f.poison > 0) { f.poison -= dt; f.pt -= dt; if (f.pt <= 0) { f.pt += .6; hit(S, B, f, f.pd, "poison", st); if (f.hp <= 0) return; } } if (f.stun > 0) { f.stun -= dt; return; }
      f.cd -= dt; if (f.cd <= 0) { f.cd = f.every; var n = f.atk * (.9 + rnd() * .2); B.hp -= n; B.log.push({ t: "ouch", f: f.n, n: n }); }
    });
    if (B.limit > 0) B.limit -= dt;
    if (B.hp <= 0 || (info(S.stage).boss && B.limit <= 0 && alive(B).length)) return lose(S, B);
    if (!alive(B).length) { B.wave++; if (info(S.stage).boss || B.wave >= 3) clear(S, B); else { heal(B, B.max * .12); B.phase = "walk"; B.t = .9; B.log.push({ t: "go" }); } }
  }
  function lose(S, B) { var I = info(S.stage); B.log.push({ t: "lose", time: B.hp > 0, boss: I.boss }); if (S.visit >= 0) { S.stage = Math.max(S.visit * D.STEPS + 1, S.stage - 1); B.hp = Math.max(0, B.hp); B.phase = "rest"; B.t = 1.6; return; } S.push = false; S.fail = stats(S).power; S.stage = Math.max(1, S.stage - 1); if (info(S.stage).boss && S.stage > 1) S.stage--; B.hp = Math.max(0, B.hp); B.phase = "rest"; B.t = 1.6; }
  function clear(S, B) {
    var I = info(S.stage), first = S.stage === S.best; B.log.push({ t: "clear", s: S.stage, first: first, boss: I.boss });
    if (first) { S.best++; if (I.boss) { S.rice += 10 + 4 * passOf(S.stage); B.log.push({ t: "passed", pass: I.pass, lap: I.lap }); if (I.pass === 11) S.done = true; if (I.lap === 0 && D.JOIN[I.pass + 1] !== undefined) join(S, B); } else if (I.step === 5) S.rice += 4; }
    if (S.visit >= 0) S.stage = I.boss ? S.visit * D.STEPS + 1 : S.stage + 1; else if (S.push) S.stage = Math.min(S.best, S.stage + 1); else if (stats(S).power > S.fail * 1.12) { S.push = true; S.stage = S.best; } B.phase = "rest"; B.t = I.boss ? 1.4 : .5;
  }
  function join(S, B) { var c = D.ORDER.filter(function (k) { return !S.party[k]; })[0]; if (c) { S.party[c] = 1; B.sk[c] = 1; B.log.push({ t: "join", c: c }); } }
  function challenge(S, B) { S.visit = -1; S.push = true; S.stage = S.best; begin(S, B); }

  /* ---------- 보따리 ---------- */
  function odds(l) { var w = [Math.max(6, 74 - 6.2 * l), 22 + 1.2 * l, 3.4 + 2.6 * l, l < 4 ? 0 : (l - 3) * 1.1, l < 8 ? 0 : (l - 7) * .35], s = w.reduce(function (a, b) { return a + b; }, 0); return w.map(function (x) { return x / s; }); }
  function sackCost(l) { return 400 * Math.pow(4.2, l - 1); }
  function open(S) {
    if (S.sacks < 1) return null; S.sacks--; S.count.open++; var ks = Object.keys(D.SLOTS), k = ks[Math.floor(rnd() * ks.length)]; if (S.count.open <= 5) { var none = ks.filter(function (x) { return !S.gear[x]; }); if (none.length) k = none[0]; }
    var o = odds(S.sackLv), v = rnd(), g = 0; while (g < 4 && v > o[g]) { v -= o[g]; g++; } if (S.count.open === 3) g = Math.max(g, 1);
    var it = { slot: k, g: g, lv: Math.max(1, S.best - Math.floor(rnd() * 3)), q: .92 + rnd() * .16 }; if (g >= 2) { var sk = Object.keys(D.SUBS), x = sk[Math.floor(rnd() * sk.length)]; it.sub = x; it.sv = Math.round(D.SUBS[x].max * (.3 + .175 * g) * (.7 + rnd() * .3) * 10) / 10; } return it;
  }
  function gain(S, it) { return stats(S, it).power - stats(S).power; }
  function price(S, it) { return goldAt(it.lv) * 3 * D.GRADES[it.g].mul; }
  function wear(S, it) { var old = S.gear[it.slot]; S.gear[it.slot] = it; var g = old ? price(S, old) : 0; S.gold += g; return g; }
  function sell(S, it) { var g = price(S, it); S.gold += g; return g; }
  function upSack(S) { var c = sackCost(S.sackLv); if (S.sackLv >= 15 || S.gold < c) return false; S.gold -= c; S.sackLv++; return true; }

  /* ---------- 수련 · 동료 · 할 일 ---------- */
  function trainCost(S, k) { var T = D.TRAIN[k]; return T.cost * Math.pow(T.grow, S.train[k]); }
  function train(S, k) { var T = D.TRAIN[k], c = trainCost(S, k); if (S.gold < c || (T.max && S.train[k] >= T.max)) return false; S.gold -= c; S.train[k]++; S.count.train++; return true; }
  function allyCost(S, c) { return 4 + 3 * S.party[c]; }
  function ally(S, c) { if (!S.party[c]) return false; var n = allyCost(S, c); if (S.rice < n) return false; S.rice -= n; S.party[c]++; S.count.ally++; return true; }
  function quest(S) {
    var i = S.quest, q, need, r = 8; if (i < D.QUESTS.length) { q = D.QUESTS[i][0]; need = D.QUESTS[i][1]; r = 5 + Math.floor(i / 3); } else { var n = i - D.QUESTS.length, c = Math.floor(n / 4) + 1; q = ["stage", "open", "train", "skill"][n % 4]; need = q === "stage" ? 31 + c * 5 : q === "open" ? 25 + c * 40 : q === "train" ? 25 + c * 25 : 20 + c * 30; r = 8 + c; }
    var have = q === "stage" ? S.best : q === "sack" ? S.sackLv : S.count[q]; return { k: q, need: need, have: Math.min(have, need), ok: have >= need, rice: r, sacks: 3 };
  }
  function claim(S) { var q = quest(S); if (!q.ok) return null; S.rice += q.rice; S.sacks += q.sacks; S.quest++; return q; }
  window.GAME = { TUNE: TUNE, lack: lack, brush: brush, reached: reached, canVisit: canVisit, visit: visit, seed: function (f) { rnd = f; }, fresh: fresh, load: load, stats: stats, worth: worth, info: info, battle: battle, begin: begin, step: step, tap: tap, skill: skill, cdOf: cdOf, challenge: challenge, odds: odds, sackCost: sackCost, open: open, gain: gain, price: price, wear: wear, sell: sell, upSack: upSack, trainCost: trainCost, train: train, allyCost: allyCost, ally: ally, quest: quest, claim: claim, alive: alive };
})();
