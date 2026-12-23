/* 무대. 해와 달, 다섯 봉우리를 그린 궁중 그림(일월오봉도)을 도트로 옮긴 배경에 영웅과 적을 세운다 */
(function () {
  "use strict";
  var W = 320, H = 172, GROUND = 152, S = window.SPRITES, INK = S.INK;
  var TONES = [
    { sky: ["#bfe3dc", "#e9f3df"], peak: ["#2f8f83", "#4fae93", "#8fcf9f"], line: "#1f6d68", ground: ["#7dbb5e", "#5f9c49"], leaf: ["#3f8f4a", "#59ab58"], sun: "#e0402f", moon: "#fffdf2", star: 0 },
    { sky: ["#f3b56a", "#fbe3b0"], peak: ["#9c4a3c", "#c96b41", "#eda553"], line: "#74342f", ground: ["#c58a45", "#a26c35"], leaf: ["#c8452f", "#e8792f"], sun: "#d8352b", moon: "#fff6dc", star: 0 },
    { sky: ["#22305f", "#5f7fae"], peak: ["#3f5a8c", "#6c8bb8", "#eef5fb"], line: "#2c4070", ground: ["#e8f0f6", "#bfd0e0"], leaf: ["#2f5a5a", "#dfeaf2"], sun: "#e0523f", moon: "#fffbe6", star: 1 }
  ];
  var back = {}, calm = false, st = { zone: 0, hero: null, foe: null }, fx = [], nums = [], snow = [], shake = 0, clockT = 0, look = { hero: act(), foe: act() };
  function act() { return { dx: 0, hit: 0, gone: 0, sink: 0, scale: 1 }; }

  function paint(z) {
    if (back[z]) return back[z];
    var T = TONES[z], c = document.createElement("canvas"), x = c.getContext("2d"), i, k; c.width = W; c.height = H;
    var seed = 5 + z; function r() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    for (i = 0; i < 9; i++) { x.fillStyle = mix(T.sky[0], T.sky[1], i / 8); x.fillRect(0, i * 14, W, 15); }
    if (T.star) { x.fillStyle = "#dfe9f7"; for (i = 0; i < 50; i++) x.fillRect(Math.floor(r() * W), Math.floor(r() * 80), 1, 1); }
    disc(x, 124, 30, 12, T.sun); disc(x, 196, 30, 12, T.moon);
    // 다섯 봉우리: 가운데가 가장 높고 양옆으로 짝을 이룬다. 뒤에서 앞으로 그린다
    [[160, 104, 64], [92, 82, 54], [228, 82, 54], [30, 66, 52], [290, 66, 52]].forEach(function (p) { peak(x, p[0], p[1], p[2], T); });
    x.fillStyle = T.ground[0]; x.fillRect(0, GROUND - 14, W, H); x.fillStyle = T.line; for (i = 0; i < W; i++) x.fillRect(i, GROUND - 15 + Math.round(Math.sin(i / 17) * 1.4), 1, 2);
    x.fillStyle = T.ground[1]; x.fillRect(0, GROUND + 6, W, H); for (i = 0; i < 70; i++) x.fillRect(Math.floor(r() * W), GROUND - 11 + Math.floor(r() * 16), 2 + Math.floor(r() * 4), 1);
    [[10, 1], [310, 1], [36, .72], [284, .72]].forEach(function (t) { pine(x, t[0], GROUND - 8, t[1], T); });
    return back[z] = c;
  }
  function disc(x, cx, cy, r, col) { for (var j = -r - 1; j <= r + 1; j++) { var w = Math.floor(Math.sqrt(Math.max(0, (r + 1.3) * (r + 1.3) - j * j))), v = Math.abs(j) <= r ? Math.floor(Math.sqrt(r * r + r * .6 - j * j)) : 0; x.fillStyle = INK; x.fillRect(cx - w, cy + j, w * 2, 1); if (v) { x.fillStyle = col; x.fillRect(cx - v, cy + j, v * 2, 1); } } }
  function top(u) { u = Math.abs(u); return 1 - Math.pow(u, 1.55) + Math.sin(u * 13) * .035 * u; }
  function peak(x, cx, h, half, T) {
    var base = GROUND - 12;
    for (var i = -half; i <= half; i++) {
      var y = Math.round(base - h * top(i / half)); if (y > base) continue;
      for (var yy = y; yy < base; yy++) { var d = (yy - y) / h, b = d < .16 ? 2 : d < .5 ? 1 : 0; if ((d > .13 && d < .19) || (d > .45 && d < .55)) b = (i + yy) % 2 ? b : Math.max(0, b - 1); x.fillStyle = T.peak[b]; x.fillRect(cx + i, yy, 1, 1); }
    }
    x.fillStyle = T.line; [1, .72, .46].forEach(function (k, n) { for (var i = -half * k; i <= half * k; i++) { var y = Math.round(base - h * k * top(i / (half * k)) + n * 2); if (y < base) x.fillRect(Math.round(cx + i), y, 1, n ? 1 : 2); } });
  }
  function pine(x, cx, by, k, T) {
    x.fillStyle = INK; x.fillRect(cx - 3, by - 34 * k, 6, 36 * k); x.fillStyle = "#b5563a"; x.fillRect(cx - 2, by - 34 * k, 4, 35 * k);
    [[0, 58, 13], [-9, 44, 13], [10, 38, 13], [0, 48, 15]].forEach(function (p) { blob(cx + p[0] * k, by - p[1] * k, p[2] * k + 1, INK); }); [[0, 58, 13, 0], [-9, 44, 13, 0], [10, 38, 13, 0], [0, 48, 15, 0], [-2, 60, 8, 1], [-10, 46, 8, 1], [8, 40, 8, 1]].forEach(function (p) { blob(cx + p[0] * k, by - p[1] * k, p[2] * k, T.leaf[p[3]]); });
    function blob(a, b, r, col) { x.fillStyle = col; for (var j = -Math.round(r * .5); j <= r * .5; j++) { var w = Math.round(r * Math.sqrt(1 - Math.pow(j / (r * .5 + .6), 2))); x.fillRect(Math.round(a - w), Math.round(b + j), w * 2, 1); } }
  }
  function mix(a, b, t) { function h(s, i) { return parseInt(s.substr(1 + i * 2, 2), 16); } return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(h(a, i) + (h(b, i) - h(a, i)) * t); }).join(",") + ")"; }

  function set(o) { if (o.hero !== undefined && o.hero !== st.hero) look.hero = act(); if (o.foe !== undefined) look.foe = act(); for (var k in o) st[k] = o[k]; }
  function pos(who) { return who === "hero" ? { x: st.foe || st.road ? 82 : 160, y: GROUND } : { x: 236, y: GROUND }; }
  function burst(who, col, n) { if (calm) return; var p = pos(who); for (var i = 0; i < n; i++) fx.push({ x: p.x + (Math.random() - .5) * 26, y: p.y - 14 - Math.random() * 34, vx: (Math.random() - .5) * 90, vy: -Math.random() * 80, t: .55, c: col, g: 160 }); }
  function num(who, text, col) { var p = pos(who), same = nums.filter(function (n) { return n.who === who && n.age < .35; }).length; nums.push({ who: who, text: text, c: col, x: p.x + (same % 2 ? 13 : -6) * (same ? 1 : 0), y: p.y - 58 - same * 9, t: 1.05, age: 0 }); }
  var COLORS = { fire: "#f2702a", ice: "#8fdcf5", bolt: "#ffe45c", needle: "#6cb35f", vital: "#6cb35f", charm: "#e58aa0" };
  function react(e) {
    if (e.t === "skill") { if (/hit|slash|smash|tumble|steal|needle|vital/.test(e.id)) look.hero.dx = 26; else look.hero.dx = 7; if (e.id === "bolt" && !calm) fx.push({ bolt: true, t: .3 }); if (/snipe|shot|volley/.test(e.id) && !calm) for (var i = 0; i < (e.id === "volley" ? 4 : 1); i++) fx.push({ arrow: true, x: 100 - i * 26, y: GROUND - 20 - (i % 2) * 5, t: .5 }); }
    if (e.t === "foeHit") { look.foe.hit = .2; burst("foe", COLORS[e.by] || "#fff6d8", 7); num("foe", e.n ? String(e.n) : "막음", e.n ? "#fff" : "#a9c9d6"); }
    if (e.t === "poison") { look.foe.hit = .2; burst("foe", "#7cc45f", 8); num("foe", "독 " + e.n, "#b5f08d"); }
    if (e.t === "foeMove") look.foe.dx = /charge|guard|curse|grow/.test(e.type) ? -5 : -30;
    if (e.t === "heroHit") { look.hero.hit = .2; if (!calm && e.n > 9) shake = .22; num("hero", e.n ? "−" + e.n : "막음", e.n ? "#ff9b8a" : "#a9c9d6"); }
    if (e.t === "heal") { burst(e.who, "#a5ec9a", 8); if (e.n) num(e.who, "+" + e.n, "#b5f08d"); }
    if (e.t === "note") num(e.who, e.text, "#ffe08a");
    if (e.t === "block") num(e.who, "막기 " + e.n, "#bfe6f5");
    if (e.t === "eat") num("hero", "떡!", "#ffd9e4");
    if (e.t === "end") { if (e.how === "win") look.foe.sink = 1; if (e.how === "peace") look.foe.gone = 1; if (e.how === "lose") look.hero.sink = 1; }
  }
  // 그림마다 아래 빈 줄 수가 달라서, 발이 닿는 줄을 찾아 땅에 맞춘다
  var gaps = {};
  function gap(id) { if (gaps[id] !== undefined) return gaps[id]; var s = S.get(id), d = s.getContext("2d").getImageData(0, 0, s.width, s.height).data, y = s.height; while (y-- > 0) for (var x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3]) return gaps[id] = s.height - 1 - y; return gaps[id] = 0; }
  function body(c, who, id, dt) {
    var a = look[who], s = S.get(id), p = pos(who), bob = calm ? 0 : Math.round(Math.sin(clockT * 3.2 + (who === "foe" ? 1.6 : 0)) * .8 + .5);
    a.dx += -a.dx * Math.min(1, dt * 9); if (a.hit > 0) a.hit -= dt;
    if (a.gone) a.gone = Math.min(2.2, a.gone + dt * 1.6); if (a.sink) a.sink = Math.min(2, a.sink + dt * 1.8);
    var k = who === "foe" ? 1 + Math.min(.5, (st.grow || 0) * .1) : 1, w = Math.round(s.width * k), h = Math.round(s.height * k), x = Math.round(p.x - w / 2 + a.dx + (a.gone ? (a.gone - 1) * 130 : 0)), y = Math.round(p.y - h + 4 + gap(id) * k), alpha = a.sink ? 2 - a.sink : a.gone ? Math.max(0, 2.2 - a.gone) : 1;
    if (alpha <= 0) return;
    c.globalAlpha = Math.min(1, alpha); c.fillStyle = "rgba(20,28,40,.28)"; c.fillRect(x + Math.round(w * .18), p.y + 2, Math.round(w * .64), 3); c.fillRect(x + Math.round(w * .28), p.y + 1, Math.round(w * .44), 5);
    var drop = a.sink ? Math.round((a.sink - 1) * 14) : 0;
    c.drawImage(s, 0, 0, s.width, s.height, x + (a.hit > 0 && !calm ? (Math.floor(a.hit * 40) % 2 ? 2 : -2) : 0), y + bob + drop, w, h - bob - drop);
    if (a.hit > 0) { c.globalAlpha = .75 * Math.min(1, a.hit * 6); c.drawImage(white(id), 0, 0, s.width, s.height, x, y + bob, w, h - bob); }
    c.globalAlpha = 1;
  }
  var whites = {};
  function white(id) { if (whites[id]) return whites[id]; var s = S.get(id), c = document.createElement("canvas"), x = c.getContext("2d"); c.width = s.width; c.height = s.height; x.drawImage(s, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); return whites[id] = c; }

  function frame(c, dt, scale) {
    clockT += dt; c.imageSmoothingEnabled = false; c.save();
    if (shake > 0) { shake -= dt; c.translate(Math.round((Math.random() - .5) * 5), Math.round((Math.random() - .5) * 4)); }
    c.drawImage(paint(st.zone), 0, 0);
    if (st.road) { var s = S.get(st.road); c.drawImage(s, Math.round(236 - s.width / 2), GROUND - s.height + 4 + gap(st.road)); }
    if (st.foe) body(c, "foe", st.foe, dt);
    if (st.hero) body(c, "hero", st.hero, dt);
    fx = fx.filter(function (p) {
      p.t -= dt;
      if (p.bolt) { c.fillStyle = "rgba(255,250,200," + p.t * 1.6 + ")"; c.fillRect(0, 0, W, H); c.fillStyle = "#ffe45c"; for (var y = 0, x = 238; y < GROUND - 10; y += 9) { x += (y / 9) % 2 ? 9 : -9; c.fillRect(x, y, 6, 10); } }
      else if (p.arrow) { p.x += 420 * dt; if (p.x < 100) return true; if (p.x > 236) return false; c.fillStyle = INK; c.fillRect(p.x, p.y, 15, 3); c.fillStyle = "#f4f1e6"; c.fillRect(p.x + 1, p.y + 1, 12, 1); }
      else { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), 3, 3); }
      return p.t > 0;
    });
    if (st.zone === 2 && !calm) { while (snow.length < 46) snow.push([Math.random() * W, Math.random() * H, 9 + Math.random() * 16]); c.fillStyle = "#fff"; snow.forEach(function (p) { p[1] += p[2] * dt; p[0] += Math.sin(clockT + p[2]) * 7 * dt; if (p[1] > H) { p[1] = -2; p[0] = Math.random() * W; } c.fillRect(Math.round(p[0]), Math.round(p[1]), p[2] > 18 ? 2 : 1, p[2] > 18 ? 2 : 1); }); }
    c.textAlign = "center"; c.lineJoin = "round";
    nums = nums.filter(function (n) { n.t -= dt; n.age += dt; c.font = "11px Galmuri, sans-serif"; var y = n.y - (calm ? 0 : Math.min(9, n.age * 34)); c.globalAlpha = Math.max(0, Math.min(1, n.t * 4)); c.lineWidth = 3; c.strokeStyle = INK; c.strokeText(n.text, n.x, y); c.fillStyle = n.c; c.fillText(n.text, n.x, y); c.globalAlpha = 1; return n.t > 0; });
    c.restore();
  }
  window.SCENE = { W: W, H: H, set: set, react: react, frame: frame, grow: function (n) { st.grow = n; }, clear: function () { fx = []; nums = []; shake = 0; }, setCalm: function (v) { calm = v; } };
})();
