/* Semua suara dibuat dengan WebAudio, tanpa file */
'use strict';
var Sfx = { on: true, ctx: null };
Sfx.init = function () {
  if (Sfx.ctx) { if (Sfx.ctx.state === 'suspended') Sfx.ctx.resume(); return; } var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var c; try { c = new A(); } catch (e) { return; } Sfx.ctx = c;
  var m = Sfx.m = c.createGain(); m.gain.value = Sfx.on ? .8 : 0; var cp = c.createDynamicsCompressor(); m.connect(cp); cp.connect(c.destination);
  var nb = Sfx.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0), b = 0; for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  var pb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), e = pb.getChannelData(0); for (i = 0; i < e.length; i++) { b = .985 * b + .015 * (Math.random() * 2 - 1); e[i] = b * 9; }
  var loop = function (buf, f, ty, q) { var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; fl.type = ty; fl.frequency.value = f; fl.Q.value = q || .7; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(m); s.start(); return { g: g, f: fl }; };
  /* mesin: gelombang periodik kasar 4 silinder */
  var n = 24, re = new Float32Array(n), im = new Float32Array(n); for (i = 1; i < n; i++) im[i] = (i % 2 ? .9 : 1.25) / Math.pow(i, 1.05) * (i % 4 === 0 ? 1.5 : 1); var w = c.createPeriodicWave(re, im);
  var o = Sfx.o = c.createOscillator(), o2 = Sfx.o2 = c.createOscillator(), f = Sfx.ef = c.createBiquadFilter(), g = Sfx.eg = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.setPeriodicWave(w); o2.type = 'triangle'; o.frequency.value = 26; o2.frequency.value = 13; f.type = 'lowpass'; f.frequency.value = 320; f.Q.value = .8; g.gain.value = 0; l.frequency.value = 11; lg.gain.value = .8; l.connect(lg); lg.connect(o.frequency); o.connect(f); o2.connect(f); f.connect(g); g.connect(m); o.start(); o2.start(); l.start();
  Sfx.road = loop(pb, 420, 'lowpass'); Sfx.sq = loop(nb, 2300, 'bandpass', 9); Sfx.rain = loop(nb, 3800, 'bandpass', .4); Sfx.city = loop(pb, 700, 'lowpass');
};
Sfx.set = function (p, v, t) { if (Sfx.ctx) p.setTargetAtTime(v, Sfx.ctx.currentTime, t || .08); };
Sfx.engine = function (rpm, load, v, sq, rain, cab) { if (!Sfx.ctx) return; var k = cab ? .75 : 1; Sfx.set(Sfx.o.frequency, rpm / 30); Sfx.set(Sfx.o2.frequency, rpm / 60); Sfx.set(Sfx.ef.frequency, 220 + rpm * .16 + load * 420); Sfx.set(Sfx.eg.gain, (.10 + load * .13) * k); Sfx.set(Sfx.road.g.gain, Math.min(.34, v * .014)); Sfx.set(Sfx.sq.g.gain, sq * .16, .04); Sfx.set(Sfx.rain.g.gain, rain * .055); Sfx.set(Sfx.city.g.gain, .05); };
Sfx.quiet = function () { if (!Sfx.ctx) return;[Sfx.eg, Sfx.road.g, Sfx.sq.g, Sfx.rain.g, Sfx.city.g].forEach(function (g) { Sfx.set(g.gain, 0, .1); }); };
Sfx.tone = function (f, t, d, v, ty, f2) { var c = Sfx.ctx; if (!c) return; var o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t; o.type = ty || 'sine'; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.setValueAtTime(v, s + d * .7); g.gain.linearRampToValueAtTime(0, s + d); o.connect(g); g.connect(Sfx.m); o.start(s); o.stop(s + d + .05); };
Sfx.burst = function (f, t, d, v, q) { var c = Sfx.ctx; if (!c) return; var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), a = c.currentTime + t; s.buffer = Sfx.nb; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.001, a + d); s.connect(fl); fl.connect(g); g.connect(Sfx.m); s.start(a, Math.random()); s.stop(a + d); };
Sfx.tap = function () { Sfx.tone(1760, 0, .09, .16, 'square'); Sfx.tone(2350, .1, .12, .14, 'square'); };
Sfx.knock = function () { [0, .16, .32].forEach(function (t) { Sfx.burst(420, t, .09, .9, 3); Sfx.tone(150, t, .07, .5, 'triangle', 90); }); };
Sfx.good = function () { [523, 659, 784].forEach(function (f, i) { Sfx.tone(f, i * .09, .16, .14, 'triangle'); }); };
Sfx.bad = function () { Sfx.tone(233, 0, .16, .18, 'sawtooth'); Sfx.tone(185, .17, .26, .18, 'sawtooth'); };
Sfx.crash = function (k) { Sfx.burst(260, 0, .5, 1.6 * k, .6); Sfx.burst(2400, .02, .25, .5 * k, 1); Sfx.tone(80, 0, .22, .7 * k, 'triangle', 40); };
Sfx.bump = function (k) { Sfx.tone(95, 0, .13, .8 * k, 'triangle', 45); Sfx.burst(300, 0, .12, .5 * k, 1); };
Sfx.horn = function (on) { var c = Sfx.ctx; if (!c) return; if (on && !Sfx.h) { var g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0; g.gain.setTargetAtTime(.20, c.currentTime, .01); f.connect(g); g.connect(Sfx.m); var a = [415, 523].map(function (q) { var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(f); o.start(); return o; }); Sfx.h = { g: g, a: a }; } else if (!on && Sfx.h) { var h = Sfx.h; Sfx.h = null; h.g.gain.setTargetAtTime(0, c.currentTime, .02); h.a.forEach(function (o) { o.stop(c.currentTime + .2); }); } };
Sfx.mute = function (v) { Sfx.on = !v; if (Sfx.ctx) Sfx.set(Sfx.m.gain, v ? 0 : .8); };
