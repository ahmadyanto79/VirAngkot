/* Trayek, lalu lintas, pejalan kaki, penumpang */
'use strict';
var DIRV = function (a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
var leftOf = function (d) { return [d[1], -d[0]]; };
var NP = function (n) { return [World.xs[n[0]], World.zs[n[1]]]; };
var Sim = { cars: [], peds: [], stops: [], t: 0, rnd: RNG(99) };
Sim.initStops = function () {
  var W = World, key = {}; W.stops = []; W.stopZones = [];
  TRAYEK.forEach(function (T) {
    var n = T.nodes.length; T.len = 0; T.edges = [];
    for (var i = 0; i < n; i++) { var a = NP(T.nodes[i]), b = NP(T.nodes[(i + 1) % n]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); T.edges.push({ a: a, b: b, d: DIRV(a, b), L: L, s0: T.len, art: a[0] === b[0] ? W.artV[T.nodes[i][0]] : W.artH[T.nodes[i][1]] }); T.len += L; }
    T.stops = []; T.edges.forEach(function (e, n) {
      if (n % 4 === 3 && T.edges.length - n > 1) return; /* tiga dari empat ruas punya halte */
      var a = T.nodes[n], b = T.nodes[(n + 1) % T.nodes.length], vert = Math.abs(e.d[1]) > .5, k = vert ? a[0] : a[1], hw = (vert ? W.hwV : W.hwH)[k], sw = (vert ? W.swV : W.swH)[k], art = W.art(vert, k), l = leftOf(e.d), s = e.L * .5, c = [e.a[0] + e.d[0] * s, e.a[1] + e.d[1] * s], id = c.map(Math.round).join() + l.join();
      var q = { nama: W.nama(b[0], b[1]), v: vert, k: k, ed: Math.min(vert ? a[1] : a[0], vert ? b[1] : b[0]), s: e.s0 + s, c: c, d: e.d, l: l, hw: hw, art: art, yaw: Math.atan2(-l[0], -l[1]), x: c[0] + l[0] * (hw - 1.15), z: c[1] + l[1] * (hw - 1.15), wx: c[0] + l[0] * (hw + .75), wz: c[1] + l[1] * (hw + .75), hx: c[0] + l[0] * (hw + sw - (art ? 1.0 : .35)), hz: c[1] + l[1] * (hw + sw - (art ? 1.0 : .35)), shelter: art };
      if (!key[id]) { key[id] = 1; W.stops.push(q); W.stopZones.push([q.hx, q.hz]); } T.stops.push(q);
    });
  });
};
/* titik sepanjang rute -> posisi & arah */
Sim.along = function (T, s) { s = ((s % T.len) + T.len) % T.len; for (var i = 0; i < T.edges.length; i++) { var e = T.edges[i]; if (s <= e.s0 + e.L) return { e: e, i: i, p: [e.a[0] + e.d[0] * (s - e.s0), e.a[1] + e.d[1] * (s - e.s0)] }; } };
Sim.project = function (T, x, z, near) { var best = 1e9, r = null; for (var i = 0; i < T.edges.length; i++) { var e = T.edges[i], t = clamp((x - e.a[0]) * e.d[0] + (z - e.a[1]) * e.d[1], 0, e.L), px = e.a[0] + e.d[0] * t, pz = e.a[1] + e.d[1] * t, d = Math.hypot(x - px, z - pz), s = e.s0 + t, ds = Math.abs(((s - near + T.len * 1.5) % T.len) - T.len / 2); if (near !== undefined && ds > 90) d += 60; if (d < best) { best = d; r = { s: s, d: d, i: i, e: e }; } } return r; };

/* ---------- lampu lalu lintas ---------- */
Sim.signal = function (id, axis) { /* 0 merah 1 kuning 2 hijau */ var c = (Sim.t + id * 9) % 34; if (axis) c = (c + 17) % 34; return c < 13 ? 2 : c < 15.5 ? 1 : 0; };
Sim.nodeSig = function (i, j) { for (var k = 0; k < World.signals.length; k++) if (World.signals[k].i === i && World.signals[k].j === j) return World.signals[k].id; return -1; };

/* ---------- kendaraan AI ---------- */
var KIND = { mpv: { W: .84, L: 2.2, a: 2.2 }, hatch: { W: .8, L: 1.9, a: 2.3 }, pickup: { W: .8, L: 2.1, a: 1.8 }, angkot: { W: .8, L: 2.05, a: 2 }, motor: { W: .38, L: 1.0, a: 2.8 } };
var CARCOL = ['#d8dadb', '#17191c', '#8d9396', '#d8dadb', '#6f1a1c', '#1d3557', '#b7bcbf', '#4a4f53', '#7c6a52', '#2b2d30'].map(lin), MOTCOL = ['#a41d1f', '#1c2b52', '#17191b', '#d6d6d2', '#2f6c79', '#6d6f72'].map(lin);
Sim.edgeInfo = function (a, b) { var W = World, A = NP(a), B = NP(b), d = DIRV(A, B), v = Math.abs(d[1]) > .5, k = v ? a[0] : a[1], sg = v ? d[1] : d[0], c0 = v ? W.hwH[a[1]] : W.hwV[a[0]], c1 = v ? W.hwH[b[1]] : W.hwV[b[0]], art = W.art(v, k); var L = Math.hypot(B[0] - A[0], B[1] - A[1]); return { a: a, b: b, A: A, d: d, l: leftOf(d), v: v, k: k, sg: sg, art: art, hw: (v ? W.hwV : W.hwH)[k], s0: c0 + W.R, s1: L - c1 - W.R, L: L }; };
Sim.laneOff = function (e, c) { var o = (e.art ? (c.lane ? 1.85 : 4.9) : 1.85) - (c.sh || 0); if (c.kind === 'motor') o += e.art ? (c.lane ? .9 : 1.1) : .95; return o; };
Sim.lanePt = function (e, c, s) { var o = Sim.laneOff(e, c); return [e.A[0] + e.d[0] * s + e.l[0] * o, e.A[1] + e.d[1] * s + e.l[1] * o]; };
Sim.neigh = function (n) { var r = []; if (n[0] > 0) r.push([n[0] - 1, n[1]]); if (n[0] < World.nx - 1) r.push([n[0] + 1, n[1]]); if (n[1] > 0) r.push([n[0], n[1] - 1]); if (n[1] < World.nz - 1) r.push([n[0], n[1] + 1]); return r; };
Sim.dekat = function (x, z, R) { var W = World, i = 0, j = 0, k; for (k = 1; k < W.nx; k++) if (Math.abs(x - W.xs[k]) < Math.abs(x - W.xs[i])) i = k; for (k = 1; k < W.nz; k++) if (Math.abs(z - W.zs[k]) < Math.abs(z - W.zs[j])) j = k; return [clamp(i + R.i(3) - 1, 0, W.nx - 1), clamp(j + R.i(3) - 1, 0, W.nz - 1)]; };
Sim.spawn = function (pl, first) {
  var R = Sim.rnd, tries = 0; while (tries++ < 18) {
    var a = Sim.dekat(pl.x, pl.z, R), b = R.p(Sim.neigh(a)); if (R() < .4 && !Sim.edgeInfo(a, b).art) b = R.p(Sim.neigh(a));
    var e = Sim.edgeInfo(a, b), k = R(), kind = k < .50 ? 'motor' : k < .68 ? 'mpv' : k < .82 ? 'hatch' : k < .91 ? 'angkot' : 'pickup', c = { kind: kind, lane: e.art && R() < .5 ? 1 : 0 }, s = lerp(e.s0, e.s1, R()), p = Sim.lanePt(e, c, s), d = Math.hypot(p[0] - pl.x, p[1] - pl.z); if (d < (first ? 24 : 70) || d > 60 + tries * 7 || Math.abs(p[0] - pl.x) > 175) continue;
    if (!first && d < 125) { var f = [Math.sin(pl.yaw), Math.cos(pl.yaw)]; if (((p[0] - pl.x) * f[0] + (p[1] - pl.z) * f[1]) / d > .2) continue; }
    var bad = Sim.cars.some(function (o) { return Math.hypot(o.x - p[0], o.z - p[1]) < 9; }); if (bad) continue;
    c.e = e; c.s = s; c.x = p[0]; c.z = p[1]; c.yaw = Math.atan2(e.d[0], e.d[1]); c.v = 6; c.cr = R.r(.82, 1.12); c.tint = new Float32Array(R.p(kind === 'motor' ? MOTCOL : CARCOL).concat([1])); if (kind === 'pickup' && R() < .6) c.tint = new Float32Array(lin('#d8dadb').concat([1])); c.rider = R.p(['ojol', 'ojol', 'ojol']); c.stuck = 0; c.y = 0; c.roll = 0; c.wr = 0; c.brk = 0; c.pose = null; c.tr = R.i(TRAYEK.length); c.id = Math.floor(R() * 1e6); c.pit = 0; return c;
  } return null;
};
Sim.next = function (c) { var e = c.e, opts = Sim.neigh(e.b).filter(function (n) { return n[0] !== e.a[0] || n[1] !== e.a[1]; }), st = opts.filter(function (n) { var d = DIRV(NP(e.b), NP(n)); return d[0] * e.d[0] + d[1] * e.d[1] > .9; }); var n = st.length && Sim.rnd() < .55 ? st[0] : Sim.rnd.p(opts); return Sim.edgeInfo(e.b, n); };
Sim.stepCars = function (dt, pl, want) {
  var cs = Sim.cars, i, j;
  for (i = cs.length - 1; i >= 0; i--) { var c = cs[i], dp = Math.hypot(c.x - pl.x, c.z - pl.z); if (dp > 190 || (c.stuck > 14 && dp > 45)) { cs.splice(i, 1); continue; } }
  if (cs.length < want && Sim.rnd() < .35) { var q = Sim.spawn(pl, false); if (q) cs.push(q); }
  for (i = 0; i < cs.length; i++) {
    c = cs[i]; var K = KIND[c.kind], e = c.e, vt = (e.art ? 11.2 : 7.4) * c.cr, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = fz, lz = -fx, gap = 1e9;
    if (c.turn) vt = 4.4 * c.cr; else {
      var rem = e.s1 - c.s; vt = Math.min(vt, Math.sqrt(4.4 * 4.4 + 2 * 1.9 * Math.max(0, rem)));
      var sig = Sim.nodeSig(e.b[0], e.b[1]); if (sig >= 0) { var st = Sim.signal(sig, e.v ? 1 : 0), stp = rem - 5.4 - K.L; if (st === 0 || (st === 1 && stp > 6)) { if (stp > -1.2) gap = Math.min(gap, Math.max(0, stp)); } }
      else if (rem < 7) { /* simpang tanpa lampu: dahulukan yang sudah masuk */ var nb = NP(e.b), busy = Math.hypot(pl.x - nb[0], pl.z - nb[1]) < 8.5 && Math.abs(pl.v) > .6; for (j = 0; j < cs.length && !busy; j++) if (cs[j] !== c && cs[j].turn && cs[j].turn.n === e.b[0] * 10 + e.b[1] && (cs[j].e.a[0] !== e.a[0] || cs[j].e.a[1] !== e.a[1]) && cs[j].turn.t < .8) busy = true; if (busy && (c.wait = (c.wait || 0) + dt) < 5) gap = Math.min(gap, Math.max(0, rem - 1.5)); else if (!busy) c.wait = 0; }
      if (!e.art) for (j = 0; j < World.bumps.length; j++) { var b = World.bumps[j]; if (b.v === e.v && b.k === e.k) { var bp = (b.p - (e.v ? e.A[1] : e.A[0])) * e.sg, db = bp - c.s; if (db > -1.6 && db < 16) vt = Math.min(vt, Math.sqrt(2.6 * 2.6 + 2 * 1.6 * Math.max(0, db - 1.5))); } }
    }
    var chk = function (x, z, r, L, moving) { var dx = x - c.x, dz = z - c.z, f = dx * fx + dz * fz, l = dx * lx + dz * lz; if (f > 0 && f < 22 && Math.abs(l) < K.W + r + (moving ? .25 : .35)) gap = Math.min(gap, Math.max(0, f - K.L - L - 1.3)); };
    if (c.stuck > 16 && c.stuck < 40 && !(c.bebas > 0)) c.bebas = 2.2; if (c.bebas > 0) c.bebas -= dt; /* urai kunci macet antar-mobil */
    for (j = 0; j < cs.length; j++) if (j !== i && !(c.bebas > 0 && cs[j].stuck > 6 && cs[j].id > c.id)) { var o = cs[j], ko = KIND[o.kind]; if (Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 30) { var al = Math.abs(Math.sin(o.yaw - c.yaw)); if (Math.cos(o.yaw - c.yaw) < -.6 && !c.turn) continue; chk(o.x, o.z, lerp(ko.W, ko.L * .8, al), lerp(ko.L, ko.W, al)); } }
    /* angkot berhenti di depan: tunggu sebentar lalu salip kalau lawan arah kosong */
    var pdx = pl.x - c.x, pdz = pl.z - c.z, pf = pdx * fx + pdz * fz, pq = Math.abs(pdx * lx + pdz * lz), blk = !c.turn && Math.abs(pl.v) < .4 && pf > 0 && pf < 11 && pq < 2.2; c.bt = blk ? (c.bt || 0) + dt : (c.pass ? c.bt : 0);
    if (!c.pass && c.bt > 2.5 && e.s1 - c.s > 16) { var clr = !cs.some(function (o) { if (o === c) return false; var a = o.x - c.x, b2 = o.z - c.z, f = a * fx + b2 * fz, l = a * lx + b2 * lz; return f > -6 && f < 30 && l < (f > 0 ? .9 : -.8) && l > (e.art ? -3.9 : -6); }); if (clr) c.pass = 1; }
    if (c.pass && (pf < -5.5 || c.turn || pf > 14 || e.s1 - c.s < 3)) { c.pass = 0; c.bt = 0; }
    var shT = c.pass ? (c.kind === 'motor' ? 2.6 : 2.5) : 0, sh0 = c.sh || 0; c.sh = sh0 + clamp(shT - sh0, -1.5 * dt, 1.5 * dt) * (c.v > .3 || c.pass ? 1 : 0); if (Math.abs(sh0) > .05) vt = Math.min(vt, 3.4);
    var ap = Math.abs(Math.sin(pl.yaw - c.yaw)); if (!(c.pass && sh0 > .9)) chk(pl.x, pl.z, lerp(.82, 1.7, ap), lerp(2.05, .9, ap));
    for (j = 0; j < Sim.peds.length; j++) { var pd = Sim.peds[j]; if (pd.road) chk(pd.x, pd.z, .35, .3); }
    vt = Math.min(vt, Math.sqrt(2 * 3.2 * gap)); if (gap < .25) vt = 0; if (c.pass && sh0 <= .9 && gap > -1) vt = Math.max(vt, .9); var ac = clamp((vt - c.v) * 2.2, -6.5, K.a); c.brk = lerp(c.brk, ac < -1.2 || c.v < .3 ? 1 : 0, Math.min(1, dt * 8)); c.v = Math.max(0, c.v + ac * dt); c.stuck = c.v < .3 ? c.stuck + dt : 0; c.pit = lerp(c.pit, clamp(-ac * .006, -.03, .04), dt * 5);
    var mv = c.v * dt; c.wr += mv / .29;
    if (c.turn) { var T = c.turn; T.t = Math.min(1, T.t + mv / T.L); var u = 1 - T.t, p = [u * u * T.p[0] + 2 * u * T.t * T.q[0] + T.t * T.t * T.r[0], u * u * T.p[1] + 2 * u * T.t * T.q[1] + T.t * T.t * T.r[1]], g = [2 * u * (T.q[0] - T.p[0]) + 2 * T.t * (T.r[0] - T.q[0]), 2 * u * (T.q[1] - T.p[1]) + 2 * T.t * (T.r[1] - T.q[1])]; c.x = p[0]; c.z = p[1]; c.yaw = Math.atan2(g[0], g[1]); c.roll = lerp(c.roll, (c.kind === 'motor' ? .22 : -.02) * T.sg * clamp(c.v / 5, 0, 1), dt * 4); if (T.t >= 1) { c.e = T.e; c.s = T.e.s0; c.turn = null; } }
    else { c.s += mv; var P = Sim.lanePt(e, c, c.s), tgt = Math.atan2(e.d[0], e.d[1]); c.x += (P[0] - c.x) * Math.min(1, dt * 6 + (Math.abs(P[0] - c.x) < .8 ? 1 : 0)); c.z += (P[1] - c.z) * Math.min(1, dt * 6 + (Math.abs(P[1] - c.z) < .8 ? 1 : 0)); c.yaw = tgt - Math.atan2((c.sh || 0) - sh0, Math.max(mv, .02)) * .8; c.roll = lerp(c.roll, 0, dt * 4);
      if (c.s >= e.s1) { var ne = Sim.next(c), sl = c.lane; c.lane = ne.art ? (e.art ? c.lane : (Sim.rnd() < .5 ? 1 : 0)) : 0; var p2 = Sim.lanePt(ne, c, ne.s0); c.lane = sl; var p1 = Sim.lanePt(e, c, e.s1), cr = e.d[0] * ne.d[0] + e.d[1] * ne.d[1], qm; if (cr > .5) qm = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2]; else { var tt = (p2[0] - p1[0]) * e.d[0] + (p2[1] - p1[1]) * e.d[1]; qm = [p1[0] + e.d[0] * tt, p1[1] + e.d[1] * tt]; } if (ne.art) c.lane = e.art ? sl : (Sim.rnd() < 0 ? 1 : c.lane); c.lane = ne.art ? (Math.abs(Sim.laneOff(ne, { lane: 1, kind: c.kind }) - ((p2[0] - ne.A[0]) * ne.l[0] + (p2[1] - ne.A[1]) * ne.l[1])) < .1 ? 1 : 0) : 0; c.turn = { p: p1, q: qm, r: p2, t: 0, e: ne, n: e.b[0] * 10 + e.b[1], L: Math.hypot(qm[0] - p1[0], qm[1] - p1[1]) * .9 + Math.hypot(p2[0] - qm[0], p2[1] - qm[1]) * .9 + .1, sg: Math.sign(e.l[0] * ne.d[0] + e.l[1] * ne.d[1]) }; } }
    var hh = World.height(c.x, c.z); if (hh > .1) hh = 0; c.y = lerp(c.y, hh, Math.min(1, dt * 14));
  }
};
/* ---------- pejalan kaki ---------- */
var PEDS = ['batik', 'kaos', 'ibu', 'kantor', 'sma', 'mbak', 'kakek', 'supir'];
var SKIRT = { ibu: 1, kakek: 1, warung: 1 };
Sim.ringPt = function (p) { /* keliling blok */ var W = World, i = p.b[0], j = p.b[1], o = p.o, x0 = W.xs[i] + W.hwV[i] + W.swV[i] - o, x1 = W.xs[i + 1] - W.hwV[i + 1] - W.swV[i + 1] + o, z0 = W.zs[j] + W.hwH[j] + W.swH[j] - o, z1 = W.zs[j + 1] - W.hwH[j + 1] - W.swH[j + 1] + o, w = x1 - x0, h = z1 - z0, s = ((p.s % (2 * (w + h))) + 2 * (w + h)) % (2 * (w + h)); if (s < w) return [x0 + s, z0]; s -= w; if (s < h) return [x1, z0 + s]; s -= h; if (s < w) return [x1 - s, z1]; s -= w; return [x0, z1 - s]; };
Sim.spawnPed = function (pl, first) { var R = Sim.rnd, W = World; for (var t = 0; t < 12; t++) { var nn = Sim.dekat(pl.x, pl.z, R), p = { b: [clamp(nn[0] - R.i(2), 0, W.nx - 2), clamp(nn[1] - R.i(2), 0, W.nz - 2)], s: R() * 420, o: R.r(.35, .6), dir: R() < .5 ? 1 : -1 }, q = Sim.ringPt(p), d = Math.hypot(q[0] - pl.x, q[1] - pl.z); if (d > 105 || d < (first ? 8 : 48)) continue; p.x = q[0]; p.z = q[1]; p.y = W.curb; p.who = R.p(PEDS); p.v = R.r(1.0, 1.45); p.ph = R() * 6; p.k = R() * 10; p.idle = 0; p.yaw = 0; p.mode = 'ring'; p.pose = new Pose(); return p; } return null; };
Sim.stepPeds = function (dt, pl, want) {
  var a = Sim.peds, i; for (i = a.length - 1; i >= 0; i--) { var p = a[i], d = Math.hypot(p.x - pl.x, p.z - pl.z); if ((p.mode !== 'stop' && d > 125) || (p.gone && d > 38) || (d > 170 && !p.hold)) { a.splice(i, 1); continue; }
    if (p.mode === 'ring') { if (p.idle > 0) { p.idle -= dt; p.mv = 0; } else { p.s += p.dir * p.v * dt; var q = Sim.ringPt(p), dx = q[0] - p.x, dz = q[1] - p.z; if (Math.hypot(dx, dz) > .0005) { var y = Math.atan2(dx, dz), dy = Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw)); p.yaw += dy * Math.min(1, dt * 7); } p.x = q[0]; p.z = q[1]; p.mv = p.v; if (Sim.rnd() < dt * .02) p.idle = Sim.rnd.r(2, 7); } }
    else if (p.mode === 'go') { var gx = p.gx - p.x, gz = p.gz - p.z, l = Math.hypot(gx, gz); if (l < .12) { p.mv = 0; if (p.done) { var fn = p.done; p.done = null; fn(p); } } else { var sp = Math.min(p.v || 1.4, l / dt); p.x += gx / l * sp * dt; p.z += gz / l * sp * dt; p.mv = p.v; y = Math.atan2(gx, gz); dy = Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw)); p.yaw += dy * Math.min(1, dt * 9); } var h = World.height(p.x, p.z); p.y = lerp(p.y, h, Math.min(1, dt * 10)); p.road = h < .1; }
    else if (p.mode === 'stop') { p.mv = 0; dy = Math.atan2(Math.sin(p.fy - p.yaw), Math.cos(p.fy - p.yaw)); p.yaw += dy * Math.min(1, dt * 4); }
    p.ph += (p.mv || 0) * dt * 4.35 / (SKIRT[p.who] ? .8 : 1); }
  if (a.filter(function (p) { return p.mode === 'ring'; }).length < want && Sim.rnd() < .3) { q = Sim.spawnPed(pl, false); if (q) a.push(q); }
};
/* ---------- penumpang ---------- */
var SEATS = [[-.47, -1.62, 1.571], [-.47, -1.20, 1.571], [-.47, -.78, 1.571], [-.47, -.36, 1.571], [-.47, .06, 1.571], [.47, -1.62, -1.571], [.47, -1.20, -1.571], [.47, -.78, -1.571]];
