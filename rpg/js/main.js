/* 화면. 여정(run)과 싸움(battle)이 계산한 것을 보여 주고, 고른 것을 전한다 */
(function () {
  "use strict";
  var D = window.DATA, B = window.BATTLE, R = window.RUN, SC = window.SCENE, SP = window.SPRITES, SO = window.SOUND, KEY = "study-passes-v1";
  function $(id) { return document.getElementById(id); }
  var panel = $("panel"), view = $("view"), ctx = view.getContext("2d"), save = load(), run = null, battle = null, busy = false, chosen = save.last || "musa", seen = null, last = 0, picksLeft = 0, inn = {};
  var END = {
    musa: "칼을 내려놓고 떡 보자기를 풀었다. 고갯마루에서 먹는 떡이 제일 맛있었다.", gungsu: "마지막 화살은 쏘지 않고 남겨 두었다. 돌아가는 길은 쏠 일이 없었다.",
    dosa: "호랑이 등에 부적을 하나 붙여 주었다. ‘떡은 하루에 하나만.’", uiwon: "호랑이의 썩은 이를 뽑아 주었다. 그 뒤로 떡을 조금만 달라고 했다.", gwangdae: "호랑이가 배를 잡고 웃었다. 이제 고개마다 탈춤판이 벌어진다."
  };

  /* ---------- 저장 ---------- */
  function load() {
    var s = { best: {}, clear: {}, muted: false, last: null, run: null };
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null") || {};
      D.ORDER.forEach(function (c) { if (raw.best && raw.best[c] > 0) s.best[c] = Math.min(12, raw.best[c] | 0); if (raw.clear && raw.clear[c] > 0) s.clear[c] = raw.clear[c] | 0; });
      s.muted = raw.muted === true; if (D.CLASSES[raw.last]) s.last = raw.last;
      if (okRun(raw.run)) s.run = raw.run;
    } catch (e) { /* 못 읽으면 처음부터 */ }
    return s;
  }
  function okRun(r) {
    return !!r && !!D.CLASSES[r.cls] && ["hp", "max", "atk", "maxEn", "extra", "tteok", "coin", "pass", "wins", "given"].every(function (k) { return typeof r[k] === "number" && isFinite(r[k]) && r[k] >= 0; }) && r.hp > 0 && r.pass >= 1 && r.pass <= 12 && r.ups && typeof r.ups === "object" && Array.isArray(r.seen) &&
      Array.isArray(r.roads) && r.roads.length > 0 && r.roads.every(function (x) { return x && (x.type === "inn" || (x.type === "event" && D.EVENTS.some(function (e) { return e.id === x.id; })) || (/^(fight|strong|boss)$/.test(x.type) && D.FOES[x.foe])); });
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장이 막혀도 놀 수 있다 */ } }
  function keep() { save.run = run && JSON.parse(JSON.stringify(run)); store(); }

  /* ---------- 작은 도구 ---------- */
  function pic(id, cls) { return '<canvas class="pic ' + (cls || "") + '" data-pic="' + id + '" aria-hidden="true"></canvas>'; }
  function draw() { panel.querySelectorAll("[data-pic]").forEach(function (c) { var s = SP.get(c.dataset.pic); c.width = s.width; c.height = s.height; c.getContext("2d").drawImage(s, 0, 0); }); }
  function show(html, focus) { panel.innerHTML = html; draw(); panel.scrollTop = 0; var f = panel.querySelector(focus || "[data-focus]"); if (f) f.focus({ preventScroll: true }); }
  function btn(act, label, o) { o = o || {}; return '<button type="button" class="' + (o.cls || "go") + '" data-act="' + act + '"' + (o.v !== undefined ? ' data-v="' + o.v + '"' : "") + (o.off ? " disabled" : "") + (o.focus ? " data-focus" : "") + ">" + label + "</button>"; }
  function heroPic(b) { return b && b.hero.cls === "gwangdae" && b.hero.mask === "cry" ? "gwangdae-cry" : (b ? b.hero.cls : run ? run.cls : chosen); }

  /* ---------- 위쪽: 산줄기와 가진 것 ---------- */
  function ridge() {
    var n = run ? run.pass : 0, d = "M0 30", marks = "", x, h;
    for (var i = 1; i <= 12; i++) { x = i * 24 - 12; h = i % 4 ? 15 : 24; d += "L" + (x - 8) + " 28L" + x + " " + (30 - h) + "L" + (x + 8) + " 28"; marks += '<path class="' + (i < n ? "past" : i === n ? "now" : "") + '" d="M' + (x - 11) + " 30L" + x + " " + (30 - h) + "L" + (x + 11) + ' 30Z"/>'; }
    $("ridge").innerHTML = marks; $("ridge").setAttribute("aria-label", n > 12 ? "열두 고개를 모두 넘음" : n ? "열두 고개 가운데 " + n + "번째" : "열두 고개");
    $("bag").innerHTML = run ? "<span>힘 <b>" + run.atk + "</b></span><span>떡 <b>" + (battle ? battle.hero.tteok : run.tteok) + "</b></span><span>엽전 <b>" + (run.coin + (battle ? battle.hero.coin : 0)) + "</b></span>" : "";
  }
  function bar(who, name, hp, max, chips, extra) {
    return '<div class="who ' + who + '"><p class="nm"><b>' + name + "</b><span>" + hp + "/" + max + '</span></p><div class="hp" role="img" aria-label="' + name + " 체력 " + hp + ", 최대 " + max + '"><i style="width:' + Math.max(0, hp / max * 100) + '%"' + (hp / max < .3 ? ' class="low"' : "") + "></i></div>" + (extra || "") + (chips.length ? '<p class="chips">' + chips.map(function (c) { return "<span>" + c + "</span>"; }).join("") + "</p>" : "") + "</div>";
  }
  function bars() {
    var out = "";
    if (battle) {
      var h = battle.hero, f = battle.foe, F = D.FOES[f.id], hc = [], fc = [], it = B.intent(battle);
      if (h.block) hc.push("막기 " + h.block); if (h.aim) hc.push("조준 " + h.aim); if (h.buff) hc.push("피해 +" + h.buff * 30 + "%"); if (h.weak) hc.push("힘빠짐 " + h.weak); if (h.evade) hc.push("피할 준비"); if (h.cls === "gwangdae") hc.push(h.mask === "smile" ? "웃는 탈" : "우는 탈");
      if (f.block) fc.push("막기 " + f.block); if (f.poison) fc.push("독 " + f.poison); if (f.weak) fc.push("힘빠짐 " + f.weak); if (f.grow) fc.push("커짐 " + f.grow);
      out = bar("me", D.CLASSES[h.cls].name, seen.hero, h.max, hc) + bar("foe", (f.strong ? "힘센 " : "") + F.name, seen.foe, f.max, fc, battle.over ? "" : '<p class="next ' + (it.attack ? "hit" : it.type === "charge" ? "warn" : "") + '"><span class="sr">다음 움직임: </span>' + it.text + "</p>");
    } else if (run) out = bar("me", D.CLASSES[run.cls].name, run.hp, run.max, []);
    $("bars").innerHTML = out; ridge();
  }

  /* ---------- 첫 화면: 직업 고르기 ---------- */
  function title() {
    run = null; battle = null; document.body.className = "at-title"; SC.clear(); SC.set({ zone: 0, hero: chosen, foe: null, road: null, grow: 0 }); bars();
    var c = D.CLASSES[chosen], a = B.tools({ hero: { cls: chosen, atk: c.atk, hp: c.hp, max: c.hp, ups: {}, buff: 0, weak: 0, aim: 0, mask: "smile", stole: 0 }, foe: { poison: 0, block: 0 }, log: [] }, null);
    show('<div class="title"><h1>열두 고개</h1><p>떡 하나 주면 안 잡아먹지. 호랑이가 지키는 열두 고개를 넘어가세요.</p></div>' +
      '<div class="jobs" role="group" aria-label="직업 고르기">' + D.ORDER.map(function (id) { return '<button type="button" data-act="job" data-v="' + id + '" aria-pressed="' + (id === chosen) + '">' + pic(id) + "<b>" + D.CLASSES[id].name + "</b>" + (save.clear[id] ? "<small>넘었어요</small>" : save.best[id] ? "<small>" + save.best[id] + "고개</small>" : "") + "</button>"; }).join("") + "</div>" +
      '<div class="job"><p><b>' + c.easy + "</b> · 체력 " + c.hp + " · 힘 " + c.atk + "</p><p>" + c.sum + "</p><dl>" + c.skills.map(function (s) { return "<div><dt>" + s.name + (s.cost ? ' <i class="cost">' + s.cost + "</i>" : "") + "</dt><dd>" + s.text(a) + "</dd></div>"; }).join("") + "</dl></div>" +
      '<div class="acts">' + (save.run ? btn("resume", "이어서 하기: " + D.CLASSES[save.run.cls].name + ", " + save.run.pass + "번째 고개", { focus: true }) : "") + btn("start", c.name + ((c.name.charCodeAt(c.name.length - 1) - 44032) % 28 ? "으로" : "로") + " 떠나기", { cls: save.run ? "sub" : "go", focus: !save.run }) + "</div>");
  }

  /* ---------- 갈림길 ---------- */
  function map() {
    battle = null; document.body.className = ""; var z = R.zone(run.pass); SC.clear(); SC.set({ zone: z, hero: run.cls, foe: null, road: null, grow: 0 }); keep(); bars();
    if (run.pass > (save.best[run.cls] || 0)) { save.best[run.cls] = run.pass; store(); }
    show("<h2>" + run.pass + "번째 고개 <small>" + D.ZONES[z].name + "</small></h2>" + (run.roads.length > 1 ? "<p>어느 길로 갈까요?</p>" : "<p>길이 하나뿐이에요. 무언가 버티고 서 있어요.</p>") + '<div class="roads n' + run.roads.length + '">' + run.roads.map(function (r, i) {
      var f = D.FOES[r.foe], t = r.type === "inn" ? ["inn", "주막", "쉬고 장을 봐요"] : r.type === "event" ? ["sign", "낯선 기척", "무슨 일이 생길지 몰라요"] : [r.foe, (r.type === "strong" ? "힘센 " : "") + f.name, r.type === "fight" ? "이기면 성장 1번" : r.type === "strong" ? "이기면 성장 2번, 떡 1개" : "이기면 성장 2번, 떡 2개"];
      return '<button type="button" class="road ' + r.type + '" data-act="road" data-v="' + i + '"' + (i ? "" : " data-focus") + ">" + pic(t[0]) + "<span><b>" + t[1] + "</b><small>" + t[2] + "</small></span></button>";
    }).join("") + "</div>");
  }
  function road(i) {
    var r = run.roads[i]; if (!r) return;
    if (r.type === "inn") { inn = {}; SC.set({ road: "inn" }); return innView("따뜻한 국 냄새가 나요."); }
    if (r.type === "event") { SC.set({ road: "sign" }); return eventView(r.id); }
    battle = B.create(run, r.foe, run.pass, r.type === "strong"); seen = { hero: battle.hero.hp, foe: battle.foe.hp }; busy = false;
    SC.clear(); SC.set({ foe: r.foe, road: null, grow: 0 }); bars(); fightView("“" + D.FOES[r.foe].line.replace(/[“”]/g, "") + "”", true);
  }

  /* ---------- 싸움 ---------- */
  function fightView(msg, first) {
    var b = battle, h = b.hero, p = B.price(b), pips = ""; for (var i = 0; i < h.maxEn; i++) pips += '<i class="' + (i < h.en ? "on" : "") + '"></i>';
    var keepFocus = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.v;
    show('<p class="msg" role="status">' + msg + '</p><p class="en"><span>기력 <b>' + h.en + "</b></span>" + pips + '</p><div class="skills">' + D.CLASSES[h.cls].skills.map(function (s, i) {
      var a = B.tools(b, s), c = B.cost(b, s), wait = h.cd[s.id];
      return '<button type="button" class="skill" data-act="skill" data-v="' + s.id + '"' + (B.can(b, s) && !busy ? "" : " disabled") + '><b><kbd aria-hidden="true">' + (i + 1) + "</kbd>" + s.name + (h.ups[s.id] ? '<em title="강화함">+</em>' : "") + (c ? '<i class="cost"><span class="sr">기력 </span>' + c + "</i>" : "") + "</b><span>" + (wait ? wait + "턴 뒤에 쓸 수 있어요" : s.text(a)) + "</span></button>";
    }).join("") + '</div><div class="food">' + btn("eat", "떡 먹기 <small>체력 +" + Math.round(h.max * .3) + ", 턴 안 씀</small>", { cls: "sub", off: busy || !B.canEat(b) }) +
      btn("give", b.foe.boss && !p ? "떡 주기 <small>떡에는 관심이 없어요</small>" : "떡 " + p + "개 주기 <small>" + (b.foe.id === "tiger" ? "한 턴 쉬어요" : "싸우지 않고 지나가요") + "</small>", { cls: "sub", off: busy || !p || h.tteok < p }) + "</div>",
      keepFocus ? '[data-v="' + keepFocus + '"]:not(:disabled)' : first ? ".skill:not(:disabled)" : ".none");
  }
  var WAIT = { skill: 90, foeHit: 170, poison: 330, foeMove: 260, heroHit: 210, note: 190, block: 170, heal: 240, eat: 120, give: 260, say: 420, end: 750 };
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function playLog() {
    busy = true; var b = battle, list = b.log.splice(0), msg = ""; panel.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
    for (var i = 0; i < list.length; i++) {
      var e = list[i]; if (battle !== b) return;
      SC.react(e); SO.play(e);
      if (e.t === "foeHit") seen.foe -= e.n; if (e.t === "poison") seen.foe -= e.n; if (e.t === "heroHit") seen.hero -= e.n;
      if (e.t === "heal") seen[e.who === "hero" ? "hero" : "foe"] += e.n;
      if (e.t === "skill") msg = e.name + "!"; if (e.t === "foeMove") msg = D.FOES[b.foe.id].name + ": " + e.text; if (e.t === "say") msg = e.text; if (e.t === "give") msg = "떡을 건넸다.";
      if (msg) { var m = panel.querySelector(".msg"); if (m && m.textContent !== msg) m.textContent = msg; }
      seen.hero = Math.max(0, seen.hero); seen.foe = Math.max(0, seen.foe); paintBars();
      await wait(WAIT[e.t] || 100);
    }
    if (battle !== b) return;
    seen = { hero: b.hero.hp, foe: b.foe.hp }; busy = false; SC.set({ hero: heroPic(b) }); SC.grow(b.foe.grow); bars();
    if (b.over) return over();
    fightView(msg || "어떻게 할까요?");
  }
  function paintBars() { [["me", "hero"], ["foe", "foe"]].forEach(function (w) { var el = document.querySelector("#bars ." + w[0]); if (!el) return; var max = battle[w[1]].max, v = seen[w[1]]; el.querySelector(".nm span").textContent = v + "/" + max; var i = el.querySelector(".hp i"); i.style.width = v / max * 100 + "%"; i.classList.toggle("low", v / max < .3); }); }
  function useSkill(id) { if (busy || !battle || battle.over) return; if (B.act(battle, id)) { if (id === "mask") SC.set({ hero: heroPic(battle) }); playLog(); } }

  function over() {
    var b = battle, F = D.FOES[b.foe.id], res;
    if (b.over === "lose") {
      save.run = null; store(); var p = run.pass;
      return show('<div class="end"><h2>' + p + "번째 고개에서 쓰러졌어요</h2><p>" + F.name + "의 체력이 " + b.foe.hp + " 남아 있었어요." + (b.hero.tteok ? " 떡도 " + b.hero.tteok + "개 남았고요." : "") + '</p><div class="acts">' + btn("again", "다시 떠나기", { focus: true }) + btn("home", "다른 직업 고르기", { cls: "sub" }) + "</div></div>");
    }
    res = R.settle(run, b); battle = null; bars();
    if (run.pass === R.LAST) return finale();
    if (!res.picks) { R.next(run); keep(); return show('<div class="end"><h2>떡을 받고 물러갔어요</h2><p>싸우지 않아서 얻은 것도 없어요.</p><div class="acts">' + btn("map", "다음 고개로", { focus: true }) + "</div></div>"); }
    picksLeft = res.picks; growView("엽전 +" + res.coin + (res.tteok ? ", 떡 +" + res.tteok : "") + (b.foe.boss ? ", 체력도 조금 돌아왔어요" : ""), F.name);
  }
  function growView(got, foe) {
    var list = R.growth(run);
    show("<h2>" + (foe ? foe + " 물리침" : "하나 더 고르세요") + (got ? " <small>" + got + "</small>" : "") + "</h2><p>무엇을 키울까요?" + (picksLeft > 1 ? " 두 번 고를 수 있어요." : "") + '</p><div class="grow">' + list.map(function (g, i) { return '<button type="button" class="card' + (g.key.slice(0, 3) === "up:" ? " up" : "") + '" data-act="grow" data-v="' + g.key + '"' + (i ? "" : " data-focus") + "><b>" + g.name + "</b><span>" + g.text + "</span></button>"; }).join("") + "</div>");
  }
  function finale() {
    var c = run.cls; save.clear[c] = (save.clear[c] || 0) + 1; save.best[c] = 12; save.run = null; store(); SO.play({ t: "finale" });
    show('<div class="end"><h2>열두 고개를 모두 넘었어요!</h2><p>' + END[c] + "</p><p>" + run.wins + "번 이겼고, " + (run.given ? run.given + "번은 떡을 주고 지나왔어요." : "한 번도 떡으로 비켜 가지 않았어요.") + "</p>" + '<div class="acts">' + btn("home", "다른 직업으로 떠나기", { focus: true }) + "</div></div>");
    run.pass = 13; SC.set({ foe: null, road: "tiger" }); ridge();
  }

  /* ---------- 주막 · 사건 ---------- */
  function innView(msg) {
    show("<h2>주막 <small>" + msg + '</small></h2><div class="shop">' + R.INN.map(function (x, i) {
      var off = (x.once && inn[x.key]) || run.coin < x.price || (/sleep|soup/.test(x.key) && run.hp >= run.max);
      return '<button type="button" class="card" data-act="buy" data-v="' + i + '"' + (off ? " disabled" : "") + "><b>" + x.name + "</b><span>" + (/sleep|soup/.test(x.key) && run.hp >= run.max && !(x.once && inn[x.key]) ? "체력이 가득해요" : x.text(run)) + "</span><em>" + (x.once && inn[x.key] ? "묵었어요" : x.price ? "엽전 " + x.price : "공짜") + "</em></button>";
    }).join("") + '</div><div class="acts">' + btn("leave", "길을 나서기", { focus: true }) + "</div>");
  }
  function eventView(id) {
    var e = D.EVENTS.filter(function (x) { return x.id === id; })[0];
    show("<h2>" + e.name + "</h2><p>" + e.text + '</p><div class="picks">' + e.picks.map(function (p, i) { var ok = !p.need || p.need(run); return '<button type="button" class="card" data-act="event" data-v="' + id + ":" + i + '"' + (ok ? "" : " disabled") + "><b>" + p.label + "</b>" + (ok ? p.hint ? "<span>" + p.hint + "</span>" : "" : "<span>" + p.why + "</span>") + "</button>"; }).join("") + "</div>", ".card:not(:disabled)");
  }

  var ACT = {
    job: function (v) { chosen = v; title(); var f = panel.querySelector('[data-v="' + v + '"]'); if (f) f.focus({ preventScroll: true }); },
    start: function () { if (save.run && !confirm("하던 여정이 지워져요. 새로 떠날까요?")) return; save.last = chosen; run = R.start(chosen); map(); },
    again: function () { chosen = run ? run.cls : chosen; run = R.start(chosen); map(); },
    resume: function () { run = JSON.parse(JSON.stringify(save.run)); chosen = run.cls; map(); },
    home: title, map: map,
    road: function (v) { road(+v); }, skill: useSkill,
    eat: function () { if (!busy && B.eat(battle)) playLog(); },
    give: function () { if (!busy && B.give(battle)) playLog(); },
    grow: function (v) { R.grow(run, v); picksLeft--; bars(); if (picksLeft > 0) growView("", ""); else { R.next(run); map(); } },
    buy: function (v) { var x = R.INN[+v]; if (run.coin < x.price || (x.once && inn[x.key])) return; run.coin -= x.price; inn[x.key] = true; x.run(run); bars(); innView(x.key === "sleep" ? "푹 잤어요." : x.key === "smith" ? "쇠망치 소리가 경쾌해요." : "맛있겠다!"); },
    leave: function () { R.next(run); map(); },
    event: function (v) { var p = v.split(":"), e = D.EVENTS.filter(function (x) { return x.id === p[0]; })[0], c = e.picks[+p[1]]; if (c.need && !c.need(run)) return; run.seen.push(e.id); var text = c.run(run, Math.random); R.next(run); keep(); bars(); show("<h2>" + e.name + '</h2><p class="out">' + text + '</p><div class="acts">' + btn("map", "다음 고개로", { focus: true }) + "</div>"); }
  };
  panel.addEventListener("click", function (e) { var b = e.target.closest("[data-act]"); if (!b || b.disabled) return; SO.wake(); if (b.dataset.act !== "skill") SO.play({ t: "pick" }); ACT[b.dataset.act](b.dataset.v); });
  document.addEventListener("keydown", function (e) { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; var n = "1234".indexOf(e.key); if (n < 0 || !e.key) return; var list = panel.querySelectorAll(".skill, .road, .grow .card, .picks .card"); if (list[n] && !list[n].disabled) list[n].click(); });
  $("mute").addEventListener("click", function () { save.muted = !save.muted; store(); sound(); if (!save.muted) SO.wake(); });
  function sound() { SO.mute(save.muted); $("mute").setAttribute("aria-pressed", save.muted); $("mute").setAttribute("aria-label", save.muted ? "소리 켜기" : "소리 끄기"); }

  /* ---------- 그리기 ---------- */
  function tick(now) {
    var dt = Math.min(.05, (now - last) / 1000 || 0), w = Math.round(view.clientWidth * Math.min(3, window.devicePixelRatio || 1)); last = now;
    if (w && view.width !== w) { view.width = w; view.height = Math.round(w * SC.H / SC.W); }
    ctx.setTransform(view.width / SC.W, 0, 0, view.width / SC.W, 0, 0); SC.frame(ctx, dt); requestAnimationFrame(tick);
  }
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"); SC.setCalm(calm.matches); calm.addEventListener("change", function () { SC.setCalm(calm.matches); });
  sound(); title(); requestAnimationFrame(tick);
  window.PLAY = { run: function () { return run; }, battle: function () { return battle; }, busy: function () { return busy; } }; // 시험용
})();
