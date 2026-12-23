/* 그리기. 규칙(g)을 읽기만 한다. 도트 그림은 화면 크기에 맞춰 한 번만 키워 두고 다시 쓴다 */
(function () {
  "use strict";
  var D = window.DATA, SP = window.SPRITES, G = window.GAME, INK = SP.INK, TAU = Math.PI * 2;
  var cv, c, W = 0, H = 0, z = 1, dpr = 1, calm = false, bmp = {}, tiles = {}, fx = [], nums = [], shake = 0, flash = 0, bubble = null, clock = 0;
  var TONE = [
    { a: "#a5cf7c", b: "#97c46e", c: "#7fb05b", d: "#f4f1d0", tree: "pine" },
    { a: "#dcb473", b: "#d1a662", c: "#b98a48", d: "#d9542f", tree: "maple" },
    { a: "#dfe9f1", b: "#d2dfea", c: "#b7c9d9", d: "#ffffff", tree: "snowpine" }
  ];
  function init(canvas) { cv = canvas; c = cv.getContext("2d"); }
  function fit(w, h) {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.round(w * dpr); H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    // 화면이 크든 작든 보이는 땅의 넓이를 비슷하게 맞춘다
    var n = Math.max(.7, Math.min(2.4, Math.sqrt(w * h / 340000))) * dpr; if (Math.abs(n - z) > .001) { z = n; bmp = {}; tiles = {}; } return { w: W / z, h: H / z };
  }
  // 그림을 정수배로 크게 찍은 뒤 부드럽게 줄이면, 어떤 크기에서도 도트가 고르게 보인다
  function sprite(id, size, flip, white) {
    var px = Math.max(4, Math.round(SP.get(id).width * size * z)), key = id + px + (flip ? "f" : "") + (white || ""); if (bmp[key]) return bmp[key];
    var s = SP.get(id), k = Math.ceil(px / s.width) + 1, big = document.createElement("canvas"), x = big.getContext("2d"), out = document.createElement("canvas"), y = out.getContext("2d");
    big.width = big.height = s.width * k; x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, big.width, big.height); if (white) { x.globalCompositeOperation = "source-in"; x.fillStyle = white; x.fillRect(0, 0, big.width, big.height); }
    out.width = out.height = px; y.imageSmoothingQuality = "high"; if (flip) { y.translate(px, 0); y.scale(-1, 1); } y.drawImage(big, 0, 0, px, px);
    return bmp[key] = out;
  }
  function hash(a, b) { var h = Math.imul(a, 374761393) + Math.imul(b, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function tile(zone, v) {
    var key = zone + "-" + v; if (tiles[key]) return tiles[key]; var T = TONE[zone], S = 96, s = document.createElement("canvas"), x = s.getContext("2d"), i, r = 0; s.width = s.height = S;
    function n() { return hash(++r + v * 999, zone + 7); }
    x.fillStyle = T.a; x.fillRect(0, 0, S, S); x.fillStyle = T.b; for (i = 0; i < 16; i++) { var w = 6 + Math.floor(n() * 16); x.fillRect(Math.floor(n() * (S - w)), Math.floor(n() * S), w, 1 + Math.floor(n() * 2)); }
    x.fillStyle = T.c; for (i = 0; i < 9; i++) { var a = 3 + Math.floor(n() * (S - 8)), b = 3 + Math.floor(n() * (S - 8)); x.fillRect(a, b, 1, 3); x.fillRect(a + 2, b - 1, 1, 4); x.fillRect(a + 4, b, 1, 3); }
    x.fillStyle = T.d; for (i = 0; i < 4; i++) { var p = 3 + Math.floor(n() * (S - 8)), q = 3 + Math.floor(n() * (S - 8)); x.fillRect(p, q, 2, 2); if (!zone) { x.fillStyle = "#f0b83c"; x.fillRect(p + 2, q, 1, 1); x.fillStyle = T.d; } }
    var px = Math.round(192 * z), out = document.createElement("canvas"), y = out.getContext("2d"); out.width = out.height = px; y.imageSmoothingEnabled = false; y.drawImage(s, 0, 0, px, px); return tiles[key] = out;
  }

  /* ---------- 일어난 일 → 효과 ---------- */
  var BY = { bow: "#fff6d8", sword: "#ffffff", talisman: "#ffd08a", fog: "#c9f59a", fan: "#ffd9e4", beans: "#ffc2b8", magpie: "#cfe0ff", bolt: "#ffe45c", totem: "#ffe0b0", drum: "#ffd08a", ult: "#ffe45c" };
  function add(o) { if (fx.length < 260) fx.push(o); }
  function react(e, g) {
    if (e.t === "hit") { if (nums.length < 46) nums.push({ x: e.x + (Math.random() - .5) * 16, y: e.y - 22, n: e.n, c: BY[e.by] || "#fff", life: .55, big: e.by === "ult" || e.n > 90 }); }
    else if (e.t === "die") { add({ k: "die", x: e.x, y: e.y, id: e.id, face: e.face, grow: e.grow, life: .22, full: .22 }); if (!calm) for (var i = 0; i < (e.boss ? 40 : 4); i++) add({ k: "bit", x: e.x, y: e.y - 10, vx: (Math.random() - .5) * (e.boss ? 420 : 170), vy: -Math.random() * (e.boss ? 320 : 130), life: .4 + Math.random() * .3, full: .7, c: ["#fff", "#cfd6e0", "#ffe08a"][i % 3] }); if (e.boss) { shake = .6; flash = .6; } }
    else if (e.t === "slash") add({ k: "slash", x: e.x, y: e.y, a: e.a, r: e.r, half: e.half, life: .2, full: .2 });
    else if (e.t === "boom") add({ k: "boom", x: e.x, y: e.y, r: e.r, life: .26, full: .26 });
    else if (e.t === "bolt") add({ k: "bolt", x: e.x, y: e.y, s: Math.random() * 99, life: .2, full: .2 });
    else if (e.t === "rain") add({ k: "rain", x: e.x, y: e.y, life: .3, full: .3 });
    else if (e.t === "drum") add({ k: "ring", x: e.x, y: e.y, r: e.r, c: "#c93a2d", w: 7, life: .34, full: .34 });
    else if (e.t === "pulse" && e.k === "totem") add({ k: "ring", x: e.x, y: e.y, r: e.r, c: "#e08a2a", w: 4, life: .3, full: .3 });
    else if (e.t === "roar") add({ k: "ring", x: e.x, y: e.y, r: 120, c: "#7d2fa0", w: 8, life: .4, full: .4 });
    else if (e.t === "slam") { add({ k: "ring", x: e.x, y: e.y, r: e.r * 1.2, c: "#5b3a22", w: 10, life: .3, full: .3 }); shake = Math.max(shake, .25); }
    else if (e.t === "hurt") { shake = Math.max(shake, .18); nums.push({ x: g.hero.x, y: g.hero.y - 34, n: "−" + e.n, c: "#ff8f7d", life: .8, big: true }); }
    else if (e.t === "heal") nums.push({ x: g.hero.x, y: g.hero.y - 34, n: "+" + e.n, c: "#b9f5a0", life: .8, big: true });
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
    var T = Math.round(192 * z), tx = Math.floor(-ox / T), ty = Math.floor(-oy / T); for (var a = tx; a * T + ox < W; a++) for (var b = ty; b * T + oy < H; b++) c.drawImage(tile(zone, Math.floor(hash(a, b) * 4)), a * T + ox, b * T + oy);

    g.areas.forEach(function (o) { if (o.k === "cloud") cloud(X(o.x), Y(o.y), o.r * z, Math.min(1, o.life), 1); });
    if (g.w.fog) cloud(X(h.x), Y(h.y - 6), G.fogR(g) * z, .8, g.w.fog > 5 ? 1 : 0);
    g.marks.forEach(function (m) { var k = 1 - m.wait / m.full; c.globalAlpha = .3; c.fillStyle = "#d8261c"; circle(X(m.x), Y(m.y), m.r * z, true); c.globalAlpha = .5; circle(X(m.x), Y(m.y), m.r * z * k, true); c.globalAlpha = 1; c.lineWidth = 3 * z; c.strokeStyle = "#b51d14"; circle(X(m.x), Y(m.y), m.r * z); });
    g.foes.forEach(function (f) { if (f.mode !== "aim") return; c.strokeStyle = "rgba(216,38,28,.5)"; c.lineWidth = f.r * 1.3 * z; c.beginPath(); c.moveTo(X(f.x), Y(f.y)); c.lineTo(X(f.x + f.dx * 190), Y(f.y + f.dy * 190)); c.stroke(); });
    g.drops.forEach(function (d) { if (!seen(d.x, d.y, 20)) return; var id = d.k === "coin" ? d.v > 3 ? "coin2" : "coin" : d.k, s = sprite(id, d.k === "coin" ? 1 : 1.25), bob = calm ? 0 : Math.sin(clock * 5 + d.x) * 2 * z; c.drawImage(s, X(d.x) - s.width / 2, Math.round(Y(d.y) - s.height / 2 + bob)); });

    var list = [{ y: h.y, hero: true }]; g.foes.forEach(function (f) { if (seen(f.x, f.y, 90)) list.push(f); }); g.areas.forEach(function (o) { if (o.k === "totem") list.push({ y: o.y, totem: o }); });
    var C = 170, cx = Math.floor((-ox / z - 60) / C), cy = Math.floor((-oy / z - 60) / C); for (a = cx; a * C * z + ox < W + 80 * z; a++) for (b = cy; b * C * z + oy < H + 100 * z; b++) { var v = hash(a + 31, b - 17); if (v < .2 && (a || b)) list.push({ y: (b + hash(a, b + 5)) * C, x: (a + hash(b, a + 9)) * C, deco: v < .14 ? TONE[zone].tree : "rock" }); }
    list.sort(function (p, q) { return p.y - q.y; });
    c.fillStyle = "rgba(25,35,45,.24)"; list.forEach(function (o) { if (o.totem) return; var x = o.hero ? h.x : o.x, r = o.hero ? 13 : o.deco ? 16 : o.r * .95; c.beginPath(); c.ellipse(X(x), Y(o.y + (o.hero ? 14 : o.deco ? 0 : o.r * .72 + 3)), r * z, r * .36 * z, 0, 0, TAU); c.fill(); });
    list.forEach(function (o) { if (o.hero) hero(g, X, Y); else if (o.totem) { var s = sprite("totem", 2), p = X(o.totem.x), q = Y(o.totem.y); c.globalAlpha = .14; c.fillStyle = "#e08a2a"; circle(p, q, o.totem.r * z, true); c.globalAlpha = Math.min(1, o.totem.life * 2); c.drawImage(s, p - s.width / 2, q - s.height + 6 * z); c.globalAlpha = 1; } else if (o.deco) { var t = sprite(o.deco, o.deco === "rock" ? 1 : 1.35), dx = X(o.x), dy = Y(o.y); if (o.y > h.y && o.y - h.y < 80 && Math.abs(o.x - h.x) < 45) c.globalAlpha = .45; c.drawImage(t, dx - t.width / 2, dy - Math.round(t.height * .95)); c.globalAlpha = 1; } else foe(g, o, X, Y); });

    G.birds(g).forEach(function (o) { var s = sprite("magpie", 1.25, Math.sin(o.a) > 0); c.drawImage(s, X(o.x) - s.width / 2, Y(o.y - 8) - s.height / 2); });
    g.shots.forEach(function (s) { var x = X(s.x), y = Y(s.y - 8), im; c.save(); c.translate(x, y); if (s.k === "arrow") { c.rotate(Math.atan2(s.vy, s.vx)); c.fillStyle = INK; c.fillRect(-13 * z, -2.5 * z, 26 * z, 5 * z); c.fillStyle = s.fire ? "#ff8a2a" : "#fdf6e0"; c.fillRect(-12 * z, -1.2 * z, 19 * z, 2.4 * z); c.fillStyle = s.fire ? "#ffe45c" : "#d8433b"; c.fillRect(7 * z, -2.5 * z, 6 * z, 5 * z); } else if (s.k === "bean") { c.fillStyle = INK; circle(0, 0, 5 * z, true); c.fillStyle = "#c93a4a"; circle(0, 0, 3.6 * z, true); } else { c.rotate(s.k === "fan" ? s.age * 14 : Math.atan2(s.vy, s.vx) + Math.PI / 2); im = sprite(s.k === "fan" ? "fan" : "talisman", s.k === "fan" ? 1.3 : .95); c.drawImage(im, -im.width / 2, -im.height / 2); } c.restore(); });
    g.bullets.forEach(function (o) { var x = X(o.x), y = Y(o.y), k = o.k; c.fillStyle = INK; circle(x, y, 9.5 * z, true); c.fillStyle = k === "water" ? "#3fa6d8" : k === "fox" ? "#ff7a2a" : "#a24fd0"; circle(x, y, 7.5 * z, true); c.fillStyle = "#fff"; circle(x - 2 * z, y - 2 * z, 2.6 * z, true); });
    effects(dt, X, Y);
    if (h.hp > 0) { var w = 38 * z, bx = X(h.x) - w / 2, by = Y(h.y + 21); c.fillStyle = INK; c.fillRect(bx - 2 * z, by - 2 * z, w + 4 * z, 9 * z); c.fillStyle = "#5b2a2a"; c.fillRect(bx, by, w, 5 * z); c.fillStyle = h.hp < h.max * .3 ? "#ff5a48" : "#5fc865"; c.fillRect(bx, by, w * h.hp / h.max, 5 * z); }
    numbers(dt, X, Y); speech(g, dt, X, Y);
    if (h.hp > 0 && h.hp < h.max * .3 && !at) { var q2 = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .65); q2.addColorStop(0, "rgba(200,30,20,0)"); q2.addColorStop(1, "rgba(200,30,20,.38)"); c.fillStyle = q2; c.fillRect(0, 0, W, H); }
    if (flash > 0) { flash -= dt * 1.4; if (!calm) { c.fillStyle = "rgba(255,255,255," + Math.max(0, flash) * .85 + ")"; c.fillRect(0, 0, W, H); } }
  }
  function circle(x, y, r, fill) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (fill) c.fill(); else c.stroke(); }
  function cloud(x, y, r, al, strong) { c.globalAlpha = al * (strong ? .34 : .26); c.fillStyle = "#4f9a3c"; circle(x, y, r, true); c.globalAlpha = al * .5; c.fillStyle = "#6fc04f"; for (var i = 0; i < 9; i++) { var a = i / 9 * TAU + clock * (calm ? 0 : .5), k = .72 + .12 * Math.sin(clock * 2 + i * 2); circle(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, r * .17, true); } c.globalAlpha = al * .8; c.lineWidth = 2 * z; c.strokeStyle = "#3b7d2e"; circle(x, y, r); c.globalAlpha = 1; }
  function hero(g, X, Y) {
    var h = g.hero, hop = h.moving && !calm ? Math.abs(Math.sin(clock * 11)) * 4 : 0, x = X(h.x), y = Y(h.y + 17 - hop), id = g.charm > 0 && g.cls === "gwangdae" ? "gwangdae" : g.cls, s = sprite(id, 1, h.face < 0);
    if (h.spin > 0) { c.save(); c.translate(x, Y(h.y)); c.rotate(clock * 16); for (var i = 0; i < 6; i++) { c.lineWidth = (i % 2 ? 8 : 14) * z; c.strokeStyle = i % 2 ? "#fff" : "#3d62a8"; var q = Math.floor(i / 2); c.beginPath(); c.arc(0, 0, (54 + q * 26) * z, q * 2, q * 2 + 2.6); c.stroke(); } c.restore(); }
    if (h.inv > 0 && h.spin <= 0 && Math.floor(clock * 16) % 2 && !calm) c.globalAlpha = .45; c.drawImage(s, Math.round(x - s.width / 2), y - s.height + Math.round(3 * z)); c.globalAlpha = 1;
  }
  function foe(g, f, X, Y) {
    var F = D.FOES[f.id], size = F.size * (1 + f.grow * .8), lift = f.lift || 0, hop = calm || f.stun > 0 ? 0 : Math.abs(Math.sin(f.age * (f.spd / 9) + f.n)) * 3, dance = g.charm > 0;
    var s = sprite(f.id, Math.round(size * 20) / 20, (dance ? Math.floor(clock * 5 + f.n) % 2 ? 1 : -1 : f.face) < 0), x = Math.round(X(f.x) - s.width / 2), y = Math.round(Y(f.y + f.r * .72 + 4 - lift - (dance ? 3 : hop)) - s.height * (F.boss ? .95 : .97));
    c.drawImage(s, x, y); if (f.hit > .03 && (!calm || f.hit > .09)) { c.globalAlpha = .8; c.drawImage(sprite(f.id, Math.round(size * 20) / 20, (dance ? 1 : f.face) < 0, "#ffffff"), x, y); c.globalAlpha = 1; }
    if (dance) { c.fillStyle = "#c2307a"; c.font = 15 * z + "px Galmuri, sans-serif"; c.textAlign = "center"; c.fillText("♪", X(f.x) + Math.sin(clock * 6 + f.n) * 8 * z, y - 2 * z); }
    if (F.elite) { var w = 50 * z; c.fillStyle = INK; c.fillRect(X(f.x) - w / 2 - 2 * z, y - 10 * z, w + 4 * z, 8 * z); c.fillStyle = "#e5503f"; c.fillRect(X(f.x) - w / 2, y - 8 * z, w * f.hp / f.max, 4 * z); }
  }
  function effects(dt, X, Y) {
    fx = fx.filter(function (e) {
      e.life -= dt; var k = Math.max(0, e.life / e.full), x = X(e.x), y = Y(e.y), i;
      if (e.k === "slash") { c.globalAlpha = k * .9; c.fillStyle = "#fff"; c.beginPath(); var h = e.half; c.arc(x, y, e.r * z, e.a - h, e.a + h); c.arc(x, y, e.r * z * (.58 + .36 * (1 - k)), e.a + h, e.a - h, true); c.fill(); c.globalAlpha = k * .55; c.lineWidth = 3 * z; c.strokeStyle = "#3d62a8"; c.beginPath(); c.arc(x, y, e.r * z, e.a - h, e.a + h); c.stroke(); }
      else if (e.k === "boom") { c.globalAlpha = k; c.fillStyle = "#f2702a"; circle(x, y, e.r * z * (1.05 - k * .5), true); c.fillStyle = "#ffe08a"; circle(x, y, e.r * z * .62 * k, true); }
      else if (e.k === "ring") { c.globalAlpha = k; c.lineWidth = e.w * z * k + 1; c.strokeStyle = e.c; circle(x, y, e.r * z * (1 - k * k * .75)); }
      else if (e.k === "bolt") { c.globalAlpha = Math.min(1, k * 2); for (i = 0; i < 2; i++) { c.strokeStyle = i ? "#fffbe0" : "#f0b020"; c.lineWidth = (i ? 3 : 8) * z; c.beginPath(); c.moveTo(x + Math.sin(e.s) * 40 * z, y - 230 * z); for (var j = 1; j < 6; j++) c.lineTo(x + Math.sin(e.s + j * 2.4) * (6 - j) * 6 * z, y - (230 - j * 46) * z); c.stroke(); } }
      else if (e.k === "rain") { var q = Math.max(0, k * 2 - 1); c.fillStyle = "#fdf6e0"; c.globalAlpha = q > 0 ? 1 : k * 2; c.fillRect(x - 1.5 * z, y - (24 + q * 200) * z, 3 * z, 24 * z); c.fillStyle = "#d8433b"; c.fillRect(x - 2.5 * z, y - (26 + q * 200) * z, 5 * z, 6 * z); }
      else if (e.k === "die") { var F = D.FOES[e.id], s = sprite(e.id, Math.round(F.size * (1 + (e.grow || 0) * .8) * 20) / 20, e.face < 0, "#ffffff"); c.globalAlpha = k; var w = s.width * (1 + (1 - k) * .25), hh = s.height * (.3 + k * .7); c.drawImage(s, x - w / 2, y + 12 * z - hh, w, hh); }
      else if (e.k === "bit") { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 420 * dt; c.globalAlpha = Math.min(1, k * 2); c.fillStyle = e.c; c.fillRect(x, y, 4 * z, 4 * z); }
      c.globalAlpha = 1; return e.life > 0;
    });
  }
  function numbers(dt, X, Y) {
    c.textAlign = "center"; c.lineJoin = "round"; c.strokeStyle = INK;
    nums = nums.filter(function (n) { n.life -= dt; if (!calm) n.y -= 34 * dt; c.font = Math.round((n.big ? 19 : 13) * z) + "px Galmuri, sans-serif"; c.globalAlpha = Math.max(0, Math.min(1, n.life * 5)); c.lineWidth = 3.4 * z; c.strokeText(n.n, X(n.x), Y(n.y)); c.fillStyle = n.c; c.fillText(n.n, X(n.x), Y(n.y)); return n.life > 0; }); c.globalAlpha = 1;
  }
  function speech(g, dt, X, Y) {
    if (!bubble || !g.boss) { return; } bubble.life -= dt; if (bubble.life <= 0) { bubble = null; return; }
    var f = g.boss, s = 15 * z; c.font = s + "px Galmuri, sans-serif"; var w = c.measureText(bubble.text).width + 22 * z, h = 30 * z, x = Math.max(8 * z, Math.min(W - w - 8 * z, X(f.x) - w / 2)), y = Math.max(118 * z, Math.min(H - h - 90 * z, Y(f.y - 125)));
    c.fillStyle = INK; c.fillRect(x - 2 * z, y - 2 * z, w + 4 * z, h + 4 * z); c.fillStyle = "#fff"; c.fillRect(x, y, w, h); c.fillStyle = INK; c.textAlign = "left"; c.fillText(bubble.text, x + 11 * z, y + 21 * z);
  }
  window.DRAW = { init: init, fit: fit, frame: frame, react: react, clear: function () { fx = []; nums = []; shake = 0; flash = 0; bubble = null; }, setCalm: function (v) { calm = v; }, count: function () { return fx.length; } };
})();
