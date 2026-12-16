/* 화면 그리기와 조작 */
(function () {
  "use strict";
  var K = window.KN, state = K.load(), main = document.getElementById("main"), toastEl = document.querySelector(".toast");
  var result = null, filter = "all", term = "", toastTimer;

  /* ---------- 작은 도구 ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function persist() { if (!K.save(state)) toast("이 브라우저가 저장을 막고 있어요. 창을 닫으면 기록이 사라져요."); }
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove("on"); }, 3500); }
  function ruby(text) {
    return esc(text).replace(/([一-龯々]+)\[([ぁ-ん]+)\]/g, state.settings.furigana ? "<ruby>$1<rt>$2</rt></ruby>" : "$1");
  }
  function plain(text) { return text.replace(/\[[ぁ-ん]+\]/g, ""); }
  // 한자 칸: 위 = 일본어 읽기, 아래 = 한국 한자음. 가릴 것은 물음표 대신 빈칸으로 둔다
  function cells(w, o) {
    o = o || {};
    return '<div class="gk ' + (o.size || "") + '">' + w.parts.map(function (p) {
      return '<span class="gk-c"><span class="gk-y" lang="ja">' + (o.hideKana ? "&nbsp;" : p[1]) + '</span><span class="gk-k" lang="ja">' + p[0] + '</span><span class="gk-h">' + (o.hideKo ? "&nbsp;" : p[2]) + "</span></span>";
    }).join("") + (w.tail ? '<span class="gk-o" lang="ja">' + w.tail + "</span>" : "") + "</div>";
  }
  function hangul(w) { return state.settings.hangul ? '<p class="hangul">한글로 쓰면 <b>' + K.hangulOf(w) + "</b></p>" : ""; }
  // 단어 아래에 붙는 설명. 동사는 한국 훈과, 같은 한자를 한자음으로 읽는 단어를 나란히 보여 준다
  function note(w) {
    if (!w.tail) return w.note ? '<p class="note">' + w.note + "</p>" : "";
    var p = w.parts[0], pal = K.peer(w);
    return '<p class="note"><b>' + w.hun + " " + p[2] + '</b> <span lang="ja">' + p[0] + "</span>: " + (pal ? '<span lang="ja">' + pal.word.id + "</span>" + (pal.word.note ? "" : "(" + pal.word.sino + ")") + '에서는 <span lang="ja">' + pal.on + "</span>, " : "") + '<span lang="ja">' + w.id + '</span>에서는 <span lang="ja">' + p[1] + "</span>로 읽어요." + (w.note ? "<br>" + w.note : "") + "</p>";
  }
  function polite(w) { return w.masu ? '<p class="polite">공손하게 말하면 <span lang="ja">' + ruby(w.masu) + "</span></p>" : ""; }
  function dateText(key) { var p = key.split("-"); return +p[1] + "월 " + +p[2] + "일"; }

  /* ---------- 소리 ---------- */
  // 녹음 파일을 먼저 틀고, 없으면 기기의 일본어 음성으로 읽는다
  var synth = window.speechSynthesis, player = new Audio();
  function play(file, text) {
    if (synth) synth.cancel();
    player.src = "audio/" + file + ".mp3";
    var p = player.play();
    if (p) p.catch(function (e) { if (e.name !== "AbortError") speak(text); });
  }
  function speak(text) {
    if (!synth) { toast("이 브라우저는 소리 내어 읽기를 지원하지 않아요."); return; }
    var voices = synth.getVoices(), ja = voices.filter(function (v) { return /^ja/i.test(v.lang); })[0];
    if (voices.length && !ja) { toast("이 기기에 일본어 음성이 없어요. 기기 설정에서 일본어 음성을 추가하면 들을 수 있어요."); return; }
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP"; u.rate = .85; if (ja) u.voice = ja;
    synth.cancel(); synth.speak(u);
  }
  if (synth) synth.getVoices();
  function sayBtn(w, ex, label) { return '<button type="button" class="say" data-file="' + (w.file || (ex ? "e" : "w") + w.n) + '" data-say="' + esc(ex ? plain(w.ex) : w.kana) + '" aria-label="' + esc(label) + '"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8v4h3l4 3.500v-11L6 8z"/><path d="M13 7.300a4 4 0 0 1 0 5.400M15.300 5a7.200 7.200 0 0 1 0 10"/></svg>듣기</button>'; }

  /* ---------- 하나마루: 일본 선생님이 잘한 숙제에 그려 주는 꽃 동그라미 ---------- */
  function hanamaru() {
    var d = "", i, t, r, n = 8, R = 66, a;
    for (i = 0; i <= 90; i++) { t = i / 90 * Math.PI * 5; r = 5 + t * 2.500; d += (i ? "L" : "M") + (100 + r * Math.cos(t)).toFixed(1) + " " + (100 + r * Math.sin(t)).toFixed(1); }
    for (i = 0; i <= n; i++) { a = i / n * Math.PI * 2 + Math.PI; d += (i ? "A28 28 0 0 1 " : "M") + (100 + R * Math.cos(a)).toFixed(1) + " " + (100 + R * Math.sin(a)).toFixed(1); }
    return '<svg class="hanamaru" viewBox="0 0 200 200" role="img" aria-label="참 잘했어요 꽃 동그라미"><path pathLength="1" d="' + d + '"/></svg>';
  }

  /* ---------- 오늘 ---------- */
  function week() {
    var t = K.today(), out = "", names = "일월화수목금토";
    for (var i = 6; i >= 0; i--) {
      var k = K.addDays(t, -i), p = k.split("-"), on = !!state.days[k];
      out += '<li class="' + (on ? "on" : "") + (i ? "" : " now") + '"><span>' + names[new Date(+p[0], +p[1] - 1, +p[2]).getDay()] + '</span><b>' + +p[2] + '</b><span class="sr">' + (on ? "공부했어요" : "기록 없음") + "</span></li>";
    }
    return out;
  }
  function viewToday() {
    var i = K.nextSet(state), due = K.dueWords(state).length, done = !!state.days[K.today()], s = state.session, n = K.streak(state);
    var learned = Object.keys(state.words).length, h, sub, btn = "", preview = "", extra = "";
    var left = i < 0 ? [] : K.sets[i].words.filter(function (w) { return !state.words[w.id]; });
    if (s) {
      h = "하던 공부가 남아 있어요"; sub = "멈춘 곳부터 이어서 할 수 있어요.";
      btn = '<button type="button" class="btn" data-go="resume">이어서 하기</button>';
    } else if (!learned) {
      h = "한자음을 알면,<br>일본어가 들려요"; sub = "약속은 ‘야쿠소쿠’, 준비는 똑같이 ‘준비’. 이미 아는 소리에서 시작해 하루 다섯 단어씩 익혀요.";
      btn = '<button type="button" class="btn" data-go="new">첫 다섯 단어 시작하기</button>';
      extra = '<a class="btn ghost" href="#kana">글자부터 배우기</a>';
    } else if (!done) {
      h = left.length ? "오늘의 " + ["", "한", "두", "세", "네", "다섯"][left.length] + " 단어" : due ? "복습할 시간이에요" : "모든 단어를 배웠어요";
      sub = left.length ? "‘" + K.sets[i].title + "’" + (due ? ", 복습 " + Math.min(due, K.MAX_REVIEW) + "개" : "") : due ? "단어 " + due + "개가 기다리고 있어요." : "오늘은 복습할 단어가 없어요. 단어장에서 천천히 다시 읽어 보세요.";
      if (left.length || due) btn = '<button type="button" class="btn" data-go="new">시작하기</button>';
      else btn = '<a class="btn" href="#words">단어장 보기</a>';
    } else {
      h = "오늘 공부를 마쳤어요"; sub = due ? "복습할 단어가 " + due + "개 더 있어요." : "내일 다시 만나요. 더 하고 싶으면 다음 단어를 먼저 배워도 돼요.";
      if (due) btn = '<button type="button" class="btn" data-go="review">복습 이어서 하기</button>';
      if (left.length) extra = '<button type="button" class="btn ghost" data-go="new">다음 ' + left.length + "단어 먼저 배우기</button>";
    }
    if (left.length && !s) preview = '<section class="preview" aria-labelledby="pv"><h2 id="pv">' + (done ? "다음에 배울 말" : "오늘 배울 말") + " <span>" + K.sets[i].title + '</span></h2><ul>' + left.map(function (w) { return "<li>" + cells(w, { size: "sm", hideKana: true }) + "</li>"; }).join("") + "</ul></section>";
    return '<section class="hero"><div><h1>' + h + '</h1><p class="lead">' + sub + '</p><div class="row">' + btn + extra + "</div></div>" + cells(left[0] || K.dueWords(state)[0] || K.byId["約束"], { size: "lg" }) + "</section>" + preview +
      '<section class="log" aria-labelledby="lg"><h2 id="lg">' + (n ? n + "일째 이어 가고 있어요" : "이번 주 기록") + '</h2><ol class="week">' + week() + '</ol><p class="counts">배운 단어 <b>' + learned + "</b> / " + K.words.length + (learned ? ' <span aria-hidden="true">·</span> 지금 복습할 단어 <b>' + due + "</b>" : "") + "</p></section>";
  }

  /* ---------- 공부하기 ---------- */
  function bar(now, total, label) { return '<div class="lesson-top"><button type="button" class="link" data-go="pause">그만하기</button><div class="bar" role="progressbar" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + now + '"><i style="width:' + now / total * 100 + '%"></i></div><span class="num">' + now + "/" + total + "</span></div>"; }
  function ruleLine(w) {
    var seen = {}, list = w.parts.filter(function (p) { var f = K.finalOf(p[2]); if (!f || seen[p[0]] || !K.follows(f, p[1])) return false; seen[p[0]] = 1; return true; });
    return list.length ? '<p class="rule-line">' + list.map(function (p) { return "<span>" + p[2] + " → <b lang=\"ja\">" + p[1] + "</b></span>"; }).join("") + '<a href="#rules" data-leave>받침 ' + list.map(function (p) { return K.finalOf(p[2]); }).filter(function (f, i, a) { return a.indexOf(f) === i; }).join(", ") + " 규칙</a></p>" : "";
  }
  function viewLesson() {
    var s = state.session;
    if (!s) return result ? viewResult() : viewToday();
    var total = s.fresh.length + s.queue.length;
    if (s.card < s.fresh.length) {
      var w = K.byId[s.fresh[s.card]];
      return bar(s.card, total, "공부한 정도") + '<section class="card"><h1 class="sr">새 단어 ' + (s.card + 1) + ": " + w.ko + "</h1>" + cells(w, { size: "lg" }) +
        '<p class="mean">' + (w.trap ? '<span data-mark="line">' + w.ko + "</span>" : w.ko) + "</p>" + hangul(w) + '<div class="row center">' + sayBtn(w, false, w.ko + " 발음 듣기") + "</div>" + polite(w) + (note(w) || ruleLine(w)) +
        '<div class="ex"><p lang="ja">' + ruby(w.ex) + "</p><p>" + w.exKo + "</p>" + sayBtn(w, true, "예문 듣기") + '</div><div class="row center">' + (s.card ? '<button type="button" class="btn ghost" data-go="back">이전</button>' : "") +
        '<button type="button" class="btn" data-go="card">' + (s.card + 1 < s.fresh.length ? "다음 단어" : "문제 풀기") + "</button></div></section>";
    }
    var q = s.queue[s.at], qw = K.byId[q.id], read = q.type === "reading", picked = s.picked;
    var answered = picked !== undefined && picked !== null, right = answered && picked === q.answer;
    return bar(s.fresh.length + s.at, total, "공부한 정도") + '<section class="card"><h1 class="ask" tabindex="-1">' + (q.again ? "한 번 더! " : "") + (read ? "어떻게 읽을까요?" : "무슨 뜻일까요?") + "</h1>" +
      cells(qw, { size: "lg", hideKana: read && !answered, hideKo: !read && !answered && !s.hint }) +
      (!read && !answered ? '<button type="button" class="link hint" data-go="hint"' + (s.hint ? " hidden" : "") + ">한국 한자음 보기</button>" : "") +
      '<ol class="opts">' + q.options.map(function (o, i) {
        var c = answered ? (o === q.answer ? " ok" : o === picked ? " no" : " dim") : "";
        return '<li><button type="button" class="opt' + c + '" data-pick="' + i + '"' + (answered ? " disabled" : "") + (read ? ' lang="ja"' : "") + '><kbd aria-hidden="true">' + (i + 1) + "</kbd><span>" + (answered && o === q.answer ? '<span data-mark="' + (right ? "circle" : "line") + '">' + esc(o) + "</span>" : esc(o)) + (read && state.settings.hangul ? ' <small lang="ko">' + K.hangulOf(qw, o) + "</small>" : "") + "</span>" + (answered && o === q.answer ? '<em>정답</em>' : answered && o === picked ? "<em>내 답</em>" : "") + "</button></li>";
      }).join("") + '</ol><div class="fb' + (answered ? " on" : "") + '" role="status">' + (answered ? '<p class="verdict ' + (right ? "ok" : "no") + '">' + (right ? "맞았어요" : "아쉬워요. 마지막에 한 번 더 나와요") + "</p>" + (read && !qw.tail ? ruleLine(qw) : note(qw)) : "") + "</div>" +
      (answered ? '<div class="row center">' + sayBtn(qw, false, "발음 듣기") + '<button type="button" class="btn" data-go="next">' + (s.at + 1 < s.queue.length ? "다음" : "결과 보기") + "</button></div>" : "") + "</section>";
  }
  function viewResult() {
    var r = result, perfect = !r.missed.length, left = K.nextSet(state);
    return '<section class="card done">' + hanamaru() + "<h1>" + (perfect ? "모두 한 번에 맞혔어요" : "오늘도 해냈어요") + '</h1><p class="lead">' + r.total + "문제 가운데 " + r.ok + "개를 한 번에 맞혔어요." + (r.fresh.length ? " 새 단어는 내일 다시 물어볼게요." : "") + "</p>" +
      (perfect ? "" : '<h2>다시 볼 단어</h2><ul class="missed">' + r.missed.map(function (id) { var w = K.byId[id]; return "<li>" + cells(w, { size: "sm" }) + "<span>" + w.ko + "</span></li>"; }).join("") + "</ul>") +
      '<div class="row center"><a class="btn" href="#today">오늘 화면으로</a>' + (left >= 0 ? '<button type="button" class="btn ghost" data-go="new">더 배우기</button>' : "") + '<button type="button" class="btn ghost" data-go="wlesson">받아쓰기</button></div></section>';
  }

  /* ---------- 받아쓰기: 듣고 칸에 마우스나 손가락으로 쓴다 ---------- */
  var I = window.KN_INK, A = window.KN_KANA, dict = null, live = null;
  function item(id) { return K.byId[id] || A.byId[id]; }
  var LOOK = { empty: "비어 있어요", small: "더 작게 써요", big: "더 크게 써요", unclear: "알아보기 어려워요" };
  var TIP = { order: "획순이 달라요", back: "획 방향이 달라요" };
  function startWrite(ids, trace) {
    if (!ids.length) return;
    dict = { ids: ids, at: 0, missed: [], done: false, guided: !!trace };
    newWord();
    if (route() === "write") render(true); else location.hash = "#write";
    playWord();
  }
  // 글자 배우기: 한 줄을 차례로 따라 쓴 다음, 순서를 섞어 소리만 듣고 쓴다
  function startKana(ids) {
    dict = { k: true, set: ids, ids: ids.concat(K.shuffle(ids)), show: ids.length, at: 0, missed: [], done: false };
    newWord(); render(true); enter();
  }
  function enter() { playWord(); if (dict.k && dict.trace) playOrder(); }
  function newWord() {
    var w = item(dict.ids[dict.at]);
    dict.kanji = !dict.k && state.settings.writeKanji;
    dict.chars = (dict.kanji ? w.id : w.kana).split("");
    dict.ink = dict.chars.map(function () { return []; });
    dict.hist = []; dict.marks = null; dict.hint = dict.gave = false; dict.trace = dict.k ? dict.at < dict.show : dict.guided; dict.first = null;
  }
  function playWord() { var w = item(dict.ids[dict.at]); play(w.file || "w" + w.n, w.kana); }
  function line(s) { return "M" + s.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L"); }
  function pad(c, i) {
    var m = dict.marks && dict.marks[i], msg = "&nbsp;", mute = m && dict.gave && m.why === "empty";
    if (m && !mute) msg = m.ok ? (m.tip === "count" ? "원래 " + m.need + "획이에요" : TIP[m.tip] || "좋아요") : m.why === "other" ? "‘<span lang=\"ja\">" + m.looks + "</span>’처럼 보여요" : LOOK[m.why];
    return '<li class="pad' + (m && !mute ? m.ok ? " ok" : " no" : "") + '"><svg viewBox="0 0 109 109" data-pad="' + i + '" role="img" aria-label="' + (i + 1) + "번째 글자 칸" + (m ? ", 정답 " + c : "") + '"><path class="guide" d="M54.500 0V109M0 54.500H109"/>' +
      (m ? '<g class="model">' + I.paths(c).map(function (d, n) { return '<path pathLength="1" style="--n:' + n + '" d="' + d + '"/>'; }).join("") + "</g>" : "") +
      (dict.trace && !m ? '<g class="model trace">' + I.paths(c).map(function (d, n) { return '<path pathLength="1" style="--n:' + n + '" d="' + d + '"/>'; }).join("") + '</g><circle class="dot" r="4.2"/>' : "") +
      '<g class="ink">' + dict.ink[i].map(function (s) { return '<path d="' + line(s) + '"/>'; }).join("") + '</g></svg><p>' + msg + "</p></li>";
  }
  // 따라 쓰기: 이번에 쓸 획만 초록색으로, 시작하는 곳에는 점을 찍어 준다
  function guide(i) {
    var svg = main.querySelector('[data-pad="' + i + '"]'), dot = svg && svg.querySelector(".dot"); if (!dot) return;
    var n = dict.ink[i].length, start = I.model(dict.chars[i]).raw[n];
    svg.querySelectorAll(".trace path").forEach(function (p, k) { p.classList.toggle("now", k === n); });
    dot.style.display = start ? "" : "none";
    if (start) { dot.setAttribute("cx", start[0][0]); dot.setAttribute("cy", start[0][1]); }
  }
  // 소리가 같은 글자(お·を, じ·ぢ, ず·づ)는 듣기만으로 가를 수 없어서 어느 쪽인지 알려 준다
  function whichOne(w) {
    if (!w.twin || (!/[をぢづ]/.test(w.hira) && dict.set.every(function (id) { return A.byId[id].row === w.row; }))) return "";
    return '<p class="mean-s">' + (w.hira === "を" ? "‘~을, ~를’ 자리에 쓰는 글자예요" : rowName(A.rows[w.row]) + "의 ‘" + K.toHangul(w.id) + "’예요") + "</p>";
  }
  function origin(w) {
    return (w.from ? '<p class="from">한자 <span lang="ja">' + w.from[0] + "</span>(" + w.from[1] + ")에서 온 글자예요" + (w.id === "ツ" ? ". 다른 설도 있어요" : "") + "</p>" : "") + (w.tip ? '<p class="from">' + w.tip + "</p>" : "");
  }
  function viewWrite() { return dict && !dict.k ? writing() : writeSetup(); }
  function writing() {
    if (dict.done) return dict.k ? kanaResult() : writeResult();
    var w = item(dict.ids[dict.at]), k = dict.k, n = dict.chars.length, marks = dict.marks, all = marks && marks.every(function (m) { return m.ok; });
    var phone = n === 4 ? 2 : Math.min(n, 3), wide = Math.min(n, 4);
    return bar(dict.at, dict.ids.length, "쓰기 한 정도").replace('data-go="pause"', 'data-go="wquit"') +
      '<section class="card write"><h1 class="ask">' + (marks || dict.trace ? '<span lang="ja">' + w.id + (k ? "" : " " + w.kana) + "</span> · " + (k ? K.toHangul(w.id) : w.ko) : "듣고 " + (dict.kanji ? "한자로" : w.kata ? "가타카나로" : "히라가나로") + " 써 보세요") + "</h1>" + (k ? marks || dict.trace ? origin(w) : whichOne(w) : "") +
      '<div class="row center first">' + sayBtn(w, false, k ? "소리 듣기" : "단어 듣기") + (marks || dict.trace ? "" : dict.kanji || dict.hint ? '<p class="mean-s">' + (k ? "소리: <b>" + K.toHangul(w.id) : "뜻: <b>" + w.ko) + "</b></p>" : '<button type="button" class="link" data-go="whint">' + (k ? "한글로 보기" : "뜻 보기") + "</button>") + "</div>" +
      '<ol class="pads' + (n === 1 ? " one" : "") + '" style="--p:' + phone + ";--w:" + wide + '">' + dict.chars.map(pad).join("") + "</ol>" +
      '<div class="fb" role="status">' + (marks ? '<p class="verdict ' + (all || dict.gave ? "ok" : "no") + '">' + (all ? "맞았어요" : dict.gave ? "이렇게 써요" : "초록색 글자와 견주어 보세요") + "</p>" : dict.trace ? '<p class="tip">점에서 시작해 초록색 획부터 차례로 따라 쓰세요.</p>' : "") + "</div>" +
      (marks ? '<div class="row center"><button type="button" class="btn ghost" data-go="worder">획순 보기</button>' + (all ? "" : '<button type="button" class="btn ghost" data-go="wretry">' + (dict.gave ? "직접 써 보기" : "틀린 칸 다시 쓰기") + "</button>") + '<button type="button" class="btn" data-go="wnext">' + (dict.at + 1 < dict.ids.length ? "다음" : "결과 보기") + "</button></div>" + (all || !marks.some(function (m) { return !m.ok && m.why !== "empty"; }) ? "" : '<button type="button" class="link" data-go="wfine">맞게 썼는데 잘못 봤어요</button>')
        : '<div class="row center"><button type="button" class="btn ghost" data-go="wundo" data-ink disabled>한 획 지우기</button><button type="button" class="btn ghost" data-go="wclear" data-ink disabled>모두 지우기</button><button type="button" class="btn" data-go="wcheck" data-ink disabled>확인하기</button></div>' + (dict.trace ? '<button type="button" class="link" data-go="worder">획순 보기</button>' : '<button type="button" class="link" data-go="wpeek">글자 보면서 쓰기</button><button type="button" class="link" data-go="wgive">모르겠어요, 답 보기</button>')) + "</section>";
  }
  function writeSetup() {
    var learned = K.words.filter(function (w) { return state.words[w.id]; }).length, only = learned && state.settings.writeAll !== true;
    function opt(name, on, v, label, sub, off) { return '<label class="pick"><input type="radio" name="' + name + '" value="' + v + '"' + (on ? " checked" : "") + (off ? " disabled" : "") + "><span><b>" + label + "</b><small>" + sub + "</small></span></label>"; }
    return '<h1>쓰기 연습</h1><p class="lead">칸에 직접 써 보세요. PC에서는 마우스로, 휴대폰에서는 손가락으로 써요.</p><form class="w-set">' +
      "<fieldset><legend>어떻게 쓸까요?</legend>" + opt("writeTrace", state.settings.writeTrace, "1", "보고 따라 쓰기", "글자 위에 획순대로 써요") + opt("writeTrace", !state.settings.writeTrace, "", "듣고 받아쓰기", "소리만 듣고 써요") + "</fieldset>" +
      "<fieldset><legend>무엇으로 쓸까요?</legend>" + opt("writeKanji", !state.settings.writeKanji, "", "히라가나", "들리는 소리를 그대로 써요") + opt("writeKanji", state.settings.writeKanji, "1", "한자", "뜻을 같이 보여 줘요") + "</fieldset>" +
      "<fieldset><legend>어떤 단어로 할까요?</legend>" + opt("writeAll", only, "", "배운 단어", learned ? learned + "개 가운데 골라요" : "아직 배운 단어가 없어요", !learned) + opt("writeAll", !only, "1", "모든 단어", K.words.length + "개 가운데 골라요") + "</fieldset>" +
      '<button type="button" class="btn" data-go="wstart">시작하기</button></form>';
  }
  function writeResult() {
    var n = dict.ids.length, miss = dict.missed;
    return '<section class="card done">' + hanamaru() + "<h1>" + (miss.length ? dict.guided ? "따라 쓰기를 마쳤어요" : "받아쓰기를 마쳤어요" : "모두 바르게 썼어요") + '</h1><p class="lead">' + n + "단어 가운데 " + (n - miss.length) + "개를 한 번에 썼어요.</p>" +
      (miss.length ? '<h2>다시 써 볼 단어</h2><ul class="missed">' + miss.map(function (id) { var w = K.byId[id]; return "<li>" + cells(w, { size: "sm" }) + "<span>" + w.ko + "</span></li>"; }).join("") + "</ul>" : "") +
      '<div class="row center">' + (dict.guided ? '<button type="button" class="btn" data-go="wblind">이번엔 안 보고 쓰기</button>' : miss.length ? '<button type="button" class="btn" data-go="wagain">틀린 단어 다시 쓰기</button>' : '<button type="button" class="btn" data-go="wstart">다른 단어 쓰기</button>') + '<button type="button" class="btn ghost" data-go="wquit">마치기</button></div></section>';
  }

  /* ---------- 글자 배우기 ---------- */
  var GROUPS = [["base", "기본 글자"], ["dots", "점이나 동그라미가 붙는 글자"], ["small", "작은 글자가 붙는 소리"]];
  function rowName(r) { return '<span lang="ja">' + r.ids[0] + "</span>줄"; }
  function nextRow() { return A.rows.filter(function (r) { return r.kata === state.settings.kata && r.ids.some(function (id) { return state.kana[id] === undefined; }); })[0]; }
  function rowBtn(r, cls) { return '<button type="button" class="' + cls + '" data-go="krow" data-i="' + A.rows.indexOf(r) + '">' + rowName(r) + " 배우기</button>"; }
  function weakKana() { return A.list.filter(function (k) { return k.kata === state.settings.kata && state.kana[k.id] === 0; }).map(function (k) { return k.id; }); }
  function viewKana() {
    if (dict && dict.k) return writing();
    var kata = state.settings.kata, next = nextRow(), weak = weakKana().length;
    return '<h1>글자 배우기</h1><p class="lead">한 줄씩 듣고 따라 쓴 다음, 안 보고 써 봐요. 표의 글자를 누르면 소리가 나요.</p>' +
      '<div class="chips kt" role="group" aria-label="글자 종류">' + ["히라가나", "가타카나"].map(function (t, i) { return '<button type="button" data-go="ktab" data-i="' + i + '" aria-pressed="' + (kata === !!i) + '">' + t + "</button>"; }).join("") + "</div>" +
      '<div class="row">' + (next ? rowBtn(next, "btn") : '<p class="verdict ok">' + (kata ? "가타카나" : "히라가나") + "를 끝까지 써 봤어요</p>") + (weak ? '<button type="button" class="btn ghost" data-go="kweak">틀린 글자 다시 쓰기 (' + weak + ")</button>" : "") + "</div>" +
      GROUPS.map(function (g) {
        var rows = A.rows.filter(function (r) { return r.kata === kata && r.group === g[0]; }), all = [].concat.apply([], rows.map(function (r) { return r.ids; }));
        return '<section class="kg"><h2>' + g[1] + ' <span class="num">' + all.filter(function (id) { return state.kana[id] === 1; }).length + "/" + all.length + '</span></h2><ul class="krows">' + rows.map(function (r) {
          var wide = r.group === "base" && r.ids.length === 3;
          return '<li><div class="kc">' + r.ids.map(function (id, i) {
            var v = state.kana[id], h = K.toHangul(id);
            return '<button type="button" class="kcell' + (v === 1 ? " ok" : v === 0 ? " weak" : "") + '"' + (wide ? ' style="grid-column:' + (i * 2 + 1) + '"' : "") + ' data-file="' + A.byId[id].file + '" data-say="' + id + '" aria-label="' + h + (v === 1 ? ", 배운 글자" : v === 0 ? ", 틀린 글자" : "") + ', 듣기"><span lang="ja">' + id + "</span><small>" + h + "</small></button>";
          }).join("") + '</div><button type="button" class="btn ghost" data-go="krow" data-i="' + A.rows.indexOf(r) + '" aria-label="' + r.ids[0] + '줄 쓰기">쓰기</button></li>';
        }).join("") + "</ul>" + (g[0] !== "small" ? "" : kata ? '<p class="fine"><span lang="ja">ー</span>는 앞소리를 길게 끄는 표시예요. <span lang="ja">コーヒー</span>(커피)는 ‘코-히-’로 읽어요.</p>' : '<p class="fine">작은 <span lang="ja">っ</span>는 한 박자 멈추는 소리예요. <span lang="ja">がっこう</span>(학교)는 ‘갓코-’로 읽어요.</p>') + "</section>";
      }).join("");
  }
  function kanaResult() {
    var n = dict.set.length, miss = dict.missed, next = nextRow();
    return '<section class="card done">' + hanamaru() + "<h1>" + (miss.length ? "끝까지 썼어요" : "모두 안 보고 썼어요") + '</h1><p class="lead">' + n + "글자 가운데 " + (n - miss.length) + "글자를 안 보고 바르게 썼어요.</p>" +
      (miss.length ? '<h2>다시 써 볼 글자</h2><ul class="missed">' + miss.map(function (id) { return '<li><b class="kn" lang="ja">' + id + "</b><span>" + K.toHangul(id) + "</span></li>"; }).join("") + "</ul>" : "") +
      '<div class="row center">' + (miss.length ? '<button type="button" class="btn" data-go="wagain">틀린 글자 다시 쓰기</button>' : "") + (next ? rowBtn(next, miss.length ? "btn ghost" : "btn") : "") + '<button type="button" class="btn ghost" data-go="wquit">글자표 보기</button></div></section>';
  }
  function inkChanged() { if (dict.trace) dict.chars.forEach(function (c, i) { guide(i); }); main.querySelectorAll("[data-ink]").forEach(function (b) { b.disabled = !dict.hist.length; }); }
  function settle() { // 첫 번째 확인 결과로만 점수를 매긴다
    if (dict.first === null) dict.first = dict.marks.every(function (m) { return m.ok; });
    render(); inkFocus("wnext");
  }
  function inkFocus(go) { var b = main.querySelector('[data-go="' + go + '"]'); if (b) b.focus({ preventScroll: true }); }
  // 획순을 한 번 보여 주고 나면 쓰던 글씨를 다시 보여 준다
  var orderTimer;
  function stopOrder() { clearTimeout(orderTimer); var p = main.querySelector(".pads"); if (p) p.classList.remove("play"); }
  function playOrder() {
    stopOrder(); var p = main.querySelector(".pads"); if (!p) return; void p.offsetWidth; p.classList.add("play");
    orderTimer = setTimeout(stopOrder, Math.max.apply(null, dict.chars.map(function (c) { return I.paths(c).length; })) * 500 + 1000);
  }
  function undo() {
    if (!dict || dict.marks || !dict.hist.length) return;
    var i = dict.hist.pop(); dict.ink[i].pop();
    main.querySelector('[data-pad="' + i + '"] .ink').lastChild.remove(); inkChanged();
  }
  document.addEventListener("pointerdown", function (e) {
    var svg = e.target.closest && e.target.closest("[data-pad]");
    if (!svg || live || !dict || dict.marks || e.button) return;
    e.preventDefault(); stopOrder();
    var r = svg.getBoundingClientRect(), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    live = { id: e.pointerId, i: +svg.dataset.pad, path: path, pts: [], at: function (ev) { return [(ev.clientX - r.left) / r.width * 109, (ev.clientY - r.top) / r.height * 109]; } };
    svg.querySelector(".ink").appendChild(path);
    try { svg.setPointerCapture(e.pointerId); } catch (x) { /* 이미 손을 뗀 경우 */ }
    draw(e);
  });
  function draw(e) {
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!list.length) list = [e];
    list.forEach(function (ev) {
      var p = live.at(ev).map(function (v) { return Math.max(-6, Math.min(115, v)); }), q = live.pts[live.pts.length - 1];
      if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > .8) live.pts.push(p);
    });
    live.path.setAttribute("d", line(live.pts.length > 1 ? live.pts : [live.pts[0], [live.pts[0][0] + .1, live.pts[0][1]]]));
  }
  document.addEventListener("pointermove", function (e) { if (live && e.pointerId === live.id) draw(e); });
  function lift(e) {
    if (!live || e.pointerId !== live.id) return;
    var s = live; live = null;
    if (!dict || dict.marks || !s.path.isConnected) return;
    if (s.pts.length < 2) s.pts.push([s.pts[0][0] + .1, s.pts[0][1]]);
    dict.ink[s.i].push(s.pts); dict.hist.push(s.i); inkChanged();
  }
  document.addEventListener("pointerup", lift); document.addEventListener("pointercancel", lift);

  /* ---------- 단어장 ---------- */
  function wordState(w) { var r = state.words[w.id]; return !r ? "아직 안 배웠어요" : r.due <= K.today() ? "복습할 때예요" : dateText(r.due) + " 복습"; }
  function wordList() {
    var q = term.trim().toLowerCase();
    var list = K.words.filter(function (w) {
      var r = state.words[w.id];
      if (filter === "learned" && !r) return false;
      if (filter === "missed" && !(r && r.miss)) return false;
      if (filter === "verb" && !w.tail) return false;
      if (filter === "memo" && !state.memo[w.id]) return false;
      return !q || [w.id, w.kana, w.ko, w.sino, K.hangulOf(w), state.memo[w.id] || ""].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) return '<p class="empty">' + (q ? "‘" + esc(term.trim()) + "’에 맞는 단어가 없어요. 한자, 히라가나, 한국어 뜻으로 찾아보세요." : filter === "missed" ? "틀린 단어가 없어요." : filter === "memo" ? "아직 메모가 없어요. 단어를 펼치면 나만의 외우는 방법을 적을 수 있어요." : "아직 배운 단어가 없어요. 오늘 화면에서 첫 다섯 단어를 시작해 보세요.") + "</p>";
    return '<p class="found">' + list.length + "개</p>" + list.map(function (w) {
      return '<details class="w"><summary><span class="w-k" lang="ja">' + w.id + '</span><span class="w-y" lang="ja">' + w.kana + '</span><span class="w-m">' + w.ko + '</span><span class="w-s">' + wordState(w) + "</span></summary><div class=\"w-in\">" + cells(w) + "<div>" + hangul(w) + polite(w) + note(w) + '<div class="ex"><p lang="ja">' + ruby(w.ex) + "</p><p>" + w.exKo + '</p></div><div class="row">' + sayBtn(w, false, w.ko + " 발음 듣기") + sayBtn(w, true, "예문 듣기").replace("듣기</button>", "예문 듣기</button>") + '<button type="button" class="say" data-go="wone" data-id="' + w.id + '">써 보기</button></div><label class="memo">나만의 메모<textarea rows="2" maxlength="300" data-memo="' + w.id + '" placeholder="외우는 방법을 적어 보세요">' + esc(state.memo[w.id] || "") + "</textarea></label></div></div></details>";
    }).join("");
  }
  function viewWords() {
    var tabs = [["all", "전체"], ["learned", "배운 단어"], ["missed", "틀린 단어"], ["verb", "동사"], ["memo", "메모한 단어"]];
    return '<h1>단어장</h1><div class="tools"><label class="sr" for="q">단어 찾기</label><input id="q" type="search" placeholder="한자, 히라가나, 뜻으로 찾기" value="' + esc(term) + '"><div class="chips" role="group" aria-label="보기">' + tabs.map(function (t) { return '<button type="button" data-filter="' + t[0] + '" aria-pressed="' + (filter === t[0]) + '">' + t[1] + "</button>"; }).join("") + '</div></div><div id="list">' + wordList() + "</div>";
  }

  /* ---------- 소리 규칙 ---------- */
  var RULES = [
    ["ㄱ", "く 또는 き로 끝나요", "받침 ㄱ이 있던 자리에 짧은 ‘쿠’나 ‘키’가 붙어요."],
    ["ㄹ", "つ 또는 ち로 끝나요", "뒤에 오는 소리에 따라 작은 っ로 줄기도 해요."],
    ["ㅇ", "길게 늘려요", "받침 ㅇ은 앞소리를 う나 い로 길게 끄는 소리가 돼요. 한국인이 빠뜨리기 쉬운 부분이에요."],
    ["ㄴ", "ん으로 끝나요", "받침 ㄴ은 거의 그대로 ん이에요."],
    ["ㅁ", "ん으로 끝나요", "일본어에는 ㅁ 받침이 따로 없어서 ㄴ과 똑같이 ん이 돼요."],
    ["ㅂ", "う로 길게 끝나요", "받침 ㅂ은 대개 사라지고 앞소리가 길어져요."]
  ];
  function viewRules() {
    var pairs = K.soundPairs();
    return '<h1>소리 규칙</h1><p class="lead">한국 한자음의 받침을 보면 일본어 읽기의 끝소리를 짐작할 수 있어요. 예외도 있으니 처음 보는 단어를 찍어 볼 때 쓰세요.</p>' + RULES.map(function (r) {
      var list = pairs[r[0]] || [], fit = list.filter(function (p) { return p.fits; }), odd = list.filter(function (p) { return !p.fits; });
      function li(p) { return '<li><span class="p-ko">' + p.ko + '</span><span class="p-k" lang="ja">' + p.kanji + '</span><span class="p-y" lang="ja">' + p.kana + "</span></li>"; }
      return '<section class="rule"><div class="rule-h"><span class="final" aria-hidden="true">' + r[0] + "</span><div><h2>받침 " + r[0] + "은 " + r[1] + "</h2><p>" + r[2] + '</p></div></div><ul class="pairs">' + fit.map(li).join("") + "</ul>" + (odd.length ? '<p class="odd">예외</p><ul class="pairs">' + odd.map(li).join("") + "</ul>" : "") + "</section>";
    }).join("") + '<p class="fine">Kotonote에 들어 있는 ' + K.words.length + "단어에서 뽑은 보기예요.</p>";
  }

  /* ---------- 설정 · 소개 ---------- */
  function toggle(key, label, desc) { return '<label class="set"><span><b>' + label + "</b><small>" + desc + '</small></span><input type="checkbox" role="switch" data-set="' + key + '"' + (state.settings[key] ? " checked" : "") + "></label>"; }
  function viewSettings() {
    return "<h1>설정</h1>" + toggle("hangul", "한글 발음 같이 보기", "히라가나를 아직 다 못 읽어도 시작할 수 있어요. 비슷하게 적은 것이라 실제 소리는 듣기로 확인하세요.") + toggle("furigana", "예문에 후리가나 보기", "예문의 한자 위에 읽는 법을 작게 보여 줘요.") +
      '<section class="data"><h2>내 기록</h2><p>기록은 이 브라우저에만 있어요. 다른 기기로 옮기거나 브라우저를 지우기 전에는 파일로 받아 두세요.</p><div class="row"><button type="button" class="btn ghost" data-go="export">파일로 받기</button><button type="button" class="btn ghost" data-go="import">파일에서 불러오기</button><input type="file" id="file" accept="application/json,.json" hidden><button type="button" class="btn danger" data-go="reset">모두 지우기</button></div></section><p class="fine credit">음성: VOICEVOX Nemo · 획 자료: <a href="https://kanjivg.tagaini.net">KanjiVG</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ko">CC BY-SA 3.0</a>) · 빨간 펜: <a href="https://github.com/rough-stuff/rough-notation">Rough Notation</a> (MIT)</p>';
  }
  function viewAbout() {
    return '<article class="about" lang="en"><h1>Kotonote</h1><p class="lead">Japanese for Korean speakers, starting from the sounds they already know.</p>' + cells(K.byId["約束"], { size: "lg" }) +
      "<p>Korean and Japanese share thousands of words written with the same Chinese characters. A Korean speaker already says <b>yaksok</b> for “promise”. In Japanese it is <b>yakusoku</b>. A course made for everyone can’t use that head start.</p><p>Kotonote lines the two readings up, character by character, and teaches the sound rules between them. Learners study five words a day, answer a short quiz, and see each word again after 1, 3, 7, 14 and 30 days.</p>" +
      "<h2>What works today</h2><ul><li>" + K.words.length + " words in " + K.sets.length + " daily sets, each with an example sentence</li><li>30 everyday verbs. Each one links the native Japanese reading to the meaning Korean speakers already attach to the character</li><li>Meaning and reading quizzes. Wrong readings are built from typical mistakes, such as dropped long vowels</li><li>Spaced review, streaks, a searchable word list and personal notes</li><li>Kana lessons: hiragana and katakana row by row. Hear each one, trace it, then write it from memory. Each basic letter shows the Chinese character it grew from</li><li>Writing: trace over each character in stroke order, or take dictation by ear. Use a mouse or finger, in hiragana or kanji</li><li>Sound rules with examples and exceptions</li><li>No sign-up. Progress stays in the learner’s browser</li></ul>" +
      '<p>The interface is in Korean because the learners are Korean speakers. This is an early version, built by one person with AI coding tools. Voice: VOICEVOX Nemo. Stroke data: <a href="https://kanjivg.tagaini.net">KanjiVG</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</p><a class="btn" href="#today">Try today’s words</a></article>';
  }

  /* ---------- 길 찾기 ---------- */
  var VIEWS = { today: viewToday, kana: viewKana, lesson: viewLesson, write: viewWrite, words: viewWords, rules: viewRules, settings: viewSettings, about: viewAbout };
  var TITLES = { today: "오늘", kana: "글자 배우기", lesson: "공부하기", write: "쓰기 연습", words: "단어장", rules: "소리 규칙", settings: "설정", about: "About" };
  function route() { var r = location.hash.slice(1); return VIEWS[r] ? r : "today"; }
  // 선생님의 빨간 펜 (Rough Notation). 맞으면 동그라미, 틀리면 정답에 밑줄, 뜻이 다른 말에도 밑줄을 긋는다
  var marks = [], calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  function redPen() {
    marks.forEach(function (m) { m.remove(); }); marks = [];
    if (!window.RoughNotation) return;
    main.querySelectorAll("[data-mark]").forEach(function (el) {
      var two = el.getClientRects().length > 1, round = el.dataset.mark === "circle" && !two; // 두 줄이 넘는 답은 밑줄이 더 잘 보인다
      el.classList.toggle("two", two);
      var m = window.RoughNotation.annotate(el, { type: round ? "circle" : "underline", color: "currentColor", strokeWidth: 2.2, padding: round ? [4, 8, 4, 8] : 0, iterations: two ? 1 : 2, multiline: true, animate: !calm.matches, animationDuration: 600 });
      m.show(); el.nextElementSibling.setAttribute("aria-hidden", "true"); marks.push(m);
    });
  }
  function render(move) {
    var r = route();
    if (r === "lesson" && !state.session && !result) { location.replace("#today"); return; }
    if (r !== "lesson") result = null;
    main.innerHTML = VIEWS[r]();
    if (main.querySelector(".pads") && !dict.marks) inkChanged();
    main.dataset.view = r; redPen();
    document.title = TITLES[r] + " | Kotonote";
    document.querySelectorAll(".top nav a").forEach(function (a) { if (a.getAttribute("href") === "#" + r) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    if (move) { window.scrollTo(0, 0); var h = main.querySelector("h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }
  function open(withNew) {
    var s = K.newSession(state, withNew);
    if (!s) { toast("지금은 복습할 단어가 없어요."); return; }
    result = null; state.session = s; persist();
    if (route() === "lesson") render(true); else location.hash = "#lesson";
  }
  function pick(i) {
    var s = state.session; if (!s || s.card < s.fresh.length || (s.picked !== undefined && s.picked !== null)) return;
    var q = s.queue[s.at]; if (!q.options[i]) return;
    s.picked = q.options[i];
    K.answer(s, s.picked);
    persist(); render();
    var n = main.querySelector('[data-go="next"]'); if (n) n.focus();
  }

  var DO = {
    "new": function () { open(true); },
    review: function () { open(false); },
    resume: function () { location.hash = "#lesson"; },
    pause: function () { location.hash = "#today"; },
    card: function () { state.session.card++; persist(); render(true); },
    back: function () { state.session.card--; persist(); render(true); },
    hint: function () { state.session.hint = true; persist(); render(); var o = main.querySelector(".opt"); if (o) o.focus(); },
    next: function () {
      var s = state.session; s.picked = null; s.hint = false; s.at++;
      if (s.at >= s.queue.length) result = K.finish(state);
      persist(); render(true);
    },
    wstart: function () {
      var learned = K.words.filter(function (w) { return state.words[w.id]; }), pool = learned.length && !state.settings.writeAll ? learned : K.words;
      startWrite(K.shuffle(pool).slice(0, 5).map(function (w) { return w.id; }), state.settings.writeTrace);
    },
    wlesson: function () { startWrite(result.fresh.concat(result.review).slice(0, 5)); },
    wone: function (b) { startWrite([b.dataset.id], true); },
    wagain: function () { if (dict.k) startKana(dict.missed); else startWrite(dict.missed); },
    krow: function (b) { startKana(A.rows[+b.dataset.i].ids); },
    kweak: function () { startKana(weakKana().slice(0, 5)); },
    ktab: function (b) { state.settings.kata = b.dataset.i === "1"; persist(); render(); main.querySelector('[data-go="ktab"][aria-pressed="true"]').focus(); },
    wblind: function () { startWrite(dict.ids); },
    wpeek: function () { dict.trace = true; dict.first = false; render(); },
    wquit: function () { dict = null; render(true); },
    whint: function () { dict.hint = true; render(); },
    wundo: undo,
    wclear: function () { dict.ink = dict.chars.map(function () { return []; }); dict.hist = []; render(); },
    wcheck: function () { dict.marks = dict.chars.map(function (c, i) { return I.judge(dict.ink[i], c); }); settle(); },
    wgive: function () { dict.marks = dict.chars.map(function (c, i) { return I.judge(dict.ink[i], c); }); dict.first = false; dict.gave = true; settle(); playWord(); },
    wretry: function () {
      dict.marks.forEach(function (m, i) { if (!m.ok) dict.ink[i] = []; });
      dict.hist = []; dict.ink.forEach(function (s, i) { s.forEach(function () { dict.hist.push(i); }); });
      dict.marks = null; dict.gave = false; render();
    },
    wfine: function () { dict.marks = dict.marks.map(function (m) { return m.ok || m.why === "empty" ? m : { ok: true, tip: "" }; }); if (dict.marks.every(function (m) { return m.ok; })) dict.first = true; render(); inkFocus("wnext"); },
    worder: playOrder,
    wnext: function () {
      var id = dict.ids[dict.at];
      if (!dict.first && !(dict.k && dict.at < dict.show)) dict.missed.push(id);
      if (dict.k && dict.at >= dict.show) { state.kana[id] = dict.first ? 1 : 0; persist(); }
      dict.at++;
      if (dict.at >= dict.ids.length) { dict.done = true; render(true); } else { newWord(); render(true); enter(); }
    },
    "export": function () {
      var a = document.createElement("a"), url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: "application/json" }));
      a.href = url; a.download = "kotonote-" + K.today() + ".json"; a.click(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    },
    "import": function () { document.getElementById("file").click(); },
    reset: function () {
      if (!confirm("배운 단어와 글자, 메모, 날짜 기록을 모두 지울까요? 되돌릴 수 없어요.")) return;
      state = K.blank(); persist(); render(); toast("모두 지웠어요.");
    }
  };

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-go],[data-pick],[data-say],[data-filter]"); if (!b) return;
    if (b.dataset.go) DO[b.dataset.go](b);
    else if (b.dataset.pick) pick(+b.dataset.pick);
    else if (b.dataset.say) play(b.dataset.file, b.dataset.say);
    else { filter = b.dataset.filter; main.querySelectorAll("[data-filter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); document.getElementById("list").innerHTML = wordList(); }
  });
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "q") { term = t.value; document.getElementById("list").innerHTML = wordList(); }
    else if (t.dataset.memo) { if (t.value.trim()) state.memo[t.dataset.memo] = t.value; else delete state.memo[t.dataset.memo]; persist(); }
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (/^write/.test(t.name)) { state.settings[t.name] = !!t.value; persist(); }
    else if (t.dataset.set) { state.settings[t.dataset.set] = t.checked; persist(); }
    else if (t.id === "file" && t.files[0]) {
      t.files[0].text().then(function (text) {
        var raw = JSON.parse(text);
        if (!raw || !raw.words || !raw.days) throw new Error("shape");
        if (Object.keys(state.words).length && !confirm("지금 기록을 불러온 파일로 바꿀까요?")) return;
        state = K.clean(raw); persist(); render(); toast("기록을 불러왔어요. 배운 단어 " + Object.keys(state.words).length + "개");
      }).catch(function () { toast("Kotonote에서 받은 기록 파일이 아니에요."); });
      t.value = "";
    }
  });
  document.addEventListener("keydown", function (e) {
    if (main.querySelector(".pads") && (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
    if (route() !== "lesson" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key)) pick(+e.key - 1);
  });
  // 다른 탭에서 공부했으면 그 기록을 따라간다
  window.addEventListener("storage", function (e) { if (e.key === "kotonote-v1") { state = K.load(); render(); } });
  window.addEventListener("hashchange", function () { if (location.hash === "#main") { main.focus(); return; } render(true); });
  render();
})();
