/* 파일 없이 브라우저가 내는 소리. 장구처럼 낮은 소리와 다섯 음(궁상각치우)만 쓴다 */
(function () {
  "use strict";
  var ctx = null, muted = false;
  function wake() { if (muted) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; } }
  function tone(f, len, type, vol, delay, to) { if (muted || !ctx) return; var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || "triangle"; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .1, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len + .02); }
  function tune(list, gap) { list.forEach(function (f, i) { tone(f, .26, "triangle", .1, i * gap); }); }
  function play(e) {
    if (e.t === "foeHit") tone(e.n ? 190 : 420, .12, e.n ? "square" : "sine", .055, 0, e.n ? 80 : 300);
    else if (e.t === "heroHit") tone(e.n ? 130 : 380, .18, e.n ? "sawtooth" : "sine", .07, 0, e.n ? 55 : 300);
    else if (e.t === "poison") tone(300, .2, "sine", .09, 0, 150);
    else if (e.t === "heal" || e.t === "eat") tune([523, 659], .07);
    else if (e.t === "block") tone(520, .08, "square", .035);
    else if (e.t === "foeMove" && e.type === "charge") tone(90, .4, "sawtooth", .05, 0, 180);
    else if (e.t === "pick") tone(587, .07, "triangle", .07);
    else if (e.t === "end") tune(e.how === "lose" ? [392, 330, 262, 196] : e.how === "peace" ? [440, 523] : [392, 440, 523, 659], .1);
    else if (e.t === "finale") tune([392, 440, 523, 587, 659, 784, 880, 1047], .13);
  }
  window.SOUND = { wake: wake, play: play, mute: function (v) { muted = v; } };
})();
