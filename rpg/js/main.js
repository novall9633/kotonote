/* 화면과 조작. 손가락(또는 마우스)으로 끌거나 방향키로 움직이고, 고를 때는 게임이 멈춘다 */
(function () {
  "use strict";
  var D = window.DATA, G = window.GAME, R = window.DRAW, S = window.SOUND, A = window.ART, KEY = "passes-horde-v1", STEP = 1 / 60;
  function $(i) { return document.getElementById(i); }
  var view = $("view"), panel = $("panel"), hud = $("hud"), save = load(), chosen = save.last || "musa", hard = false, g = null, demo = null, mode = "title", last = 0, acc = 0, slow = 0, keys = {}, stick = null, openAt = 0, shown = {}, toastT = 0;

  function load() {
    var s = { best: {}, muted: false, last: null };
    try { var raw = JSON.parse(localStorage.getItem(KEY) || "null") || {}; D.ORDER.forEach(function (c) { var b = raw.best && raw.best[c]; if (b && b.pass >= 1 && b.pass <= 12 && b.kills >= 0) s.best[c] = { pass: b.pass | 0, kills: b.kills | 0, win: b.win === true, hot: b.hot === true }; }); s.muted = raw.muted === true; if (D.CLASSES[raw.last]) s.last = raw.last; } catch (e) { /* 못 읽으면 처음부터 */ }
    return s;
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장이 막혀도 놀 수 있다 */ } }
  function pic(id, cls) { return '<canvas class="pic ' + (cls || "") + '" data-pic="' + id + '" aria-hidden="true"></canvas>'; }
  function paint(el) { el.querySelectorAll("[data-pic]").forEach(function (c) { A.fit(c, c.dataset.pic, el.id === "kit" ? 64 : c.dataset.pic === "tiger" ? 320 : 144); }); }
  function open_(cls, html) { panel.className = "panel " + cls; panel.innerHTML = html; panel.hidden = false; paint(panel); panel.scrollTop = 0; stick = null; openAt = performance.now(); var f = panel.querySelector("[data-focus]"); if (f) f.focus({ preventScroll: true }); }
  function btn(act, label, cls, focus) { return '<button type="button" class="' + (cls || "go") + '" data-act="' + act + '"' + (focus ? " data-focus" : "") + ">" + label + "</button>"; }
  function clockText(t) { t = Math.floor(t); return Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2); }

  /* ---------- 첫 화면 ---------- */
  function title() {
    mode = "title"; g = null; hud.hidden = true; S.music(false); R.clear(); demo = G.create(chosen, null); demo.view = R.fit(innerWidth, innerHeight);
    var c = D.CLASSES[chosen], won = D.ORDER.some(function (k) { return save.best[k] && save.best[k].win; }); if (!won) hard = false;
    open_("title", '<div class="head"><div><h1>열두 고개</h1><p class="lead">움직이기만 하면 돼요. 공격은 저절로 나가요. 6분을 버티고 호랑이를 잡으세요.</p></div>' + pic("tiger") + '</div><div class="jobs" role="group" aria-label="직업 고르기">' + D.ORDER.map(function (k) { var b = save.best[k]; return '<button type="button" data-act="job" data-v="' + k + '" aria-pressed="' + (k === chosen) + '">' + pic(k) + "<b>" + D.CLASSES[k].name + "</b><small>" + (!b ? "&nbsp;" : b.hot ? "매운맛 완주" : b.win ? "완주" : b.pass + "고개") + "</small></button>"; }).join("") + '</div><p class="sum">' + c.sum + '</p><ul class="kit"><li>' + pic(c.own) + "<span><b>" + D.WEAPONS[c.own].name + "</b>" + D.WEAPONS[c.own].text(1) + "</span></li><li>" + pic("bolt") + "<span><b>필살기: " + c.ult + "</b>" + c.ultSum + "</span></li></ul>" + (won ? '<label class="hot"><input type="checkbox" id="hot"' + (hard ? " checked" : "") + "> 매운맛 <small>적이 더 많고, 튼튼하고, 아파요</small></label>" : "") + '<div class="acts">' + btn("start", "시작하기", "go", true) + '</div><p class="how">손가락이나 마우스로 끌기, 또는 방향키. 필살기는 스페이스</p>');
  }
  function start() { save.last = chosen; store(); g = G.create(chosen, null, hard); g.view = R.fit(innerWidth, innerHeight); demo = null; mode = "play"; panel.hidden = true; panel.innerHTML = ""; hud.hidden = false; shown = {}; $("kit").innerHTML = ""; R.clear(); acc = 0; slow = 0; S.wake(); S.music(true); view.focus({ preventScroll: true }); eat(); hudding(); }
  function levelUp() {
    mode = "level"; open_("level", "<h2>" + g.lv + "단계! <small>하나를 고르세요</small></h2><div class=\"cards\">" + g.choices.map(function (c, i) { return '<button type="button" class="card' + (c.evo ? " evo" : c.key[0] === "p" ? " thing" : "") + '" data-act="pick" data-v="' + c.key + '"' + (i ? "" : " data-focus") + ">" + pic(c.id) + '<span class="tx"><b>' + c.name + (c.tag ? " <i>" + c.tag + "</i>" : "") + "</b><span>" + c.text + '</span></span><kbd aria-hidden="true">' + (i + 1) + "</kbd></button>"; }).join("") + "</div>");
  }
  function pause() { if (mode !== "play") return; mode = "pause"; S.music(false); open_("pause", "<h2>잠깐 멈춤</h2>" + kitList() + '<div class="acts">' + btn("resume", "이어서 하기", "go", true) + btn("again", "처음부터", "sub") + btn("home", "직업 고르기", "sub") + "</div>"); }
  function kitList() { return '<ul class="kit wide">' + Object.keys(g.w).map(function (k) { var W = D.WEAPONS[k], l = g.w[k]; return "<li>" + pic(k) + "<span><b>" + (W.own && l >= D.MAXW ? W.evo : W.name) + "</b>" + (W.own && l >= D.MAXW ? "비기" : l + "단계") + "</span></li>"; }).concat(Object.keys(g.p).map(function (k) { return "<li>" + pic(k) + "<span><b>" + D.PASSIVES[k].name + "</b>" + g.p[k] + "단계</span></li>"; })).join("") + "</ul>"; }
  var ENDING = { musa: "호랑이가 꼬리를 내리고 길을 비켰다.", gungsu: "마지막 화살이 호랑이의 떡 바구니를 맞혔다.", dosa: "호랑이 이마에 부적이 붙었다. ‘떡은 하루에 하나만.’", uiwon: "호랑이는 배탈이 났다. 의원이 약을 지어 주었다.", gwangdae: "호랑이가 어깨춤을 추며 고개를 내려갔다." };
  function finish() {
    var win = g.state === "win", b = save.best[g.cls], was = b ? b.kills : 0, n = { pass: Math.max(b ? b.pass : 0, win ? 12 : g.pass), kills: Math.max(was, g.kills), win: win || !!(b && b.win), hot: (win && !!g.hard) || !!(b && b.hot) }; save.best[g.cls] = n; store(); mode = "end"; hud.hidden = true; $("toast").classList.remove("on"); S.music(false);
    var sum = 0, list = Object.keys(g.dealt).map(function (k) { sum += g.dealt[k]; return [k, g.dealt[k]]; }).sort(function (p, q) { return q[1] - p[1]; }).slice(0, 5);
    open_("end" + (win ? " win" : ""), "<h2>" + (win ? "열두 고개를 넘었어요!" : g.pass + "번째 고개에서 쓰러졌어요") + "</h2><p>" + (win ? ENDING[g.cls] : g.pass >= 12 ? "호랑이가 코앞이었어요." : "호랑이까지 고개 " + (12 - g.pass) + "개 남았어요.") + '</p><dl class="score"><div><dt>버틴 시간</dt><dd>' + clockText(g.t) + "</dd></div><div><dt>쓰러뜨린 적</dt><dd>" + g.kills + (was && g.kills > was ? " <small>최고 기록</small>" : "") + "</dd></div><div><dt>단계</dt><dd>" + g.lv + '</dd></div></dl><h3>무엇이 가장 셌나</h3><ul class="dealt">' + list.map(function (x) { var p = Math.round(x[1] / sum * 100); return "<li>" + pic(x[0] === "ult" ? "bolt" : x[0]) + "<span>" + (x[0] === "ult" ? D.CLASSES[g.cls].ult : D.WEAPONS[x[0]].own && g.w[x[0]] >= D.MAXW ? D.WEAPONS[x[0]].evo : D.WEAPONS[x[0]].name) + '</span><i><u style="width:' + p + '%"></u></i><b>' + p + "%</b></li>"; }).join("") + '</ul><div class="acts">' + btn("again", "한 판 더", "go", true) + btn("home", "직업 고르기", "sub") + "</div>");
  }

  /* ---------- 위쪽 표시: 바뀐 것만 고친다 ---------- */
  function put(id, v) { if (shown[id] !== v) { shown[id] = v; return true; } return false; }
  function hudding() {
    var x = Math.min(100, g.xp / g.need * 100).toFixed(1); if (put("xp", x)) $("xp").firstChild.style.width = x + "%";
    if (put("lv", g.lv)) $("lv").textContent = g.lv; if (put("time", clockText(g.t))) $("time").textContent = shown.time; if (put("kills", g.kills)) $("kills").textContent = g.kills;
    if (put("pass", g.pass)) { var m = ""; for (var i = 1; i <= 12; i++) { var q = i * 14 - 7, h = i % 4 ? 11 : 18; m += '<path class="' + (i < g.pass ? "past" : i === g.pass ? "now" : "") + '" d="M' + (q - 7) + " 21L" + q + " " + (21 - h) + "L" + (q + 7) + ' 21Z"/>'; } $("ridge").innerHTML = m; $("ridge").setAttribute("aria-label", "열두 고개 가운데 " + g.pass + "번째"); }
    var kit = JSON.stringify([g.w, g.p]); if (put("kit", kit)) { $("kit").innerHTML = Object.keys(g.w).concat(Object.keys(g.p)).map(function (k) { var l = g.w[k] || g.p[k]; return "<li>" + pic(k) + "<b>" + (l >= D.MAXW ? "★" : l) + "</b></li>"; }).join(""); paint($("kit")); }
    var b = g.boss; if (put("boss", b ? b.id : "")) { $("boss").hidden = !b; if (b) $("boss").firstChild.textContent = D.FOES[b.id].name; } if (b) { var p = (Math.max(0, b.hp) / b.max * 100).toFixed(1); if (put("bhp", p)) $("boss").querySelector("i").style.width = p + "%"; }
    var u = Math.floor(g.ult * 100); if (put("ult", u)) { $("ult").style.setProperty("--p", u + "%"); $("ult").classList.toggle("ready", u >= 100); $("ult").setAttribute("aria-label", "필살기 " + D.CLASSES[g.cls].ult + (u >= 100 ? ", 준비됨" : ", " + u + "%")); }
  }
  function toast(big, small) { $("toast").innerHTML = "<b>" + big + "</b>" + (small ? "<span>" + small + "</span>" : ""); $("toast").classList.add("on"); toastT = 2; }
  function eat() {
    var o = g || demo; o.log.splice(0).forEach(function (e) {
      R.react(e, o); if (!g) return; S.play(e);
      if (e.t === "pass") { var W = D.PASSES[e.n - 1]; toast(e.n + "번째 고개", W.boss ? D.FOES[W.boss].name + (W.boss === "chief" ? "이" : "가") + " 길을 막아요!" : e.n % 4 === 1 ? D.ZONES[(e.n - 1) / 4] : W.ring ? "에워싸였어요!" : ""); if (W.boss) S.music(true, true); }
      if (e.t === "die" && e.boss) { slow = .7; if (g.state === "play") { S.music(true, false); toast(D.FOES[e.id].name + " 물리침!", "두 가지를 고르세요"); } }
    });
  }

  /* ---------- 조작 ---------- */
  var CODE = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d" };
  function input() {
    var x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); if (x || y) { var m = Math.hypot(x, y); return [x / m, y / m]; }
    if (!stick) return [0, 0]; if (stick.mouse) { var a = stick.x - innerWidth / 2, b = stick.y - innerHeight / 2, d = Math.hypot(a, b); return d < 14 ? [0, 0] : [a / d, b / d]; }
    var dx = stick.x - stick.ox, dy = stick.y - stick.oy, q = Math.hypot(dx, dy); if (q > 52) { stick.ox = stick.x - dx / q * 52; stick.oy = stick.y - dy / q * 52; } return q < 7 ? [0, 0] : [dx / q * Math.min(1, q / 34), dy / q * Math.min(1, q / 34)];
  }
  view.addEventListener("pointerdown", function (e) { if (mode !== "play" || (e.pointerType === "mouse" && e.button)) return; e.preventDefault(); S.wake(); if (stick) return; stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, mouse: e.pointerType === "mouse" }; try { view.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 된다 */ } });
  view.addEventListener("pointermove", function (e) { if (stick && stick.id === e.pointerId) { stick.x = e.clientX; stick.y = e.clientY; } });
  ["pointerup", "pointercancel"].forEach(function (n) { view.addEventListener(n, function (e) { if (stick && stick.id === e.pointerId) stick = null; }); });
  view.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  function fire() { if (mode === "play" && G.ult(g)) { toast(D.CLASSES[g.cls].ult + "!"); } }
  $("ult").addEventListener("pointerdown", function (e) { e.preventDefault(); fire(); }); $("ult").addEventListener("click", function (e) { if (e.detail === 0) fire(); });
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (CODE[e.code]) { keys[CODE[e.code]] = true; if (mode === "play") e.preventDefault(); return; } if (e.repeat) return;
    if (e.code === "Space" && mode === "play") { e.preventDefault(); fire(); } else if (e.code === "Escape" || e.code === "KeyP") { if (mode === "play") pause(); else if (mode === "pause") ACT.resume(); }
    else if (mode === "level" && /^(Digit|Numpad)[1-3]$/.test(e.code)) { var b = panel.querySelectorAll(".card")[+e.code.slice(-1) - 1]; if (b) b.click(); }
  });
  document.addEventListener("keyup", function (e) { if (CODE[e.code]) keys[CODE[e.code]] = false; });
  window.addEventListener("blur", function () { keys = {}; stick = null; pause(); }); document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });
  // 카드에서 방향키로 옮겨 다니기
  panel.addEventListener("keydown", function (e) { var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; var l = Array.prototype.slice.call(panel.querySelectorAll("button:not(:disabled)")), i = l.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); l[(i + d + l.length) % l.length].focus(); });

  var ACT = {
    job: function (v) { chosen = v; title(); var f = panel.querySelector('[data-v="' + v + '"]'); if (f) f.focus({ preventScroll: true }); },
    start: start, again: function () { chosen = g.cls; hard = !!g.hard; start(); }, home: title, resume: function () { panel.hidden = true; mode = "play"; S.wake(); S.music(true, !!g.boss); view.focus({ preventScroll: true }); },
    pick: function (v) { if (performance.now() - openAt < 220) return; if (!G.pick(g, v)) return; S.play({ t: "pick" }); if (g.state === "level") { eat(); levelUp(); } else { panel.hidden = true; mode = "play"; view.focus({ preventScroll: true }); } hudding(); }
  };
  panel.addEventListener("click", function (e) { var b = e.target.closest("[data-act]"); if (!b) return; S.wake(); ACT[b.dataset.act](b.dataset.v); });
  panel.addEventListener("change", function (e) { if (e.target.id === "hot") hard = e.target.checked; });
  $("pause").addEventListener("click", pause); $("mute").addEventListener("click", function () { save.muted = !save.muted; store(); sound(); if (!save.muted) S.wake(); });
  function sound() { S.mute(save.muted); $("mute").setAttribute("aria-pressed", save.muted); $("mute").setAttribute("aria-label", save.muted ? "소리 켜기" : "소리 끄기"); }

  /* ---------- 시간 ---------- */
  function tick(now) {
    var dt = Math.min(.1, (now - last) / 1000 || 0); last = now; var size = R.fit(innerWidth, innerHeight); R.warm(mode === "play" ? 3 : 8); advance(dt, size);
    var o = g || demo; if (o) R.frame(o, mode === "pause" ? 0 : dt, mode === "title" ? (innerWidth > 860 ? { x: .5 + 240 / innerWidth, y: .5 } : { x: .5, y: .17 }) : null);
    if (mode === "play" && stick && !stick.mouse) knob(true); else knob(false); requestAnimationFrame(tick);
  }
  function advance(dt, size) {
    var n = 0;
    if (mode === "title" && demo) { demo.view = size; demo.hero.hp = demo.hero.max; acc += dt; while (acc >= STEP && n++ < 6) { acc -= STEP; if (demo.state === "level") G.pick(demo, (demo.choices.filter(function (c) { return c.id === D.CLASSES[demo.cls].own; })[0] || demo.choices[0]).key); if (demo.t > 85) { var c = demo.cls; demo = G.create(c, null); demo.view = size; } G.step(demo, STEP, Math.cos(demo.t * .55) * .55, Math.sin(demo.t * .55) * .55); } eat(); }
    if (mode === "play") {
      g.view = size; if (slow > 0) { slow -= dt; dt *= .25; } acc += dt; while (acc >= STEP && n++ < 7) { acc -= STEP; var v = input(); G.step(g, STEP, v[0], v[1]); if (g.state !== "play") break; } if (n > 6) acc = 0;
      eat(); hudding(); if (g.state === "level") levelUp(); else if (g.state !== "play") { mode = "dying"; hudding(); setTimeout(finish, 900); }
    }
    if (toastT > 0 && mode !== "pause") { toastT -= dt; if (toastT <= 0) $("toast").classList.remove("on"); }
  }
  function knob(on) { var k = $("stick"); if (put("stick", on)) k.hidden = !on; if (on) { k.style.transform = "translate(" + stick.ox + "px," + stick.oy + "px)"; k.firstChild.style.transform = "translate(" + (stick.x - stick.ox) + "px," + (stick.y - stick.oy) + "px)"; } }
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"); R.setCalm(calm.matches); calm.addEventListener("change", function () { R.setCalm(calm.matches); });
  R.init(view); document.documentElement.style.setProperty("--paper", "url(" + R.paper() + ")"); sound(); paint($("ult")); title(); requestAnimationFrame(tick);
  window.PLAY = { g: function () { return g; }, mode: function () { return mode; }, demo: function () { return demo; }, advance: function (dt) { advance(dt, g ? g.view : demo.view); } }; // 시험용
})();
