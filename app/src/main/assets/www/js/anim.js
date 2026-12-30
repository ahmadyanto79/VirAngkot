/* Gerak tubuh: jalan, berdiri, duduk, melambai, menyetir, naik motor. Sudut dalam radian. */
'use strict';
var Anim = {
  /* lengan turun alami */
  arms: function (p, sl, sr, fl, fr) { p.s(3, sl, 0, -.61); p.s(6, sr, 0, .61); p.s(4, fl, 0, 0); p.s(7, fr, 0, 0); p.s(5, .12); p.s(8, .12); },
  walk: function (p, ph, sp, skirt) {
    p.clear(); var A = clamp(sp / 1.35, .3, 1.25) * (skirt ? .62 : 1), s = Math.sin(ph), c = Math.cos(ph);
    var hip = function (q) { return -(.06 + .42 * Math.cos(q)) * A; }, knee = function (q) { var w = Math.max(0, Math.sin(q - .35)); return (.10 + .95 * w * w + .12 * Math.max(0, Math.sin(q + 2.6))) * A; };
    /* q=0: tumit menapak di depan; sin>0: fase ayun */
    var ql = ph, qr = ph + Math.PI, hl = hip(ql), hr = hip(qr), kl = knee(ql + Math.PI), kr = knee(qr + Math.PI);
    p.s(9, hl, 0, -.02); p.s(12, hr, 0, .02); p.s(10, kl); p.s(13, kr); p.s(11, -hl * .55 - kl * .45); p.s(14, -hr * .55 - kr * .45);
    p.s(0, .03, .07 * c * A, .025 * s * A); p.s(1, .02, -.14 * c * A, -.03 * s * A); p.s(2, -.03, .06 * c * A, 0);
    this.arms(p, .06 + .42 * c * A, .06 - .42 * c * A, .22 + .22 * Math.max(0, -c) * A, .22 + .22 * Math.max(0, c) * A);
    p.y = -.012 * A + .018 * Math.cos(ph * 2) * -A; return p;
  },
  idle: function (p, t, k) {
    p.clear(); var s = Math.sin(t * .9 + k), b = Math.sin(t * 1.7 + k * 2);
    p.s(0, 0, .04 * s, .025 * s); p.s(1, .02 + .012 * b, -.03 * s, -.02 * s); p.s(2, .04 * Math.sin(t * .37 + k), .38 * Math.sin(t * .31 + k * 1.7), 0);
    p.s(9, -.02, .1, .02 - .02 * s); p.s(12, -.02, -.1, -.02 - .02 * s); p.s(10, .05 + .04 * Math.max(0, s)); p.s(13, .05 + .04 * Math.max(0, -s)); p.s(11, -.03); p.s(14, -.03);
    this.arms(p, .05, .05, .22 + .05 * b, .25); if (k % 1 > .88) { p.s(6, -.42, .1, .50); p.s(7, 1.75, .3, 0); p.s(8, .1); p.s(2, .34, .05 * s, 0); } return p;
  },
  wave: function (p, t, k) { this.idle(p, t, k - k % 1); p.s(3, -1.25, .15, -.30); p.s(4, .28 + .16 * Math.sin(t * 7), 0, 0); p.s(5, .1 + .25 * Math.sin(t * 7), 0, 0); p.s(1, .02, -.10, 0); p.s(2, 0, .45, 0); return p; },
  /* duduk: asal koordinat di lantai, pinggul turun ke tinggi dudukan */
  sit: function (p, t, k, h) {
    p.clear(); p.y = (h || .46) - .84; p.s(0, -.10, 0, .02 * Math.sin(t * .5 + k)); p.s(1, .10 + .01 * Math.sin(t * 1.6 + k), 0, 0); p.s(2, .02, .42 * Math.sin(t * .27 + k * 2.1), 0);
    p.s(9, -1.36, .10, 0); p.s(12, -1.36, -.10, 0); p.s(10, 1.42); p.s(13, 1.42); p.s(11, .02); p.s(14, .02);
    p.s(3, -.42, 0, -.50); p.s(6, -.42, 0, .50); p.s(4, .82, 0, 0); p.s(7, .82, 0, 0); p.s(5, .2); p.s(8, .2); return p;
  },
  drive: function (p, t, st) {
    this.sit(p, t, .3, .42); p.s(0, -.22, 0, 0); p.s(1, .04, 0, 0); p.s(2, .12, -st * .35 + .1 * Math.sin(t * .4), 0); p.s(9, -1.20, .12, 0); p.s(12, -1.20, -.12, 0); p.s(10, 1.05); p.s(13, 1.0);
    p.s(3, -.80 - st * .26, -.20, -.54); p.s(6, -.80 + st * .26, .20, .54); p.s(4, .62 + st * .12, 0, 0); p.s(7, .62 - st * .12, 0, 0); p.s(5, -.05); p.s(8, -.05); return p;
  },
  ride: function (p, t, lean) {
    p.clear(); p.y = .80 - .90; p.s(0, .08, 0, 0); p.s(1, .10, 0, lean * .2); p.s(2, -.14, .25 * Math.sin(t * .3 + lean), 0);
    p.s(9, -1.12, .22, -.10); p.s(12, -1.12, -.22, .10); p.s(10, 1.22); p.s(13, 1.22); p.s(11, -.02); p.s(14, -.02);
    p.s(3, -.72, .06, -.50); p.s(6, -.72, -.06, .50); p.s(4, .42, 0, 0); p.s(7, .42, 0, 0); p.s(5, -.25); p.s(8, -.25); return p;
  }
};
/* ---------- naik & turun angkot ---------- */
Anim.tap = function (p, t, k, u) { /* u 0..1: menyodorkan kartu ke mesin di tiang pintu */ this.idle(p, t, k - k % 1); var a = Math.sin(clamp(u, 0, 1) * Math.PI); p.s(6, -1.15 * a, .10 * a, .61 - .10 * a); p.s(7, .25 + .55 * a, 0, 0); p.s(8, .1 + .15 * a, 0, 0); p.s(1, .06 * a, .10 * a, 0); p.s(2, .16 * a, .12 * a, 0); return p; };
Anim.naik = function (p, u) { /* kaki kiri naik ke lantai, badan menunduk, tangan kanan pegang tiang */
  p.clear(); var a = smooth(0, .42, u), b = smooth(.38, .95, u), up = a * (1 - b), tr = Math.sin(clamp((u - .45) / .55, 0, 1) * Math.PI);
  p.s(0, .10 + .30 * b, 0, .04 * up); p.s(1, .16 + .34 * b, 0, 0); p.s(2, -.10 - .42 * b, 0, 0); p.s(9, -1.35 * up - .62 * b, 0, -.03); p.s(10, 1.45 * up + .85 * b); p.s(11, -.18 * up - .15 * b); p.s(12, .22 * a * (1 - b) - .55 * b - .55 * tr, 0, .03); p.s(13, .15 + .75 * b + .55 * tr); p.s(14, .25 * a * (1 - b) - .1 * b);
  p.s(6, -1.25 * smooth(0, .25, u) + .35 * b, .15, .50); p.s(7, .45 + .55 * b, 0, 0); p.s(8, .1); p.s(3, .25 * a - .35 * b, 0, -.52); p.s(4, .45, 0, 0); p.s(5, .1); p.y = -.02 - .13 * b; return p;
};
Anim.bungkuk = function (p, ph) { /* jalan merunduk di dalam kabin */
  p.clear(); var s = Math.sin(ph), c = Math.cos(ph); p.s(0, .40, .05 * c, 0); p.s(1, .50, -.08 * c, 0); p.s(2, -.52, 0, 0); p.s(9, -.86 - .30 * c, 0, -.02); p.s(12, -.86 + .30 * c, 0, .02); p.s(10, .92 + .32 * Math.max(0, s)); p.s(13, .92 + .32 * Math.max(0, -s)); p.s(11, -.12); p.s(14, -.12);
  p.s(3, -.62 - .15 * c, 0, -.44); p.s(6, -.62 + .15 * c, 0, .44); p.s(4, .75, 0, 0); p.s(7, .75, 0, 0); p.s(5, .1); p.s(8, .1); p.y = -.17; return p;
};
Anim.turun = function (p, u) { /* kaki kanan menapak ke bawah dulu, tangan kiri pegang tiang */
  p.clear(); var a = smooth(0, .5, u), b = smooth(.5, 1, u); p.s(0, .34 * (1 - a) + .04, 0, 0); p.s(1, .46 * (1 - a) + .10 * (1 - b), 0, 0); p.s(2, -.45 * (1 - a) + .22 * a * (1 - b), 0, 0); p.s(12, -.80 * (1 - a) - .42 * a * (1 - b), 0, .02); p.s(13, .85 * (1 - a) + .18 * a * (1 - b)); p.s(14, .20 * a * (1 - b)); p.s(9, -.80 * (1 - a) - .95 * a * (1 - b), 0, -.02); p.s(10, .90 * (1 - a) + 1.50 * a * (1 - b) + .08 * b); p.s(11, -.30 * a * (1 - b));
  p.s(3, -.95 * (1 - b), -.15, -.52 - .08 * b); p.s(4, .55 * (1 - b) + .2, 0, 0); p.s(6, -.30 * (1 - b), 0, .55); p.s(7, .45, 0, 0); p.s(5, .1); p.s(8, .1); p.y = -.16 * (1 - a) - .05 * a * (1 - b); return p;
};
/* rangkaian lengkap. a = {jenis, t, seat}; hasil: posisi & arah dalam koordinat angkot, pose diisi. Mengembalikan true kalau selesai */
var Naik = { tap: .75, naik: .85, duduk: .70, pintu: [1.16, .10], ambang: [.46, .08] };
Anim.jalur = function (a, p, t, o) {
  var S = SEATS[a.seat], N = Naik, q = a.q || (a.q = new Pose()), L = Math.hypot(N.ambang[0], S[1] - N.ambang[1]) + .001, tw = L / .95, u, k, yaw, inn = a.jenis === 'naik', T = a.t, h = Ast.p[p.who].scale, lerpA = function (x, y, k) { return x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * k; };
  var dalam = Math.atan2(-N.ambang[0], S[1] - N.ambang[1]), luar = Math.atan2(N.ambang[0], N.ambang[1] - S[1]);
  if (inn) {
    if (T < N.tap) { this.tap(p.pose, t, p.k, T / N.tap); o[0] = N.pintu[0]; o[1] = 0; o[2] = N.pintu[1]; o[3] = -1.571; return false; } T -= N.tap;
    if (T < N.naik) { u = T / N.naik; this.naik(p.pose, u); k = smooth(.12, 1, u); o[0] = lerp(N.pintu[0], N.ambang[0], k); o[1] = .42 * smooth(.25, .78, u); o[2] = lerp(N.pintu[1], N.ambang[1], k); o[3] = -1.571; return false; } T -= N.naik;
    if (T < tw) { u = T / tw; this.bungkuk(p.pose, u * L * 7.5); if (u < .2) { this.naik(q, 1); q.lerpTo(p.pose, u / .2); p.pose.r.set(q.r); p.pose.y = q.y; } o[0] = lerp(N.ambang[0], 0, u); o[1] = .42; o[2] = lerp(N.ambang[1], S[1], u); o[3] = lerpA(-1.571, dalam, smooth(0, .25, u)); return false; } T -= tw;
    u = Math.min(1, T / N.duduk); k = smooth(0, 1, u); this.bungkuk(p.pose, L * 7.5); this.sit(q, t, p.k, .40 / h); p.pose.lerpTo(q, k); o[0] = lerp(0, S[0], k); o[1] = .42; o[2] = S[1]; o[3] = lerpA(dalam, S[2], smooth(0, .75, u)); return T >= N.duduk;
  }
  if (T < N.duduk) { u = T / N.duduk; k = smooth(0, 1, u); this.sit(p.pose, t, p.k, .40 / h); this.bungkuk(q, 0); p.pose.lerpTo(q, k); o[0] = lerp(S[0], 0, k); o[1] = .42; o[2] = S[1]; o[3] = lerpA(S[2], luar, smooth(.25, 1, u)); return false; } T -= N.duduk;
  if (T < tw) { u = T / tw; this.bungkuk(p.pose, u * L * 7.5); o[0] = lerp(0, N.ambang[0], u); o[1] = .42; o[2] = lerp(S[1], N.ambang[1], u); o[3] = lerpA(luar, 1.571, smooth(.75, 1, u)); return false; } T -= tw;
  u = Math.min(1, T / N.naik); this.turun(p.pose, u); if (u < .15) { this.bungkuk(q, L * 7.5); q.lerpTo(p.pose, u / .15); p.pose.r.set(q.r); p.pose.y = q.y; } k = smooth(.1, .85, u); o[0] = lerp(N.ambang[0], N.pintu[0] + .06, k); o[1] = .42 * (1 - smooth(.18, .58, u)); o[2] = lerp(N.ambang[1], N.pintu[1], k); o[3] = 1.571; return T >= N.naik;
};
Anim.luar = function (a) { /* apakah masih/sudah di luar pintu */ var S = SEATS[a.seat], tw = Math.hypot(Naik.ambang[0], S[1] - Naik.ambang[1]) / .95; return a.jenis === 'naik' ? a.t < Naik.tap : a.t >= Naik.duduk + tw; };
