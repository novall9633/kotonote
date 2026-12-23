/* 소리. 파일 없이 브라우저가 만든다. 장구 장단이 깔리고, 우두머리가 나오면 빨라진다 */
(function () {
  "use strict";
  var ctx = null, out = null, noise = null, muted = false, last = {}, coins = 0, coinAt = 0, beat = { on: false, fast: false, next: 0, i: 0, id: 0, note: 0 };
  function wake() { if (muted) return; try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; } }
  function tone(f, len, type, vol, at, to) { if (muted || !ctx) return; var t = Math.max(ctx.currentTime, at || 0), o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); }
  function hiss(len, vol, freq, at) { if (muted || !ctx) return; var t = Math.max(ctx.currentTime, at || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len); }
  function tune(l, gap, v) { if (!ctx) return; l.forEach(function (f, i) { tone(f, .3, "triangle", v || .1, ctx.currentTime + i * gap); }); }
  var GAP = { hit: .055, die: .05, coin: .045, slash: .08, shoot: .08, boom: .07, bolt: .08, rain: .06 };
  function play(e) {
    if (muted || !ctx) return; var now = ctx.currentTime; if (GAP[e.t]) { if (now - (last[e.t] || 0) < GAP[e.t]) return; last[e.t] = now; }
    switch (e.t) {
      case "hit": tone(210, .06, "square", .018, 0, 120); break;
      case "die": tone(330, .09, "square", .03, 0, 90); hiss(.07, .05, 1400); if (e.boss) { tone(110, .9, "sawtooth", .14, 0, 30); hiss(.3, .25, 400); } break;
      case "coin": coins = now - coinAt < .5 ? Math.min(14, coins + 1) : 0; coinAt = now; tone([523, 587, 659, 784, 880][coins % 5] * (coins > 9 ? 4 : coins > 4 ? 2 : 1), .07, "triangle", .045); break;
      case "slash": hiss(.12, .12, 2400); break; case "shoot": hiss(.06, .05, e.by === "talisman" ? 900 : 3000); break;
      case "boom": tone(120, .16, "sine", .1, 0, 45); hiss(.12, .07, 500); break; case "bolt": hiss(.18, .1, 1800); tone(900, .1, "sawtooth", .025, 0, 120); break;
      case "rain": hiss(.05, .06, 3400); break; case "drum": tone(150, .25, "sine", .16, 0, 60); break;
      case "hurt": tone(170, .2, "sawtooth", .09, 0, 60); break; case "cake": tune([523, 659, 784], .06); break; case "bag": tune([392, 523, 659, 784, 1047], .045, .07); break;
      case "level": tune([523, 659, 784, 1047], .06); break; case "pick": tone(784, .12, "triangle", .09); break;
      case "ult": tone(110, .6, "sawtooth", .1, 0, 440); tune([392, 523, 784], .08); break; case "boss": tone(80, 1, "sawtooth", .13, 0, 55); tone(84, 1, "sawtooth", .1, 0, 58); break;
      case "slam": tone(90, .3, "sine", .22, 0, 35); hiss(.15, .1, 300); break; case "roar": tone(140, .5, "sawtooth", .1, 0, 60); break; case "ring": tone(260, .4, "square", .04, 0, 130); break;
      case "pass": tune([392, 523], .1, .07); break; case "over": tune([392, 330, 262, 196], .18); break; case "win": tune([392, 440, 523, 587, 659, 784, 880, 1047], .12); break;
    }
  }
  // 자진모리 한 장단: D 덩(양쪽) K 쿵(북편) T 덕(채편)
  var JANG = "D..D.TK.T...".split(""), SONG = [262, 294, 349, 392, 440, 523];
  function sched() {
    if (!ctx || muted || !beat.on) return; var step = beat.fast ? .105 : .128;
    if (beat.next < ctx.currentTime) beat.next = ctx.currentTime + .05;
    while (beat.next < ctx.currentTime + .22) { var k = JANG[beat.i % 12], t = beat.next; if (k === "D" || k === "K") tone(105, .2, "sine", .12, t, 52); if (k === "D" || k === "T") hiss(.045, .055, 2100, t); if (beat.i % 3 === 0 && Math.random() < .62) { beat.note = Math.max(0, Math.min(5, beat.note + Math.floor(Math.random() * 3) - 1)); tone(SONG[beat.note], .34, "triangle", .032, t); } beat.i++; beat.next += step; }
  }
  function music(on, fast) { beat.fast = !!fast; if (on && !beat.id) beat.id = setInterval(sched, 90); if (!on && beat.id) { clearInterval(beat.id); beat.id = 0; } beat.on = on; }
  window.SOUND = { wake: wake, play: play, music: music, mute: function (v) { muted = v; } };
})();
