/* 병풍. 고개마다 한 폭씩, 열두 폭. 한 폭은 여섯 조각(2칸 × 3줄)이고 찾은 조각만 물감이 칠해진다 */
(function () {
  "use strict";
  var A = window.ART, V = window.SCENE, INK = A.INK, W = 150, H = 340, Z = 2, full = [];
  // main: 주인공(이름, 가로, 발 자리, 키, 가장 넓은 폭), back: 뒤에 서는 나무, front: 앞에 놓는 것
  var FOLDS = [
    { sun: [112, 62], back: [["plum", 42, 268, 196]], main: ["egg", 92, 300, 84, 110], front: [["peony", 34, 322, 46]], bird: [38, 116, 26] },
    { moon: [40, 64], back: [["pine", 108, 266, 190]], main: ["broom", 62, 302, 112, 110], front: [["rock", 118, 322, 42]], sweep: 1 },
    { bamboo: 1, main: ["boar", 78, 306, 84, 124], front: [["fungus", 26, 324, 32], ["peony", 126, 326, 34]] },
    { moon: [110, 66], back: [["pine", 34, 262, 170]], main: ["chief", 86, 306, 124, 122], front: [["rock", 24, 324, 34]] },
    { wet: 1, sun: [38, 70], back: [["pine", 122, 226, 128]], main: ["drowned", 74, 284, 120, 110], lotus: 1 },
    { mist: 1, back: [["pine", 30, 250, 150]], main: ["dark", 82, 304, 108, 126], front: [["fungus", 28, 324, 34]] },
    { sun: [40, 60], back: [["maple", 104, 262, 186]], main: ["jangseung", 58, 304, 132, 90], front: [["fungus", 118, 322, 38]] },
    { moon: [44, 72], back: [["maple", 116, 256, 170]], main: ["gumiho", 74, 306, 104, 134], front: [] },
    { moon: [112, 58], mist: 1, back: [["rock", 26, 262, 76]], main: ["reaper", 80, 304, 128, 110], front: [["fungus", 128, 324, 34]], wisp: 1 },
    { wet: 1, sun: [112, 58], main: ["imugi", 76, 286, 128, 134], clouds: 4 },
    { snow: 1, back: [["snowpine", 40, 262, 180]], main: ["iron", 82, 306, 92, 130], front: [["rock", 130, 326, 30]] },
    { snow: 1, sun: [40, 60], back: [["pine", 112, 262, 206]], main: ["tiger", 70, 308, 118, 130], front: [["rock", 132, 326, 32]], magpie: [94, 126, 34] }
  ];
  function put(x, id, a, b, h, wide, flip) { var s = A.tall(id, h * Z, (wide || 0) * Z, flip); x.drawImage(s, a - s.ox / Z, b - s.oy / Z, s.width / Z, s.height / Z); }
  function paint(n) {
    var F = FOLDS[n], T = V.LANDS[n], o = document.createElement("canvas"), x, i, g; o.width = W * Z; o.height = H * Z; x = o.getContext("2d"); x.scale(Z, Z); x.lineCap = "round"; x.fillStyle = "#f3e7c8"; x.fillRect(0, 0, W, H);
    g = x.createLinearGradient(0, 0, 0, 250); g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]); x.globalAlpha = .62; x.fillStyle = g; x.fillRect(0, 0, W, 270); x.globalAlpha = 1;
    for (i = 0; i < 40; i++) { var a = (i * 53.7) % W, b = (i * 97.3) % H, l = 5 + i % 9; x.strokeStyle = i % 2 ? "rgba(120,84,44,.13)" : "rgba(255,255,255,.3)"; x.lineWidth = .7; x.beginPath(); x.moveTo(a - l, b); x.quadraticCurveTo(a, b + 3, a + l, b); x.stroke(); }
    A.paint(x, function (p) {
      if (F.sun) p.E(F.sun[0], F.sun[1], 17, 17, "#c23b2a", { w: 1.8, shade: "rgba(120,20,10,.35)" }); if (F.moon) { p.D(F.moon[0], F.moon[1], 23, 23, "rgba(255,246,214,.3)"); p.E(F.moon[0], F.moon[1], 17, 17, "#fbf0cf", { w: 1.8, shade: "rgba(200,150,70,.25)" }); }
      V.peak(p, 34, 244, 52, 118 + n % 3 * 14, T.far, 1.3); V.peak(p, 122, 244, 48, 100 + n % 4 * 13, T.far, 1.3); V.peak(p, 80, 252, 58, 74 + n % 2 * 16, T.near, 1.7);
      for (i = 0; i < (F.clouds || 2); i++) V.cloud(p, [98, 44, 112, 36][i], [104, 142, 168, 196][i], .5 + i % 2 * .08, "#fdf6e4");
    });
    g = x.createLinearGradient(0, 196, 0, 262); g.addColorStop(0, "rgba(246,238,214,0)"); g.addColorStop(1, "rgba(246,238,214,.94)"); x.fillStyle = g; x.fillRect(0, 196, W, 66);
    x.fillStyle = T.land; x.beginPath(); x.moveTo(0, 256); x.quadraticCurveTo(50, 246, 90, 256); x.quadraticCurveTo(124, 262, W, 252); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    if (F.bamboo) A.paint(x, function (p) { [[22, 5, 5], [52, -8, 4], [98, 7, 4.6], [128, -5, 5.4]].forEach(function (q, k) { p.P("M" + (q[0] - q[2]) + " 268L" + (q[0] - q[2] + q[1]) + " 20H" + (q[0] + q[2] + q[1]) + "L" + (q[0] + q[2]) + " 268Z", k % 2 ? "#7fae6c" : "#5d9058", { w: 1.7, shade: "rgba(20,70,40,.4)" }); for (var y = 236; y > 40; y -= 32) { var s = q[1] * (268 - y) / 248; p.L("M" + (q[0] - q[2] - 1 + s) + " " + y + "Q" + (q[0] + s) + " " + (y + 3) + " " + (q[0] + q[2] + 1 + s) + " " + y, 1.8); } [70, 128, 176].forEach(function (y, j) { var d = (j + k) % 2 ? 1 : -1; for (var v = 0; v < 3; v++) p.P("M" + (q[0] + q[1] * .6) + " " + y + "q" + d * (12 + v * 2) + " " + (-8 + v * 8) + " " + d * (27 - v * 2) + " " + v * 10 + "q" + -d * 12 + " 4 " + -d * (27 - v * 2) + " " + -v * 10 + "Z", "#4f8a55", { w: 1.1, shade: 0 }); }); }); });
    (F.back || []).forEach(function (q) { put(x, q[0], q[1], q[2], q[3], 0, n % 2 === 1); });
    if (F.wet) A.paint(x, function (p) { p.P("M-6 262Q40 254 80 262T156 258V346H-6Z", "#7fabb0", { w: 2, shade: "rgba(20,60,80,.4)" }); for (var r = 0; r < 6; r++) for (var q = -1; q < 7; q++) { var a = q * 26 + (r % 2 ? 13 : 0), b = 276 + r * 12; p.L("M" + a + " " + b + "Q" + (a + 6) + " " + (b - 9) + " " + (a + 13) + " " + b + "Q" + (a + 19) + " " + (b - 9) + " " + (a + 26) + " " + b, 1.2, "#f3f1e2"); } });
    if (F.mist) for (i = 0; i < 4; i++) { x.fillStyle = "rgba(248,243,228,.6)"; x.beginPath(); x.ellipse(i % 2 ? 40 : 108, 186 + i * 22, 74, 7, 0, 0, 7); x.fill(); }
    if (F.sweep) A.paint(x, function (p) { p.L("M96 306Q120 300 138 308M92 314Q118 310 132 318", 2, "#a8773f"); p.D(122, 296, 3, 3, "#c65c38"); p.D(136, 300, 3, 2, "#d99a3c"); p.D(112, 312, 3, 2, "#c65c38"); });
    var m = F.main; x.fillStyle = "rgba(50,34,20,.2)"; x.beginPath(); x.ellipse(m[1], m[2], 40, 6, 0, 0, 7); x.fill(); put(x, m[0], m[1], m[2], m[3], m[4]);
    (F.front || []).forEach(function (q) { put(x, q[0], q[1], q[2], q[3]); }); if (F.magpie) put(x, "magpie", F.magpie[0], F.magpie[1], F.magpie[2], 0, true); if (F.bird) put(x, "magpie", F.bird[0], F.bird[1], F.bird[2]);
    if (F.lotus) A.paint(x, function (p) { [[28, 318, 1], [122, 312, .85]].forEach(function (q) { var a = q[0], b = q[1], s = q[2]; p.E(a, b + 5 * s, 24 * s, 7 * s, "#5f9a6b", { w: 1.7 }); [[-13, -10, "#e9a39a"], [13, -10, "#e9a39a"], [-6, -19, "#f0bdb0"], [6, -19, "#f0bdb0"], [0, -13, "#fbe3da"]].forEach(function (v) { p.P("M" + a + " " + b + "Q" + (a + v[0] * 1.5 * s - 5 * s) + " " + (b + v[1] * .6 * s) + " " + (a + v[0] * s) + " " + (b + v[1] * 1.3 * s) + "Q" + (a + v[0] * .9 * s + 7 * s) + " " + (b + v[1] * .5 * s) + " " + a + " " + b + "Z", v[2], { w: 1.4, shade: "rgba(180,50,60,.25)" }); }); }); });
    if (F.snow) for (i = 0; i < 46; i++) { x.fillStyle = "rgba(255,255,252,.95)"; x.beginPath(); x.arc((i * 41.3) % W, 14 + (i * 67.9) % 300, 1 + i % 3 * .6, 0, 7); x.fill(); }
    if (F.wisp) [[24, 170, 1], [130, 204, .8], [36, 226, .7]].forEach(function (q) { x.fillStyle = "rgba(96,150,180,.7)"; x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); x.moveTo(q[0], q[1] - 18 * q[2]); x.quadraticCurveTo(q[0] + 13 * q[2], q[1], q[0], q[1] + 6 * q[2]); x.quadraticCurveTo(q[0] - 13 * q[2], q[1], q[0], q[1] - 18 * q[2]); x.fill(); x.stroke(); });
    // 낙관과 비단 테두리
    var sx = F.lotus || (F.front || []).some(function (q) { return q[1] > 100; }) ? 40 - W : 0; x.save(); x.translate(sx, 0); x.fillStyle = "#b8372a"; x.fillRect(W - 27, H - 34, 14, 14); x.strokeStyle = "#f6e6c4"; x.lineWidth = 1.3; x.strokeRect(W - 25, H - 32, 10, 10); x.beginPath(); x.moveTo(W - 20, H - 32); x.lineTo(W - 20, H - 22); x.stroke(); x.restore();
    x.strokeStyle = "#2f5c8a"; x.lineWidth = 9; x.strokeRect(4.5, 4.5, W - 9, H - 9); x.strokeStyle = "#e8b93e"; x.lineWidth = 1.6; x.strokeRect(9.6, 9.6, W - 19.2, H - 19.2); x.strokeStyle = INK; x.lineWidth = 1.6; x.strokeRect(.8, .8, W - 1.6, H - 1.6);
    return o;
  }
  function has(b, i) { return (b >> i & 1) === 1; }
  // 덧칠: 같은 그림을 곱하기로 겹쳐 색이 깊어지고, 금가루가 늘고, 테두리에 금이 오른다
  function gild(x, f, w, h, n, coat) {
    var k = w / W, i, a, b, r; x.save(); x.globalCompositeOperation = "multiply"; x.globalAlpha = .035 * coat; x.drawImage(f, 0, 0, w, h); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
    for (i = 0; i < coat * 9; i++) { a = 14 + ((i + n * 7) * 61.8) % (W - 28); b = 14 + ((i + n * 3) * 137.5) % (H - 28); r = 1 + i * 7 % 5 * .42; x.fillStyle = i % 3 ? "rgba(242,196,70,.92)" : "rgba(255,236,160,.95)"; x.save(); x.translate(a * k, b * k); x.rotate(i * 1.7); x.fillRect(-r * k, -r * .7 * k, r * 2 * k, r * 1.4 * k); x.restore(); }
    x.strokeStyle = "#e8b93e"; x.lineWidth = (1.6 + coat * .55) * k; x.strokeRect(5 * k, 5 * k, w - 10 * k, h - 10 * k); if (coat >= 10) { x.strokeStyle = "#fff0b8"; x.lineWidth = 1.4 * k; x.strokeRect(5 * k, 5 * k, w - 10 * k, h - 10 * k); } x.restore();
  }
  // 찾은 조각은 진하게, 아직인 곳은 밑그림만 흐리게
  function draw(c, n, bits, coat) {
    var f = full[n], x = c.getContext("2d"), w = c.width, h = c.height, i; x.clearRect(0, 0, w, h); x.fillStyle = "#e9ddbc"; x.fillRect(0, 0, w, h); if (!f) return false; if (bits === 63) { x.drawImage(f, 0, 0, w, h); if (coat) gild(x, f, w, h, n, coat); return true; }
    x.globalAlpha = .13; x.drawImage(f, 0, 0, w, h); x.globalAlpha = 1; for (i = 0; i < 6; i++) if (has(bits, i)) { var a = i % 2 * f.width / 2, b = Math.floor(i / 2) * f.height / 3; x.drawImage(f, a, b, f.width / 2, f.height / 3, a / f.width * w, b / f.height * h, w / 2, h / 3); }
    x.strokeStyle = "rgba(94,81,68,.55)"; x.lineWidth = Math.max(1, w / 150); x.setLineDash([w / 25, w / 30]); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 3); x.lineTo(w, h / 3); x.moveTo(0, h * 2 / 3); x.lineTo(w, h * 2 / 3); x.stroke(); x.setLineDash([]); return true;
  }
  // 한 폭을 그리는 데 시간이 걸려서 한 번에 하나씩만 그린다
  function work(n) { if (n !== undefined) { if (!full[n]) full[n] = paint(n); return full[n]; } for (n = 0; n < 12; n++) if (!full[n]) { full[n] = paint(n); return n; } return -1; }
  window.FOLD = { W: W, H: H, draw: draw, work: work, get: function (n) { return full[n]; } };
})();
