/* 손으로 쓴 글자 알아보기. 쓴 획을 획 자료(strokes.js)와 견주어 어느 글자에 가장 가까운지 찾는다.
   좌표는 모두 109×109 칸 기준이고, 획 하나는 [[x, y], …] 이다. */
(function () {
  "use strict";
  var DATA = window.KN_STROKES, N = 14, cache = {};
  var SMALL = { "っ": "つ", "ゃ": "や", "ゅ": "ゆ", "ょ": "よ", "ッ": "ツ", "ャ": "ヤ", "ュ": "ユ", "ョ": "ヨ" };
  function of(re) { return Object.keys(DATA).filter(function (c) { return re.test(c) && !SMALL[c]; }); }
  var KANA = of(/[ぁ-ん]/), KATA = of(/[ァ-ヶ]/), KANJI = of(/[^ぁ-んァ-ヶ]/);

  function length(p) { var s = 0; for (var i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
  function resample(p, n) {
    var total = length(p), step = total / (n - 1), out = [p[0]], d = 0, i = 1, prev = p[0];
    if (total < .01) { for (out = [], i = 0; i < n; i++) out.push(p[0]); return out; }
    while (out.length < n - 1 && i < p.length) {
      var seg = Math.hypot(p[i][0] - prev[0], p[i][1] - prev[1]);
      if (d + seg >= step && seg > 0) { var t = (step - d) / seg; prev = [prev[0] + t * (p[i][0] - prev[0]), prev[1] + t * (p[i][1] - prev[1])]; out.push(prev); d = 0; }
      else { d += seg; prev = p[i]; i++; }
    }
    while (out.length < n) out.push(p[p.length - 1]);
    return out;
  }
  function box(strokes) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    strokes.forEach(function (s) { s.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  // 크기와 위치를 맞춘다. 가로세로 비율은 글자를 가르는 단서라서 반만 맞춘다
  function shape(strokes) {
    var b = box(strokes), m = Math.max(b.w, b.h, 1), sx = 1 / Math.sqrt(Math.max(b.w, m * .25) * m), sy = 1 / Math.sqrt(Math.max(b.h, m * .25) * m), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    var norm = strokes.map(function (s) { return s.map(function (p) { return [(p[0] - cx) * sx, (p[1] - cy) * sy]; }); });
    var total = 0, lens = norm.map(function (s) { var l = length(s); total += l; return l; });
    var cloud = [];
    norm.forEach(function (s, i) { cloud = cloud.concat(resample(s, Math.max(2, Math.round(64 * lens[i] / (total || 1))))); });
    return { strokes: norm.map(function (s) { return resample(s, N); }), lens: lens, total: total || 1, cloud: cloud };
  }
  function model(c) {
    if (cache[c]) return cache[c];
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    var raw = DATA[c].map(function (d) {
      path.setAttribute("d", d);
      var l = path.getTotalLength(), out = [];
      for (var i = 0; i <= 24; i++) { var p = path.getPointAtLength(l * i / 24); out.push([p.x, p.y]); }
      return out;
    });
    cache[c] = shape(raw); cache[c].raw = raw;
    return cache[c];
  }
  function near(a, b) {
    var s = 0;
    a.forEach(function (p) { var m = 1e9; for (var i = 0; i < b.length; i++) { var dx = p[0] - b[i][0], dy = p[1] - b[i][1], d = dx * dx + dy * dy; if (d < m) m = d; } s += Math.sqrt(m); });
    return s / a.length;
  }
  function between(a, b, back) { var s = 0; for (var i = 0; i < N; i++) { var q = b[back ? N - 1 - i : i]; s += Math.hypot(a[i][0] - q[0], a[i][1] - q[1]); } return s / N; }
  // 획끼리 짝짓기. 순서나 방향이 달라도 모양이 같으면 받아 준다
  function match(a, b) {
    var pairs = [], usedA = {}, usedB = {}, cost = 0, weight = 0, order = [], back = 0;
    a.strokes.forEach(function (s, i) { b.strokes.forEach(function (t, j) { var f = between(s, t), r = between(s, t, true) + .04; pairs.push([Math.min(f, r) + (i === j ? 0 : .015), i, j, r < f]); }); });
    pairs.sort(function (x, y) { return x[0] - y[0]; });
    pairs.forEach(function (p) {
      if (usedA[p[1]] || usedB[p[2]]) return;
      usedA[p[1]] = usedB[p[2]] = 1; order[p[1]] = p[2]; if (p[3]) back++;
      var w = b.lens[p[2]] / b.total + .5 / b.strokes.length; cost += p[0] * w; weight += w;
    });
    return { cost: cost / (weight || 1), order: order, back: back };
  }
  function distance(ink, c) {
    var m = model(c), n = ink.strokes.length, k = m.strokes.length;
    var cloud = (near(ink.cloud, m.cloud) + near(m.cloud, ink.cloud)) / 2;
    if (n === k) return cloud * .9 + match(ink, m).cost * .45;
    return cloud * 1.25 + .045 + .05 * Math.abs(n - k) / Math.max(2, Math.min(n, k) * .6); // 획을 이어 썼거나 나눠 썼을 때
  }
  function rank(strokes, chars) {
    var ink = shape(strokes);
    return chars.map(function (c) { return [c, distance(ink, c)]; }).sort(function (a, b) { return a[1] - b[1]; });
  }
  // 판정: ok 이면 맞음. why 는 empty(빈칸) · small(작게 써야 함) · big(크게 써야 함) · other(다른 글자로 보임) · unclear(알아보기 어려움)
  function judge(strokes, target) {
    if (!strokes.length) return { ok: false, why: "empty" };
    var big = SMALL[target] || target, list = rank(strokes, /[ぁ-ん]/.test(big) ? KANA : /[ァ-ヶ]/.test(big) ? KATA : KANJI), best = list[0];
    var mine = list.filter(function (x) { return x[0] === big; })[0][1];
    if (best[0] !== big && mine > best[1] * 1.08 + .004 && best[1] < .16) return { ok: false, why: "other", looks: best[0] };
    if (mine > .2 || best[1] > .24) return { ok: false, why: "unclear" };
    if (best[0] !== big && mine > best[1] * 1.08 + .004) return { ok: false, why: "other", looks: best[0] };
    var b = box(strokes), size = Math.max(b.w, b.h);
    if (SMALL[target] && size > 74) return { ok: false, why: "small" };
    if (!SMALL[target] && Object.keys(SMALL).some(function (s) { return SMALL[s] === target; }) && size < 40) return { ok: false, why: "big" };
    var m = model(big), tip = "", k = m.strokes.length;
    if (strokes.length !== k) tip = "count";
    else { var r = match(shape(strokes), m); if (r.order.some(function (j, i) { return j !== i; })) tip = "order"; else if (r.back) tip = "back"; }
    return { ok: true, tip: tip, need: k };
  }
  window.KN_INK = { judge: judge, rank: rank, model: model, KANA: KANA, KATA: KATA, KANJI: KANJI, SMALL: SMALL, has: function (c) { return !!DATA[c]; }, paths: function (c) { return DATA[c]; } };
})();
