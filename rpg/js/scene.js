/* 장면. 규칙(S, B)을 읽기만 하고, B.log에 쌓인 일을 효과로 바꾼다.
   세로 300을 기준 길이로 삼는다. 화면이 커지면 그림도 그만큼 크게 새로 그린다 */
(function () {
  "use strict";
  var D = window.DATA, A = window.ART, G = window.GAME, INK = A.INK, H = 300, W = 400, TOP = 0, z = 1, cv, c, calm = false, HURT = "#c8402c";
  var fmt = function (n) { return String(Math.round(n)); }, bmp = {}, land = null, nextLand = null, cam = 0, clock = 0, shake = 0, flash = 0, fade = 0, slow = 0, fx = [], nums = [], air = [], hero = {}, foe = {}, call = null, gobHit = 0, gobX = 0, petT = 0, chat = [], chatT = 9, hour = -1, hourT = 0;

  /* ---------- 고개마다 다른 배경 ---------- */
  // sky 위·아래, far·near 봉우리, land 땅, tree 나무, air 날리는 것, sun/moon, wet 물, bamboo 대나무
  var LANDS = [
    { sky: ["#f3dfb4", "#f8efd8"], far: "#a9c3b0", near: "#6fa386", land: "#d9cf9c", grass: "#6f9468", tree: ["pine", "plum", "peony", "pine", "rock"], air: "petal", sun: 1 },
    { sky: ["#f0cfa4", "#f8ecd0"], far: "#b9c79a", near: "#86a565", land: "#dccf94", grass: "#7a9450", tree: ["plum", "plum", "rock", "pine", "peony"], air: "petal", sun: 1 },
    { sky: ["#cfdcae", "#f0eecb"], far: "#9dbb95", near: "#5d9477", land: "#cfc98c", grass: "#5c8a56", tree: ["rock", "peony"], air: "bamboo", bamboo: 1 },
    { sky: ["#2f4164", "#9aa7a8"], far: "#5f7a92", near: "#3f6277", land: "#b9b995", grass: "#5a7a62", tree: ["pine", "rock", "pine", "fungus"], air: "firefly", moon: 1 },
    { sky: ["#b9d3d4", "#eef0dc"], far: "#93b4bb", near: "#5d8f97", land: "#d3cc9e", grass: "#5f8f78", tree: ["pine", "rock", "peony"], air: "petal", wet: 1, sun: 1 },
    { sky: ["#b8bcb4", "#e8e5d6"], far: "#c4c8bf", near: "#9ba59f", land: "#cfcab2", grass: "#8a917c", tree: ["rock", "fungus", "pine"], air: "mist" },
    { sky: ["#eeb978", "#f8e6be"], far: "#d9a070", near: "#b56a45", land: "#e2c88a", grass: "#a8773f", tree: ["maple", "maple", "rock", "maple", "fungus"], air: "maple", sun: 1 },
    { sky: ["#43335a", "#c99a86"], far: "#7d6480", near: "#6d4a5e", land: "#c9ae86", grass: "#8f6a45", tree: ["maple", "rock", "maple", "fungus"], air: "maple", moon: 1 },
    { sky: ["#262a3c", "#7c7f87"], far: "#565b6c", near: "#3b4152", land: "#a8a593", grass: "#6b7468", tree: ["rock", "fungus", "rock"], air: "wisp", moon: 1 },
    { sky: ["#1f3d50", "#86a9a4"], far: "#4d7d86", near: "#2f6470", land: "#b4b893", grass: "#4f7f6d", tree: ["pine", "rock"], air: "firefly", wet: 1, moon: 1 },
    { sky: ["#aebfce", "#eff0ea"], far: "#c4d0d8", near: "#93a9ba", land: "#f1efe6", grass: "#9aa6ad", tree: ["snowpine", "rock", "snowpine", "plum"], air: "snow" },
    { sky: ["#d9735a", "#f6dcb0"], far: "#c9a9a4", near: "#7f8ea3", land: "#f0e9da", grass: "#9a9c9a", tree: ["snowpine", "pine", "snowpine", "rock"], air: "snow", sun: 1 },
    { sky: ["#15121d", "#3b3146"], far: "#3d3650", near: "#2c2739", land: "#8d8078", grass: "#6d7f86", tree: ["rock", "fungus", "rock", "fungus"], air: "wisp", cave: 1 }
  ];
  function rnd(a) { var n = Math.sin(a * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); }
  function sheet(w, h) { var o = document.createElement("canvas"); o.width = Math.ceil(w * z); o.height = Math.ceil(h * z); o.x = o.getContext("2d"); o.x.scale(z, z); o.x.lineCap = "round"; return o; }
  function stamp(x, spr, a, b) { x.drawImage(spr, a - spr.ox / z, b - spr.oy / z, spr.width / z, spr.height / z); }
  function cloud(p, x, y, s, col) { p.P("M" + (x - 52 * s) + " " + y + "Q" + (x - 40 * s) + " " + (y - 14 * s) + " " + (x - 24 * s) + " " + (y - 9 * s) + "Q" + (x - 18 * s) + " " + (y - 26 * s) + " " + x + " " + (y - 20 * s) + "Q" + (x + 18 * s) + " " + (y - 26 * s) + " " + (x + 22 * s) + " " + (y - 9 * s) + "Q" + (x + 46 * s) + " " + (y - 12 * s) + " " + (x + 66 * s) + " " + (y + 2 * s) + "Q" + (x + 20 * s) + " " + (y + 5 * s) + " " + (x - 52 * s) + " " + y + "Z", col, { w: 1.5, shade: "rgba(160,110,70,.16)" }); p.L("M" + (x - 16 * s) + " " + (y - 6 * s) + "Q" + (x - 12 * s) + " " + (y - 16 * s) + " " + (x - 2 * s) + " " + (y - 11 * s) + "Q" + x + " " + (y - 5 * s) + " " + (x - 7 * s) + " " + (y - 5 * s), 1.3); }
  // 일월오봉도처럼 가파르고 둥근 봉우리에 세로 주름
  function peak(p, x, y, w, h, col, line) {
    p.P("M" + (x - w) + " " + y + "Q" + (x - w * .6) + " " + (y - h * .5) + " " + (x - w * .26) + " " + (y - h * .9) + "Q" + x + " " + (y - h * 1.1) + " " + (x + w * .24) + " " + (y - h * .88) + "Q" + (x + w * .62) + " " + (y - h * .48) + " " + (x + w) + " " + y + "Z", col, { w: line, shade: "rgba(255,248,226,.38)" });
    [-.5, -.22, .04, .3, .56].forEach(function (k, i) { p.L("M" + (x + w * k * .34) + " " + (y - h * (.93 - Math.abs(k) * .12)) + "Q" + (x + w * k * .7) + " " + (y - h * .6) + " " + (x + w * k * 1.05) + " " + (y - h * (.3 + .1 * (i % 2))), line * .62, "rgba(36,29,26,.62)"); });
  }
  function wrap(per, x, r, f) { f(x); if (x - r < 0) f(x + per); if (x + r > per) f(x - per); }
  function mist(o, a, b, h) { var x = o.x, g = x.createLinearGradient(0, a, 0, b); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)"); x.globalCompositeOperation = "destination-out"; x.fillStyle = g; x.fillRect(0, a, 9999, h); x.globalCompositeOperation = "source-over"; }
  function build(n) {
    var T = LANDS[n], L = { n: n, T: T, sky: sheet(W, H + TOP), far: sheet(560, 220), near: sheet(700, 230), mid: sheet(760, 250 + TOP), land: sheet(480, 110), front: sheet(620, 60) }, x = L.sky.x, i, g = x.createLinearGradient(0, 0, 0, 215 + TOP);
    g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]); x.fillStyle = g; x.fillRect(0, 0, W, H + TOP);
    for (i = 0; i < W / 4; i++) { var a = rnd(i) * W, b = rnd(i + 500) * (220 + TOP), l = 6 + rnd(i + 900) * 10; x.strokeStyle = i % 2 ? "rgba(120,84,44,.09)" : "rgba(255,255,255,.2)"; x.lineWidth = .8; x.beginPath(); x.moveTo(a - l, b); x.quadraticCurveTo(a, b + 3, a + l, b); x.stroke(); }
    A.paint(x, function (p) {
      var s = W * .8, dark = T.moon, u = TOP * .55; if (T.sun) { p.E(s, 62 + u, 25, 25, "#c23b2a", { w: 2.4, shade: "rgba(120,20,10,.35)" }); } if (T.moon) { p.D(s, 60 + u, 34, 34, "rgba(255,246,214,.16)"); p.E(s, 60 + u, 24, 24, "#fbf0cf", { w: 2.2, shade: "rgba(200,150,70,.25)" }); }
      if (T.cave) { for (i = -1; i < W / 38; i++) { a = i * 38 + rnd(i + 3) * 22; b = 34 + rnd(i + 60) * 66 + u; l = 15 + rnd(i + 90) * 13; p.P("M" + (a - l) + " -20L" + (a + l) + " -20L" + (a + (rnd(i) - .5) * 8) + " " + b + "Z", i % 2 ? "#4a4159" : "#352e44", { w: 2, shade: "rgba(8,5,16,.5)" }); } for (i = 0; i < 6; i++) { a = W * (.12 + i * .15) + rnd(i + 5) * 30; b = 112 + rnd(i + 20) * 46 + u; p.E(a - 6, b, 4.6, 3.2, "#e8b93e", { w: 0, shade: 0 }); p.E(a + 7, b, 4.6, 3.2, "#e8b93e", { w: 0, shade: 0 }); p.D(a - 5.5, b, 1.4, 2.6, "#15121d"); p.D(a + 6.5, b, 1.4, 2.6, "#15121d"); } return; }
      cloud(p, W * .22, 76 + u, .9, dark ? "#c9c5bb" : "#fdf6e4"); cloud(p, W * .74, 92 + u, .72, dark ? "#b6b4b0" : "#fbf1da"); cloud(p, W * .48, 48 + u, .6, dark ? "#a9a8a9" : "#fdf6e4");
    });
    A.paint(L.far.x, function (p) { [[60, 150, 92], [190, 176, 104], [330, 158, 96], [460, 188, 108]].forEach(function (q, k) { wrap(560, q[0], q[2], function (a) { peak(p, a, 212, q[2], q[1] * (.8 + rnd(n * 7 + k) * .24), T.far, 1.7); }); }); }); mist(L.far, 120, 214, 100);
    A.paint(L.near.x, function (p) { [[40, 104, 96], [175, 132, 90], [300, 96, 104], [430, 140, 94], [590, 112, 110]].forEach(function (q, k) { wrap(700, q[0], q[2], function (a) { peak(p, a, 224, q[2], q[1] * (.78 + rnd(n * 13 + k) * .3), T.near, 2.3); }); }); }); mist(L.near, 150, 226, 90);
    var m = L.mid.x; m.translate(0, TOP);
    if (T.wet) A.paint(m, function (p) { p.P("M-20 196Q180 190 380 196T780 196V250H-20Z", "#6f9fa6", { w: 2.4, shade: "rgba(20,60,80,.35)" }); for (var r = 0; r < 3; r++) for (var q = -1; q < 27; q++) { var a = q * 29.23 + (r % 2 ? 14.6 : 0), b = 208 + r * 9; if (a > -10 && a < 756) p.L("M" + a + " " + b + "Q" + (a + 7) + " " + (b - 9) + " " + (a + 14.6) + " " + b + "Q" + (a + 22) + " " + (b - 9) + " " + (a + 29) + " " + b, 1.4, "#f3f1e2"); } });
    if (T.bamboo) A.paint(m, function (p) { for (var q = 0; q < 17; q++) (function (a, t, w, top) { p.P("M" + (a - w) + " 226L" + (a - w + t) + " " + top + "H" + (a + w + t) + "L" + (a + w) + " 226Z", q % 3 ? "#7fae6c" : "#5d9058", { w: 2, shade: "rgba(20,70,40,.4)" }); for (var y = 196; y > top + 12; y -= 34) { var o = t * (226 - y) / (226 - top); p.L("M" + (a - w - 1 + o) + " " + y + "Q" + (a + o) + " " + (y + 3) + " " + (a + w + 1 + o) + " " + y, 2.2); } [[-1, .3], [1, .5], [-1, .7]].forEach(function (s) { var y = 226 - (226 - top) * s[1], o = t * s[1]; for (var v = 0; v < 3; v++) p.P("M" + (a + o) + " " + y + "q" + s[0] * (14 + v * 3) + " " + (-10 + v * 9) + " " + s[0] * (30 - v * 2) + " " + (-2 + v * 12) + "q" + -s[0] * 14 + " 4 " + -s[0] * (30 - v * 2) + " " + (2 - v * 12) + "Z", "#5f9a5b", { w: 1.3, shade: 0 }); }); })(22 + q * 43 + rnd(q + 3) * 12, (rnd(q) - .5) * 26, 4 + rnd(q + 40) * 3.4, -6 - TOP); });
    var spots = [60, 205, 345, 480, 640], k = 0; spots.forEach(function (q, j) { var id = T.tree[(j + n) % T.tree.length], small = id === "rock" || id === "peony" || id === "fungus", s = A.tall(id, (small ? 44 : 128 + rnd(n * 5 + j) * 40) * z, 0, j % 2 === 1); k++; if (n === 2 && !small) return; wrap(760, q, 80, function (a) { stamp(m, s, a, 222 + (j % 2) * 5); }); });
    x = L.land.x; g = x.createLinearGradient(0, 8, 0, 110); g.addColorStop(0, T.land); g.addColorStop(1, T.cave ? "#4d424e" : n > 9 ? "#cfd3d3" : "#b79f6c"); x.fillStyle = g; x.beginPath(); x.moveTo(0, 12); for (i = 0; i <= 480; i += 10) x.lineTo(i, 12 + Math.sin(i / 480 * Math.PI * 6) * 3); x.lineTo(480, 110); x.lineTo(0, 110); x.fill();
    x.strokeStyle = INK; for (i = 0; i < 480; i += 6) { x.lineWidth = 1.2 + rnd(i) * 1.8; x.beginPath(); x.moveTo(i, 12 + Math.sin(i / 480 * Math.PI * 6) * 3); x.lineTo(i + 6, 12 + Math.sin((i + 6) / 480 * Math.PI * 6) * 3); x.stroke(); }
    for (i = 0; i < 26; i++) { a = 12 + rnd(i + n) * 456; b = 24 + rnd(i + 70 + n) * 80; if (i % 3) { x.strokeStyle = T.grass; x.lineWidth = 1.7; [-1, 0, 1].forEach(function (s) { x.beginPath(); x.moveTo(a + s * 1.5, b); x.quadraticCurveTo(a + s * 2, b - 6, a + s * 6, b - 9 - (s ? 0 : 4)); x.stroke(); }); } else { x.fillStyle = "rgba(90,66,40,.3)"; x.beginPath(); x.ellipse(a, b, 5 + rnd(i) * 6, 2.4, 0, 0, 7); x.fill(); } }
    x = L.front.x; for (i = 0; i < 46; i++) { a = 14 + Math.floor(i / 9) * 128 + rnd(i) * 50; l = 14 + rnd(i + 9) * 26; x.strokeStyle = i % 2 ? T.grass : INK; x.lineWidth = 2.6; b = (rnd(i + 4) - .5) * 26; x.beginPath(); x.moveTo(a, 62); x.quadraticCurveTo(a + b * .2, 62 - l * .7, a + b, 62 - l); x.stroke(); }
    return L;
  }
  function setLand(n, now) { if (land && land.n === n) return; if (!land || now) land = build(n); else { land = build(n); fade = calm ? 0 : .7; } air = []; }
  function tiled(o, per, off, y) { off = ((off % per) + per) % per; for (var x = -off; x < W; x += per) c.drawImage(o, 0, 0, Math.round(per * z), o.height, x, y, per + .5, o.height / z); }

  /* ---------- 화면 맞추기 ---------- */
  function init(canvas, f) { cv = canvas; c = cv.getContext("2d"); fmt = f; }
  function fit(w, h, dpr) { var k = h / H, pw = Math.round(w * dpr), ph = Math.round(h * dpr); if (cv.width === pw && cv.height === ph) return; cv.width = pw; cv.height = ph; W = w / k; if (W < 400) { W = 400; k = w / 400; } TOP = h / k - H; z = k * dpr; bmp = {}; var n = land && land.n; land = null; if (n !== null && n !== undefined) setLand(n); }
  var TALL = { egg: 60, broom: 74, boar: 62, jangseung: 104, drowned: 82, wolf: 62, reaper: 92, iron: 72, dark: 84 };
  function spr(id, h, wide, flip, tint) { var key = id + h + (flip ? "f" : "") + (tint || ""); return bmp[key] || (bmp[key] = A.tall(id, h * z, wide * z, flip, tint)); }
  // 가운데를 기준으로 왼쪽에 우리 편, 오른쪽에 적
  var SPOT = [[-46, 258], [-86, 236], [-96, 274], [-134, 242], [-150, 278]], SPOT1 = [[-62, 258], [-112, 240], [-116, 276]], ROW = ["musa", "gwangdae", "dosa", "uiwon", "gungsu"];
  function cx() { return W < 430 ? W * .5 : W * .47; }
  function wideX() { return Math.max(1, Math.min(1.5, W / 420)); }
  function heroAt(S, k) { var l = ROW.filter(function (r) { return S.party[r]; }), i = l.indexOf(k), s = (l.length < 4 ? SPOT1 : SPOT)[i]; return s ? { x: cx() + s[0] * wideX(), y: s[1], s: .92 + (s[1] - 238) / 300 } : { x: cx() - 60, y: 258, s: 1 }; }
  var FS = [[44, 256], [92, 238], [98, 276], [148, 254]];
  function foeAt(f) { return f.boss ? { x: cx() + 98 * wideX(), y: 268 } : { x: cx() + FS[f.slot][0] * wideX(), y: FS[f.slot][1] }; }
  function foeH(f) { return f.boss ? 158 : TALL[f.id] || 76; }
  function find(B, n) { for (var i = 0; i < B.foes.length; i++) if (B.foes[i].n === n) return B.foes[i]; return null; }

  /* ---------- 일어난 일 → 효과 ---------- */
  function add(o) { o.full = o.life; if (fx.length < 220) fx.push(o); }
  function ink(x, y, n, sp, col) { if (calm) n = Math.min(3, n); for (var i = 0; i < n; i++) add({ k: "bit", x: x, y: y, vx: (Math.random() - .35) * sp, vy: -Math.random() * sp * .8 - 20, r: 1.4 + Math.random() * 3.4, c: col || INK, life: .3 + Math.random() * .35 }); }
  function react(e, S, B) {
    var f, p, h, a, i;
    if (e.f !== undefined) { f = find(B, e.f); if (f) { p = foeAt(f); h = foeH(f); } }
    switch (e.t) {
      case "hit":
        if (!f) return; a = foe[e.f] = foe[e.f] || {}; if ((e.crit || e.by === "tap") && !(clock - a.lit < .28)) { a.hurt = .1; a.lit = clock; } a.sq = .16; a.push = Math.min(16, (a.push || 0) + (e.crit ? 9 : 4)); var skill = e.by === "skill", big = e.crit || skill;
        var q = nums.filter(function (v) { return v.f === e.f; }), same = q.filter(function (v) { return v.by === e.by && v.full - v.life < .05; })[0]; if (same) { same.n += e.n; same.t = fmt(same.n); same.big = same.big || big; return; } if (nums.length > 22) nums.shift(); nums.push({ f: e.f, by: e.by, n: e.n, x: p.x + (Math.random() - .5) * 34, y: p.y - h * (f.boss ? .72 : .95) - 4 - Math.min(3, q.length) * 15, t: fmt(e.n), big: big, c: skill ? "#8e2a4c" : e.crit ? "#c23b2a" : e.by === "poison" ? "#3f7a4a" : e.by === "tap" ? "#2f5c8a" : INK, life: big ? .85 : .6, full: big ? .85 : .6, vx: (Math.random() - .3) * 30 });
        ink(p.x - 6, p.y - h * .5, e.crit ? 7 : 2, e.crit ? 260 : 150);
        if (e.by === "tap") { add({ k: "slash", x: p.x, y: p.y - h * .5, r: f.boss ? 74 : 44, a: Math.random() * 6.28, life: .17, w: e.crit ? 17 : 11 }); shake = Math.max(shake, e.crit ? .16 : .07); }
        else if (e.by === "musa") add({ k: "slash", x: p.x - 4, y: p.y - h * .5, r: f.boss ? 66 : 42, a: -.7 + Math.random() * .5, life: .18, w: e.crit ? 14 : 9 });
        else if (e.by === "gwangdae") add({ k: "fan", x: p.x, y: p.y - h * .5, life: .22, a: Math.random() * 6 });
        else if (e.by === "dosa") add({ k: "fire", x: p.x, y: p.y - h * .35, life: .34, s: f.boss ? 1.7 : 1 });
        if (big && !calm) { shake = Math.max(shake, skill ? .24 : .1); slow = Math.max(slow, skill ? .09 : e.by === "tap" ? .045 : 0); } break;
      case "act":
        if (!hero[e.c]) hero[e.c] = {}; hero[e.c].act = .26; if (f && (e.c === "gungsu" || e.c === "uiwon")) { a = heroAt(S, e.c); add({ k: e.c === "gungsu" ? "arrow" : "leaf", x: a.x + 22, y: a.y - 44, x2: p.x, y2: p.y - h * .5, life: .13 }); } break;
      case "skill":
        if (!hero[e.c]) hero[e.c] = {}; hero[e.c].cast = .5; call = { t: D.CLASSES[e.c].skill.name, c: e.c, life: .95 }; p = p || { x: cx() + 80, y: 256 }; h = h || 80;
        if (e.c === "musa") { add({ k: "slash", x: p.x, y: p.y - h * .5, r: 112, a: -.95, life: .32, w: 34, red: 1 }); add({ k: "slash", x: p.x + 8, y: p.y - h * .5, r: 96, a: .7, life: .4, w: 20 }); shake = .3; }
        else if (e.c === "gungsu") for (a = 0; a < 26; a++) add({ k: "rain", x: cx() + (10 + Math.random() * 190) * wideX(), y: 226 + Math.random() * 56, wait: Math.random() * .4, life: .62 });
        else if (e.c === "dosa") { add({ k: "bolt", x: p.x, y: p.y, s: Math.random() * 99, life: .4 }); flash = calm ? 0 : .3; shake = .32; }
        else if (e.c === "uiwon") { for (a = 0; a < 16; a++) add({ k: "puff", x: p.x + (Math.random() - .5) * 130, y: 262 - Math.random() * 70, r: 14 + Math.random() * 20, life: .9 + Math.random() * .4, c: "95,150,90" }); }
        else for (a = 0; a < 5; a++) add({ k: "ribbon", i: a, life: 1.2 }); break;
      case "spirit": add({ k: "ring", x: cx() - 50, y: 220, r: 240, life: .5, c: "#c23b2a" }); flash = calm ? 0 : .16; call = { t: "신명!", life: 1.1 }; break;
      case "die":
        if (!f) return; add({ k: "die", x: p.x, y: p.y, id: e.id, h: h, boss: e.boss, life: e.boss ? .7 : .3 }); ink(p.x, p.y - h * .4, e.boss ? 40 : 9, e.boss ? 420 : 240); for (a = 0; a < (e.boss ? 22 : 4); a++) add({ k: "coin", x: p.x + (Math.random() - .5) * h * .4, y: p.y - h * .4, vx: (Math.random() - .5) * 170, vy: -110 - Math.random() * 130, g: p.y - 2 + Math.random() * 8, life: .85 + Math.random() * .4 }); if (e.boss) { shake = .6; slow = calm ? 0 : .22; flash = calm ? 0 : .3; } break;
      case "sack": if (f) add({ k: "bag", x: p.x, y: p.y - 20, vy: -220, g: p.y, life: 1.1 }); break;
      case "warn": shake = Math.max(shake, .12); break;
      case "guard": if (f) { add({ k: "ring", x: p.x, y: p.y - h * .4, r: 150, life: .45, c: "#e8b93e" }); ink(p.x, p.y - h * .5, 16, 330); } call = { t: "막았다!", life: 1 }; slow = calm ? 0 : .12; flash = calm ? 0 : .14; break;
      case "cast": call = { t: D.MOVES[e.id], life: 1.2, c: "#2b3a52" }; shake = .4; for (a = 0; a < 14; a++) add({ k: "puff", x: (e.id === "iron" || e.id === "dark" || e.id === "jangseung" ? p.x : cx() - 90) + (Math.random() - .5) * 150, y: 270 - Math.random() * 90, r: 12 + Math.random() * 20, life: .7 + Math.random() * .5, c: { imugi: "70,130,170", drowned: "70,130,170", gumiho: "200,90,120", dark: "50,40,70", reaper: "60,60,80", iron: "120,110,100" }[e.id] || "150,110,70" }); break;
      case "knock": gobHit = .1; a = gobAt(B); if (a) { ink(a.x, a.y - 40, 4, 240, "#a87a18"); add({ k: "slash", x: a.x, y: a.y - 40, r: 44, a: Math.random() * 6.28, life: .17, w: 11 }); for (i = 0; i < 3; i++) add({ k: "coin", x: a.x, y: a.y - 40, vx: (Math.random() - .5) * 200, vy: -150 - Math.random() * 120, g: a.y, life: .9 }); shake = Math.max(shake, .08); } break;
      case "gob": a = gobX; for (i = 0; i < 26; i++) add({ k: "coin", x: a, y: 240, vx: (Math.random() - .5) * 380, vy: -160 - Math.random() * 220, g: 276 + Math.random() * 14, life: 1 + Math.random() * .6 }); add({ k: "ring", x: a, y: 250, r: 180, life: .5, c: "#e8b93e" }); call = { t: "잡았다!", life: 1 }; shake = .3; break;
      case "petact": petT = .3; break;
      case "piece": if (f) add({ k: "piece", dup: e.dup, x: p.x, y: p.y - 24, vy: -270, g: p.y - 4, life: 1.5 }); if (e.full) add({ k: "ring", x: cx(), y: 200, r: 260, life: .7, c: "#e8b93e" }); break;
      case "ouch": if (f) { a = foe[e.f] = foe[e.f] || {}; a.act = .28; a = Object.keys(S.party); a = a[Math.floor(Math.random() * a.length)]; (hero[a] = hero[a] || {}).hurt = .14; } break;
      case "heal": Object.keys(S.party).forEach(function (k) { var q = heroAt(S, k); if (e.n > B.max * .1) add({ k: "plus", x: q.x + (Math.random() - .5) * 20, y: q.y - 74, life: .7 }); }); break;
      case "boss": shake = Math.max(shake, .3); break;
      case "wave": foe = {}; if (B.foes[0] && B.foes[0].boss && !B.cave && !S.hush && Math.random() < .6) { a = D.CHAT.boss.filter(function (q) { return S.party[q[0]]; }); if (a.length) speak([pickOne(a)]); } break;
      case "duo": call = { t: D.PAIRS[e.id].name + "!", life: 1.4, c: "#8e2a4c" }; flash = calm ? 0 : .22; shake = .34; add({ k: "ring", x: cx() + 70, y: 220, r: 260, life: .55, c: "#e8b93e" }); [e.a, e.b].forEach(function (k) { (hero[k] = hero[k] || {}).cast = .5; }); if (/gungsu/.test(e.id)) for (a = 0; a < 24; a++) add({ k: "rain", x: cx() + (10 + Math.random() * 190) * wideX(), y: 226 + Math.random() * 56, wait: Math.random() * .4, life: .62 }); if (/musa/.test(e.id)) for (a = 0; a < 4; a++) add({ k: "slash", x: cx() + 90 * wideX(), y: 205, r: 110, a: -1.2 + a * .8, life: .3 + a * .06, w: 24, red: a % 2, wait: a * .07 }); if (/dosa/.test(e.id)) for (a = 0; a < 5; a++) add({ k: "fire", x: cx() + (30 + a * 34) * wideX(), y: 240 + a % 2 * 22, life: .6, s: 1.8, wait: a * .05 }); if (/uiwon/.test(e.id)) for (a = 0; a < 14; a++) add({ k: "puff", x: cx() + (Math.random() - .3) * 260, y: 262 - Math.random() * 70, r: 14 + Math.random() * 20, life: 1, c: "95,150,90" }); if (/gwangdae/.test(e.id)) for (a = 0; a < 5; a++) add({ k: "ribbon", i: a, life: 1.2 }); break;
      case "rainGold": for (i = 0; i < 24; i++) add({ k: "coin", x: cx() + 90, y: 210, vx: (Math.random() - .5) * 340, vy: -160 - Math.random() * 200, g: 262 + Math.random() * 16, life: 1 + Math.random() * .5 }); break;
      case "saved": call = { t: "아직이야!", life: 1.2, c: "#3f7a4a" }; flash = calm ? 0 : .2; break;
      case "cavein": setLand(12); call = { t: "도깨비 굴!", life: 1.1 }; break; case "floor": call = { t: (e.n + 1) + "층", life: .7 }; break;
      case "stage": setLand(G.info(e.s).pass); break;
    }
  }
  /* ---------- 수다 ---------- */
  function pickOne(l) { return l[Math.floor(Math.random() * l.length)]; }
  function speak(l) { chat = l.map(function (q, i) { return { c: q[0], t: q[1], life: 2.2 + q[1].length * .09, wait: i ? 2.4 + l[0][1].length * .07 : 0 }; }); chatT = 24 + Math.random() * 22; }
  function chatter(S, B) {
    var C = D.CHAT, has = function (q) { return S.party[q[0]]; }, l, r = Math.random(), sky = B.sky, night = hour >= 20 || hour < 5; l = r < .22 && C[sky] ? C[sky].filter(has) : r < .36 && night ? C.night.filter(has) : []; if (l.length) return speak([pickOne(l)]);
    l = r < .75 ? C.duo.filter(function (q) { return S.party[q[0]] && S.party[q[1]]; }) : []; if (l.length) { l = pickOne(l); return speak([[l[0], l[2]], [l[1], l[3]]]); } l = pickOne(Object.keys(S.party)); speak([[l, pickOne(C.solo[l])]]);
  }
  function bubble(S, q) {
    var p = heroAt(S, q.c), w = 0, l = [q.t], i, x, y, h; c.font = "15px YeonSung, sans-serif"; if (q.t.length > 13) { var m = q.t.length / 2, at = -1; for (i = 0; i < q.t.length; i++) if (q.t[i] === " " && Math.abs(i - m) < Math.abs(at - m)) at = i; if (at > 0) l = [q.t.slice(0, at), q.t.slice(at + 1)]; }
    l.forEach(function (t) { w = Math.max(w, c.measureText(t).width); }); w += 18; h = l.length * 17 + 9; x = Math.max(5, Math.min(W - w - 5, p.x - w * .4)); y = p.y - 102 - h; c.globalAlpha = Math.min(1, q.life * 4); c.fillStyle = "#fdf8ea"; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 7, y); c.lineTo(x + w - 7, y); c.quadraticCurveTo(x + w, y, x + w, y + 7); c.lineTo(x + w, y + h - 7); c.quadraticCurveTo(x + w, y + h, x + w - 7, y + h); var a = Math.max(x + 12, Math.min(x + w - 16, p.x)); c.lineTo(a + 6, y + h); c.lineTo(a, y + h + 9); c.lineTo(a - 5, y + h); c.lineTo(x + 7, y + h); c.quadraticCurveTo(x, y + h, x, y + h - 7); c.lineTo(x, y + 7); c.quadraticCurveTo(x, y, x + 7, y); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK; c.textAlign = "center"; l.forEach(function (t, k) { c.fillText(t, x + w / 2, y + 19 + k * 17); }); c.globalAlpha = 1;
  }
  /* ---------- 낮밤과 날씨 ---------- */
  function light() { if (land.T.moon || land.T.cave || hour >= 7 && hour < 17) return; var dark = hour >= 20 || hour < 5; if (dark) c.globalCompositeOperation = "multiply"; c.fillStyle = dark ? "#7484c8" : hour < 7 ? "rgba(236,140,130,.2)" : "rgba(222,104,44,.22)"; c.fillRect(-12, -12 - TOP, W + 24, H + TOP + 24); c.globalCompositeOperation = "source-over"; if (land.T.sun && (hour >= 20 || hour < 5)) { var x = W * .8 + 5, y = 57 - TOP * .45, g = c.createRadialGradient(x, y, 12, x, y, 74); g.addColorStop(0, "rgba(255,232,170,.62)"); g.addColorStop(.36, "rgba(255,226,160,.4)"); g.addColorStop(1, "rgba(255,220,150,0)"); c.globalCompositeOperation = "screen"; c.fillStyle = g; c.fillRect(x - 76, y - 76, 152, 152); c.globalCompositeOperation = "source-over"; } }
  function weather(k) {
    var i, a, b, t; if (k === "rain") { c.strokeStyle = "rgba(74,108,140,.66)"; c.lineWidth = 1.5; c.beginPath(); for (i = 0; i < 46; i++) { t = calm ? rnd(i) : (clock * (1.5 + rnd(i) * .5) + rnd(i + 7)) % 1; a = rnd(i + 30) * (W + 80) - t * 50; b = -TOP - 20 + t * (H + TOP + 20); c.moveTo(a, b); c.lineTo(a - 4, b + 17); } c.stroke(); c.fillStyle = "rgba(70,90,120,.12)"; c.fillRect(-12, -12 - TOP, W + 24, H + TOP + 24); }
    else if (k === "wind") { c.strokeStyle = "rgba(253,248,234,.75)"; c.lineWidth = 2.4; for (i = 0; i < 6; i++) { t = calm ? .4 : (clock * (.34 + rnd(i) * .2) + rnd(i + 3)) % 1; a = W + 60 - t * (W + 260); b = 40 + rnd(i + 11) * 170 - TOP * .4; c.globalAlpha = Math.sin(t * 3.14); c.beginPath(); c.moveTo(a + 130, b); c.quadraticCurveTo(a + 60, b + 8, a, b - 2); c.quadraticCurveTo(a - 16, b - 14, a - 2, b - 16); c.stroke(); } c.globalAlpha = 1; }
    else if (k === "fog") for (i = 0; i < 5; i++) { a = ((rnd(i) * 900 - clock * (calm ? 0 : 9 + i * 3)) % (W + 400) + W + 400) % (W + 400) - 200; c.fillStyle = "rgba(246,243,232,.3)"; c.beginPath(); c.ellipse(a, 120 + i * 34, 190, 20, 0, 0, 7); c.fill(); }
  }
  function gobAt(B) { if (!B.gob) return null; gobX = W + 34 - (1 - B.gob.t / B.gob.full) * (W + 74); return { x: gobX, y: 279 }; }
  function moving(B) { return B.phase === "walk" || B.phase === "come"; }

  /* ---------- 그리기 ---------- */
  function put(s, x, y, sx, sy, r) { c.save(); c.translate(x, y); if (r) c.rotate(r); c.scale(sx, sy); c.drawImage(s, -s.ox / z, -s.oy / z, s.width / z, s.height / z); c.restore(); }
  function shadow(x, y, r) { c.fillStyle = "rgba(50,34,20,.24)"; c.beginPath(); c.ellipse(x, y, r, r * .2, 0, 0, 7); c.fill(); }
  // 붓으로 휙 그은 자국: 가운데가 두껍고 끝이 뾰족하다
  function swipe(x, y, r, a, w, u, col) { c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = Math.min(1, (1 - u) * 2.2); var e = Math.min(1, u * 4), n = 16, i, t; c.beginPath(); for (i = 0; i <= n; i++) { t = i / n * e; c.lineTo(-r + 2 * r * t, -Math.sin(t * 3.14) * r * .34 - Math.sin(t * 3.14) * w * .5); } for (i = n; i >= 0; i--) { t = i / n * e; c.lineTo(-r + 2 * r * t, -Math.sin(t * 3.14) * r * .34 + Math.sin(t * 3.14) * w * .5 * (1 - u)); } c.closePath(); c.strokeStyle = "rgba(255,248,226,.9)"; c.lineWidth = 3; c.stroke(); c.fillStyle = col; c.fill(); c.restore(); }
  function word(t, x, y, px, col, a) { c.globalAlpha = a; c.font = px + "px YeonSung, sans-serif"; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = Math.max(3, px * .2); c.strokeStyle = "#fdf6e2"; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); c.globalAlpha = 1; }
  function drawFx(o, u) {
    var i, a, k = 1 - u;
    switch (o.k) {
      case "slash": swipe(o.x, o.y, o.r, o.a, o.w, u, o.red ? "#c23b2a" : INK); break;
      case "bit": c.globalAlpha = Math.min(1, k * 2); c.fillStyle = o.c; c.beginPath(); c.ellipse(o.x, o.y, o.r * 1.3, o.r, Math.atan2(o.vy, o.vx), 0, 7); c.fill(); break;
      case "fan": put(spr("fan", 34, 0), o.x, o.y + 14, .8 + u * .5, .8 + u * .5, o.a + u * 5); break;
      case "fire": c.globalAlpha = k; for (i = 0; i < 5; i++) { a = i * 1.26 + u * 2; c.fillStyle = i % 2 ? "#e8923a" : "#c8402c"; c.beginPath(); c.ellipse(o.x + Math.cos(a) * 13 * o.s, o.y + Math.sin(a) * 8 * o.s - u * 26, 8 * o.s * k + 2, 15 * o.s * k + 2, 0, 0, 7); c.fill(); } break;
      case "arrow": a = Math.atan2(o.y2 - o.y, o.x2 - o.x); c.save(); c.translate(o.x + (o.x2 - o.x) * u, o.y + (o.y2 - o.y) * u); c.rotate(a); c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-34, 0); c.lineTo(0, 0); c.stroke(); c.fillStyle = "#c23b2a"; c.beginPath(); c.moveTo(9, 0); c.lineTo(-3, -5); c.lineTo(-3, 5); c.fill(); c.restore(); break;
      case "leaf": c.fillStyle = "#5f9a5b"; c.strokeStyle = INK; c.lineWidth = 1.4; c.save(); c.translate(o.x + (o.x2 - o.x) * u, o.y + (o.y2 - o.y) * u - Math.sin(u * 3.14) * 22); c.rotate(u * 9); c.beginPath(); c.ellipse(0, 0, 9, 4.6, 0, 0, 7); c.fill(); c.stroke(); c.restore(); break;
      case "rain": a = Math.min(1, u * 5); c.globalAlpha = k > .3 ? 1 : k / .3; c.strokeStyle = INK; c.lineWidth = 2.4; var ax = o.x - (1 - a) * 90, ay = o.y - (1 - a) * 300; c.beginPath(); c.moveTo(ax - 11, ay - 37); c.lineTo(ax, ay); c.stroke(); c.strokeStyle = "#c23b2a"; c.lineWidth = 5; c.beginPath(); c.moveTo(ax - 12, ay - 41); c.lineTo(ax - 10, ay - 32); c.stroke(); break;
      case "bolt": c.globalAlpha = Math.min(1, k * 1.8); for (i = 0; i < 2; i++) { c.beginPath(); for (a = 0; a <= 9; a++) c[a ? "lineTo" : "moveTo"](o.x + (a === 9 ? 0 : (rnd(o.s + a + (u > .4 ? 20 : 0)) - .5) * 58), -6 + (o.y + 6) * a / 9); c.lineJoin = "miter"; c.strokeStyle = i ? "#f4c640" : INK; c.lineWidth = i ? 9 * k + 2 : 17 * k + 4; c.stroke(); } break;
      case "puff": c.globalAlpha = k * .32; c.fillStyle = "rgb(" + o.c + ")"; c.beginPath(); c.arc(o.x + Math.sin(u * 4 + o.r) * 8, o.y - u * 40, o.r * (.6 + u * .7), 0, 7); c.fill(); break;
      case "ribbon": c.globalAlpha = Math.min(1, k * 1.6); c.strokeStyle = ["#c23b2a", "#e8b93e", "#4f8a6e", "#3f6d96", "#f8f0de"][o.i]; c.lineWidth = 8; c.beginPath(); for (i = 0; i <= 22; i++) { a = i / 22; if (a > u * 2.4) break; c.lineTo(W * a, 130 + o.i * 11 + Math.sin(a * 9 + u * 7 + o.i * .5) * 40); } c.stroke(); break;
      case "ring": c.globalAlpha = k; c.strokeStyle = o.c; c.lineWidth = 12 * k + 2; c.beginPath(); c.ellipse(o.x, o.y, o.r * u, o.r * u * .5, 0, 0, 7); c.stroke(); break;
      case "die": c.globalAlpha = k; put(spr(o.id, o.h, o.boss ? 190 : 0, false, INK), o.x + u * 14, o.y, 1 + u * .5, Math.max(.1, 1 - u * .8)); break;
      case "coin": put(spr("coin", 15, 0), o.x, o.y + 6, Math.max(.2, Math.abs(Math.cos(o.life * 11))), 1); break;
      case "bag": c.globalAlpha = Math.min(1, k * 4); put(spr("bag", 32, 0), o.x, o.y, 1, 1); break;
      case "piece": c.globalAlpha = Math.min(1, k * 5); c.save(); c.translate(o.x, o.y - 14); c.rotate(calm ? 0 : Math.sin(u * 14) * .3 * k); if (!o.dup) { c.fillStyle = "rgba(232,185,62,.35)"; c.beginPath(); c.arc(0, 0, 30 + Math.sin(u * 20) * 4, 0, 7); c.fill(); } c.fillStyle = "#fdf6e2"; c.strokeStyle = INK; c.lineWidth = 2.6; c.fillRect(-13, -16, 26, 32); c.strokeRect(-13, -16, 26, 32); if (o.dup) { c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); } else { c.fillStyle = "#c23b2a"; c.beginPath(); c.arc(5, -7, 4.5, 0, 7); c.fill(); c.fillStyle = "#4f8a6e"; c.beginPath(); c.moveTo(-12, 14); c.lineTo(-3, -4); c.lineTo(3, 6); c.lineTo(7, 1); c.lineTo(12, 14); c.fill(); } c.restore(); break;
      case "plus": c.globalAlpha = k; c.strokeStyle = "#3f7a4a"; c.lineWidth = 5; a = o.y - u * 22; c.beginPath(); c.moveTo(o.x - 7, a); c.lineTo(o.x + 7, a); c.moveTo(o.x, a - 7); c.lineTo(o.x, a + 7); c.stroke(); break;
    } c.globalAlpha = 1;
  }
  function drift(dt, go) {
    var k = land.T.air, n = calm ? 0 : k === "snow" ? 34 : k === "mist" ? 5 : 15, i, o; while (air.length < n) air.push({ x: Math.random() * W, y: Math.random() * 270, s: .6 + Math.random() * .8, p: Math.random() * 6 });
    for (i = 0; i < air.length; i++) {
      o = air[i]; o.p += dt * 2; o.x -= (go ? 95 : 18) * o.s * dt; if (k === "firefly" || k === "wisp") { o.y += Math.sin(o.p * .8) * 14 * dt; } else if (k !== "mist") o.y += (k === "snow" ? 36 : 28) * o.s * dt; if (o.x < -90) { o.x = W + 60; o.y = Math.random() * 230; } if (o.y > 298) { o.y = -8 - TOP; o.x = Math.random() * W * 1.3; }
      if (k === "mist") { c.fillStyle = "rgba(244,241,230,.32)"; c.beginPath(); c.ellipse(o.x, 150 + o.y * .3, 100 * o.s, 13 * o.s, 0, 0, 7); c.fill(); }
      else if (k === "firefly") { c.fillStyle = "rgba(255,226,120," + (.35 + Math.sin(o.p * 2) * .35) + ")"; c.beginPath(); c.arc(o.x, 90 + o.y * .6, 3 * o.s + 1, 0, 7); c.fill(); }
      else if (k === "wisp") { c.fillStyle = "rgba(150,205,225," + (.3 + Math.sin(o.p) * .2) + ")"; c.beginPath(); c.ellipse(o.x, 70 + o.y * .6, 4 * o.s, 9 * o.s, Math.sin(o.p) * .3, 0, 7); c.fill(); }
      else { c.fillStyle = k === "snow" ? "#fffdf6" : k === "maple" ? (i % 2 ? "#c65c38" : "#d99a3c") : k === "bamboo" ? "#6a9a58" : "#e8a79c"; c.beginPath(); if (k === "snow") c.arc(o.x + Math.sin(o.p) * 5, o.y, 1.4 + o.s * 1.4, 0, 7); else c.ellipse(o.x + Math.sin(o.p) * 9, o.y, (k === "bamboo" ? 7 : 4.6) * o.s, 2.3 * o.s, o.p, 0, 7); c.fill(); }
    }
  }
  function draw(S, B, dt, still) {
    if (!land) setLand(G.info(S.stage).pass); clock += dt; var go = moving(B) && !still, i, o, t, l = land; if (go) cam += 120 * dt; shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt); fade = Math.max(0, fade - dt); slow = Math.max(0, slow - dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; if (shake > 0 && !calm) c.translate((Math.random() - .5) * shake * 34 * z, (Math.random() - .5) * shake * 22 * z); c.scale(z, z); c.translate(0, TOP); c.imageSmoothingEnabled = true;
    c.drawImage(l.sky, -8, -8 - TOP, W + 16, H + TOP + 16); if (l.T.sun && (hour >= 20 || hour >= 0 && hour < 5)) { c.fillStyle = "#fff3c8"; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(W * .8 + 5, 57 - TOP * .45, 28, 0, 7); c.fill(); c.stroke(); } if (S.screen && window.FOLD) folds(cam * .3); else { tiled(l.far, 560, cam * .1, 0); tiled(l.near, 700, cam * .24, 2); tiled(l.mid, 760, cam * .62, -TOP); } hourT -= dt; if (hourT <= 0) { hourT = 20; hour = window.SCENE.hour === undefined ? new Date().getHours() : window.SCENE.hour; } light(); tiled(l.land, 480, cam, 200);
    var list = [];
    Object.keys(S.party).forEach(function (k) { list.push({ hero: k, y: heroAt(S, k).y }); }); B.foes.forEach(function (f) { if (f.hp > 0) list.push({ foe: f, y: foeAt(f).y }); }); list.sort(function (a, b) { return a.y - b.y; });
    list.forEach(function (q) {
      if (q.hero) {
        var k = q.hero, a = hero[k] = hero[k] || {}, p = heroAt(S, k), off = D.ORDER.indexOf(k), x = p.x, y = p.y, r = 0, sx = p.s, sy = p.s, near = k === "musa" || k === "gwangdae"; ["act", "cast", "hurt"].forEach(function (n) { a[n] = Math.max(0, (a[n] || 0) - dt); });
        if (go) { t = clock * 11 + off; y -= Math.abs(Math.sin(t)) * 7; r = Math.sin(t) * .06; } else { t = Math.sin(clock * 3 + off * 1.3); sy *= 1 + t * .018; sx *= 1 - t * .012; }
        if (a.act > 0) { t = Math.sin((1 - a.act / .26) * 3.14); x += near ? t * 34 : -t * 6; y -= near ? t * 9 : 0; r += near ? t * .22 : -t * .1; } if (a.cast > 0) { t = Math.sin((1 - a.cast / .5) * 3.14); y -= t * 30; sx *= 1 + t * .16; sy *= 1 + t * .16; if (k === "musa") x += t * 60; }
        if (B.spirited > 0) { c.fillStyle = "rgba(220,70,40," + (.16 + Math.sin(clock * 14 + off) * .07) + ")"; c.beginPath(); c.ellipse(x, y - 40, 36, 52, 0, 0, 7); c.fill(); }
        if (B.held > 0) { x += Math.sin(clock * 30 + off) * 2; r = .16; } if (B.phase === "rest" && B.hp <= 0) { r = -.5; y += 6; } shadow(p.x, p.y, 25 * p.s); put(spr(k, 96, 0, false, a.hurt > 0 ? HURT : ""), x, y, sx, sy, r); if (k === S.lead && S.mask) { i = spr(k, 96, 0).px / 142 / z * sx; put(spr(S.mask, 30, 0), x - 19 * i, y - 60 * i, sx, sy, -.42 + r); }
        if (B.held > 0 || (B.charmT > 0 && B.charm === k)) for (i = 0; i < 3; i++) { t = clock * 5 + i * 2.1; c.fillStyle = B.held > 0 ? "#e8b93e" : "#d9697a"; c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.arc(x + Math.cos(t) * 20, y - 92 + Math.sin(t) * 5, 4.5, 0, 7); c.fill(); c.stroke(); } if (B.slow > 0) { c.fillStyle = "rgba(70,130,170,.35)"; c.beginPath(); c.ellipse(x, y, 30, 9, 0, 0, 7); c.fill(); }
      } else {
        var f = q.foe, b = foe[f.n] = foe[f.n] || {}, e = foeAt(f), h = foeH(f), m = e.x, v = e.y, w = 0, ux = 1, uy = 1; ["hurt", "sq", "act"].forEach(function (n) { b[n] = Math.max(0, (b[n] || 0) - dt); }); b.push = Math.max(0, (b.push || 0) - dt * 70);
        if (B.phase === "come") { t = B.t / .7; m += t * (W * .5); v -= Math.abs(Math.sin(t * 11 + f.slot)) * (f.boss ? 14 : 9); } else { t = Math.sin(clock * 2.6 + f.slot * 1.7); uy = 1 + t * .022; ux = 1 - t * .016; }
        m += b.push; if (b.sq > 0) { t = b.sq / .16; ux *= 1 + t * .13; uy *= 1 - t * .12; w = t * .07; } if (b.act > 0) { t = Math.sin((1 - b.act / .28) * 3.14); m -= t * (f.boss ? 40 : 26); w -= t * .16; }
        if (f.grow) { ux *= 1 + Math.min(6, f.grow) * .07; uy *= 1 + Math.min(6, f.grow) * .07; } if (f.cast) { t = 1 - f.cast.t / 2.4; if (!calm) m += Math.sin(clock * 46) * 3; c.strokeStyle = "rgba(200,64,44," + (.45 + Math.sin(clock * 16) * .25) + ")"; c.lineWidth = 7; c.beginPath(); c.ellipse(m, v - h * .45, 104 - t * 14, 98 - t * 14, 0, 0, 7); c.stroke(); } shadow(m, e.y, f.boss ? 62 : 24); put(spr(f.id, h, f.boss ? 190 : 0, false, b.hurt > .04 ? HURT : ""), m, v, ux, uy, w); b.x = m; if (f.guard > 0) { c.strokeStyle = "rgba(232,185,62,.9)"; c.lineWidth = 6; c.beginPath(); c.ellipse(m, v - h * .45, 88, 92, 0, 0, 7); c.stroke(); }
        if (f.poison > 0) { c.fillStyle = "rgba(95,150,90,.75)"; for (i = 0; i < 3; i++) { t = (clock * .8 + i * .33) % 1; c.beginPath(); c.arc(m - 14 + i * 14, v - h * .5 - t * 30, 4 * (1 - t), 0, 7); c.fill(); } } if (f.stun > 0) for (i = 0; i < 3; i++) { t = clock * 5 + i * 2.1; c.fillStyle = "#e8b93e"; c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.arc(m + Math.cos(t) * 20, v - h - 4 + Math.sin(t) * 5, 4, 0, 7); c.fill(); c.stroke(); }
        if (!f.boss && B.phase === "fight") { t = Math.max(0, f.hp / f.max); c.fillStyle = INK; c.fillRect(m - 21, v - h - 13, 42, 7); c.fillStyle = "#d8c79c"; c.fillRect(m - 19.5, v - h - 11.5, 39, 4); c.fillStyle = "#b8372a"; c.fillRect(m - 19.5, v - h - 11.5, 39 * t, 4); }
      }
    });
    if (S.pet) { var Q = D.PETS[S.pet]; petT = Math.max(0, petT - dt); t = petT > 0 ? Math.sin((1 - petT / .3) * 3.14) : 0; var px = cx() + (Q.fly ? -84 : -8) + t * 52, py = Q.fly ? 158 + Math.sin(clock * 2.4) * 6 + t * 30 : 277 - (go ? Math.abs(Math.sin(clock * 12)) * 6 : 0) - t * 12; if (!Q.fly) shadow(cx() - 8 + t * 52, 277, 17); put(spr(S.pet, Q.fly ? 42 : 40, 60), px, py, 1, 1 + Math.sin(clock * (Q.fly ? 9 : 3)) * .03, Q.fly ? Math.sin(clock * 2.4) * .05 : t * .15); }
    gobHit = Math.max(0, gobHit - dt); o = gobAt(B); if (o) { shadow(o.x, o.y, 24); put(spr("goldgob", 84, 0, false, gobHit > .04 ? HURT : ""), o.x + (gobHit > 0 ? 6 : 0), o.y - Math.abs(Math.sin(clock * 13)) * 9, 1, 1, Math.sin(clock * 13) * .08); c.fillStyle = INK; c.fillRect(o.x - 24, o.y - 100, 48, 8); c.fillStyle = "#e8b93e"; c.fillRect(o.x - 22, o.y - 98, 44 * B.gob.hp / 10, 4); }
    for (i = fx.length - 1; i >= 0; i--) { o = fx[i]; if (o.wait > 0) { o.wait -= dt; continue; } o.life -= dt; if (o.life <= 0) { fx.splice(i, 1); continue; } if (o.k === "bit" || o.k === "coin") { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 620 * dt; if (o.g && o.y > o.g) { o.y = o.g; o.vy *= -.42; o.vx *= .6; } if (o.k === "coin" && o.life < .35 && !calm) { o.g = 0; o.x += (W * .4 - o.x) * dt * 11; o.y += (-20 - TOP - o.y) * dt * 11; o.vy = 0; } } else if (o.k === "bag" || o.k === "piece") { o.y += o.vy * dt; o.vy += 720 * dt; if (o.y > o.g) { o.y = o.g; o.vy *= -.4; } } drawFx(o, 1 - o.life / o.full); }
    if (!B.cave) weather(B.sky); drift(dt, go); tiled(l.front, 620, cam * 1.35, 242);
    for (i = nums.length - 1; i >= 0; i--) { o = nums[i]; o.life -= dt; if (o.life <= 0) { nums.splice(i, 1); continue; } t = 1 - o.life / o.full; o.x += o.vx * dt; word(o.t, o.x, o.y - (calm ? 8 : Math.sin(Math.min(1, t * 1.6) * 1.57) * 30), o.big ? 27 * (calm ? 1 : 1 + Math.max(0, .5 - t * 4)) : 19, o.c, Math.min(1, (1 - t) * 2.6)); }
    if (B.cave || still || S.hush) chat = []; else { chatT -= dt; if (chatT <= 0 && B.phase !== "rest") chatter(S, B); for (i = 0; i < chat.length; i++) { o = chat[i]; if (o.wait > 0) { o.wait -= dt; continue; } o.life -= dt; if (o.life <= 0) { chat.splice(i--, 1); continue; } if (S.party[o.c]) bubble(S, o); break; } }
    if (call) { call.life -= dt; if (call.life <= 0) call = null; else { t = .95 - call.life; word(call.t, W * .5, 122 - TOP * .5, 42 * (calm ? 1 : 1 + Math.max(0, .5 - t * 5)), call.c || "#c23b2a", Math.min(1, call.life * 3.4)); } }
    c.setTransform(1, 0, 0, 1, 0, 0); if (flash > 0) { c.fillStyle = "rgba(255,248,226," + Math.min(.75, flash * 2.4) + ")"; c.fillRect(0, 0, cv.width, cv.height); } if (fade > 0) { c.fillStyle = "rgba(243,234,210," + Math.min(1, fade * 1.6) + ")"; c.fillRect(0, 0, cv.width, cv.height); }
  }
  // 다 모은 병풍을 뒤에 편다. 한 폭씩 번갈아 꺾여 보이게 기울인다
  function folds(off) { var F = window.FOLD, w = 92, h = 196, i = Math.floor(off / w), x = i * w - off, f; for (; x < W; i++, x += w) { f = F.get(i % 12); c.save(); c.translate(x, 16); c.transform(1, i % 2 ? .07 : -.07, 0, 1, 0, i % 2 ? 0 : w * .07); if (f) c.drawImage(f, 0, 0, w + .5, h); else { c.fillStyle = "#e9ddbc"; c.fillRect(0, 0, w + .5, h); } c.fillStyle = i % 2 ? "rgba(214,201,170,.5)" : "rgba(246,238,214,.44)"; c.fillRect(0, 0, w + .5, h); c.restore(); } if (!f || !F.get(11)) F.work(); }
  // 처음 나오는 적 앞에서 멈칫하지 않게, 이번 고개에 나올 그림을 틈틈이 그려 둔다
  function warm(S, B) { if (!land) return; var P = B ? G.here(S, B).P : G.info(S.stage).P, l = [], i; P.foes.forEach(function (id) { l.push([id, TALL[id] || 76, 0]); }); l.push([P.boss, 158, 190]); if (B && B.cave) l.push([D.PASSES[(Math.ceil(B.cave.floor / 5) - 1) % 12].boss, 158, 190]); l.push(["goldgob", 84, 0]); Object.keys(S.party).forEach(function (k) { l.push([k, 96, 0]); }); for (i = 0; i < l.length; i++) { var q = l[i], t = ["", HURT, INK]; for (var j = 0; j < 3; j++) { if (!bmp[q[0] + q[1] + t[j]]) { spr(q[0], q[1], q[2], false, t[j]); return; } } } }
  window.SCENE = { chat: function (S, B) { chatter(S, B); }, peak: peak, cloud: cloud, init: init, fit: fit, react: react, draw: draw, warm: warm, land: setLand, calm: function (v) { calm = v; }, held: function () { return slow > 0; }, LANDS: LANDS };
})();
