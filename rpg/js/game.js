/* 규칙. 화면을 모른다. step(g, dt, 방향)만 부르면 한 판이 굴러가서 로봇도 놀 수 있다.
   일어난 일은 g.log에 쌓이고, 화면과 소리가 그것을 읽는다. */
(function () {
  "use strict";
  var D = window.DATA, TAU = Math.PI * 2;
  function create(cls, rnd, hard) {
    var C = D.CLASSES[cls], g = {
      cls: cls, hard: hard ? 1 : 0, rnd: rnd || Math.random, t: 0, pass: 0, state: "play", kills: 0, log: [], view: { w: 740, h: 460 },
      hero: { x: 0, y: 0, hp: C.hp, max: C.hp, face: 1, ax: 1, ay: 0, inv: 0, moving: false, spin: 0 },
      foes: [], shots: [], bullets: [], areas: [], marks: [], drops: [], timers: {}, w: {}, p: {}, lv: 1, xp: 0, need: 6, owed: 0, choices: [], ult: 0, ulting: null, spawn: 0, boss: null, charm: 0, uid: 1, dealt: {}, hurt: 0
    };
    g.w[C.own] = 1; enter(g, 1); return g;
  }
  function P(g, k) { return g.p[k] || 0; }
  function might(g) { return D.CLASSES[g.cls].might * (1 + .12 * P(g, "power")); }
  function cool(g) { return 1 / (1 + .09 * P(g, "hand")); }
  function area(g) { return 1 + .12 * P(g, "wide"); }
  function speed(g) { return D.CLASSES[g.cls].spd * (1 + .08 * P(g, "shoe")); }
  function magnet(g) { return 62 * (1 + .4 * P(g, "pouch")); }
  function tough(g) { var m = g.t / 60; return 1 + .32 * m + .11 * m * m; }

  /* ---------- 고개와 적 ---------- */
  function enter(g, n) {
    g.pass = n; var W = D.PASSES[n - 1]; g.log.push({ t: "pass", n: n });
    if (W.ring) ring(g, W.ring, 14 + n); if (W.elite) add(g, W.elite); if (W.boss) { g.boss = add(g, W.boss); g.log.push({ t: "boss", id: W.boss, say: D.FOES[W.boss].say }); }
  }
  function edge(g) { var a = g.rnd() * TAU, r = Math.hypot(g.view.w, g.view.h) / 2 + 46; return { x: g.hero.x + Math.cos(a) * r, y: g.hero.y + Math.sin(a) * r }; }
  function add(g, id, at) {
    var F = D.FOES[id], p = at || edge(g), hp = Math.round(F.hp * (F.boss ? 1 : tough(g)) * (1 + .4 * g.hard));
    var f = { id: id, n: g.uid++, x: p.x, y: p.y, hp: hp, max: hp, r: F.r, spd: F.spd * (.92 + g.rnd() * .16), dmg: F.dmg * (1 + g.t / 60 * .07) * (1 + .3 * g.hard), kx: 0, ky: 0, hit: 0, slow: 0, cd: 1.5 + g.rnd() * 2.5, mode: "walk", mt: 0, grow: 0, hitBy: {}, face: 1, age: 0, rage: 0 };
    g.foes.push(f); return f;
  }
  function ring(g, id, n) { var r = Math.min(330, Math.hypot(g.view.w, g.view.h) / 2 + 20); for (var i = 0; i < n; i++) { var a = i / n * TAU; add(g, id, { x: g.hero.x + Math.cos(a) * r, y: g.hero.y + Math.sin(a) * r }); } g.log.push({ t: "ring" }); }
  function weighted(g, mix) { var s = 0, k; for (k in mix) s += mix[k]; var v = g.rnd() * s; for (k in mix) { v -= mix[k]; if (v <= 0) return k; } return k; }
  function spawner(g, dt) {
    var W = D.PASSES[g.pass - 1]; g.spawn += W.rate * dt * (1 + .2 * g.hard) * (1 + Math.max(0, g.t - 390) / 120);
    while (g.spawn >= 1) { g.spawn--; if (g.foes.length < W.max) { var id = weighted(g, W.mix), p = edge(g), n = id === "wolf" && g.rnd() < .3 ? 3 : 1; while (n--) add(g, id, { x: p.x + g.rnd() * 40, y: p.y + g.rnd() * 40 }); } }
  }
  function inView(g, o, m) { return Math.abs(o.x - g.hero.x) < g.view.w / 2 + (m || 0) && Math.abs(o.y - g.hero.y) < g.view.h / 2 + (m || 0); }
  function near(g, x, y, max, skip) { var b = null, bd = max * max; g.foes.forEach(function (f) { if (skip && skip.indexOf(f) >= 0) return; var d = (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y); if (d < bd) { bd = d; b = f; } }); return b; }

  /* ---------- 때리기 ---------- */
  function strike(g, f, n, by, push, ox, oy) {
    if (f.hp <= 0) return; if (g.charm > 0) n *= 2;
    n = Math.max(1, Math.round(n * (by === "ult" ? 1 + g.lv * .05 : 1) * might(g) * (.9 + g.rnd() * .2)));
    g.dealt[by] = (g.dealt[by] || 0) + Math.min(n, f.hp); f.hp -= n; f.hit = .12;
    if (push) { var F = D.FOES[f.id], dx = f.x - (ox === undefined ? g.hero.x : ox), dy = f.y - (oy === undefined ? g.hero.y : oy), d = Math.hypot(dx, dy) || 1, k = push * (F.boss ? .05 : F.heavy ? .35 : 1); f.kx += dx / d * k; f.ky += dy / d * k; }
    g.log.push({ t: "hit", x: f.x, y: f.y, n: n, by: by }); if (f.hp <= 0) kill(g, f);
  }
  function kill(g, f) {
    var F = D.FOES[f.id]; g.kills++; if (!g.ulting) g.ult = Math.min(1, g.ult + (F.boss || F.elite ? .3 : .0085)); g.log.push({ t: "die", x: f.x, y: f.y, id: f.id, boss: !!F.boss, face: f.face, grow: f.grow });
    if (g.cls === "uiwon" && g.w.fog >= D.MAXW) heal(g, .5, true);
    if (F.xp) coin(g, f.x, f.y, F.xp);
    if (F.boss) {
      if (f.id === "tiger") { g.foes.forEach(function (o) { if (o !== f && o.hp > 0) { o.hp = 0; g.log.push({ t: "die", x: o.x, y: o.y, id: o.id, face: o.face, grow: o.grow }); } }); g.foes = []; g.boss = null; g.bullets = []; g.marks = []; g.state = "win"; g.log.push({ t: "win" }); return; }
      g.boss = null; g.owed += 2; heal(g, g.hero.max * .3); g.drops.forEach(function (d) { d.pull = true; }); g.bullets = []; g.marks = [];
    } else if (F.elite) { drop(g, f.x, f.y, "cake"); g.owed++; }
    else { var r = g.rnd(); if (r < .014) drop(g, f.x, f.y, "cake"); else if (r < .018) drop(g, f.x, f.y, "bag"); }
  }
  function coin(g, x, y, v) { if (g.drops.length > 260) { var o = g.drops[Math.floor(g.rnd() * g.drops.length)]; if (o.k === "coin") { o.v += v; return; } } g.drops.push({ k: "coin", v: v, x: x, y: y, pull: false, s: 0 }); }
  function drop(g, x, y, k) { g.drops.push({ k: k, v: 0, x: x + 8, y: y + 6, pull: false, s: 0 }); }
  function heal(g, n, quiet) { var h = g.hero, b = h.hp; h.hp = Math.min(h.max, h.hp + n); if (!quiet && h.hp - b >= 1) g.log.push({ t: "heal", n: Math.round(h.hp - b) }); }
  function wound(g, n) {
    var h = g.hero; if (h.inv > 0 || h.spin > 0 || g.state !== "play") return; h.hp -= n; h.inv = .5; g.hurt += n; g.log.push({ t: "hurt", n: Math.round(n) });
    if (h.hp <= 0) { h.hp = 0; g.state = "over"; g.log.push({ t: "over" }); }
  }
  function around(g, x, y, r, fn) { for (var i = g.foes.length - 1; i >= 0; i--) { var f = g.foes[i]; if (!f || f.hp <= 0) continue; var dx = f.x - x, dy = f.y - y, R = r + f.r; if (dx * dx + dy * dy < R * R) fn(f, dx, dy); } }

  /* ---------- 무기 ---------- */
  var FIRE = {
    sword: { every: function (l) { return l > 5 ? .8 : 1.02; }, go: function (g, l) {
      var h = g.hero, t = near(g, h.x, h.y, 170), a = t ? Math.atan2(t.y - h.y, t.x - h.x) : Math.atan2(h.ay, h.ax), r = (90 + 7 * l) * area(g), full = l > 5, dmg = 17 + 7.5 * l;
      cut(g, a, r, full ? Math.PI : 1.15, dmg); if (!full && l >= 3) cut(g, a + Math.PI, r * .85, 1, dmg * .8);
      if (full) g.areas.push({ k: "late", life: .22, go: function () { cut(g, a + 1, r * 1.1, Math.PI, dmg); } });
    } },
    bow: { every: function () { return .78; }, go: function (g, l) {
      var h = g.hero, t = near(g, h.x, h.y, 420); if (!t) return false; var a = Math.atan2(t.y - h.y, t.x - h.x), n = l > 5 ? 5 : 1 + Math.floor(l / 2);
      for (var i = 0; i < n; i++) shot(g, "arrow", a + (i - (n - 1) / 2) * .13, 430, 1.1, 14 + 5.5 * l, l > 5 ? 99 : 1 + Math.ceil(l / 2), 7, { fire: l > 5, push: 90 });
      g.log.push({ t: "shoot", by: "bow" });
    } },
    talisman: { every: function (l) { return l > 5 ? .8 : 1.1; }, go: function (g, l) {
      var h = g.hero, n = 1 + Math.floor(l / 2), used = [], i, t; if (!near(g, h.x, h.y, 420)) return false;
      for (i = 0; i < n; i++) { t = near(g, h.x, h.y, 420, used) || used[0]; used.push(t); shot(g, "paper", Math.atan2(t.y - h.y, t.x - h.x) + (g.rnd() - .5), 250, 1.8, 15 + 6 * l, 1, 8, { seek: t, boom: (36 + 4 * l) * (l > 5 ? 1.55 : 1) * area(g) }); }
      g.log.push({ t: "shoot", by: "talisman" });
    } },
    fog: { every: function () { return .4; }, go: function (g, l) { around(g, g.hero.x, g.hero.y, fogR(g), function (f) { f.slow = .5; strike(g, f, 5 + 2.1 * l, "fog", 0); }); } },
    fan: { every: function () { return 1.3; }, go: function (g, l) {
      var h = g.hero, t = near(g, h.x, h.y, 300), a = t ? Math.atan2(t.y - h.y, t.x - h.x) : Math.atan2(h.ay, h.ax), n = l > 5 ? 6 : 1 + Math.floor(l / 2);
      for (var i = 0; i < n; i++) shot(g, "fan", l > 5 ? a + i / n * TAU : a + (i - (n - 1) / 2) * .5, 330, 3, 14 + 6 * l, 999, 15 * area(g), { back: .5 + .03 * l, push: 60 });
      g.log.push({ t: "shoot", by: "fan" });
    } },
    beans: { every: function () { return 1.6; }, go: function (g, l) { var n = 5 + l, o = g.rnd() * TAU; for (var i = 0; i < n; i++) shot(g, "bean", o + i / n * TAU, 300, .55, 8 + 3 * l, l > 3 ? 2 : 1, 5, { push: 70 }); g.log.push({ t: "shoot", by: "beans" }); } },
    magpie: { every: function () { return .05; }, go: function (g, l) { birds(g).forEach(function (b) { around(g, b.x, b.y, 12, function (f) { if ((f.hitBy.magpie || 0) > g.t) return; f.hitBy.magpie = g.t + .45; strike(g, f, 9 + 3.4 * l, "magpie", 70); }); }); } },
    bolt: { every: function (l) { return 1.9 - .1 * l; }, go: function (g, l) { var c = g.foes.filter(function (f) { return inView(g, f, -10); }); if (!c.length) return false; for (var i = 0, n = 1 + Math.floor(l / 2); i < n; i++) zap(g, c[Math.floor(g.rnd() * c.length)], 24 + 9 * l, 34 * area(g), "bolt"); } },
    totem: { every: function () { return 5; }, go: function (g, l) { g.areas.push({ k: "totem", x: g.hero.x, y: g.hero.y, r: (72 + 6 * l) * area(g), life: 4.6, tick: 0, every: .5, dmg: 8 + 3.4 * l, by: "totem" }); } },
    drum: { every: function () { return 2.6; }, go: function (g, l) { var r = (92 + 10 * l) * area(g); g.log.push({ t: "drum", x: g.hero.x, y: g.hero.y, r: r }); around(g, g.hero.x, g.hero.y, r, function (f) { strike(g, f, 10 + 4 * l, "drum", 260); }); } }
  };
  function fogR(g) { var l = g.w.fog || 0; return (58 + 8 * l) * (l > 5 ? 1.3 : 1) * area(g); }
  function birds(g) { var l = g.w.magpie || 0, n = 1 + Math.floor(l / 2), out = []; for (var i = 0; i < n && l; i++) { var a = g.t * 2.9 + i / n * TAU; out.push({ x: g.hero.x + Math.cos(a) * 78 * area(g), y: g.hero.y + Math.sin(a) * 78 * area(g), a: a }); } return out; }
  function cut(g, a, r, half, dmg) { var h = g.hero; g.log.push({ t: "slash", x: h.x, y: h.y, a: a, r: r, half: half }); around(g, h.x, h.y, r, function (f, dx, dy) { var d = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - a), Math.cos(Math.atan2(dy, dx) - a))); if (d < half + .15 || dx * dx + dy * dy < 900) strike(g, f, dmg, "sword", 150); }); }
  function shot(g, k, a, v, life, dmg, pierce, r, o) { var s = { k: k, x: g.hero.x, y: g.hero.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v: v, life: life, dmg: dmg, pierce: pierce, r: r, seen: {}, age: 0 }; for (var q in o) s[q] = o[q]; g.shots.push(s); }
  function zap(g, f, dmg, r, by) { g.log.push({ t: "bolt", x: f.x, y: f.y }); around(g, f.x, f.y, r, function (o) { strike(g, o, dmg, by, 0); }); }
  function boom(g, x, y, r, dmg, by) { g.log.push({ t: "boom", x: x, y: y, r: r }); around(g, x, y, r, function (f) { strike(g, f, dmg, by, 80, x, y); }); }
  function shots(g, dt) {
    var h = g.hero;
    g.shots = g.shots.filter(function (s) {
      s.age += dt; s.life -= dt;
      if (s.seek) { if (s.seek.hp <= 0) s.seek = near(g, s.x, s.y, 260); if (s.seek) { var a = Math.atan2(s.seek.y - s.y, s.seek.x - s.x), k = Math.min(1, dt * 7); s.vx += (Math.cos(a) * s.v - s.vx) * k; s.vy += (Math.sin(a) * s.v - s.vy) * k; } }
      if (s.back && s.age > s.back) { if (!s.ret) { s.ret = true; s.seen = {}; } var dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1; if (d < 20) return false; s.vx += (dx / d * 420 - s.vx) * Math.min(1, dt * 6); s.vy += (dy / d * 420 - s.vy) * Math.min(1, dt * 6); }
      s.x += s.vx * dt; s.y += s.vy * dt; var dead = false;
      around(g, s.x, s.y, s.r, function (f) {
        if (dead || s.seen[f.n]) return; s.seen[f.n] = 1;
        if (s.boom) { dead = true; boom(g, s.x, s.y, s.boom, s.dmg, "talisman"); return; }
        strike(g, f, s.dmg, s.k === "arrow" ? "bow" : s.k === "bean" ? "beans" : "fan", s.push || 0, s.x - s.vx, s.y - s.vy);
        if (s.fire && !s.lit) { s.lit = true; boom(g, s.x, s.y, 44 * area(g), s.dmg * .5, "bow"); }
        if (--s.pierce <= 0) dead = true;
      });
      return !dead && s.life > 0;
    });
  }
  function areas(g, dt) {
    var list = g.areas; g.areas = [];
    list.forEach(function (a) {
      a.life -= dt; if (a.k === "late") { if (a.life <= 0) a.go(); else g.areas.push(a); return; }
      a.tick -= dt; if (a.tick <= 0) { a.tick += a.every; around(g, a.x, a.y, a.r, function (f) { if (a.by === "ult") f.slow = .6; strike(g, f, a.dmg, a.by, a.k === "totem" ? 30 : 0, a.x, a.y); }); g.log.push({ t: "pulse", x: a.x, y: a.y, r: a.r, k: a.k }); }
      if (a.life > 0) g.areas.push(a);
    });
  }

  /* ---------- 필살기 ---------- */
  function ult(g) {
    if (g.state !== "play" || g.ult < 1 || g.ulting) return false; var h = g.hero; g.ult = 0; g.log.push({ t: "ult", cls: g.cls });
    if (g.cls === "musa") { h.spin = 3; g.ulting = { t: 3, tick: 0 }; }
    else if (g.cls === "gungsu") g.ulting = { t: 2.4, tick: 0 };
    else if (g.cls === "dosa") { g.foes.filter(function (f) { return inView(g, f, 20); }).forEach(function (f) { g.log.push({ t: "bolt", x: f.x, y: f.y }); f.stun = 1.2; strike(g, f, D.FOES[f.id].boss ? 260 : 120, "ult", 0); }); }
    else if (g.cls === "uiwon") { heal(g, h.max * .3); g.areas.push({ k: "cloud", x: h.x, y: h.y, r: 215 * area(g), life: 5, tick: 0, every: .4, dmg: 11, by: "ult" }); }
    else { g.charm = 4; g.ulting = { t: 4, tick: 9 }; }
    return true;
  }
  function ulting(g, dt) {
    var u = g.ulting; if (!u) return; u.t -= dt; u.tick -= dt; var h = g.hero;
    if (u.tick <= 0 && g.cls === "musa") { u.tick += .16; around(g, h.x, h.y, 112 * area(g), function (f) { strike(g, f, 21, "ult", 60); }); }
    if (u.tick <= 0 && g.cls === "gungsu") { u.tick += .05; var c = g.foes.filter(function (f) { return inView(g, f, 0); }), f = c[Math.floor(g.rnd() * c.length)], x = f ? f.x : h.x + (g.rnd() - .5) * g.view.w, y = f ? f.y : h.y + (g.rnd() - .5) * g.view.h; g.log.push({ t: "rain", x: x, y: y }); around(g, x, y, 32, function (o) { strike(g, o, 34, "ult", 0); }); }
    if (u.t <= 0) g.ulting = null;
  }

  /* ---------- 적의 움직임 ---------- */
  function bullet(g, x, y, a, v, dmg, k) { g.bullets.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 7, life: 4.5, dmg: dmg, k: k }); }
  function mark(g, x, y, r, wait, dmg, o) { var m = { x: x, y: y, r: r, wait: wait, full: wait, dmg: dmg }; for (var k in o) m[k] = o[k]; g.marks.push(m); return m; }
  function foes(g, dt) {
    var h = g.hero, far = Math.hypot(g.view.w, g.view.h) / 2 + 190, cell = 44, map = {}, i, f, k;
    for (i = 0; i < g.foes.length; i++) { f = g.foes[i]; k = Math.floor(f.x / cell) + "," + Math.floor(f.y / cell); (map[k] = map[k] || []).push(f); }
    g.foes.forEach(function (f) {
      if (f.hp <= 0) return; var F = D.FOES[f.id], dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy) || 1, v = f.spd, ux = dx / d, uy = dy / d; f.age += dt; f.hit = Math.max(0, f.hit - dt);
      if (d > far) { var p = edge(g); f.x = p.x; f.y = p.y; f.mode = "walk"; return; }
      f.x += f.kx * dt * 4; f.y += f.ky * dt * 4; var dk = Math.exp(-dt * 11); f.kx *= dk; f.ky *= dk;
      if (g.charm > 0 && !(F.boss && g.charm < 2.4)) return; if (f.stun > 0) { f.stun -= dt; return; }
      if (f.slow > 0) { f.slow -= dt; v *= F.boss ? .9 : .68; }
      if (Math.abs(dx) > 4 && f.mode !== "dash") f.face = dx < 0 ? 1 : -1;
      if (F.kind === "boss") v = boss(g, f, dt, d, ux, uy, v);
      else if (F.kind === "dash") { f.cd -= dt; if (f.mode === "walk" && f.cd <= 0 && d < 250 && d > 60) { f.mode = "aim"; f.mt = .65; f.dx = ux; f.dy = uy; } if (f.mode === "aim") { v = 0; f.mt -= dt; if (f.mt <= 0) { f.mode = "dash"; f.mt = .7; } } else if (f.mode === "dash") { f.mt -= dt; ux = f.dx; uy = f.dy; v = F.elite ? 330 : 270; if (f.mt <= 0) { f.mode = "walk"; f.cd = 3 + g.rnd() * 2; } } }
      else if (F.kind === "shoot") { f.cd -= dt; if (d < 130) v *= .35; if (f.cd <= 0 && inView(g, f, -8)) { f.cd = 3.6 + g.rnd() * 1.6; bullet(g, f.x, f.y, Math.atan2(dy, dx), 120, f.dmg * .9, f.id === "drowned" ? "water" : "soul"); } }
      else if (F.kind === "grow" && f.grow < 1) { f.grow = Math.min(1, f.grow + dt * .09); f.r = F.r * (1 + f.grow * .8); }
      f.x += ux * v * dt; f.y += uy * v * dt;
      if (!F.boss) { var cx = Math.floor(f.x / cell), cy = Math.floor(f.y / cell); for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var L = map[(cx + a) + "," + (cy + b)]; if (L) for (var j = 0; j < L.length && j < 8; j++) { var o = L[j]; if (o === f || o.hp <= 0) continue; var ox = f.x - o.x, oy = f.y - o.y, R = (f.r + o.r) * .82, q = ox * ox + oy * oy; if (q < R * R && q > .01) { q = Math.sqrt(q); var m = (R - q) * .18; f.x += ox / q * m; f.y += oy / q * m; } } } }
      if (d < f.r + 11 && h.inv <= 0) wound(g, f.mode === "dash" ? f.dmg * 1.3 : f.dmg);
    });
    g.foes = g.foes.filter(function (f) { return f.hp > 0; });
  }
  function boss(g, f, dt, d, ux, uy, v) {
    var h = g.hero, low = f.hp < f.max * .5, i, a; f.cd -= dt;
    if (f.mode === "leap") { f.mt -= dt; var k = 1 - f.mt / f.air; f.x = f.sx + (f.tx - f.sx) * k; f.y = f.sy + (f.ty - f.sy) * k; f.lift = Math.sin(k * Math.PI) * 70; if (f.mt <= 0) { f.mode = "rest"; f.mt = low ? .5 : .8; f.lift = 0; } return 0; }
    if (f.mode === "rest") { f.mt -= dt; if (f.mt <= 0) f.mode = "walk"; return 0; }
    if (f.mode === "roar") { f.mt -= dt; if (f.mt <= 0) { f.mode = "rest"; f.mt = .5; var n = f.id === "tiger" ? (low ? 20 : 15) : f.id === "gumiho" ? 9 : 10, base = Math.atan2(uy, ux); for (i = 0; i < n; i++) bullet(g, f.x, f.y, f.id === "gumiho" ? base + (i - (n - 1) / 2) * .22 : base + i / n * TAU, f.id === "gumiho" ? 165 : 130, f.dmg * .7, f.id === "gumiho" ? "fox" : "soul"); g.log.push({ t: "roar", x: f.x, y: f.y }); } return 0; }
    if (f.cd <= 0) {
      f.cd = (low ? 2.3 : 3.2) + g.rnd(); f.turn = (f.turn || 0) + 1;
      if (f.id === "tiger" && f.turn % 4 === 0) { for (i = 0; i < 5; i++) { a = i / 5 * TAU; add(g, "wolf", { x: f.x + Math.cos(a) * 60, y: f.y + Math.sin(a) * 60 }); } g.log.push({ t: "say", text: "애들아, 떡 냄새다!" }); }
      if (f.turn % 2) { f.mode = "leap"; f.air = .85; f.mt = .85; f.sx = f.x; f.sy = f.y; var lead = low ? 34 : 0; f.tx = h.x + (h.moving ? h.ax * lead : 0); f.ty = h.y + (h.moving ? h.ay * lead : 0); mark(g, f.tx, f.ty, f.id === "tiger" ? 84 : 70, .85, f.dmg * 1.2); }
      else { f.mode = "roar"; f.mt = .7; }
      return 0;
    }
    return v;
  }
  function hazards(g, dt) {
    var h = g.hero;
    g.bullets = g.bullets.filter(function (b) { if (g.charm <= 0) { b.x += b.vx * dt; b.y += b.vy * dt; } b.life -= dt; if (Math.hypot(b.x - h.x, b.y - h.y) < b.r + 9 && h.inv <= 0 && h.spin <= 0) { wound(g, b.dmg); return false; } return b.life > 0; });
    g.marks = g.marks.filter(function (m) { m.wait -= dt; if (m.wait > 0) return true; g.log.push({ t: "slam", x: m.x, y: m.y, r: m.r }); if (Math.hypot(m.x - h.x, m.y - h.y) < m.r + 6) wound(g, m.dmg); return false; });
  }
  function drops(g, dt) {
    var h = g.hero, M = magnet(g);
    g.drops = g.drops.filter(function (d) {
      var dx = h.x - d.x, dy = h.y - d.y, q = Math.hypot(dx, dy) || 1; if (q < M) d.pull = true;
      if (d.pull) { d.s = Math.min(620, d.s + 1100 * dt); d.x += dx / q * Math.min(q, d.s * dt); d.y += dy / q * Math.min(q, d.s * dt); }
      if (q > 18) return true;
      if (d.k === "coin") { g.xp += d.v * (1 + .05 * P(g, "pouch")); g.log.push({ t: "coin" }); } else if (d.k === "cake") { heal(g, 28); g.log.push({ t: "cake" }); } else { g.drops.forEach(function (o) { if (o.k === "coin") o.pull = true; }); g.log.push({ t: "bag" }); }
      return false;
    });
  }

  /* ---------- 크기 ---------- */
  function need(l) { return Math.round(5 + l * 3.6 + l * l * .42); }
  function levels(g) {
    if (g.state !== "play") return; if (g.xp >= g.need) { g.xp -= g.need; g.lv++; g.need = need(g.lv); g.owed++; }
    if (g.owed > 0) { g.owed--; g.choices = choices(g); g.state = "level"; g.log.push({ t: "level", lv: g.lv }); }
  }
  function choices(g) {
    var own = D.CLASSES[g.cls].own, pool = [], out = [], nw = Object.keys(g.w).length, np = Object.keys(g.p).length, k;
    for (k in D.WEAPONS) { var W = D.WEAPONS[k], l = g.w[k] || 0; if (W.own && k !== own) continue; if (l >= (W.own ? D.MAXW : D.MAXW - 1) || (!l && nw >= D.SLOTS)) continue; pool.push({ key: "w:" + k, w: k === own ? 2.6 : l ? 1.5 : 1.1 }); }
    for (k in D.PASSIVES) { var q = g.p[k] || 0; if (q >= D.MAXP || (!q && np >= 4)) continue; pool.push({ key: "p:" + k, w: q ? 1.1 : .75 }); }
    while (out.length < 3 && pool.length) { var s = 0, i; pool.forEach(function (o) { s += o.w; }); var v = g.rnd() * s; for (i = 0; i < pool.length - 1; i++) { v -= pool[i].w; if (v <= 0) break; } out.push(pool.splice(i, 1)[0].key); }
    if (out.length < 3) out.push("cake"); return out.map(card.bind(null, g));
  }
  function card(g, key) {
    if (key === "cake") return { key: key, id: "cake", name: "떡 한 접시", tag: "", text: "체력 +40" };
    var k = key.slice(2), l = key[0] === "w" ? g.w[k] || 0 : g.p[k] || 0;
    if (key[0] === "p") return { key: key, id: k, name: D.PASSIVES[k].name, tag: l ? (l + 1) + "단계" : "새 물건", text: D.PASSIVES[k].text, fresh: !l };
    var W = D.WEAPONS[k]; if (W.own && l === D.MAXW - 1) return { key: key, id: k, name: W.evo, tag: "비기", text: W.evoText, evo: true };
    return { key: key, id: k, name: W.name, tag: l ? (l + 1) + "단계" : "새 무기", text: W.text(l + 1), fresh: !l };
  }
  function pick(g, key) {
    if (g.state !== "level" || !g.choices.some(function (c) { return c.key === key; })) return false; var k = key.slice(2);
    if (key === "cake") heal(g, 40); else if (key[0] === "w") g.w[k] = (g.w[k] || 0) + 1; else { g.p[k] = (g.p[k] || 0) + 1; if (k === "tonic") { g.hero.max += 20; g.hero.hp += 20; } }
    g.choices = []; g.state = "play"; g.hero.inv = Math.max(g.hero.inv, .6); levels(g); return true;
  }

  /* ---------- 한 걸음 ---------- */
  function step(g, dt, mx, my) {
    if (g.state !== "play") return; var h = g.hero, m = Math.hypot(mx, my), k; g.t += dt; h.inv = Math.max(0, h.inv - dt); h.spin = Math.max(0, h.spin - dt); g.charm = Math.max(0, g.charm - dt);
    h.moving = m > .12; if (h.moving) { var q = Math.min(1, m), v = speed(g) * (h.spin > 0 ? 1.3 : 1) * q; h.ax = mx / m; h.ay = my / m; h.x += h.ax * v * dt; h.y += h.ay * v * dt; if (Math.abs(h.ax) > .2) h.face = h.ax < 0 ? -1 : 1; }
    var reg = .5 * P(g, "tonic") + (g.cls === "uiwon" ? .3 + .13 * (g.w.fog || 0) : 0); if (reg) h.hp = Math.min(h.max, h.hp + reg * dt);
    if (!g.ulting) g.ult = Math.min(1, g.ult + dt / 70);
    var n = Math.min(D.PASSES.length, 1 + Math.floor(g.t / D.PASS_TIME)); if (n > g.pass) enter(g, n);
    spawner(g, dt);
    for (k in g.w) { g.timers[k] = (g.timers[k] === undefined ? .3 : g.timers[k]) - dt; if (g.timers[k] <= 0 && g.state === "play") { var F = FIRE[k]; g.timers[k] = F.go(g, g.w[k]) === false ? .1 : F.every(g.w[k]) * (k === "magpie" || k === "fog" ? 1 : cool(g)); } }
    ulting(g, dt); shots(g, dt); areas(g, dt); foes(g, dt); hazards(g, dt); drops(g, dt); levels(g);
  }
  window.GAME = { create: create, step: step, pick: pick, ult: ult, fogR: fogR, birds: birds, magnet: magnet, add: add, choices: choices };
})();
