/* 화면과 상관없는 계산: 날짜, 저장, 복습 간격, 퀴즈 만들기, 글자 바꾸기 */
(function () {
  "use strict";
  var KEY = "kotonote-v1";
  var GAPS = [1, 3, 7, 14, 30]; // 맞힐 때마다 다음 복습까지 늘어나는 날 수
  var MAX_REVIEW = 10;

  var words = [];
  window.KN_SETS.forEach(function (s, i) {
    s.words.forEach(function (w) { w.set = i; w.stem = w.parts.map(function (p) { return p[1]; }).join(""); w.kana = w.stem + (w.tail || ""); w.sino = w.parts.map(function (p) { return p[2]; }).join(""); words.push(w); });
  });
  var byId = {};
  words.forEach(function (w) { byId[w.id] = w; });

  /* ---------- 날짜 (기기의 현지 날짜) ---------- */
  function dayKey(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function today() { return dayKey(new Date()); }
  function addDays(key, n) { var p = key.split("-"); return dayKey(new Date(+p[0], +p[1] - 1, +p[2] + n)); }

  /* ---------- 저장 ---------- */
  function blank() { return { words: {}, kana: {}, days: {}, memo: {}, settings: { kata: false, furigana: true, hangul: false, writeKanji: false, writeAll: false, writeTrace: false }, session: null }; }
  // 저장된 값이나 불러온 파일을 그대로 믿지 않고, 아는 모양만 골라 담는다
  function clean(raw) {
    var s = blank(), isDay = function (v) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v); };
    if (!raw || typeof raw !== "object") return s;
    words.forEach(function (w) {
      var r = raw.words && raw.words[w.id];
      if (r && isDay(r.due)) s.words[w.id] = { box: Math.min(GAPS.length, Math.max(0, r.box | 0)), due: r.due, miss: Math.max(0, r.miss | 0) };
      var m = raw.memo && raw.memo[w.id];
      if (typeof m === "string" && m) s.memo[w.id] = m.slice(0, 300);
    });
    // 글자: 1 = 안 보고 썼다, 0 = 마지막에 틀렸다
    window.KN_KANA.list.forEach(function (k) { var v = raw.kana && raw.kana[k.id]; if (v === 0 || v === 1) s.kana[k.id] = v; });
    Object.keys(raw.days || {}).forEach(function (k) {
      var d = raw.days[k];
      if (isDay(k) && d) s.days[k] = { fresh: d.fresh | 0, review: d.review | 0, ok: d.ok | 0, total: d.total | 0 };
    });
    if (raw.settings) { s.settings.kata = raw.settings.kata === true; s.settings.furigana = raw.settings.furigana !== false; s.settings.hangul = raw.settings.hangul === true; s.settings.writeKanji = raw.settings.writeKanji === true; s.settings.writeAll = raw.settings.writeAll === true; s.settings.writeTrace = raw.settings.writeTrace === true; }
    var q = raw.session;
    if (q && q.day === today() && Array.isArray(q.queue) && Array.isArray(q.fresh) && Array.isArray(q.review) && q.marks &&
        q.fresh.concat(q.review).every(function (id) { return byId[id]; }) &&
        q.queue.every(function (x) { return x && byId[x.id] && Array.isArray(x.options) && x.options.length === 4; }) &&
        q.at >= 0 && q.card >= 0 && q.card <= q.fresh.length && q.at < q.queue.length) s.session = q;
    return s;
  }
  var canSave = true;
  function load() {
    try { return clean(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) { return blank(); }
  }
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); canSave = true; } catch (e) { canSave = false; }
    return canSave;
  }

  /* ---------- 오늘 할 것 ---------- */
  function nextSet(state) {
    for (var i = 0; i < window.KN_SETS.length; i++) if (window.KN_SETS[i].words.some(function (w) { return !state.words[w.id]; })) return i;
    return -1;
  }
  function dueWords(state) {
    var t = today();
    return words.filter(function (w) { var r = state.words[w.id]; return r && r.due <= t; })
      .sort(function (a, b) { var x = state.words[a.id], y = state.words[b.id]; return x.due < y.due ? -1 : x.due > y.due ? 1 : x.box - y.box; });
  }
  function streak(state) {
    var d = today(), n = 0;
    if (!state.days[d]) d = addDays(d, -1); // 오늘 아직 안 했어도 어제까지 이어진 날은 세어 준다
    while (state.days[d]) { n++; d = addDays(d, -1); }
    return n;
  }

  /* ---------- 퀴즈 ---------- */
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  var PLAIN = "かきくけこさしすせそたちつてとはひふへほ", VOICED = "がぎぐげござじずぜぞだぢづでどばびぶべぼ";
  var OU = "おこそとのほもよろごぞどぼぽょうくすつぬふむゆるぐずづぶぷゅ";
  // 한국인이 자주 헷갈리는 것: 맑은소리/탁한소리, 긴소리, 작은 っ
  function lookalikes(kana) {
    var out = {}, i, c, p;
    function add(s) { if (s !== kana && !/ぢ|づ|うう|^っ/.test(s)) out[s] = 1; }
    for (i = 0; i < kana.length; i++) {
      c = kana[i];
      var pre = kana.slice(0, i), post = kana.slice(i + 1);
      if ((p = PLAIN.indexOf(c)) >= 0) add(pre + VOICED[p] + post);
      if ((p = VOICED.indexOf(c)) >= 0) add(pre + PLAIN[p] + post);
      if (c === "う" && i > 0 && OU.indexOf(kana[i - 1]) >= 0) add(pre + post);
      if (OU.indexOf(c) >= 0 && c !== "う" && !/[うゃゅょっ]/.test(kana[i + 1] || "")) add(pre + c + "う" + post);
      if (c === "っ") { add(pre + post); add(pre + "つ" + post); }
    }
    return Object.keys(out);
  }
  // 위의 것으로 모자라면 모음이 비슷한 글자로 바꾼 보기를 더한다
  var VOWEL = { "あ": "え", "え": "あ", "い": "え", "か": "け", "き": "け", "さ": "せ", "し": "せ", "た": "て", "ち": "て", "な": "ね", "に": "ね", "り": "れ", "ら": "れ", "ま": "め", "め": "ま", "や": "よ", "ゆ": "よ", "が": "げ", "ぎ": "げ", "じ": "ぜ", "だ": "で", "で": "だ", "び": "べ", "べ": "び", "も": "む", "わ": "は", "ば": "べ", "け": "か", "せ": "さ", "て": "た", "と": "つ", "こ": "く", "く": "こ", "ゅ": "ょ", "ょ": "ゅ", "ゃ": "ょ" };
  function vowelSwaps(kana) {
    var out = [];
    for (var i = 0; i < kana.length; i++) if (VOWEL[kana[i]] && !(kana[i + 1] && /[ゃゅょ]/.test(kana[i + 1]))) out.push(kana.slice(0, i) + VOWEL[kana[i]] + kana.slice(i + 1));
    return out;
  }
  // 동사의 한자가 들어 있는 다른 단어. 食べる → 食堂(しょく)
  function peer(w) {
    var k = w.parts[0][0], list = words.filter(function (x) { return !x.tail && x.parts.some(function (p) { return p[0] === k; }); });
    var x = list.filter(function (y) { return !y.note; })[0] || list[0];
    return x ? { word: x, on: x.parts.filter(function (p) { return p[0] === k; })[0][1] } : null;
  }
  function question(w, type) {
    var answer, others, verb = !!w.tail, pool = words.filter(function (x) { return !!x.tail === verb; });
    function more(list) { shuffle(list).forEach(function (x) { if (others.length < 3 && x !== answer && others.indexOf(x) < 0) others.push(x); }); }
    if (type === "reading" && verb) {
      // 뒤에 붙는 글자는 화면에 보이므로 앞소리만 바꾼다. 한자음으로 읽은 것을 먼저 넣는다
      var pal = peer(w), end = function (s) { return s + w.tail; };
      answer = w.kana;
      others = pal ? [end(pal.on)] : [];
      more(lookalikes(w.stem).concat(vowelSwaps(w.stem)).map(end));
      more(pool.filter(function (x) { return x.stem.length === w.stem.length; }).map(function (x) { return end(x.stem); }));
    } else if (type === "reading") {
      answer = w.kana;
      others = shuffle(lookalikes(answer)).slice(0, 3);
      shuffle(vowelSwaps(answer)).forEach(function (x) { if (others.length < 3 && x !== answer && others.indexOf(x) < 0) others.push(x); });
      more(pool.map(function (x) { return x.kana; }));
    } else {
      answer = w.ko;
      others = w.trap ? [w.trap] : [];
      more(pool.map(function (x) { return x.ko; }));
    }
    return { id: w.id, type: type, answer: answer, options: shuffle([answer].concat(others)), again: false };
  }
  function newSession(state, withNew) {
    var i = withNew ? nextSet(state) : -1;
    var fresh = i < 0 ? [] : window.KN_SETS[i].words.filter(function (w) { return !state.words[w.id]; });
    var review = dueWords(state).slice(0, MAX_REVIEW);
    if (!fresh.length && !review.length) return null;
    var q = shuffle(fresh.map(function (w) { return question(w, "meaning"); }).concat(review.map(function (w) { return question(w, Math.random() < .5 ? "meaning" : "reading"); })))
      .concat(shuffle(fresh.map(function (w) { return question(w, "reading"); })));
    return { day: today(), fresh: fresh.map(function (w) { return w.id; }), review: review.map(function (w) { return w.id; }), card: 0, queue: q, at: 0, marks: {}, ok: 0, total: q.length };
  }
  // 틀린 문제는 맨 뒤에 한 번 더. 점수는 첫 번째 답으로만 매긴다
  function answer(session, choice) {
    var q = session.queue[session.at], right = choice === q.answer;
    if (!q.again) { if (right) session.ok++; session.marks[q.id] = session.marks[q.id] !== false && right; }
    if (!right) {
      var again = question(byId[q.id], q.type); again.again = true;
      session.queue.push(again);
    }
    return right;
  }
  function finish(state) {
    var s = state.session, t = today();
    s.fresh.concat(s.review).forEach(function (id) {
      var r = state.words[id] || { box: 0, due: t, miss: 0 };
      if (s.marks[id]) r.box = Math.min(GAPS.length, r.box + 1); else { r.box = 0; r.miss++; }
      r.due = addDays(t, GAPS[Math.max(0, r.box - 1)]);
      state.words[id] = r;
    });
    var d = state.days[t] || { fresh: 0, review: 0, ok: 0, total: 0 };
    d.fresh += s.fresh.length; d.review += s.review.length; d.ok += s.ok; d.total += s.total;
    state.days[t] = d;
    state.session = null;
    return { fresh: s.fresh, review: s.review, missed: Object.keys(s.marks).filter(function (id) { return !s.marks[id]; }), ok: s.ok, total: s.total };
  }

  /* ---------- 소리 규칙: 한국 한자음의 받침 ---------- */
  var FINALS = { 1: "ㄱ", 4: "ㄴ", 8: "ㄹ", 16: "ㅁ", 17: "ㅂ", 21: "ㅇ" };
  function finalOf(syllable) { return FINALS[(syllable.charCodeAt(0) - 0xAC00) % 28] || ""; }
  function follows(f, kana) {
    var e = kana.slice(-1);
    if (f === "ㄱ") return /[くきっ]/.test(e); // 薬局(やっきょく)처럼 く가 っ로 바뀌기도 한다
    if (f === "ㄴ" || f === "ㅁ") return e === "ん";
    if (f === "ㄹ") return /[つちっ]/.test(e);
    if (f === "ㅂ") return e === "う";
    if (f === "ㅇ") return kana.length > 1 && /[うい]/.test(e);
    return false;
  }
  function soundPairs() {
    var seen = {}, out = {};
    words.forEach(function (w) {
      if (w.tail) return; // 동사는 한자음이 아니라 일본 고유의 소리로 읽는다
      w.parts.forEach(function (p) {
        var f = finalOf(p[2]), k = p[0] + p[1];
        if (!f || seen[k]) return;
        seen[k] = 1;
        (out[f] = out[f] || []).push({ kanji: p[0], kana: p[1], ko: p[2], word: w.id, fits: follows(f, p[1]) });
      });
    });
    return out;
  }

  /* ---------- 히라가나 → 한글 발음 ---------- */
  var H = {};
  ("あ아い이う우え에お오か카き키く쿠け케こ코さ사し시す스せ세そ소た타ち치つ츠て테と토な나に니ぬ누ね네の노は하ひ히ふ후へ헤ほ호ま마み미む무め메も모や야ゆ유よ요ら라り리る루れ레ろ로わ와を오" +
   "が가ぎ기ぐ구げ게ご고ざ자じ지ず즈ぜ제ぞ조だ다ぢ지づ즈で데ど도ば바び비ぶ부べ베ぼ보ぱ파ぴ피ぷ푸ぺ페ぽ포").replace(/(.)(.)/g, function (_, a, b) { H[a] = b; });
  ("きゃ캬きゅ큐きょ쿄しゃ샤しゅ슈しょ쇼ちゃ차ちゅ추ちょ초にゃ냐にゅ뉴にょ뇨ひゃ햐ひゅ휴ひょ효みゃ먀みゅ뮤みょ묘りゃ랴りゅ류りょ료ぎゃ갸ぎゅ규ぎょ교じゃ자じゅ주じょ조びゃ뱌びゅ뷰びょ뵤ぴゃ퍄ぴゅ퓨ぴょ표").replace(/(..)(.)/g, function (_, a, b) { H[a] = b; });
  function toHangul(kana) {
    var out = "", i = 0, prev = "";
    kana = kana.replace(/[ァ-ン]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 96); });
    function closeWith(n) { var c = out.slice(-1).charCodeAt(0) - 0xAC00; if (c >= 0 && c % 28 === 0) { out = out.slice(0, -1) + String.fromCharCode(0xAC00 + c + n); return true; } return false; }
    while (i < kana.length) {
      var two = kana.substr(i, 2), one = kana[i];
      if (two.length === 2 && H[two]) { out += H[two]; i += 2; prev = two[1]; continue; }
      if (one === "ん") { if (!closeWith(4)) out += "응"; }
      else if (one === "っ") closeWith(19);
      else if (one === "う" && prev && OU.indexOf(prev) >= 0) out += "-";
      else out += H[one] || one;
      prev = one; i++;
    }
    return out;
  }

  // 동사는 앞소리와 뒤에 붙는 글자를 따로 적는다. 迷う는 ‘마요-’가 아니라 ‘마요우’
  function hangulOf(w, kana) {
    kana = kana || w.kana;
    return w.tail ? toHangul(kana.slice(0, -w.tail.length)) + toHangul(w.tail) : toHangul(kana);
  }

  window.KN = {
    peer: peer, hangulOf: hangulOf,
    sets: window.KN_SETS, words: words, byId: byId, GAPS: GAPS, MAX_REVIEW: MAX_REVIEW,
    today: today, addDays: addDays, load: load, save: save, clean: clean, blank: blank,
    nextSet: nextSet, dueWords: dueWords, streak: streak, lookalikes: lookalikes, vowelSwaps: vowelSwaps, question: question,
    newSession: newSession, shuffle: shuffle, answer: answer, finish: finish, finalOf: finalOf, follows: follows, soundPairs: soundPairs, toHangul: toHangul
  };
})();
