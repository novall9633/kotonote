/* 싸움 규칙. 화면을 모르고, 운도 없다. 버튼에 적힌 숫자가 그대로 나온다.
   일어난 일은 log 에 차례대로 쌓고, 화면이 하나씩 꺼내 보여 준다. */
(function () {
  "use strict";
  var D = window.DATA;
  var BASE = { hp: 26, hpUp: 9.3, atk: 7, atkUp: 1.65 }; // 고개마다 적이 세지는 정도
  var WEAK = .7, TIRED = 14;                             // 힘빠짐 배율, 이 턴부터 적이 점점 사나워진다

  function create(run, id, pass, strong) {
    var f = D.FOES[id], hp = Math.round((BASE.hp + BASE.hpUp * pass) * f.hp * (strong ? 1.35 : 1));
    return { turn: 1, over: null, log: [], fed: 0, ate: false,
      hero: { cls: run.cls, hp: run.hp, max: run.max, atk: run.atk, en: Math.min(run.maxEn, D.CLASSES[run.cls].en + run.extra), maxEn: run.maxEn, ups: run.ups, tteok: run.tteok, coin: 0, block: 0, evade: false, counter: 0, buff: 0, weak: 0, aim: 0, mask: "smile", stole: 0, cd: {} },
      foe: { id: id, boss: !!f.boss, strong: !!strong, hp: hp, max: hp, atk: (BASE.atk + BASE.atkUp * pass) * f.atk * (strong ? 1.15 : 1), block: 0, poison: 0, weak: 0, stun: 0, grow: 0, i: 0 } };
  }
  function skill(cls, id) { return D.CLASSES[cls].skills.filter(function (s) { return s.id === id; })[0]; }
  function cost(b, s) { return s.cost - (s.less && b.hero.ups[s.id] ? s.less : 0); }

  function tools(b, s) {
    var h = b.hero, f = b.foe, say = function (o) { b.log.push(o); };
    var a = { hero: h, foe: f, up: !!(s && h.ups[s.id]),
      d: function (m) { return Math.round(h.atk * m * (1 + .3 * h.buff) * (h.cls === "gwangdae" && h.mask === "smile" ? 1.4 : 1) * (h.weak ? WEAK : 1)); },
      b: function (m) { return Math.round(h.atk * m); }, h: function (m) { return Math.round(h.atk * m); },
      hit: function (m, pierce, plus) {
        if (f.hp <= 0) return;
        var n = a.d(m) + (plus || 0), stop = pierce ? 0 : Math.min(f.block, n);
        f.block -= stop; f.hp = Math.max(0, f.hp - (n - stop)); say({ t: "foeHit", n: n - stop, stop: stop, by: s ? s.id : "counter" });
      },
      block: function (m) { h.block += a.b(m); say({ t: "block", who: "hero", n: h.block }); },
      heal: function (n) { n = Math.min(n, h.max - h.hp); h.hp += n; say({ t: "heal", who: "hero", n: n }); },
      energy: function (n) { h.en = Math.min(h.maxEn, h.en + n); },
      aim: function (n) { h.aim = Math.min(4, h.aim + n); },
      poison: function (n) { f.poison += n; say({ t: "note", who: "foe", text: "독 " + f.poison }); },
      weaken: function (n) { f.weak = Math.max(f.weak, n); say({ t: "note", who: "foe", text: "힘빠짐" }); },
      coin: function (n) { h.coin += n; say({ t: "note", who: "hero", text: "엽전 +" + n }); },
      note: function (who, text) { say({ t: "note", who: who, text: text }); } };
    return a;
  }
  function intent(b) {
    var f = b.foe, m = D.FOES[f.id].moves[f.i % D.FOES[f.id].moves.length];
    if (f.stun) return { type: "stun", text: "홀려서 쉰다" };
    var n = m[1] ? Math.round(f.atk * m[1] * (1 + f.grow * .18) * (f.weak ? WEAK : 1) * (1 + Math.max(0, b.turn - TIRED) * .12) * (b.hero.cls === "gwangdae" && b.hero.mask === "cry" ? .6 : 1)) : 0;
    var text = { hit: "공격 " + n, multi: "공격 " + n + " × " + m[2], charge: "힘을 모은다", big: "큰 공격 " + n, guard: "막기", curse: "저주를 건다", drain: "빨아먹기 " + n, grow: "커진다", steal: "떡 훔치기 " + n }[m[0]];
    return { type: m[0], n: n, times: m[2] || 1, text: text, attack: /hit|multi|big|drain|steal/.test(m[0]), mult: m[1] };
  }
  function strike(b, n) {
    var h = b.hero, stop = Math.min(h.block, n); h.block -= stop; h.hp = Math.max(0, h.hp - (n - stop));
    b.log.push({ t: "heroHit", n: n - stop, stop: stop }); return n - stop;
  }
  function foeTurn(b) {
    var f = b.foe, h = b.hero, a = tools(b);
    if (f.poison) { f.hp = Math.max(0, f.hp - f.poison); b.log.push({ t: "poison", n: f.poison }); f.poison--; if (!f.hp) return end(b, "win"); }
    var it = intent(b); f.block = 0;
    if (f.stun) { f.stun = 0; b.log.push({ t: "say", text: "적이 홀려서 멍하니 서 있다." }); }
    else {
      f.i++; b.log.push({ t: "foeMove", type: it.type, text: it.text });
      if (it.attack) {
        if (h.evade) b.log.push({ t: "note", who: "hero", text: "피했다!" });
        else {
          for (var i = 0; i < it.times && h.hp > 0; i++) { var took = strike(b, it.n); if (it.type === "drain" && took) { var up = Math.min(f.max - f.hp, took); f.hp += up; if (up) b.log.push({ t: "heal", who: "foe", n: up }); } }
          if (it.type === "steal" && h.tteok > 0 && h.hp > 0) { h.tteok--; b.log.push({ t: "note", who: "hero", text: "떡 −1" }); }
        }
        if (h.hp <= 0) return end(b, "lose");
        if (h.counter) { a.hit(h.counter); if (!f.hp) return end(b, "win"); }
      } else if (it.type === "guard") { f.block = Math.round(f.atk * it.mult); b.log.push({ t: "block", who: "foe", n: f.block }); }
      else if (it.type === "curse") { h.weak = 3; b.log.push({ t: "note", who: "hero", text: "힘빠짐" }); }
      else if (it.type === "grow") { f.grow++; b.log.push({ t: "note", who: "foe", text: "커졌다" }); }
    }
    b.turn++; b.ate = false;
    h.block = 0; h.evade = false; h.counter = 0; h.en = Math.min(h.maxEn, h.en + 1);
    if (h.weak) h.weak--; if (f.weak) f.weak--;
    Object.keys(h.cd).forEach(function (k) { if (h.cd[k]) h.cd[k]--; });
  }
  function end(b, how) { b.over = how; b.log.push({ t: "end", how: how }); }

  function can(b, s) { return !b.over && cost(b, s) <= b.hero.en && !b.hero.cd[s.id]; }
  function act(b, id) {
    var s = skill(b.hero.cls, id); if (!s || !can(b, s)) return false;
    b.hero.en -= cost(b, s); b.log.push({ t: "skill", id: id, name: s.name });
    if (s.cd) b.hero.cd[id] = s.cd + (s.free ? 0 : 1) - (s.quick && b.hero.ups[id] ? s.quick : 0);
    s.use(tools(b, s));
    if (!b.foe.hp) end(b, "win"); else if (!s.free) foeTurn(b);
    return true;
  }
  // 떡 먹기: 턴을 쓰지 않지만 한 턴에 하나만
  function canEat(b) { return !b.over && b.hero.tteok > 0 && !b.ate && b.hero.hp < b.hero.max; }
  function eat(b) { if (!canEat(b)) return false; b.hero.tteok--; b.ate = true; b.log.push({ t: "eat" }); tools(b).heal(Math.round(b.hero.max * .3)); return true; }
  // 떡 주기: 보통 적은 물러간다. 우두머리는 안 받고, 호랑이만 받아먹고 한 턴을 쉬는데 점점 더 달라고 한다
  function price(b) { return b.foe.id === "tiger" ? b.fed + 1 : b.foe.boss ? 0 : b.foe.strong ? 2 : 1; }
  function give(b) {
    var p = price(b); if (b.over || !p || b.hero.tteok < p) return false;
    b.hero.tteok -= p; b.log.push({ t: "give", n: p });
    if (b.foe.id === "tiger") { b.fed++; b.foe.stun = 1; b.log.push({ t: "say", text: "호랑이가 떡을 우물우물 씹는다. “하나 더 주면 안 잡아먹지.”" }); foeTurn(b); } else end(b, "peace");
    return true;
  }
  function copy(b) {
    var h = Object.assign({}, b.hero, { cd: Object.assign({}, b.hero.cd) });
    return Object.assign({}, b, { hero: h, foe: Object.assign({}, b.foe), log: [] });
  }
  window.BATTLE = { BASE: BASE, create: create, tools: tools, intent: intent, skill: skill, cost: cost, can: can, act: act, canEat: canEat, eat: eat, price: price, give: give, copy: copy };
})();
