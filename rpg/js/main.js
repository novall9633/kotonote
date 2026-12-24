/* 화면과 조작. 규칙은 GAME, 그림은 SCENE이 맡고 여기서는 잇기만 한다 */
(function () {
  "use strict";
  var D = window.DATA, G = window.GAME, A = window.ART, V = window.SCENE, FOLD = window.FOLD, N = window.SOUND, KEY = "passes-grow-v1", PREF = "passes-grow-sound";
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var S = null, B = null, tab = "bag", item = null, shown = null, talk = [], open = false, loud = true, last = 0, saveT = 0, uiT = 0, selfT = 0, warmT = 0, wiped = false, mark = Date.now(), gone = null, readT = 0, still = matchMedia("(prefers-reduced-motion: reduce)");
  var ICON = { musa: "sword", gungsu: "bow", dosa: "bolt", uiwon: "tonic", gwangdae: "fan" }, TABS = [["bag", "보따리", "bag"], ["train", "수련", "power"], ["ally", "동료", "drum"], ["fold", "병풍", "fold"], ["road", "고갯길", "pine"]];

  /* ---------- 글과 숫자 ---------- */
  var UNIT = ["", "만", "억", "조", "경", "해", "자", "양", "구", "간", "정", "재", "극"];
  function fmt(n) { n = Math.floor(n + 1e-6); if (n < 1e4) return String(n).replace(/\B(?=(\d{3})+$)/g, ","); var u = Math.min(UNIT.length - 1, Math.floor(Math.log10(n) / 4 + 1e-9)), v = n / Math.pow(1e4, u); if (u === UNIT.length - 1 && v >= 1e4) return v.toExponential(1) + UNIT[u]; return (v >= 100 ? String(Math.floor(v)).replace(/\B(?=(\d{3})+$)/g, ",") : (Math.floor(v * (v >= 10 ? 10 : 100)) / (v >= 10 ? 10 : 100)).toString()) + UNIT[u]; }
  function josa(w, a, b) { var k = w.charCodeAt(w.length - 1) - 44032; return w + (k >= 0 && k % 28 ? a : b); }
  function span(s) { var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); if (d) return d + "일" + (h ? " " + h + "시간" : ""); return h ? h + "시간" + (m ? " " + m + "분" : "") : m + "분"; }
  function place(s) { var I = G.info(s); return (I.lap ? (I.lap + 1) + "바퀴 " : "") + I.P.name + " " + I.step; }
  function call(it) { return D.GRADES[it.g].name + " " + D.SLOTS[it.slot].names[it.g]; }
  function set(e, t) { if (e && e.textContent !== t) e.textContent = t; } function show(e, v) { if (e && e.hidden === v) e.hidden = !v; } function css(e, k, v) { if (e && e["_" + k] !== v) { e["_" + k] = v; e.style.setProperty(k, v); } }
  var icons = {};
  function pics(r) { all("canvas[data-pic]", r).forEach(function (c) { var w = c.clientWidth || 28, n = Math.round(w * Math.min(2, window.devicePixelRatio || 1)), k = c.dataset.pic + n; if (!icons[k]) { icons[k] = document.createElement("canvas"); A.fit(icons[k], c.dataset.pic, n); } c.width = c.height = n; c.getContext("2d").drawImage(icons[k], 0, 0); }); }
  function pic(id, x) { return '<canvas class="pic' + (x ? " " + x : "") + '" data-pic="' + id + '" width="1" height="1" aria-hidden="true"></canvas>'; }

  /* ---------- 저장 ---------- */
  function save() { if (!S || wiped) return; S.seen = Date.now(); S.pend = item; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  function read() { try { return G.load(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } }

  /* ---------- 싸움이 알려 주는 일 ---------- */
  function toast(t, sub, ms) { var e = $("#toast"); e.textContent = ""; var b = document.createElement("b"); b.textContent = t; e.appendChild(b); if (sub) { var s = document.createElement("span"); s.textContent = sub; e.appendChild(s); } e.classList.add("on"); clearTimeout(toast.id); toast.id = setTimeout(function () { e.classList.remove("on"); }, ms || 1700); }
  function drain(quiet) {
    var l = B.log.splice(0), i, e, P; for (i = 0; i < l.length; i++) {
      e = l[i]; if (!quiet) V.react(e, S, B);
      switch (e.t) {
        case "hit": if (!quiet) { N.play(e.by === "tap" ? (e.crit ? "crit" : "tap") : e.crit ? "crit" : "hit"); if (e.by === "tap" && e.crit && loud && !still.matches && navigator.vibrate) navigator.vibrate(12); } break;
        case "act": if (!quiet && e.c !== "dosa") N.play(e.c === "musa" ? "slash" : "shoot"); break; case "die": if (!quiet) { N.play(e.boss ? "bossdie" : "die"); N.play("coin"); } break; case "ouch": if (!quiet) N.play("ouch"); break;
        case "skill": if (!quiet) N.play(e.c); break; case "spirit": N.play("spirit"); break; case "boss": N.play("boss"); N.music(loud, true); toast("30초 안에 이겨요!", "", 1500); break;
        case "stage": if (!G.info(e.s).boss) N.music(loud, false); enter(e.s); break;
        case "lose": N.play("lose"); toast(e.time ? "시간이 다 됐어요" : "물러났어요", "조금 더 키우고 다시 가요", 2600); break;
        case "piece": if (quiet) break; if (e.dup) toast("먹 +1", "가진 조각이라 먹이 됐어요", 1200); else { N.play(e.full ? "win" : "quest"); toast(e.full ? "‘" + D.FOLDS[e.p].name + "’ 완성!" : "그림 조각!", e.full ? D.BONUS[D.FOLDS[e.p].k] + " +" + D.FOLDS[e.p].v + "%" : D.PASSES[e.p].name + " " + (6 - G.lack(S, e.p).length) + " / 6", e.full ? 3000 : 1800); } if (tab === "fold") draw(); break;
        case "clear": if (e.first && !e.boss) N.play("clear"); break;
        case "passed": P = D.PASSES[e.pass]; N.play("win"); if (e.lap === 0) told(e.pass); toast(P.name + "를 넘었어요!", "떡 " + (10 + 4 * (e.lap * 12 + e.pass)) + " · 보따리 5", 2600); break;
        case "join": met(e.c); skillsUp(); if (tab === "ally") draw(); break;
      }
    }
  }
  // 고개에 처음 들어설 때 한 번만 이야기가 나온다
  function enter(s) { var I = G.info(s); if (I.step === 1 && I.lap === 0 && s === S.best) say("in" + I.pass, I.P.in, I.pass); }
  function told(p) { say("out" + p, D.PASSES[p].out, p); if (p === 11) say("end", [["할머니", "아이고, 열두 고개를 다 넘었구나! 떡도 그대로네."], ["me", "몇 개는 나눠 줬어요. 친구가 많이 생겼거든요."], ["할머니", "그럼 이번엔 이웃 마을에도 좀 부탁하마. 고개는 똑같은데… 다들 좀 세졌더라."]], 0); }
  function met(c) { say("join" + c, [[D.CLASSES[c].name, D.MEET[c], c]], 0, josa(D.CLASSES[c].name, "이", "가") + " 함께 가요!"); }
  function say(id, l, pass, done) { if (S.told[id]) return; S.told[id] = true; l.forEach(function (x, i) { talk.push({ who: x[0] === "me" ? D.CLASSES[S.lead].name : x[0], text: x[1], pic: x[2] || (x[0] === "me" ? S.lead : x[0] === "할머니" ? "granny" : D.PASSES[pass].boss), done: i === l.length - 1 ? done : "", keep: /^(join|end)/.test(id) }); }); }
  function speak() { var t = talk[0], e = $("#talk"); show(e, !!t); $("#stage").classList.toggle("told", !!t); if (!t) { if (speak.on) { speak.on = false; if (document.activeElement === document.body) $("#view").focus({ preventScroll: true }); } return; } if (speak.at !== t) { speak.at = t; readT = 4 + t.text.length * .13; speak.on = true; set($("b", e), t.who); set($("#next span"), t.text); var f = $(".face", e); A.fit(f, t.pic, Math.round(f.clientWidth * Math.min(2, window.devicePixelRatio || 1))); if (!open) $("#next").focus({ preventScroll: true }); } }
  function next() { var t = talk.shift(); if (t && t.done) { toast(t.done, "아래 ‘동료’에서 떡으로 키워요", 2400); N.play("quest"); } speak(); }

  /* ---------- 위쪽 띠 · 장면 위 글 · 기술 ---------- */
  function hud() {
    var st = G.stats(S), I = G.info(S.stage), b = B.foes[0], bossy = I.boss && b && b.boss && B.phase !== "walk";
    set($("#pow"), fmt(st.power)); set($("#gold"), fmt(S.gold)); set($("#rice"), fmt(S.rice)); set($("#pass"), (I.lap ? (I.lap + 1) + "바퀴 " : "") + I.P.name); set($("#step"), I.boss ? "우두머리" : I.step + " / 10");
    all("#waves li").forEach(function (e, i) { e.className = i < B.wave ? "done" : i === B.wave ? "now" : ""; }); show($("#waves"), !I.boss); show($("#boss"), !!bossy); show($("#where"), !bossy);
    if (bossy) { set($("#boss b"), I.P.title); set($("#boss span"), Math.ceil(Math.max(0, B.limit)) + "초"); css(all("#boss i")[0], "width", (Math.max(0, b.hp / b.max) * 100).toFixed(1) + "%"); css(all("#boss i")[1], "width", (Math.max(0, B.limit / D.BOSS_TIME) * 100).toFixed(1) + "%"); }
    show($("#again"), (!S.push || S.visit >= 0) && !talk.length); set($("#again"), S.visit >= 0 ? "가던 길로" : "다시 도전"); css(all("#life i")[0], "width", (Math.max(0, B.hp / B.max) * 100).toFixed(1) + "%"); set($("#lifeText"), "체력 " + fmt(Math.max(0, B.hp))); css(all("#life i")[1], "width", (B.spirited > 0 ? B.spirited / 8 : B.spirit) * 100 + "%"); $("#life").classList.toggle("hot", B.spirited > 0); set($("#spiritText"), B.spirited > 0 ? "신명! 두 배 빨라요" : "신명");
    show($("#combo"), B.combo >= 5); if (B.combo >= 5) set($("#combo"), B.combo + "번 연속");
    all("#skills [data-c]").forEach(function (e) { var c = e.dataset.c; if (!S.party[c]) return; var k = B.sk[c] / G.cdOf(c); css(e, "--p", (k * 100).toFixed(0) + "%"); set($("i", e), B.sk[c] > 0 ? String(Math.ceil(B.sk[c])) : ""); e.classList.toggle("ready", B.sk[c] <= 0); });
  }
  function skillsUp() {
    $("#skills").innerHTML = D.ORDER.map(function (c, i) { var C = D.CLASSES[c], on = !!S.party[c]; return '<button type="button" data-c="' + c + '"' + (on ? ' title="' + C.skill.text + ' (' + (i + 1) + ')"' : " disabled") + ">" + pic(ICON[c]) + "<span>" + (on ? C.skill.name : "아직 몰라요") + "</span><i></i></button>"; }).join("") + '<button type="button" id="auto" aria-pressed="' + S.auto + '"><b>' + (S.auto ? "켬" : "끔") + "</b><span>저절로</span></button>"; pics($("#skills"));
  }
  function questUp() { var q = G.quest(S), e = $("#quest"), t = D.QTEXT[q.k].replace(q.k === "stage" ? "S" : "N", q.k === "stage" ? place(q.need) : q.need); set($(".q", e), t); set($(".n", e), q.ok ? "떡 " + q.rice + " · 보따리 " + q.sacks + " 받기" : q.k === "stage" ? "떡 " + q.rice : fmt(q.have) + " / " + fmt(q.need)); e.classList.toggle("ok", q.ok); css($("i", e), "width", Math.min(100, q.have / q.need * 100).toFixed(1) + "%"); }
  function questGo() { var q = G.claim(S); if (q) { N.play("quest"); toast("떡 " + q.rice + " · 보따리 " + q.sacks, "", 1300); questUp(); up(); return; } q = G.quest(S); if (q.k === "open" || q.k === "sack") go("bag"); else if (q.k === "train") go("train"); else if (q.k === "ally") go("ally"); else if (q.k === "tap" || q.k === "spirit") toast("장면을 두드려 보세요", "두드릴수록 신명이 차요"); else if (q.k === "skill") toast("장면 아래 단추로 기술을 써요", "직접 누르면 30% 더 세요"); else if (!S.push) again(); else toast("지금 가는 중이에요", "막히면 보따리와 수련으로 키워요"); }
  function again() { G.challenge(S, B); drain(); N.play("tap"); }

  /* ---------- 아래 칸 네 개 ---------- */
  function navUp() { $("#nav").innerHTML = TABS.map(function (t) { return '<button type="button" role="tab" id="t-' + t[0] + '" data-tab="' + t[0] + '" aria-controls="tab" aria-selected="' + (tab === t[0]) + '" tabindex="' + (tab === t[0] ? 0 : -1) + '">' + pic(t[2]) + "<span>" + t[1] + "</span><i hidden></i></button>"; }).join(""); pics($("#nav")); }
  function go(t) { if (tab === t) return; tab = t; all("#nav button").forEach(function (e) { var on = e.dataset.tab === t; e.setAttribute("aria-selected", on); e.tabIndex = on ? 0 : -1; }); $("#tab").setAttribute("aria-labelledby", "t-" + t); $("#tab").scrollTop = 0; draw(); }
  function line(it) { var w = G.worth(it), l = []; if (w.atk) l.push("공격 " + fmt(w.atk)); if (w.hp) l.push("체력 " + fmt(w.hp)); if (it.sub) l.push(D.SUBS[it.sub].name + " +" + it.sv + "%"); return l.join(" · "); }
  function draw() {
    var h = "", T = $("#tab"), k; T.className = tab;
    if (tab === "bag") {
      if (!item) h = '<ul class="gear">' + Object.keys(D.SLOTS).map(function (s) { var g = S.gear[s], n = D.SLOTS[s]; return '<li class="g' + (g ? g.g : "x") + '">' + pic(n.icon) + "<b>" + (g ? n.names[g.g] : n.name) + "</b><small>" + (g ? g.lv + "단계" : "없음") + "</small></li>"; }).join("") + "</ul>";
      if (item) { var o = S.gear[item.slot], gain = G.gain(S, item), better = gain > 0; h += '<div class="found g' + item.g + '" role="group" aria-label="보따리에서 나온 것">' + pic(D.SLOTS[item.slot].icon) + "<div><h2>" + call(item) + ' <span class="' + (better ? "up" : "down") + '">힘 ' + (better ? "▲ " : "▼ ") + fmt(Math.abs(gain)) + "</span></h2><small>" + line(item) + "</small>" + (o ? "<small>지금 것: " + line(o) + "</small>" : "<small>지금은 빈자리예요</small>") + '</div></div><div class="acts"><button type="button" class="' + (better ? "go" : "sub") + '" data-do="wear">' + ("입기") + '</button><button type="button" class="' + (better ? "sub" : "go") + '" data-do="sell">팔기 <small>엽전 ' + fmt(G.price(S, item)) + "</small></button></div>"; }
      else h += '<button type="button" class="go big" data-do="open">' + pic("bag") + '<span>보따리 풀기</span><b data-v="sacks"></b></button>';
      h += '<div class="more">' + (selfOk() ? '<button type="button" class="sub" data-do="self" aria-pressed="' + S.self + '">저절로 풀기 <b>' + (S.self ? "켬" : "끔") + "</b></button>" : '<p class="hint">두 고개를 넘으면 저절로 풀 수 있어요</p>') + (S.sackLv < 15 ? '<button type="button" class="sub buy" data-do="up"><span>보따리 등급 ' + S.sackLv + " → " + (S.sackLv + 1) + '</span><b>엽전 ' + fmt(G.sackCost(S.sackLv)) + "</b></button>" : '<p class="hint">보따리 등급이 끝까지 올랐어요</p>') + "</div>";
      h += '<ul class="odds" aria-label="나올 확률">' + G.odds(S.sackLv).map(function (v, i) { return '<li class="g' + i + '"><b>' + D.GRADES[i].name + "</b>" + (v ? (v * 100).toFixed(v < .1 ? 1 : 0) + "%" : "없음") + "</li>"; }).join("") + "</ul>";
    } else if (tab === "train") {
      h = '<ul class="rows">'; for (k in D.TRAIN) h += '<li>' + pic(D.TRAIN[k].icon) + "<div><b>" + D.TRAIN[k].name + ' <span data-v="n-' + k + '"></span></b><small data-v="t-' + k + '"></small></div><button type="button" class="buy" data-train="' + k + '"><span>수련</span><b data-v="c-' + k + '"></b></button></li>'; h += '</ul><p class="hint">단추를 누르고 있으면 이어서 올라가요</p>';
    } else if (tab === "ally") {
      var miss = D.ORDER.filter(function (c) { return !S.party[c]; }), when = Object.keys(D.JOIN).map(Number).slice(4 - miss.length);
      h = '<ul class="rows">' + D.ORDER.slice().sort(function (a, b) { return (S.party[b] ? 1 : 0) - (S.party[a] ? 1 : 0) || (b === S.lead) - (a === S.lead); }).map(function (c) { var C = D.CLASSES[c]; return S.party[c] ? "<li>" + pic(c, "who") + "<div><b>" + C.name + ' <span data-v="n-' + c + '"></span></b><small>' + C.role + "<br>" + C.skill.name + ": " + C.skill.text + '</small></div><button type="button" class="buy" data-ally="' + c + '"><span>키우기</span><b data-v="c-' + c + '"></b></button></li>' : '<li class="off">' + pic(c, "who") + "<div><b>" + C.name + "</b><small>" + D.PASSES[when[miss.indexOf(c)] - 1].name + "를 넘으면 만나요</small></div></li>"; }).join("") + '</ul><p class="hint">한 번 키우면 공격과 기술이 15% 세져요. 떡은 할 일과 고개에서 얻어요</p>';
    } else if (tab === "fold") {
      var found = S.folds.reduce(function (n, b, i) { return n + 6 - G.lack(S, i).length; }, 0), whole = found === 72, sum = {}; D.FOLDS.forEach(function (f, i) { if (S.folds[i] === 63) sum[f.k] = (sum[f.k] || 0) + f.v; });
      h = '<p class="count"><span>조각 <b>' + found + "</b> / 72</span><span>먹 <b>" + fmt(S.ink) + "</b></span></p>" + (whole ? '<button type="button" class="sub wide" data-do="screen" aria-pressed="' + S.screen + '">싸움 배경에 병풍 펴기 <b>' + (S.screen ? "켬" : "끔") + "</b></button>" : "") + (Object.keys(sum).length ? '<p class="sum">' + Object.keys(sum).map(function (k) { return D.BONUS[k] + " +" + sum[k] + "%"; }).join(" · ") + "</p>" : "");
      h += '<div class="folds">' + D.FOLDS.map(function (f, i) { var n = 6 - G.lack(S, i).length, on = G.reached(S, i); return '<button type="button" data-fold="' + i + '" class="' + (n === 6 ? "full" : on ? "" : "far") + '" aria-label="' + (on ? f.name + ", 여섯 조각 가운데 " + n + "개" : (i + 1) + "번째 폭, 아직 못 간 고개") + '"><canvas data-n="' + i + '" width="1" height="1" aria-hidden="true"></canvas><span>' + (n === 6 ? "완성" : on ? n + " / 6" : "???") + "</span></button>"; }).join("") + '</div><p class="hint">고개마다 적과 우두머리가 가끔 조각을 떨어뜨려요. 또 나온 조각은 먹이 되고, 먹 ' + D.INK_COST + "으로 없는 조각을 그려요</p>";
    } else {
      var I = G.info(S.best), lap = I.lap; h = (lap ? '<p class="hint">' + (lap + 1) + "바퀴째 넘는 중이에요</p>" : "") + '<ol class="road">' + D.PASSES.map(function (P, i) { var st = i < I.pass ? "past" : i === I.pass ? "now" : "far", seen = lap || i < I.pass, bg = V.LANDS[i]; return '<li class="' + st + '" style="--a:' + bg.sky[0] + ";--b:" + bg.near + '">' + pic(P.boss) + "<div><b>" + (i + 1) + ". " + (st === "far" && !lap ? "???" : P.name) + "</b><small>" + (st === "past" ? josa(P.title, "을", "를") + " 이겼어요" : st === "now" ? I.step + " / 10" + (I.boss ? " 우두머리 차례" : "") : "아직 못 갔어요") + "</small></div>" + (seen ? '<button type="button" class="sub" data-story="' + i + '">이야기</button>' : "") + "</li>"; }).join("") + "</ol>";
    }
    T.innerHTML = h; pics(T); if (tab === "fold") foldsUp(); shown = tab + (item ? 1 : 0); up(true);
  }
  function val(k, t) { set($('[data-v="' + k + '"]'), t); }
  function can(e, v) { if (e && e.getAttribute("aria-disabled") !== String(!v)) e.setAttribute("aria-disabled", !v); }
  // 숫자만 바꾼다. 통째로 다시 그리면 누르고 있던 단추가 사라진다
  function up() {
    var st, k, T; if (tab === "bag") { val("sacks", fmt(S.sacks) + "개"); can($('[data-do="open"]'), S.sacks > 0); can($('[data-do="up"]'), S.gold >= G.sackCost(S.sackLv)); }
    else if (tab === "train") { st = G.stats(S); for (k in D.TRAIN) { T = D.TRAIN[k]; var n = S.train[k], end = T.max && n >= T.max; val("n-" + k, n + "단계"); val("t-" + k, k === "atk" ? "공격 " + fmt(st.atk) : k === "hp" ? "체력 " + fmt(st.hp) : k === "crit" ? "치명타 확률 " + (st.crit * 100).toFixed(1) + "%" : k === "critd" ? "치명 피해 " + Math.round(st.critd * 100) + "%" : "버는 엽전 " + Math.round(st.gold * 100) + "%"); val("c-" + k, end ? "끝" : fmt(G.trainCost(S, k))); can($('[data-train="' + k + '"]'), !end && S.gold >= G.trainCost(S, k)); } }
    else if (tab === "ally") for (k in S.party) { val("n-" + k, S.party[k] + "단계"); val("c-" + k, "떡 " + G.allyCost(S, k)); can($('[data-ally="' + k + '"]'), S.rice >= G.allyCost(S, k)); }
    var dot = { bag: (S.sacks > 0 && !S.self) || item || (S.sackLv < 15 && S.gold >= G.sackCost(S.sackLv)), train: S.gold >= Math.min(G.trainCost(S, "atk"), G.trainCost(S, "hp")), ally: Object.keys(S.party).some(function (c) { return S.rice >= G.allyCost(S, c); }), road: false, fold: S.ink >= D.INK_COST && S.folds.some(function (b, i) { return b !== 63 && G.reached(S, i); }) }; all("#nav button").forEach(function (e) { show($("i", e), !!dot[e.dataset.tab]); });
  }
  function no(t, s) { N.play("no"); toast(t, s, 1300); }
  function doOpen() { if (item) return; item = G.open(S); if (!item) return no("보따리가 없어요", "적을 물리치면 떨어져요"); N.play("bag", item.g); if (tab === "bag") { draw(); var b = $("#tab .go"); if (b) b.focus({ preventScroll: true }); } }
  function settle(wear) { if (!item) return; var it = item, g = G.gain(S, it); item = null; if (wear) { G.wear(S, it); N.play("wear"); if (g > 0) toast("힘 ▲ " + fmt(g), "", 1000); } else { G.sell(S, it); N.play("coin"); } if (tab === "bag") { draw(); var b = $('[data-do="open"]'); if (b) b.focus({ preventScroll: true }); } }
  // 많이 쌓였으면 백에 하나꼴로 한꺼번에 푼다. 그래야 며칠 치도 몇 분이면 끝난다
  // 자리를 비운 사이 보따리가 잔뜩 쌓였으면 일찍 열어 준다
  function selfOk() { return S.self || S.best > 20 || S.sacks > 60; }
  function selfOpen(quiet) { for (var n = Math.floor(S.sacks / 100); n > 0 && !item; n--) { var x = G.open(S); if (G.gain(S, x) > 0) G.wear(S, x); else G.sell(S, x); } if (!item) item = G.open(S); if (!item) return; var it = item, g = G.gain(S, it); item = null; if (quiet) { if (g > 0) G.wear(S, it); else G.sell(S, it); return; } if (g > 0) { G.wear(S, it); N.play("bag", it.g); toast(josa(D.SLOTS[it.slot].names[it.g], "으로", "로").replace(/([가-힣])으로$/, function (m, c) { return (c.charCodeAt(0) - 44032) % 28 === 8 ? c + "로" : m; }) + " 갈아입었어요", "힘 ▲ " + fmt(g), 1200); } else G.sell(S, it); if (tab === "bag") { var a = document.activeElement, d = a && a.dataset.do; draw(); if (d) { a = $('[data-do="' + d + '"]'); if (a) a.focus({ preventScroll: true }); } } }
  function buy(e) { var d = e.dataset, ok; if (d.train) { ok = G.train(S, d.train); if (!ok) no(D.TRAIN[d.train].max && S.train[d.train] >= D.TRAIN[d.train].max ? "끝까지 올렸어요" : "엽전이 모자라요"); } else { ok = G.ally(S, d.ally); if (!ok) no("떡이 모자라요", "할 일을 하면 떡을 받아요"); } if (ok) { N.play("train"); up(); questUp(); e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); } return ok; }

  /* ---------- 병풍 ---------- */
  function foldUp(c) { var n = +c.dataset.n, w = Math.round(c.clientWidth * Math.min(2, window.devicePixelRatio || 1)), h = Math.round(w * FOLD.H / FOLD.W); if (!w) return; if (c.width !== w) { c.width = w; c.height = h; } FOLD.draw(c, n, S.folds[n]); }
  function foldsUp() { all("#tab canvas[data-n]").forEach(foldUp); }
  function foldOpen(n) {
    var f = D.FOLDS[n], P = D.PASSES[n], left = G.lack(S, n).length, on = G.reached(S, n), here = S.visit === n; FOLD.work(n);
    panel('<div class="bigfold"><canvas data-n="' + n + '" width="1" height="1" role="img" aria-label="' + (on ? f.name : "아직 모르는 그림") + '"></canvas><div><h2>' + (on ? f.name : "???") + '</h2><p class="lead">' + (n + 1) + ". " + (on ? P.name : "아직 못 간 고개") + "</p><dl><dt>모은 조각</dt><dd>" + (6 - left) + " / 6</dd><dt>" + (left ? "다 모으면" : "늘 붙는 보너스") + "</dt><dd>" + D.BONUS[f.k] + " +" + f.v + '%</dd></dl><div class="acts">' +
      (left && on ? '<button type="button" class="go" data-f="brush" aria-disabled="' + (S.ink < D.INK_COST) + '">먹 ' + D.INK_COST + "으로 그리기 <small>가진 먹 " + fmt(S.ink) + "</small></button>" : "") + (left && G.canVisit(S, n) ? here ? '<p class="how">지금 이 고개에서 찾고 있어요</p>' : '<button type="button" class="sub" data-f="visit">이 고개로 찾으러 가기</button>' : left ? '<p class="how">' + (on ? "지금 넘는 고개예요. 싸우다 보면 나와요" : "앞 고개부터 넘어야 해요") + "</p>" : "") + '<button type="button" class="sub" data-f="close" data-first>닫기</button></div></div></div>', "fold");
    foldUp($("#panel canvas")); $("#panel").onclick = function (e) { var b = e.target.closest("[data-f]"); if (!b) return; if (b.dataset.f === "close") { panel(); var t = $('[data-fold="' + n + '"]'); if (t) t.focus({ preventScroll: true }); } else if (b.dataset.f === "visit") { G.visit(S, B, n); drain(); panel(); toast(P.name, "조각을 찾으러 왔어요", 1800); N.play("tap"); }
      else if (G.brush(S, n)) { N.play(S.folds[n] === 63 ? "win" : "quest"); draw(); up(); foldOpen(n); b = $('[data-f="brush"]'); if (b) b.focus({ preventScroll: true }); } else N.play("no"); };
  }

  /* ---------- 큰 안내판 ---------- */
  function panel(h, cls) { var p = $("#panel"); open = !!h; if (!h) { p.hidden = true; $("#app").inert = false; return; } p.className = "panel " + (cls || ""); p.innerHTML = h; p.hidden = false; $("#app").inert = true; pics(p); p.scrollTop = 0; var b = $("[data-first]", p) || $("button", p); if (b) b.focus({ preventScroll: true }); }
  function title() {
    var pick = "musa"; function h() { var C = D.CLASSES[pick]; return '<div class="head"><div><h1>열두 고개</h1><p class="lead">떡을 지고 열두 고개를 넘는 키우기 RPG</p></div>' + pic("tiger") + '</div><p class="sum">누구와 먼저 떠날까요? 나머지 넷은 길에서 만나요.</p><div class="jobs">' + D.ORDER.map(function (c) { return '<button type="button" data-job="' + c + '" aria-pressed="' + (c === pick) + '">' + pic(c) + "<b>" + D.CLASSES[c].name + "</b></button>"; }).join("") + '</div><p class="desc"><b>' + C.skill.name + "</b> " + C.skill.text + ". " + C.role + '.</p><div class="acts"><button type="button" class="go" data-start data-first>길 떠나기</button></div><p class="how">싸움은 저절로 해요. 두드리면 같이 때리고, 꺼 둬도 엽전을 벌어 와요.</p>'; }
    panel(h(), "title"); $("#panel").onclick = function (e) { var j = e.target.closest("[data-job]"); if (j) { pick = j.dataset.job; panel(h(), "title"); $('[data-job="' + pick + '"]').focus(); N.wake(); N.play("train"); } else if (e.target.closest("[data-start]")) { N.wake(); start(G.fresh(pick)); } };
  }
  function menu() { panel('<h2>메뉴</h2><p class="lead">자동으로 저장돼요. 이 브라우저에만 남아서, 방문 기록을 지우면 함께 지워져요.</p><dl class="score"><div><dt>함께한 시간</dt><dd>' + span(S.time) + "</dd></div><div><dt>물리친 적</dt><dd>" + fmt(S.count.kill) + "</dd></div><div><dt>푼 보따리</dt><dd>" + fmt(S.count.open) + '</dd></div></dl><div class="acts"><button type="button" class="go" data-m="close" data-first>돌아가기</button><button type="button" class="sub" data-m="sound" aria-pressed="' + loud + '">소리 ' + (loud ? "켬" : "끔") + '</button></div><p class="how">숫자 1~5는 기술, 스페이스는 보따리 풀기, 엔터는 때리기예요.</p><div class="acts end"><button type="button" class="plain" data-m="reset">처음부터 다시 하기</button></div>', "menu"); $("#panel").onclick = function (e) { var b = e.target.closest("[data-m]"); if (!b) return; var m = b.dataset.m; if (m === "close") panel(); else if (m === "sound") { loud = !loud; sound(); menu(); $('[data-m="sound"]').focus(); } else if (m === "reset") panel('<h2>정말 처음부터 할까요?</h2><p class="lead">장비, 동료, 지금까지 넘은 고개가 모두 사라져요. 되돌릴 수 없어요.</p><div class="acts"><button type="button" class="sub" data-m="close" data-first>그만두기</button><button type="button" class="go" data-m="wipe">모두 지우고 새로 하기</button></div>', "menu"); else if (m === "wipe") { try { localStorage.removeItem(KEY); } catch (x) { } S = B = null; item = null; talk = []; speak(); $("#app").hidden = true; N.music(false); title(); } }; }
  function welcome(w) { panel('<h2>다녀오셨어요?</h2><p class="lead">' + span(w.t) + " 동안 계속 싸웠어요." + (w.to > w.from ? " " + place(w.from) + "에서 " + place(w.to) + "까지 왔어요!" : "") + '</p><ul class="loot"><li>' + pic("coin") + "<b>" + fmt(w.gold) + "</b><span>엽전</span></li>" + (w.sacks ? "<li>" + pic("bag") + "<b>" + fmt(w.sacks) + "</b><span>보따리</span></li>" : "") + (w.pieces ? "<li>" + pic("fold") + "<b>" + fmt(w.pieces) + "</b><span>그림 조각</span></li>" : "") + '</ul><div class="acts"><button type="button" class="go" data-first>고마워!</button></div>', "back"); $("#panel").onclick = function (e) { if (e.target.closest("button")) { N.wake(); N.play("quest"); panel(); N.music(loud, false); } }; }
  function sound() { N.mute(!loud); if (loud) { N.wake(); } N.music(loud && !!S, false); try { localStorage.setItem(PREF, loud ? "1" : "0"); } catch (e) { } }

  /* ---------- 시작과 한 장면 ---------- */
  function start(s) { S = s; mark = Date.now(); gone = null; item = S.pend || null; S.pend = null; wiped = false; talk = []; speak.at = null; $("#app").hidden = false; tab = "bag"; panel(); navUp(); skillsUp(); draw(); size(); B = G.battle(S); V.land(G.info(S.stage).pass, true); drain(); speak(); questUp(); hud(); N.music(loud, false); save(); }
  function size() { if ($("#app").hidden) return; var r = $("#stage").getBoundingClientRect(); if (r.width && r.height) V.fit(r.width, r.height, Math.min(2, window.devicePixelRatio || 1)); }
  function tick(dt) { if (talk.length && !open) { readT -= dt; if (readT <= 0) next(); } var fight = !talk.length || open; if (fight && !V.held()) { G.step(S, B, dt); if (S.self) { selfT -= dt; if (selfT <= 0) { selfT = S.sacks > 60 ? .35 : .9; if (S.sacks > 0 || item) selfOpen(false); } } drain(); } }
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; if (!S || !B) return; if (Date.now() - mark > 1000) catchUp(); mark = Date.now(); if (gone) greet(); tick(dt); V.draw(S, B, dt, talk.length > 0 && !open); if (talk.length) speak(); hud();
    if (tab === "fold" && FOLD.work() >= 0) foldsUp(); uiT -= dt; if (uiT <= 0) { uiT = .25; up(); questUp(); if (tab === "road" && frame.best !== S.best) { frame.best = S.best; draw(); } if (tab === "bag" && frame.can !== selfOk()) { frame.can = selfOk(); draw(); } } warmT -= dt; if (warmT <= 0) { warmT = .12; V.warm(S); } saveT += dt; if (saveT > 5) { saveT = 0; save(); }
  }
  /* ---------- 화면을 벗어나도 계속 ----------
     가린 탭에서는 그리기가 멈추고 타이머도 느려진다. 그래서 '몇 번 불렸나'가 아니라 '실제로 얼마나 지났나'만큼 규칙을 돌린다.
     휴대폰은 앱을 바꾸면 페이지를 재우므로, 깨어난 순간 밀린 만큼 한꺼번에 돌린다. 며칠 치라 2.5초 안에 못 끝내면, 남은 시간은 마지막 한두 시간의 벌이가 이어졌다고 셈한다 */
  function catchUp() {
    var now = Date.now(), t = (now - mark) / 1000, at = performance.now(), done = 0, old = { t: 0, gold: S ? S.gold : 0, sacks: S ? S.sacks : 0 }, cur = old, l, i; mark = now; if (!S || !B || t <= 0) return; if (!gone) gone = { at: now - t * 1000, gold: S.gold, sacks: S.sacks, pieces: S.count.piece, best: S.best };
    while (done < t) {
      G.step(S, B, .1); done += .1; if (S.self) { selfT -= .1; if (selfT <= 0) { selfT = S.sacks > 60 ? .35 : .9; if (S.sacks > 0 || item) selfOpen(true); } }
      l = B.log.splice(0); for (i = 0; i < l.length; i++) { if (l[i].t === "stage") enter(l[i].s); else if (l[i].t === "passed" && l[i].lap === 0) told(l[i].pass); else if (l[i].t === "join") met(l[i].c); }
      if (done - cur.t >= 3600) { old = cur; cur = { t: done, gold: S.gold, sacks: S.sacks }; } if (performance.now() - at > 2500) break;
    }
    if (t - done > 1) { var k = (t - done) / (done - old.t); S.gold += Math.max(0, S.gold - old.gold) * k; S.sacks += Math.floor(Math.max(0, S.sacks - old.sacks) * k); S.time += t - done; }
    // 여러 고개를 넘었으면 이야기는 마지막 것만 들려준다. 나머지는 '고갯길'에서 다시 볼 수 있다
    talk = talk.filter(function (x, n) { return x.keep || n >= talk.length - 4; }); if (now - (catchUp.at || 0) > 5000) { catchUp.at = now; save(); }
  }
  function greet() { var w = { t: (Date.now() - gone.at) / 1000, gold: Math.max(0, S.gold - gone.gold), sacks: Math.max(0, S.sacks - gone.sacks), pieces: S.count.piece - gone.pieces, from: gone.best, to: S.best }; gone = null; refresh(); if (w.t >= 120 && !open) welcome(w); }
  function refresh() { V.land(G.info(S.stage).pass, true); skillsUp(); draw(); questUp(); N.music(loud && !document.hidden, G.info(S.stage).boss); }

  /* ---------- 조작 ---------- */
  function hitNow() { if (!S || open || talk.length) return; N.wake(); if (G.tap(S, B)) drain(); }
  $("#view").addEventListener("pointerdown", function (e) { if (e.button) return; e.preventDefault(); if (talk.length) next(); else hitNow(); });
  $("#next").addEventListener("click", next); $("#skip").addEventListener("click", function () { while (talk.length) next(); }); $("#again").addEventListener("click", again); $("#menu").addEventListener("click", menu); $("#quest").addEventListener("click", questGo);
  $("#skills").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; N.wake(); if (b.id === "auto") { S.auto = !S.auto; b.setAttribute("aria-pressed", S.auto); set($("b", b), S.auto ? "켬" : "끔"); return; } if (!talk.length && G.skill(S, B, b.dataset.c, true)) drain(); });
  $("#nav").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) go(b.dataset.tab); });
  $("#nav").addEventListener("keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; var i = TABS.findIndex(function (t) { return t[0] === tab; }); go(TABS[(i + d + TABS.length) % TABS.length][0]); $("#t-" + tab).focus(); });
  var hold = 0, held = false; function let_() { clearTimeout(hold); hold = 0; }
  $("#tab").addEventListener("pointerdown", function (e) { var b = e.target.closest("[data-train]"); held = false; let_(); if (!b || e.button) return; hold = setTimeout(function rep() { held = true; if (b.isConnected && S && buy(b)) hold = setTimeout(rep, 75); }, 380); });
  ["pointerup", "pointercancel", "blur"].forEach(function (n) { window.addEventListener(n, let_); }); $("#tab").addEventListener("contextmenu", function (e) { if (e.target.closest("[data-train]")) e.preventDefault(); });
  $("#tab").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; N.wake(); var d = b.dataset; if (d.train || d.ally) { if (held) { held = false; return; } buy(b); return; }
    if (d.fold) { N.play("train"); foldOpen(+d.fold); return; } if (d.do === "screen") { S.screen = !S.screen; draw(); $('[data-do="screen"]').focus({ preventScroll: true }); return; } if (d.do === "open") doOpen(); else if (d.do === "wear") settle(true); else if (d.do === "sell") settle(false); else if (d.do === "self") { S.self = !S.self; draw(); $('[data-do="self"]').focus({ preventScroll: true }); } else if (d.do === "up") { if (G.upSack(S)) { N.play("quest"); toast("보따리 등급 " + S.sackLv, "좋은 물건이 더 잘 나와요", 1600); draw(); var u = $('[data-do="up"]'); if (u) u.focus({ preventScroll: true }); } else no("엽전이 모자라요"); }
    else if (d.story) { var P = D.PASSES[d.story]; delete S.told["re"]; say("re", P.in.concat(P.out), +d.story); delete S.told["re"]; speak(); }
    questUp();
  });
  window.addEventListener("keydown", function (e) {
    if (!S || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (open) { if (e.key === "Escape" && /menu|fold/.test($("#panel").className)) panel(); return; } if (talk.length) { if (e.key === "Escape") while (talk.length) next(); return; }
    var n = "12345".indexOf(e.key); if (n >= 0 && e.key) { N.wake(); if (G.skill(S, B, D.ORDER[n], true)) drain(); return; } var on = document.activeElement, btn = on && on.tagName === "BUTTON";
    if (e.key === "Enter" && !btn) { e.preventDefault(); hitNow(); } else if (e.key === " " && !btn) { e.preventDefault(); N.wake(); if (tab !== "bag") go("bag"); if (item) settle(G.gain(S, item) > 0); else doOpen(); } else if (e.key === "Escape") menu();
  });
  window.addEventListener("resize", function () { size(); pics(document); if (S && tab === "fold") foldsUp(); }); if (window.ResizeObserver) new ResizeObserver(size).observe($("#stage"));
  document.addEventListener("visibilitychange", function () { if (document.hidden) { save(); N.music(false); } else if (S) N.music(loud, G.info(S.stage).boss); }); window.addEventListener("pagehide", save);
  setInterval(function () { if (S && B && Date.now() - mark > 900) catchUp(); }, 1000);
  still.addEventListener("change", function () { V.calm(still.matches); });

  try { loud = localStorage.getItem(PREF) !== "0"; } catch (e) { }
  N.mute(!loud); V.calm(still.matches); V.init($("#view"), fmt); document.documentElement.style.setProperty("--paper", "url(" + (function () { var c = document.createElement("canvas"), x = c.getContext("2d"), i; c.width = c.height = 192; x.lineCap = "round"; for (i = 0; i < 50; i++) { var a = 12 + Math.random() * 168, b = 6 + Math.random() * 180, l = 5 + Math.random() * 9; x.strokeStyle = i % 2 ? "rgba(120,84,44,.12)" : "rgba(255,255,255,.4)"; x.lineWidth = .8; x.beginPath(); x.moveTo(a - l, b); x.quadraticCurveTo(a, b + (Math.random() - .5) * 5, a + l, b); x.stroke(); } return c.toDataURL(); })() + ")");
  function boot() { pics($("#top")); var s = read(); if (s) { var seen = s.seen; start(s); mark = Math.min(Date.now(), seen); } else title(); requestAnimationFrame(function (t) { last = t; frame(t); }); }
  // 붓글씨가 오기 전에 그리면 숫자가 다른 글씨로 나온다. 늦으면 기다리지 않는다
  var once = false; function begin() { if (!once) { once = true; boot(); } } if (document.fonts && document.fonts.load) document.fonts.load("20px YeonSung", "열0").then(begin, begin); setTimeout(begin, 1200);
  window.PLAY = { get S() { return S; }, get B() { return B; }, get item() { return item; }, get talk() { return talk; }, tick: function (dt) { tick(dt); }, fmt: fmt, save: save, sleep: function (sec) { mark -= sec * 1000; }, catchUp: catchUp };
})();
