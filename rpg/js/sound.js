/* 소리. 파일 없이 브라우저가 만든다. 장구 장단이 깔리고, 우두머리가 나오면 빨라진다 */
(function () {
  "use strict";
  var ctx = null, out = null, noise = null, muted = false, last = {}, coins = 0, coinAt = 0, beat = { on: false, fast: false, next: 0, i: 0, id: 0, note: 0 };
  function wake() { if (muted) return; try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; } }
  function tone(f, len, type, vol, at, to) { if (muted || !ctx) return; var t = Math.max(ctx.currentTime, at || 0), o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); }
  function hiss(len, vol, freq, at) { if (muted || !ctx) return; var t = Math.max(ctx.currentTime, at || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len); }
  function tune(l, gap, v) { if (!ctx) return; l.forEach(function (f, i) { tone(f, .3, "triangle", v || .1, ctx.currentTime + i * gap); }); }
  // 저절로 때리는 소리는 작게, 내가 두드린 소리는 북처럼 크게
  var GAP = { hit: .09, tap: .04, crit: .09, die: .05, slash: .12, shoot: .12, ouch: .2, coin: .045, train: .03 };
  function play(t, n) {
    if (muted || !ctx) return; var now = ctx.currentTime; if (GAP[t]) { if (now - (last[t] || 0) < GAP[t]) return; last[t] = now; }
    switch (t) {
      case "hit": tone(200, .05, "square", .01, 0, 120); break; case "tap": tone(170, .13, "sine", .2, 0, 55); hiss(.05, .1, 1500); break; case "crit": tone(240, .16, "sine", .2, 0, 50); hiss(.1, .16, 2600); break;
      case "die": tone(330, .09, "square", .025, 0, 90); hiss(.07, .05, 1400); break; case "bossdie": tone(110, .9, "sawtooth", .14, 0, 30); hiss(.3, .25, 400); break;
      case "coin": coins = now - coinAt < .5 ? Math.min(14, coins + 1) : 0; coinAt = now; tone([523, 587, 659, 784, 880][coins % 5] * (coins > 9 ? 4 : coins > 4 ? 2 : 1), .07, "triangle", .04); break;
      case "slash": hiss(.1, .05, 2400); break; case "shoot": hiss(.05, .03, 3000); break; case "ouch": tone(150, .09, "sine", .06, 0, 70); break;
      case "musa": hiss(.25, .24, 2200); tone(130, .4, "sine", .24, 0, 36); break; case "gungsu": for (n = 0; n < 7; n++) hiss(.06, .1, 2600 + n * 200, now + n * .06); break; case "dosa": tone(1200, .12, "sawtooth", .05, 0, 90); hiss(.35, .26, 700); tone(70, .7, "sine", .24, 0, 30); break;
      case "uiwon": tune([392, 494, 587, 784], .07, .08); break; case "gwangdae": tune([523, 659, 523, 784, 659, 1047], .07, .08); break; case "spirit": tune([392, 523, 659, 784, 1047], .06, .1); tone(90, .5, "sine", .2, 0, 45); break;
      case "bag": hiss(.09, .08, 900); tune([[392, 440], [440, 587], [523, 659, 784], [523, 659, 784, 1047], [523, 659, 784, 1047, 1319, 1568]][n || 0], .06, .07); break; case "wear": tone(300, .1, "triangle", .1, 0, 500); hiss(.06, .07, 1800); break; case "train": tone(440, .09, "triangle", .07, 0, 660); break; case "no": tone(150, .1, "square", .03, 0, 120); break;
      case "warn": tone(660, .12, "square", .05); tone(660, .12, "square", .05, now + .18); break; case "guard": hiss(.1, .2, 2000); tune([523, 784, 1047], .05, .1); break; case "cast": tone(95, .7, "sawtooth", .15, 0, 40); hiss(.3, .15, 500); break; case "gob": tune([523, 659, 784, 1047, 1319, 1047, 1319], .06, .09); break; case "gobin": tune([1047, 1319, 1047], .07, .07); break; case "yut": for (n = 0; n < 4; n++) { hiss(.04, .16, 1500 + n * 300, now + n * .07); tone(420 + n * 40, .06, "square", .03, now + n * .07); } break; case "duo": tune([392, 523, 659, 880, 1047, 1319], .05, .11); hiss(.3, .22, 1200); tone(80, .6, "sine", .22, 0, 36); break; case "splash": hiss(.22, .16, 900); tone(420, .18, "sine", .08, 0, 160); break; case "dig": hiss(.08, .14, 500); tone(180, .1, "sine", .1, 0, 90); break; case "stamp": tone(130, .16, "sine", .22, 0, 60); hiss(.05, .12, 800); break; case "forge": tone(1240, .22, "triangle", .12, 0, 1180); tone(2480, .16, "sine", .05); hiss(.05, .16, 3200); break; case "eat": for (n = 0; n < 3; n++) tone(300 + n * 60, .07, "sine", .12, now + n * .1, 180); tune([659, 784], .1, .06); break; case "step": tone(620, .06, "triangle", .09); break;
      case "quest": tune([523, 659, 784, 1047], .06); break; case "boss": tone(80, 1, "sawtooth", .13, 0, 55); tone(84, 1, "sawtooth", .1, 0, 58); break; case "clear": tune([392, 523], .08, .05); break;
      case "lose": tune([392, 330, 262, 196], .16, .08); break; case "win": tune([392, 440, 523, 587, 659, 784, 880, 1047], .1, .1); break;
    }
  }
  // 자진모리 한 장단: D 덩(양쪽) K 쿵(북편) T 덕(채편)
  var JANG = "D..D.TK.T...".split(""), SONG = [262, 294, 349, 392, 440, 523];
  function sched() {
    if (!ctx || muted || !beat.on) return; var step = beat.fast ? .105 : .128;
    if (beat.next < ctx.currentTime) beat.next = ctx.currentTime + .05;
    while (beat.next < ctx.currentTime + .22) { var k = JANG[beat.i % 12], t = beat.next; if (k === "D" || k === "K") tone(105, .2, "sine", .08, t, 52); if (k === "D" || k === "T") hiss(.045, .035, 2100, t); if (beat.i % 3 === 0 && Math.random() < .62) { beat.note = Math.max(0, Math.min(5, beat.note + Math.floor(Math.random() * 3) - 1)); tone(SONG[beat.note], .34, "triangle", .032, t); } beat.i++; beat.next += step; }
  }
  function music(on, fast) { beat.fast = !!fast; if (on && !beat.id) beat.id = setInterval(sched, 90); if (!on && beat.id) { clearInterval(beat.id); beat.id = 0; } beat.on = on; }
  window.SOUND = { wake: wake, play: play, music: music, mute: function (v) { muted = v; } };
})();
