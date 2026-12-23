/* 그리기. 규칙(g)을 읽기만 한다. 도트 그림은 화면 크기에 맞춰 한 번만 키워 두고 다시 쓴다 */
(function () {
  "use strict";
  var D = window.DATA, A = window.ART, G = window.GAME, INK = A.INK, TAU = Math.PI * 2;
  var cv, c, W = 0, H = 0, z = 1, dpr = 1, calm = false, bmp = {}, tiles = {}, fx = [], nums = [], shake = 0, flash = 0, bubble = null, clock = 0, todo = [], HURT = "#c8402c";
  // 고개 네 개마다 철이 바뀐다: 한지 색, 물감 번짐, 풀, 나무
  var TONE = [
    { paper: "#efe5ca", wash: "116,160,108", grass: "#6f9468", deco: ["pine", "plum", "peony", "rock"] },
    { paper: "#eddcb6", wash: "206,118,58", grass: "#a8773f", deco: ["maple", "maple", "fungus", "rock"] },
    { paper: "#e9e8e1", wash: "104,136,168", grass: "#8c98a3", deco: ["snowpine", "plum", "snowpine", "rock"] }
  ];

  function init(canvas) { cv = canvas; c = cv.getContext("2d"); }
  function fit(w, h) {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.round(w * dpr); H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    // 화면이 크든 작든 보이는 땅의 넓이를 비슷하게 맞춘다
    var n = Math.max(.7, Math.min(2.4, Math.sqrt(w * h / 340000))) * dpr; if (Math.abs(n - z) > .001) { z = n; bmp = {}; tiles = {}; plan(); } return { w: W / z, h: H / z };
  }
  // 처음 나오는 적 앞에서 멈칫하지 않도록, 쓸 그림을 틈틈이 미리 그려 둔다
  function plan() {
    todo = []; var id, i; function put(n, s, t) { [false, true].forEach(function (f) { todo.push(function () { sprite(n, s, f, t); }); }); }
    for (i = 0; i < 27; i++) (function (j) { todo.push(function () { tile(Math.floor(j / 9), j % 9); if (j % 9 === 0) wash(j / 9); }); })(i);
    D.ORDER.forEach(function (k) { put(k, 1); }); ["coin", "coin2"].forEach(function (k) { put(k, 1.05); }); ["cake", "bag"].forEach(function (k) { put(k, 1.3); });
    TONE.forEach(function (T) { T.deco.forEach(function (k) { put(k, A.grid(k) < 40 ? 1.1 : 1.45); }); });
    for (id in D.FOES) for (i = 0; i <= (D.FOES[id].kind === "grow" ? 8 : 0); i++) { var s = step(D.FOES[id].size * (1 + i * .1)); put(id, s); put(id, s, HURT); put(id, s, INK); }
  }
  function warm(ms) { var t = performance.now(); while (todo.length && performance.now() - t < ms) todo.shift()(); return todo.length; }
  function step(s) { return Math.round(s * 16) / 16; }
  function hash(a, b) { var h = Math.imul(a, 374761393) + Math.imul(b, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function sprite(id, size, flip, tint) { var px = Math.max(6, A.grid(id) * size * z), key = id + Math.round(px * 2) + (flip ? "f" : "") + (tint || ""); return bmp[key] || (bmp[key] = A.draw(id, px, flip, tint)); }
  function stand(s, x, y) { c.drawImage(s, Math.round(x - s.ox), Math.round(y - s.oy)); }          // 발을 (x, y)에
  function center(s, x, y) { c.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2)); }
  function sheet(zone, v, px) {
    var T = TONE[zone], out = document.createElement("canvas"), x = out.getContext("2d"), k = px / 192, r = 0, i; out.width = out.height = px; function n() { return hash(++r + v * 999, zone + 7); }
    x.fillStyle = T.paper; x.fillRect(0, 0, px, px); x.scale(k, k); x.lineCap = "round";
    for (i = 0; i < 46; i++) { var a = 12 + n() * 168, b = 6 + n() * 180, l = 5 + n() * 9, d = (n() - .5) * 5; x.strokeStyle = n() < .5 ? "rgba(120,84,44,.13)" : "rgba(255,255,255,.34)"; x.lineWidth = .7 + n() * .5; x.beginPath(); x.moveTo(a - l, b); x.quadraticCurveTo(a, b + d, a + l, b - d * .4); x.stroke(); }
    if (v < 0) return out;
    for (i = 0; i < 3; i++) { var p = 20 + n() * 150, q = 24 + n() * 150; x.strokeStyle = T.grass; [-1, 0, 1].forEach(function (s) { x.lineWidth = 1.5; x.beginPath(); x.moveTo(p + s, q); x.quadraticCurveTo(p + s * 2, q - 7, p + s * 7, q - 10 - (s ? 0 : 4)); x.stroke(); }); }
    for (i = 0; i < 4; i++) { p = 10 + n() * 170; q = 10 + n() * 170; if (zone === 1) { x.fillStyle = i % 2 ? "#c65c38" : "#d99a3c"; x.beginPath(); x.ellipse(p, q, 3.6, 1.9, n() * 3, 0, 7); x.fill(); } else { x.fillStyle = zone ? "#ffffff" : i % 2 ? "#d9857c" : "#e3b548"; for (var u = 0; u < (zone ? 1 : 4); u++) { x.beginPath(); x.arc(p + (zone ? 0 : Math.cos(u * 1.57) * 1.9), q + (zone ? 0 : Math.sin(u * 1.57) * 1.9), zone ? 1.8 : 1.5, 0, 7); x.fill(); } } }
    return out;
  }
  function tile(zone, v) { var key = zone + "-" + v; return tiles[key] || (tiles[key] = sheet(zone, v, Math.round(192 * z))); }
  function wash(zone) { var key = "w" + zone; if (tiles[key]) return tiles[key]; var o = document.createElement("canvas"), x = o.getContext("2d"), i; o.width = o.height = 160; for (i = 0; i < 7; i++) { var a = 50 + hash(i, zone) * 60, b = 50 + hash(i + 20, zone) * 60, r = 26 + hash(i + 40, zone) * 24, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, "rgba(" + TONE[zone].wash + ",.2)"); g.addColorStop(.7, "rgba(" + TONE[zone].wash + ",.12)"); g.addColorStop(1, "rgba(" + TONE[zone].wash + ",0)"); x.fillStyle = g; x.fillRect(0, 0, 160, 160); } return tiles[key] = o; }

  /* ---------- 일어난 일 → 효과 ---------- */
  function add(o) { if (fx.length < 260) fx.push(o); }
  function react(e, g) {
    if (e.t === "hit") { if (nums.length < 46) nums.push({ x: e.x + (Math.random() - .5) * 16, y: e.y - 22, n: e.n, c: e.n > 90 ? "#c23b2a" : INK, life: .55, big: e.by === "ult" || e.n > 90 }); }
    else if (e.t === "die") { add({ k: "die", x: e.x, y: e.y, id: e.id, face: e.face, grow: e.grow, life: .22, full: .22 }); if (!calm) for (var i = 0; i < (e.boss ? 40 : 4); i++) add({ k: "bit", x: e.x, y: e.y - 10, vx: (Math.random() - .5) * (e.boss ? 420 : 170), vy: -Math.random() * (e.boss ? 320 : 130), life: .4 + Math.random() * .3, full: .7, c: INK, r: 1.5 + Math.random() * 2.5 }); if (e.boss) { shake = .6; flash = .6; } }
    else if (e.t === "slash") add({ k: "slash", x: e.x, y: e.y, a: e.a, r: e.r, half: e.half, life: .2, full: .2 });
    else if (e.t === "boom") add({ k: "boom", x: e.x, y: e.y, r: e.r, life: .26, full: .26 });
    else if (e.t === "bolt") add({ k: "bolt", x: e.x, y: e.y, s: Math.random() * 99, life: .2, full: .2 });
    else if (e.t === "rain") add({ k: "rain", x: e.x, y: e.y, life: .3, full: .3 });
    else if (e.t === "drum") add({ k: "ring", x: e.x, y: e.y, r: e.r, c: "#c93a2d", w: 7, life: .34, full: .34 });
    else if (e.t === "pulse" && e.k === "totem") add({ k: "ring", x: e.x, y: e.y, r: e.r, c: "#e08a2a", w: 4, life: .3, full: .3 });
    else if (e.t === "roar") add({ k: "ring", x: e.x, y: e.y, r: 120, c: "#7b4f8c", w: 8, life: .4, full: .4 });
    else if (e.t === "slam") { add({ k: "ring", x: e.x, y: e.y, r: e.r * 1.2, c: "#5b3a22", w: 10, life: .3, full: .3 }); shake = Math.max(shake, .25); }
    else if (e.t === "hurt") { shake = Math.max(shake, .18); nums.push({ x: g.hero.x, y: g.hero.y - 34, n: "−" + e.n, c: "#d02a1c", life: .8, big: true }); }
    else if (e.t === "heal") nums.push({ x: g.hero.x, y: g.hero.y - 34, n: "+" + e.n, c: "#2f7a4c", life: .8, big: true });
    else if (e.t === "level" || e.t === "ult") add({ k: "ring", x: g.hero.x, y: g.hero.y, r: e.t === "ult" ? 260 : 90, c: "#f0b83c", w: 9, life: .45, full: .45 });
    else if (e.t === "boss") bubble = { text: e.say, life: 3.2 }; else if (e.t === "say") bubble = { text: e.text, life: 2.4 };
    else if (e.t === "pass" && (e.n === 5 || e.n === 9)) flash = .9;
  }

  /* ---------- 한 장면 ---------- */
  function frame(g, dt, at) {
    clock += dt; var h = g.hero, zone = Math.floor((g.pass - 1) / 4), sx = 0, sy = 0, i;
    if (shake > 0) { shake -= dt; if (!calm) { sx = (Math.random() - .5) * 16 * Math.min(1, shake * 3); sy = (Math.random() - .5) * 12 * Math.min(1, shake * 3); } }
    var ox = Math.round(W * (at ? at.x : .5) - (h.x + sx) * z), oy = Math.round(H * (at ? at.y : .5) - (h.y + sy) * z);
    function X(x) { return Math.round(x * z + ox); } function Y(y) { return Math.round(y * z + oy); } function seen(x, y, m) { var a = x * z + ox, b = y * z + oy; m *= z; return a > -m && b > -m && a < W + m && b < H + m; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = true;
    var T = Math.round(192 * z), tx = Math.floor(-ox / T), ty = Math.floor(-oy / T); for (var a = tx; a * T + ox < W; a++) for (var b = ty; b * T + oy < H; b++) c.drawImage(tile(zone, Math.floor(hash(a, b) * 9)), a * T + ox, b * T + oy);
    var Q = 360, qx = Math.floor((-ox / z - 420) / Q), qy = Math.floor((-oy / z - 420) / Q); for (a = qx; a * Q * z + ox < W; a++) for (b = qy; b * Q * z + oy < H; b++) if (hash(a + 71, b + 3) < .72) { var ws = (260 + hash(b, a) * 260) * z; c.drawImage(wash(zone), X((a + hash(a, b + 1)) * Q), Y((b + hash(b + 4, a)) * Q), ws, ws * .7); }

    g.areas.forEach(function (o) { if (o.k === "cloud") cloud(X(o.x), Y(o.y), o.r * z, Math.min(1, o.life), 1); });
    if (g.w.fog) cloud(X(h.x), Y(h.y - 6), G.fogR(g) * z, .8, g.w.fog > 5 ? 1 : 0);
    g.marks.forEach(function (m) { var k = 1 - m.wait / m.full; c.globalAlpha = .3; c.fillStyle = "#d8261c"; circle(X(m.x), Y(m.y), m.r * z, true); c.globalAlpha = .5; circle(X(m.x), Y(m.y), m.r * z * k, true); c.globalAlpha = 1; c.lineWidth = 3 * z; c.strokeStyle = "#b51d14"; circle(X(m.x), Y(m.y), m.r * z); });
    g.foes.forEach(function (f) { if (f.mode !== "aim") return; c.strokeStyle = "rgba(216,38,28,.5)"; c.lineWidth = f.r * 1.3 * z; c.beginPath(); c.moveTo(X(f.x), Y(f.y)); c.lineTo(X(f.x + f.dx * 190), Y(f.y + f.dy * 190)); c.stroke(); });
    g.drops.forEach(function (d) { if (!seen(d.x, d.y, 20)) return; var id = d.k === "coin" ? d.v > 3 ? "coin2" : "coin" : d.k, s = sprite(id, d.k === "coin" ? 1.05 : 1.3), bob = calm ? 0 : Math.sin(clock * 5 + d.x) * 2 * z; center(s, X(d.x), Y(d.y) + bob); });

    var list = [{ y: h.y, hero: true }]; g.foes.forEach(function (f) { if (seen(f.x, f.y, 90)) list.push(f); }); g.areas.forEach(function (o) { if (o.k === "totem") list.push({ y: o.y, totem: o }); });
    var C = 170, cx = Math.floor((-ox / z - 60) / C), cy = Math.floor((-oy / z - 60) / C); for (a = cx; a * C * z + ox < W + 80 * z; a++) for (b = cy; b * C * z + oy < H + 100 * z; b++) { var v = hash(a + 31, b - 17); if (v < .22 && (a || b)) list.push({ y: (b + hash(a, b + 5)) * C, x: (a + hash(b, a + 9)) * C, deco: TONE[zone].deco[Math.floor(v / .055)] }); }
    list.sort(function (p, q) { return p.y - q.y; });
    c.fillStyle = "rgba(70,45,20,.22)"; list.forEach(function (o) { if (o.totem) return; var x = o.hero ? h.x : o.x, r = o.hero ? 13 : o.deco ? 16 : o.r * .95; c.beginPath(); c.ellipse(X(x), Y(o.y + (o.hero ? 14 : o.deco ? 0 : o.r * .72 + 3)), r * z, r * .36 * z, 0, 0, TAU); c.fill(); });
    list.forEach(function (o) { if (o.hero) hero(g, X, Y); else if (o.totem) { var s = sprite("totem", 2), p = X(o.totem.x), q = Y(o.totem.y); c.globalAlpha = .14; c.fillStyle = "#e08a2a"; circle(p, q, o.totem.r * z, true); c.globalAlpha = Math.min(1, o.totem.life * 2); stand(s, p, q + 4 * z); c.globalAlpha = 1; } else if (o.deco) { var t = sprite(o.deco, A.grid(o.deco) < 40 ? 1.1 : 1.45), dx = X(o.x), dy = Y(o.y); if (o.y > h.y && o.y - h.y < 80 && Math.abs(o.x - h.x) < 45) c.globalAlpha = .45; stand(t, dx, dy + 2 * z); c.globalAlpha = 1; } else foe(g, o, X, Y); });

    G.birds(g).forEach(function (o) { var s = sprite("magpie", 1.25, Math.sin(o.a) > 0); center(s, X(o.x), Y(o.y - 8)); });
    g.shots.forEach(function (s) { var x = X(s.x), y = Y(s.y - 8), im; c.save(); c.translate(x, y); if (s.k === "arrow") { c.rotate(Math.atan2(s.vy, s.vx)); c.fillStyle = INK; c.fillRect(-13 * z, -2.5 * z, 26 * z, 5 * z); c.fillStyle = s.fire ? "#ff8a2a" : "#fdf6e0"; c.fillRect(-12 * z, -1.2 * z, 19 * z, 2.4 * z); c.fillStyle = s.fire ? "#ffe45c" : "#d8433b"; c.fillRect(7 * z, -2.5 * z, 6 * z, 5 * z); } else if (s.k === "bean") { c.fillStyle = INK; circle(0, 0, 5 * z, true); c.fillStyle = "#c93a4a"; circle(0, 0, 3.6 * z, true); } else { c.rotate(s.k === "fan" ? s.age * 14 : Math.atan2(s.vy, s.vx) + Math.PI / 2); im = sprite(s.k === "fan" ? "fan" : "talisman", s.k === "fan" ? 1.35 : 1); c.drawImage(im, -im.width / 2, -im.height / 2); } c.restore(); });
    g.bullets.forEach(function (o) { var x = X(o.x), y = Y(o.y), k = o.k; c.fillStyle = INK; circle(x, y, 9.5 * z, true); c.fillStyle = k === "water" ? "#4a86ad" : k === "fox" ? "#d8662c" : "#7b4f8c"; circle(x, y, 7.5 * z, true); c.fillStyle = "#fff"; circle(x - 2 * z, y - 2 * z, 2.6 * z, true); });
    effects(dt, X, Y);
    if (h.hp > 0) { var w = 38 * z, bx = X(h.x) - w / 2, by = Y(h.y + 21); c.fillStyle = INK; c.fillRect(bx - 2 * z, by - 2 * z, w + 4 * z, 9 * z); c.fillStyle = "#5b2a2a"; c.fillRect(bx, by, w, 5 * z); c.fillStyle = h.hp < h.max * .3 ? "#d13a28" : "#5b9a63"; c.fillRect(bx, by, w * h.hp / h.max, 5 * z); }
    numbers(dt, X, Y); speech(g, dt, X, Y);
    if (h.hp > 0 && h.hp < h.max * .3 && !at) { var q2 = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .65); q2.addColorStop(0, "rgba(200,30,20,0)"); q2.addColorStop(1, "rgba(200,30,20,.38)"); c.fillStyle = q2; c.fillRect(0, 0, W, H); }
    if (flash > 0) { flash -= dt * 1.4; if (!calm) { c.fillStyle = "rgba(255,255,255," + Math.max(0, flash) * .85 + ")"; c.fillRect(0, 0, W, H); } }
  }
  function circle(x, y, r, fill) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (fill) c.fill(); else c.stroke(); }
  function cloud(x, y, r, al, strong) { c.globalAlpha = al * (strong ? .34 : .26); c.fillStyle = "#4f9a3c"; circle(x, y, r, true); c.globalAlpha = al * .5; c.fillStyle = "#6fc04f"; for (var i = 0; i < 9; i++) { var a = i / 9 * TAU + clock * (calm ? 0 : .5), k = .72 + .12 * Math.sin(clock * 2 + i * 2); circle(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, r * .17, true); } c.globalAlpha = al * .8; c.lineWidth = 2 * z; c.strokeStyle = "#3b7d2e"; circle(x, y, r); c.globalAlpha = 1; }
  function hero(g, X, Y) {
    var h = g.hero, hop = h.moving && !calm ? Math.abs(Math.sin(clock * 11)) * 4 : 0, x = X(h.x), y = Y(h.y + 17 - hop), id = g.charm > 0 && g.cls === "gwangdae" ? "gwangdae" : g.cls, s = sprite(id, 1, h.face < 0);
    if (h.spin > 0) { c.save(); c.translate(x, Y(h.y)); c.rotate(clock * 16); for (var i = 0; i < 3; i++) swipe(0, 0, (62 + i * 26) * z, i * 2.1, 1.25, .95); c.restore(); }
    if (h.inv > 0 && h.spin <= 0 && Math.floor(clock * 16) % 2 && !calm) c.globalAlpha = .45; stand(s, x, y); c.globalAlpha = 1;
  }
  function foe(g, f, X, Y) {
    var F = D.FOES[f.id], size = F.size * (1 + f.grow * .8), lift = f.lift || 0, hop = calm || f.stun > 0 ? 0 : Math.abs(Math.sin(f.age * (f.spd / 9) + f.n)) * 3, dance = g.charm > 0;
    var s = sprite(f.id, step(size), (dance ? Math.floor(clock * 5 + f.n) % 2 ? 1 : -1 : f.face) < 0), x = X(f.x), foot = Y(f.y + f.r * .72 + 4 - lift - (dance ? 3 : hop)), y = foot - s.oy;
    stand(s, x, foot); if (f.hit > .03 && (!calm || f.hit > .09)) { c.globalAlpha = F.boss ? .3 : .55; stand(sprite(f.id, step(size), (dance ? 1 : f.face) < 0, HURT), x, foot); c.globalAlpha = 1; }
    if (dance) { c.fillStyle = "#c2307a"; c.font = 15 * z + "px YeonSung, sans-serif"; c.textAlign = "center"; c.fillText("♪", X(f.x) + Math.sin(clock * 6 + f.n) * 8 * z, y - 2 * z); }
    if (F.elite) { var w = 50 * z; c.fillStyle = INK; c.fillRect(X(f.x) - w / 2 - 2 * z, y - 10 * z, w + 4 * z, 8 * z); c.fillStyle = "#e5503f"; c.fillRect(X(f.x) - w / 2, y - 8 * z, w * f.hp / f.max, 4 * z); }
  }
  function effects(dt, X, Y) {
    fx = fx.filter(function (e) {
      e.life -= dt; var k = Math.max(0, e.life / e.full), x = X(e.x), y = Y(e.y), i;
      if (e.k === "slash") swipe(x, y, e.r * z, e.a, e.half, k);
      else if (e.k === "boom") { c.globalAlpha = k; c.fillStyle = "rgba(208,74,40,.75)"; circle(x, y, e.r * z * (1.05 - k * .5), true); c.fillStyle = "#efb347"; circle(x, y, e.r * z * .62 * k, true); c.lineWidth = 4 * z * k; c.strokeStyle = INK; circle(x, y, e.r * z * (1.08 - k * .4)); }
      else if (e.k === "ring") { c.globalAlpha = k; c.lineWidth = e.w * z * k + 1; c.strokeStyle = e.c; circle(x, y, e.r * z * (1 - k * k * .75)); }
      else if (e.k === "bolt") { c.globalAlpha = Math.min(1, k * 2); for (i = 0; i < 2; i++) { c.strokeStyle = i ? "#ffe27a" : INK; c.lineWidth = (i ? 4 : 9) * z; c.beginPath(); c.moveTo(x + Math.sin(e.s) * 40 * z, y - 230 * z); for (var j = 1; j < 6; j++) c.lineTo(x + Math.sin(e.s + j * 2.4) * (6 - j) * 6 * z, y - (230 - j * 46) * z); c.stroke(); } }
      else if (e.k === "rain") { var q = Math.max(0, k * 2 - 1); c.fillStyle = "#fdf6e0"; c.globalAlpha = q > 0 ? 1 : k * 2; c.fillRect(x - 1.5 * z, y - (24 + q * 200) * z, 3 * z, 24 * z); c.fillStyle = "#d8433b"; c.fillRect(x - 2.5 * z, y - (26 + q * 200) * z, 5 * z, 6 * z); }
      else if (e.k === "die") { var F = D.FOES[e.id], s = sprite(e.id, step(F.size * (1 + (e.grow || 0) * .8)), e.face < 0, INK), u = 1 + (1 - k) * .3, v = .35 + k * .65; c.globalAlpha = k * .8; c.drawImage(s, x - s.ox * u, y + 14 * z - s.oy * v, s.width * u, s.height * v); }
      else if (e.k === "bit") { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 420 * dt; c.globalAlpha = Math.min(1, k * 2); c.fillStyle = e.c; circle(x, y, e.r * z, true); }
      c.globalAlpha = 1; return e.life > 0;
    });
  }
  // 칼자국은 먹을 듬뿍 묻힌 붓을 휘두른 모양. 가운데가 두껍고 끝은 갈라진다
  function swipe(x, y, r, a, half, k) {
    var full = half > 3, n = full ? 64 : 26, i, u, t, q; c.globalAlpha = Math.min(1, k * 1.3) * .82; c.fillStyle = INK; c.beginPath();
    for (i = 0; i <= n; i++) { u = i / n * 2 - 1; t = a + u * half; q = r * (1 - .02 * Math.sin(i * (full ? .7 : 2.1))); c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); }
    for (i = n; i >= 0; i--) { u = i / n * 2 - 1; t = a + u * half; q = r * (1 - (full ? .1 + .12 * (u + 1) / 2 : .3 * (1 - u * u)) * (.45 + k * .55)); c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } c.fill();
    c.strokeStyle = INK; [.62, .7, .56].forEach(function (m, j) { c.globalAlpha = k * .4; c.lineWidth = (2.4 - j * .5) * z; c.beginPath(); c.arc(x, y, r * m, a - half * (.7 - j * .12), a + half * (.8 - j * .2)); c.stroke(); }); c.globalAlpha = 1;
  }
  function numbers(
dt, X, Y) {
    c.textAlign = "center"; c.lineJoin = "round"; c.strokeStyle = "#fbf4e2";
    nums = nums.filter(function (n) { n.life -= dt; if (!calm) n.y -= 34 * dt; c.font = Math.round((n.big ? 25 : 17) * z) + "px YeonSung, sans-serif"; c.globalAlpha = Math.max(0, Math.min(1, n.life * 5)); c.lineWidth = 4 * z; c.strokeText(n.n, X(n.x), Y(n.y)); c.fillStyle = n.c; c.fillText(n.n, X(n.x), Y(n.y)); return n.life > 0; }); c.globalAlpha = 1;
  }
  function speech(g, dt, X, Y) {
    if (!bubble || !g.boss) { return; } bubble.life -= dt; if (bubble.life <= 0) { bubble = null; return; }
    var f = g.boss, s = 19 * z; c.font = s + "px YeonSung, sans-serif"; var w = c.measureText(bubble.text).width + 22 * z, h = 30 * z, x = Math.max(8 * z, Math.min(W - w - 8 * z, X(f.x) - w / 2)), y = Math.max(118 * z, Math.min(H - h - 90 * z, Y(f.y - 125)));
    c.fillStyle = INK; c.fillRect(x - 2 * z, y - 2 * z, w + 4 * z, h + 4 * z); c.fillStyle = "#fbf4e2"; c.fillRect(x, y, w, h); c.fillStyle = INK; c.textAlign = "left"; c.fillText(bubble.text, x + 11 * z, y + 21 * z);
  }
  window.DRAW = { warm: warm, paper: function () { return sheet(0, -1, 192).toDataURL(); }, init: init, fit: fit, frame: frame, react: react, clear: function () { fx = []; nums = []; shake = 0; flash = 0; bubble = null; }, setCalm: function (v) { calm = v; }, count: function () { return fx.length; } };
})();
