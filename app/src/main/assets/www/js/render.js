/* Penggambaran satu frame: langit, bayangan, kota, kendaraan, manusia, partikel */
'use strict';
var R3 = { q: 1, dist: 190, time: 0, rain: false, near: .12 };
var SKYV = 'attribute vec3 aP; uniform mat4 uIVP; varying vec3 vD; void main(){ gl_Position=vec4(aP.xy,.99999,1.0); vec4 a=uIVP*vec4(aP.xy,1.0,1.0); vec4 b=uIVP*vec4(aP.xy,-1.0,1.0); vD=a.xyz/a.w-b.xyz/b.w; }';
var SKYF = ['#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif', 'uniform sampler2D uTex; uniform vec3 uSunD,uDisc,uMoonD,uSunC,uSkyC,uHorC,uFogC; uniform float uNight,uWet,uTime,uStar,uMoon; varying vec3 vD;',
  'vec3 tone(vec3 c){ c*=.92; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.0,1.0),vec3(.4545)); }',
  'float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
  'vec3 bintang(vec2 q,float s,float th){ vec2 g=q*s,i=floor(g),f=fract(g)-.5; float h=hs(i); vec2 o=(vec2(hs(i+7.1),hs(i+3.7))-.5)*.7; float d=length(f-o),b=step(th,h)*(h-th)/(1.0-th); float tw=.72+.28*sin(uTime*(1.5+4.0*hs(i+1.3))+h*60.0); return mix(vec3(.75,.85,1.0),vec3(1.0,.88,.72),hs(i+9.2))*smoothstep(.13,.0,d)*(.25+1.6*b*b)*step(.001,b)*tw; }',
  'void main(){ vec3 d=normalize(vD); float y=max(d.y,0.0), sd=max(dot(d,uSunD),0.0);',
  ' vec3 zen=uSkyC*mix(vec3(.55,.78,1.22),vec3(1.0),max(uWet,uNight*.6)); vec3 c=mix(uHorC,zen,pow(min(y*1.45,1.0),.55));',
  ' c+=uDisc*(pow(sd,5.0)*.09*(1.0-.6*y)+pow(sd,60.0)*.22+pow(sd,420.0)*.9);',
  ' vec2 q=d.xz/(d.y+.13);',
  ' if(uStar>.01){ vec2 sq=d.xz/(d.y+.55); vec3 st=bintang(sq,46.0,.86)+bintang(sq+3.3,95.0,.80)*.6; float mw=texture2D(uTex,sq*.35).b*smoothstep(.55,.0,abs(sq.x*.7+sq.y*.6+.1)); c+=(st*1.15+vec3(.045,.050,.075)*mw)*uStar*smoothstep(.02,.25,d.y); }',
  ' float md=dot(d,uMoonD); if(uMoon>.01){ vec3 mx=normalize(cross(vec3(0.0,1.0,0.0),uMoonD)),my=cross(uMoonD,mx); vec2 m=vec2(dot(d,mx),dot(d,my))/.043; float r2=dot(m,m); if(md>0.0&&r2<1.3){ float e=smoothstep(1.02,.94,r2); float cr=texture2D(uTex,m*.21+.37).b; float ph=smoothstep(-.25,.35,m.x*.55+m.y*.15+sqrt(max(0.0,1.0-r2))*.72-.18); c=mix(c,vec3(.98,.95,.86)*(.42+1.05*cr)*(.05+.95*ph)*1.15,e*uMoon); } c+=vec3(.30,.35,.48)*uMoon*(pow(max(md,0.0),220.0)*.42+pow(max(md,0.0),18.0)*.09); }',
  /* dua lapis awan yang berjalan */
  ' vec4 k=texture2D(uTex,q*.085+vec2(uTime*.0016,uTime*.0005)), k2=texture2D(uTex,q*.23+vec2(uTime*.0027,.3)); float cv=k.r*1.05+k2.r*.42; float m=smoothstep(mix(.16,.0,uWet),mix(.62,.30,uWet),cv)*smoothstep(.015,.15,d.y);',
  ' float lit=clamp(k.g*.75+k2.g*.35,0.0,1.2); vec3 cc=mix(uSkyC*.62+uHorC*.30,uSunC*.36+uDisc*.10+uSkyC*.62+uHorC*.30,lit*lit); cc+=uDisc*(1.0-m*.75)*(pow(sd,10.0)*.35+pow(sd,60.0)*.8); cc+=vec3(.05,.06,.085)*uMoon*(lit*.6+pow(max(md,0.0),12.0)*1.6*(1.0-m*.7)); cc=mix(cc,uHorC*.8*(k.g*.5+.65),uWet); c=mix(c,cc,m*mix(.90,.80,uNight));',
  ' vec3 fg=uFogC+uDisc*(.07*pow(sd,5.0)+.16*pow(sd,36.0)); c=mix(fg,c,smoothstep(-.01,.11,d.y));',
  /* piringan matahari tampak sampai menyentuh cakrawala */
  ' float ds=smoothstep(.99935,.99958,sd)*(1.0-m*.72)*(1.0-uWet); c=mix(c,uDisc*2.2+vec3(.35),ds*step(.02,uDisc.r)*smoothstep(-.012,.004,d.y));',
  ' gl_FragColor=vec4(tone(c),1.0); }'].join('\n');
var SPV = 'attribute vec3 aP; attribute vec2 aT; attribute vec4 aC; uniform mat4 uVP; varying vec2 vT; varying vec4 vC; void main(){ gl_Position=uVP*vec4(aP,1.0); vT=aT; vC=aC; }';
var SPF = 'precision mediump float; varying vec2 vT; varying vec4 vC; void main(){ float r=length(vT);\n#ifdef GLOW\n float a=max(0.0,1.0-r); a=a*a*a+.25*smoothstep(.16,.05,r); gl_FragColor=vec4(vC.rgb*a*vC.a,1.0);\n#else\n#ifdef LINE\n gl_FragColor=vec4(vC.rgb,vC.a*(1.0-abs(vT.x)));\n#else\n float a=smoothstep(1.0,.82,r); gl_FragColor=vec4(vC.rgb*(1.0+.5*(1.0-r)),a*vC.a);\n#endif\n#endif\n }';
function Batch(n) { this.f = new Float32Array(n * 6 * 9); this.n = 0; this.max = n; var gl = G.gl; this.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.f.byteLength, gl.DYNAMIC_DRAW); }
Batch.prototype = {
  quad: function (c, rx, ux, col, a) { if (this.n >= this.max) return; var f = this.f, o = this.n * 54, k = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (var i = 0; i < 6; i++) { var s = k[i][0], t = k[i][1]; f[o++] = c[0] + rx[0] * s + ux[0] * t; f[o++] = c[1] + rx[1] * s + ux[1] * t; f[o++] = c[2] + rx[2] * s + ux[2] * t; f[o++] = s; f[o++] = t; f[o++] = col[0]; f[o++] = col[1]; f[o++] = col[2]; f[o++] = a; } this.n++; },
  bb: function (c, s, col, a) { this.quad(c, V3.mul(R3.cr, s), V3.mul(R3.cu, s), col, a); },
  flush: function (defs) { if (!this.n) return; var gl = G.gl, p = G.prog('SPR ' + defs, SPV, SPF); G.use(p); if (G.vao) G.vao.bindVertexArrayOES(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.f.subarray(0, this.n * 54)); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(2); gl.enableVertexAttribArray(3); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(4); gl.disableVertexAttribArray(5); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 36, 20); gl.drawArrays(gl.TRIANGLES, 0, this.n * 6); G.stats.d++; this.n = 0; }
};
R3.quality = function (q) { R3.q = q; R3.dist = [125, 185, 260][q]; R3.shadow = G.shadowRT([0, 1024, 2048][q]); R3.sr = [0, 34, 46][q]; };
R3.setup = function () {
  var gl = G.gl; R3.glow = new Batch(220); R3.disc = new Batch(160); R3.line = new Batch(520); R3.F0 = new Float32Array(8); G.F.HL = R3.F0; G.F.world = World.size; G.F.time = 0; G.F.SM = M4.id(); G.F.sres = 1;
  var t = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]); R3.tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R3.tri); gl.bufferData(gl.ARRAY_BUFFER, t, gl.STATIC_DRAW);
  /* roda */
  var wheel = function (b, x, r, w, side, spokes) {
    var d = side > 0 ? 1 : -1, sg = 20, k = [.018, .018, .019, .55], k2 = [.030, .030, .032, .8], m = [.40, .41, .43, 1], dk = [.035, .036, .04, .7], X = x + d * w / 2;
    var ann = function (r0, r1, x0, x1, col) { var st = b.n, i, sl = (x1 - x0) * d, dr = r0 - r1, l = Math.hypot(sl, dr) || 1, na = dr / l, nr = sl / l; for (i = 0; i <= sg; i++) { var t = i / sg * 6.2832, c = Math.cos(t), s = Math.sin(t); b.vert([x0, c * r0, s * r0], [d * na, c * nr, s * nr], 0, 0, col); b.vert([x1, c * r1, s * r1], [d * na, c * nr, s * nr], 0, 0, col); } for (i = 0; i < sg; i++) { var q = st + i * 2; if (d > 0) b.i.push(q, q + 2, q + 3, q, q + 3, q + 1); else b.i.push(q, q + 3, q + 2, q, q + 1, q + 3); } };
    b.cyl([x - w / 2, 0, 0], [x + w / 2, 0, 0], r, r, sg, k); ann(r, r * .93, X, X + d * .010, k2); ann(r * .93, r * .69, X + d * .010, X + d * .006, k2); ann(r * .69, r * .62, X + d * .008, X - d * .012, m); ann(r * .62, 0, X - d * .045, X - d * .045, dk);
    ann(.001, r, X - d * w, X - d * w, k);
    for (var i = 0; i < spokes; i++) { var t = (i + .5) / spokes * 6.2832, c = Math.cos(t), s = Math.sin(t), q0 = r * .13, q1 = r * (spokes > 6 ? .075 : .10), A = [X - d * .006, -s * q0 + c * r * .1, c * q0 + s * r * .1], B2 = [X - d * .006, s * q0 + c * r * .1, -c * q0 + s * r * .1], C = [X - d * .012, s * q1 + c * r * .64, -c * q1 + s * r * .64], D2 = [X - d * .012, -s * q1 + c * r * .64, c * q1 + s * r * .64]; if (d < 0) b.quad(B2, A, D2, C, null, m, m, [d, 0, 0]); else b.quad(A, B2, C, D2, null, m, m, [d, 0, 0]); }
    ann(r * .17, 0, X - d * .002, X + d * .004, m); };
  R3.wheels = {}; ['angkot', 'mpv', 'hatch', 'pickup'].forEach(function (k) { var h = Ast.v[k].h, x = h.W - .115, w = k === 'mpv' ? .20 : .17, b = new Builder(); wheel(b, x, h.r, w, 1, k === 'mpv' ? 5 : 9); wheel(b, -x, h.r, w, -1, k === 'mpv' ? 5 : 9); R3.wheels[k] = b.build(); if (k === 'angkot') { [1, -1].forEach(function (s) { var c = new Builder(); wheel(c, 0, h.r, w, s, 9); R3['w' + s] = c.build(); }); R3.wx = x; } });
  var b = new Builder(); wheel(b, 0, .275, .085, 1, 5); wheel(b, 0, .275, .085, -1, 5); R3.wheels.motor = b.build();
  /* interior angkot */
  b = new Builder(); var fl = [.10, .10, .105, .8], vin = [.13, .045, .04, 1], blk = [.028, .029, .031, 1], gr = [.20, .205, .21, 1], wl = [.34, .34, .32, .8];
  b.box(-.72, .36, -1.92, .72, .42, 1.55, fl, 1); b.box(-.735, .42, -1.88, -.70, .98, .60, wl, 1); b.box(.70, .42, -1.88, .735, .98, -.38, wl, 1); b.box(-.70, .42, -1.93, .70, .98, -1.88, wl, 1);
  b.box(-.70, .66, -1.86, -.28, .80, .28, vin, 1, '', .7); b.box(-.70, .42, -1.84, -.34, .66, .26, blk, 1); b.box(-.70, .84, -1.86, -.62, 1.10, .28, vin, 1); b.box(.28, .66, -1.86, .70, .80, -.56, vin, 1, '', .7); b.box(.34, .42, -1.84, .70, .66, -.58, blk, 1); b.box(.62, .84, -1.86, .70, 1.10, -.56, vin, 1);
  [-.38, .38].forEach(function (x) { b.box(x - .24, .62, .42, x + .24, .76, .92, blk, 1); b.box(x - .23, .74, .34, x + .23, 1.30, .46, blk, 1); b.box(x - .13, 1.33, .36, x + .13, 1.50, .43, blk, 1); });
  b.box(-.72, .42, 1.30, .72, .92, 1.66, blk, 1); b.box(-.72, .92, 1.24, .72, 1.00, 1.70, [.045, .046, .05, 1], 1); b.box(-.58, 1.0, 1.26, -.18, 1.115, 1.44, [.04, .041, .044, 1], 1); b.quad([-.18, 1.005, 1.255], [-.58, 1.005, 1.255], [-.58, 1.105, 1.255], [-.18, 1.105, 1.255], null, [.02, .022, .025, 1]);
  [-.48, -.28].forEach(function (x) { b.cyl([x, 1.055, 1.256], [x, 1.055, 1.250], .044, .044, 14, [.5, .5, .48, 1]); b.cyl([x, 1.055, 1.250], [x, 1.055, 1.249], .038, .001, 14, [.012, .012, .014, 1]); });
  b.box(.10, .80, 1.225, .44, .90, 1.245, [.015, .016, .018, 1], 1); for (var i = 0; i < 3; i++) b.cyl([.16 + i * .1, .70, 1.30], [.16 + i * .1, .70, 1.27], .022, .02, 10, gr); b.cyl([-.38, .86, 1.36], [-.38, 1.0, 1.10], .028, .024, 8, blk); b.cyl([0, .42, .95], [-.02, .80, .92], .012, .01, 6, gr); b.sphere([-.02, .82, .92], .03, 8, blk);
  b.box(.56, 1.02, 1.36, .64, 1.20, 1.40, [.02, .02, .022, 1], 1); b.box(-.10, 1.0, 1.40, .0, 1.13, 1.42, [.03, .03, .032, 1], 1); b.quad([-.005, 1.045, 1.398], [-.095, 1.045, 1.398], [-.095, 1.12, 1.398], [-.005, 1.12, 1.398], null, [.05, .22, .30, 1]); /* mesin tap kartu */
  b.cyl([-.62, 1.62, .4], [-.62, 1.62, -1.7], .012, .012, 6, gr); b.cyl([.60, .75, .36], [.60, 1.66, .36], .014, .014, 6, [.6, .42, .06, 1]); R3.inside = b.build();
  b = new Builder(); var ns = 28, nt = 7, rr = .185, rt = .014, st = b.n; for (i = 0; i <= ns; i++) for (var j = 0; j <= nt; j++) { var a = i / ns * 6.283, c = j / nt * 6.283, n = [Math.cos(a) * Math.cos(c), Math.sin(a) * Math.cos(c), Math.sin(c)]; b.vert([Math.cos(a) * rr + n[0] * rt, Math.sin(a) * rr + n[1] * rt, n[2] * rt], n, 0, 0, blk); } for (i = 0; i < ns; i++) for (j = 0; j < nt; j++) { var k = st + i * (nt + 1) + j; b.i.push(k, k + nt + 1, k + nt + 2, k, k + nt + 2, k + 1); } b.box(-.18, -.022, -.008, .18, .022, .008, blk, 1); b.box(-.02, -.18, -.008, .02, 0, .008, blk, 1); b.cyl([0, 0, .02], [0, 0, -.03], .055, .05, 14, blk, true); R3.steer = b.build();
  /* bayangan bulat utk grafis rendah */
  b = new Builder(); b.quad([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 0, 1, 1], [1, 1, 1, 1]); R3.plane = b.build();
  var cv = document.createElement('canvas'); cv.width = cv.height = 64; var g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.5, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); R3.blob = G.texImg(cv, { clamp: 1 });
  R3.T = new Float32Array(16); R3.T2 = new Float32Array(16); R3.sp = { paint: new Float32Array([.65, 140]), ground: new Float32Array([.05, 24]), skin: new Float32Array([.10, 22]), plain: new Float32Array([.12, 26]), metal: new Float32Array([.4, 60]) };
};
/* ====== JAM OTOMATIS: pagi -> siang -> sore -> matahari terbenam -> malam berbintang -> pagi ====== */
var JAM = { menitPerHari: 12, mulai: { pagi: 6.4, siang: 11, sore: 15.6, malam: 19.2 } }; /* 12 menit nyata = 24 jam di game */
/* [jam, cahaya matahari, langit, pantulan tanah, kabut, cakrawala, piringan matahari, kerapatan kabut, lampu] */
var LANGIT = [
  [0, [0, 0, 0], [.030, .040, .072], [.020, .021, .026], [.022, .027, .044], [.052, .056, .080], [0, 0, 0], .0042, 1],
  [4.6, [0, 0, 0], [.036, .046, .082], [.022, .023, .028], [.034, .038, .060], [.090, .080, .100], [0, 0, 0], .0042, 1],
  [5.5, [0, 0, 0], [.11, .13, .22], [.06, .058, .06], [.20, .165, .185], [.52, .32, .25], [.9, .34, .12], .0040, .55],
  [6.1, [.35, .16, .06], [.20, .24, .36], [.11, .10, .09], [.42, .34, .30], [.82, .54, .36], [2.6, 1.25, .5], .0036, 0],
  [7.0, [1.95, 1.25, .68], [.29, .36, .50], [.155, .14, .12], [.50, .47, .43], [.80, .69, .56], [3.0, 1.9, 1.0], .0033, 0],
  [8.6, [2.3, 1.9, 1.42], [.32, .42, .58], [.18, .165, .14], [.50, .56, .60], [.66, .72, .76], [3.0, 2.5, 1.9], .0029, 0],
  [12, [2.2, 2.05, 1.8], [.32, .43, .62], [.19, .175, .15], [.50, .60, .69], [.60, .70, .80], [3.0, 2.8, 2.5], .0025, 0],
  [14.8, [2.25, 1.95, 1.5], [.32, .42, .59], [.19, .17, .145], [.52, .58, .64], [.66, .70, .74], [3.0, 2.6, 2.0], .0027, 0],
  [16.4, [2.5, 1.62, .88], [.29, .35, .49], [.17, .14, .115], [.58, .48, .39], [.84, .66, .48], [3.2, 2.0, 1.0], .0031, 0],
  [17.3, [2.1, 1.0, .36], [.24, .26, .38], [.14, .105, .085], [.60, .38, .26], [.98, .56, .30], [3.4, 1.55, .50], .0034, 0],
  [17.8, [.45, .17, .05], [.17, .17, .28], [.095, .072, .066], [.46, .25, .20], [1.0, .42, .20], [3.2, 1.05, .26], .0036, .05],
  [18.2, [0, 0, 0], [.105, .105, .20], [.055, .045, .050], [.24, .145, .17], [.72, .27, .20], [1.6, .40, .12], .0038, .6],
  [18.8, [0, 0, 0], [.048, .056, .115], [.027, .026, .033], [.070, .056, .090], [.24, .12, .15], [.2, .05, .04], .0040, 1],
  [19.8, [0, 0, 0], [.030, .040, .072], [.020, .021, .026], [.022, .027, .044], [.052, .056, .080], [0, 0, 0], .0042, 1],
  [24, [0, 0, 0], [.030, .040, .072], [.020, .021, .026], [.022, .027, .044], [.052, .056, .080], [0, 0, 0], .0042, 1]
];
R3.jam = 6.4;
R3.sesi = function () { var h = R3.jam; return h < 4.8 || h >= 18.3 ? 'Malam' : h < 10.5 ? 'Pagi' : h < 15 ? 'Siang' : h < 17.4 ? 'Sore' : 'Senja'; };
R3.env = function (t, dt) {
  var F = G.F, h = R3.jam, r = R3.rain ? 1 : 0, i = 0; while (i < LANGIT.length - 2 && h >= LANGIT[i + 1][0]) i++; var a = LANGIT[i], b = LANGIT[i + 1], k = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), mix = function (n) { return V3.mix(a[n], b[n], k); }, night = lerp(a[8], b[8], k);
  var th = (h - 6) / 12 * Math.PI, s = Math.sin(th); F.sunD = V3.nrm([Math.cos(th), s, .10 + .34 * Math.max(0, s)]); /* terbit di timur (+x), terbenam di barat */
  var tm = ((h + 24 - 17.6) % 24) / 13 * Math.PI, sm = Math.sin(tm); F.moonD = V3.nrm([Math.cos(tm), sm > 0 ? .015 + .172 * Math.sqrt(sm) : Math.max(-.3, sm), -(.25 + sm * .75)]); /* bulan sengaja rendah supaya kelihatan dari jalan */ var up = smooth(-.02, .12, F.moonD[1]) * (night);
  var sc = mix(1), day = sc[0] + sc[1] > .02; F.sun = day ? F.sunD : F.moonD; F.sunC = V3.mul(day ? sc : [.050 * up, .064 * up, .105 * up], r ? .05 : 1); F.disc = V3.mul(mix(6), r ? 0 : 1); F.star = r ? 0 : smooth(.45, 1, night); F.moon = r ? 0 : up;
  var sky = mix(2), g = V3.dot(sky, [.33, .33, .33]), hor = mix(5), gh = V3.dot(hor, [.33, .33, .33]); F.skyC = r ? V3.mix(sky, [g * 1.45, g * 1.48, g * 1.53], .85) : sky; F.gndC = V3.mul(mix(3), r ? 1.25 : 1); F.horC = r ? [gh * .72, gh * .74, gh * .77] : hor; F.fogC = r ? V3.mul(F.horC, .95) : mix(4); var fd = lerp(a[7], b[7], k); F.fogD = r ? Math.max(.0058, fd * 1.4) : fd; F.far = R3.dist; F.wind = r ? 1.9 : 1; F.night = night > .004 ? night : 0; F.wet = r; F.time = t; R3.night = F.night; R3.siang = day; var n = night;
  var gv = function (x, y) { return new Float32Array([lerp(y[0], x[0], n), lerp(y[1], x[1], n), lerp(y[2], x[2], n), 1]); }; R3.gl = { fasad: gv([6.5, 4.9, 2.9], [.35, .32, .28]), papan: gv([2.6, 2.5, 2.35], [0, 0, 0]), polos: gv([9, 7.4, 5], [.25, .22, .18]), nama: gv([2.4, 2.4, 2.3], [.12, .12, .12]), kantor: gv([7, 5.6, 3.8], [0, 0, 0]) }; R3.gl.apart = R3.gl.kantor;
};
/* bayangan hanya saat matahari terang; lampu hanya saat gelap: keduanya tidak pernah menyala bersamaan */
R3.pakaiBayang = function () { return R3.shadow && R3.siang && !R3.night && !R3.rain; };
R3.defs = function () { return (R3.pakaiBayang() ? ' SHADOW' : '') + (R3.night ? ' NIGHT' : ''); };
R3.camera = function (eye, at, fov, asp, up) { var F = G.F, V = M4.look(eye, at, up || [0, 1, 0]), P = M4.persp(fov, asp, R3.near, 1000); F.cam = eye; F.VP = M4.mul(P, V); F.ver++; R3.fr = G.frustum(F.VP); R3.cr = [V[0], V[4], V[8]]; R3.cu = [V[1], V[5], V[9]]; R3.cf = [-V[2], -V[6], -V[10]]; };
R3.chunks = function (shadow, fr, c0, far) { var L = World.list, o = []; for (var i = 0; i < L.length; i++) { var c = L[i], d = Math.hypot(c.c[0] - c0[0], c.c[2] - c0[2]) - c.r; if (c.far) { if (!shadow) o.push([1e6, c]); continue; } if (d > far || !G.vis(fr, c.c, c.r)) continue; o.push([d, c]); } o.sort(function (a, b) { return a[0] - b[0]; }); return o; };
R3.TN = { aspal: [.62, .62, .63], genteng: [.60, .70, .74], daun: [.60, .60, .52], paving: [.80, .79, .78], tembok: [.86, .86, .85], rumput: [.72, .72, .66], seng: [.75, .75, .76], papan: [.88, .88, .88], fasad: [.85, .85, .85], kantor: [.80, .84, .88], apart: [.82, .80, .76] }; for (var _t in R3.TN) R3.TN[_t] = new Float32Array(R3.TN[_t].concat([1]));
R3.ORDER = ['tembok', 'aspal', 'genteng', 'paving', 'rumput', 'beton', 'fasad', 'kantor', 'apart', 'polos', 'seng', 'kayu', 'kulit', 'nama', 'papan', 'pagar', 'daun', 'laut'];
R3.drawWorld = function () {
  var gl = G.gl, D = R3.defs(), L = R3.chunks(false, R3.fr, G.F.cam, R3.dist); G.bindTex(World.lampTex, 2); if (R3.pakaiBayang()) G.bindTex(G.stex, 1);
  for (var k = 0; k < R3.ORDER.length; k++) { var m = R3.ORDER[k], p = G.use(G.prog(MATS[m] + ' STATIC' + D)); if (m === 'nama') G.bindTex(Nama.tex); else if (m !== 'polos' && m !== 'laut') G.bindTex(Ast.t[m]); var ds = m === 'daun' || m === 'pagar'; if (ds) gl.disable(gl.CULL_FACE);
    G.set(p, null, R3.TN[m] || null, m === 'aspal' || m === 'paving' ? R3.sp.ground : m === 'polos' || m === 'seng' || m === 'genteng' ? R3.sp.plain : null, R3.gl[m]); var lim = m === 'pagar' || m === 'papan' || m === 'nama' || m === 'kayu' ? R3.dist * .72 : 1e9;
    for (var i = 0; i < L.length; i++) { var q = L[i][1].m[m], fr = L[i][1].far; if (q && (L[i][0] < lim || fr)) { if (fr && p.u.uFar) gl.uniform1f(p.u.uFar, 1e6); G.draw(q); if (fr && p.u.uFar) gl.uniform1f(p.u.uFar, G.F.far); } } if (ds) gl.enable(gl.CULL_FACE); }
};
R3.sky = function () { var gl = G.gl, p = G.prog('SKY', SKYV, SKYF); G.use(p); gl.uniformMatrix4fv(p.u.uIVP, false, M4.inv(G.F.VP)); gl.uniform3fv(p.u.uMoonD, G.F.moonD); gl.uniform1f(p.u.uStar, G.F.star); gl.uniform1f(p.u.uMoon, G.F.moon); G.bindTex(Ast.t.awan); if (G.vao) G.vao.bindVertexArrayOES(null); gl.bindBuffer(gl.ARRAY_BUFFER, R3.tri); for (var i = 1; i < 6; i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.depthFunc(gl.LESS); };
/* ---- kendaraan ---- */
R3.vehM = function (o, off) { return M4.trs([o.x, o.y + (off || 0), o.z], o.yaw, o.pitch || o.pit || 0, o.roll || 0, 1, new Float32Array(16)); };
R3.drawCar = function (c, D) {
  var gl = G.gl, a = Ast.v[c.kind], M = R3.vehM(c), h = a.h, p, i, T = R3.T; c.M = M; var d = Math.hypot(c.x - G.F.cam[0], c.z - G.F.cam[2]);
  if (c.kind === 'motor') { p = G.use(G.prog('VAO' + D)); G.bindTex(G.white); G.set(p, M, c.tint, R3.sp.metal); G.draw(d > 15 ? Ast.v.motorl.m : a.m); }
  else if (c.kind === 'angkot') { G.bindTex(a.t); if (d < 60) { gl.cullFace(gl.FRONT); p = G.use(G.prog('TEX BODY VAO TWOSIDE INNER' + D)); G.set(p, M, null, null); G.draw(a.m); gl.cullFace(gl.BACK); } p = G.use(G.prog('TEX BODY VAO' + D)); G.set(p, M, null, R3.sp.paint); G.draw(a.m); if (d < 60) { p = G.use(G.prog('VAO' + D)); G.set(p, M, null, null); G.draw(R3.inside); } R3.led(c.tr || 0, M, D); R3.later.push([a, M, .72]); }
  else { p = G.use(G.prog('TEX VAO PAINT' + D)); G.bindTex(a.t); G.set(p, M, c.tint, R3.sp.paint); G.draw(a.m); }
  if (d < 75) { p = G.use(G.prog('VAO' + D)); for (i = 0; i < 2; i++) { M4.mul(M, M4.trs([0, h.r - (c.kind === 'motor' ? 0 : c.y * 0), i ? h.wr : h.wf], 0, c.wr || 0, 0, 1, T), R3.T2); G.set(p, R3.T2, null, R3.sp.plain); G.draw(R3.wheels[c.kind]); } }
};
R3.drawPlayer = function (pl, D, cab) {
  var gl = G.gl, a = Ast.v.angkot, h = a.h, M = pl.M = R3.vehM(pl), p, i, T = R3.T;
  G.bindTex(a.t); gl.cullFace(gl.FRONT); p = G.use(G.prog('TEX BODY VAO TWOSIDE INNER' + D)); G.set(p, M, null, null); G.draw(a.m); gl.cullFace(gl.BACK);
  p = G.use(G.prog('TEX BODY VAO' + D)); G.set(p, M, null, R3.sp.paint); G.draw(a.m); p = G.use(G.prog('VAO' + D)); G.set(p, M, null, R3.sp.plain); G.draw(R3.inside);
  R3.led(Opt.tr, M, D); p = G.use(G.prog('VAO' + D)); M4.mul(M, M4.trs([-.38, 1.03, 1.05], 0, .60, 0, 1, T), R3.T2); M4.mul(R3.T2, M4.trs([0, 0, 0], 0, 0, -pl.wheel, 1, T), R3.T2); G.set(p, R3.T2, null, R3.sp.plain); G.draw(R3.steer);
  var cy = Math.cos(pl.yaw), sy = Math.sin(pl.yaw); for (i = 0; i < 4; i++) { var sx = i & 1 ? -1 : 1, fr = i < 2, lx = sx * R3.wx, lz = fr ? h.wf : h.wr; M4.trs([pl.x + cy * lx + sy * lz, pl.wh[i] + h.r, pl.z - sy * lx + cy * lz], pl.yaw + (fr ? pl.steer : 0), pl.spin, 0, 1, T); G.set(p, T, null, R3.sp.plain); G.draw(R3['w' + sx]); }
  if (!cab) R3.later.push([a, M, .42]); else R3.later.push([a, M, .06]);
};
R3.glass = function (D) { var gl = G.gl; if (!R3.later.length) return; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); var p = G.use(G.prog('TEX GLASS VAO' + D)); R3.later.forEach(function (q) { G.bindTex(q[0].t); G.set(p, q[1], new Float32Array([1, 1, 1, q[2]]), R3.sp.paint); G.draw(q[0].m); }); gl.depthMask(true); gl.disable(gl.BLEND); R3.later.length = 0; };
/* papan trayek menyala di kaca depan & belakang */
R3.ledM = {}; R3.led = function (i, M, D) { var m = R3.ledM[i]; if (!m) { var T = TRAYEK[i], q = Nama.tulis(T.no + '  ' + T.nama, 'led'), uv = [q[0] / Nama.W, (q[1] + q[3]) / Nama.H, (q[0] + q[2]) / Nama.W, q[1] / Nama.H], b = new Builder(), c = [1, 1, 1, .9]; b.quad([-.43, 1.618, 1.268], [.43, 1.618, 1.268], [.43, 1.732, 1.165], [-.43, 1.732, 1.165], uv, c); b.quad([.36, 1.555, -2.012], [-.36, 1.555, -2.012], [-.36, 1.645, -1.985], [.36, 1.645, -1.985], uv, c); m = R3.ledM[i] = b.build(); } var p = G.use(G.prog('TEX EMIS' + D)); G.bindTex(Nama.tex); G.set(p, M, null, null, R3.ledG || (R3.ledG = new Float32Array([1.1, 1.1, 1.1, 1]))); G.draw(m); };
/* kereta layang: bolak-balik di jalur selatan */
R3.kereta = function (t, D) { var W = World, x = W.xs[3], a = W.zs[3] + 30, b = W.zs[W.nz - 1] - 30, L = b - a, T = L / 16 + 9, k = t % (2 * T), s = k < T ? clamp((k - 4.5) / (T - 9), 0, 1) : 1 - clamp((k - T - 4.5) / (T - 9), 0, 1), z = a + L * (s * s * (3 - 2 * s)); if (Math.hypot(x - G.F.cam[0], z - G.F.cam[2]) > R3.dist + 40) return; if (!R3.krt) { var q = new Builder(), w = [.62, .64, .66, 0], bl = [.02, .10, .28, 0], gl = [.03, .035, .04, 0], li = [.55, .52, .42, .16]; for (var i = -1; i <= 1; i++) { var c = i * 19.6; q.box(-1.45, .35, c - 9.5, 1.45, 3.5, c + 9.5, w, 1); q.box(-1.2, 3.5, c - 9.2, 1.2, 3.75, c + 9.2, [.3, .31, .32, 0], 1); q.box(-1.47, .9, c - 9.52, 1.47, 1.25, c + 9.52, bl, 1); for (var n = -4; n <= 4; n++) { q.box(-1.475, 1.75, c + n * 2.05 - .8, 1.475, 2.85, c + n * 2.05 + .8, n % 3 ? li : gl, 1, 'tufb'); } } q.box(-1.2, 1.7, -29.13, 1.2, 3.0, 29.13, gl, 1, 'tulr'); R3.krt = q.build(); } var p = G.use(G.prog('EMIS' + D)); G.bindTex(G.white); G.set(p, M4.trs([x, 9.05, z], 0, 0, 0, 1, R3.T), null, R3.sp.metal, R3.gl.polos); G.draw(R3.krt); };
/* ---- manusia ---- */
R3.human = function (who, pose, M, D, d) { var h = Ast.p[who], p = G.use(G.prog('SKIN TEX' + D)); G.bindTex(h.tex); G.gl.uniform4fv(p.u.uB, pose.B); G.set(p, M, null, R3.sp.skin); G.draw(h.lods[d > [10, 15, 24][R3.q] ? 1 : 0]); };
R3.humanS = function (who, pose, M, d) { var h = Ast.p[who], p = G.use(G.prog('SKIN DEPTH', null, FSD)); G.gl.uniform4fv(p.u.uB, pose.B); G.set(p, M); G.draw(h.lods[1]); };
/* ---- peta bayangan ---- */
R3.shadowPass = function (scene) {
  if (!R3.pakaiBayang()) return; var gl = G.gl, F = G.F, r = R3.sr, res = F.sres, c = [F.cam[0] + R3.cf[0] * r * .62, 0, F.cam[2] + R3.cf[2] * r * .62], s = F.sun, V = M4.look(V3.add(c, V3.mul(s, 90)), c, [0, 1, 0]), P = M4.ortho(r, 5, 190); var o = M4.pt(V, [0, 0, 0]), tx = 2 * r / res; V[12] -= o[0] - Math.round(o[0] / tx) * tx; V[13] -= o[1] - Math.round(o[1] / tx) * tx;
  var SM = M4.mul(P, V), keep = F.VP; F.SM = SM; F.VP = SM; F.ver++; gl.bindFramebuffer(gl.FRAMEBUFFER, G.sfb); gl.viewport(0, 0, res, res); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.colorMask(false, false, false, false);
  var fr = G.frustum(SM), L = R3.chunks(true, fr, c, r * 2.6); G.bindTex(G.white, 1);
  var p;['tembok', 'genteng', 'beton', 'seng', 'polos', 'kantor', 'apart', 'kayu', 'kulit'].forEach(function (m) { p = G.use(G.prog(m === 'kulit' ? 'STATIC DEPTH SWAY' : 'STATIC DEPTH', null, FSD)); L.forEach(function (q) { if (q[1].m[m]) G.draw(q[1].m[m]); }); });
  gl.disable(gl.CULL_FACE); p = G.use(G.prog('STATIC DEPTH TEX ALPHA WIND SWAY', null, FSD));['daun', 'papan'].concat(R3.q > 1 ? ['pagar'] : []).forEach(function (m) { G.bindTex(Ast.t[m]); if (m !== 'daun') p = G.use(G.prog('STATIC DEPTH TEX ALPHA', null, FSD)); L.forEach(function (q) { if (q[1].m[m]) G.draw(q[1].m[m]); }); });
  scene(function (o) { var a = Ast.v[o.kind === 'motor' ? 'motorl' : o.kind || 'angkot']; if (a.t) { p = G.use(G.prog('DEPTH TEX BODYS', null, FSD)); G.bindTex(a.t); } else p = G.use(G.prog('DEPTH', null, FSD)); G.set(p, R3.vehM(o)); G.draw(a.m); }, c, r);
  gl.enable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); F.VP = keep; F.ver++;
};
R3.blobAt = function (x, z, y, yaw, w, l, a) { var gl = G.gl, p = G.use(G.prog('TEX ALPHA0 BLOB')); G.bindTex(R3.blob); var M = M4.trs([x, y + .02, z], yaw, 0, 0, 1, R3.T); M[0] *= w; M[2] *= w; M[8] *= l; M[10] *= l; G.set(p, M, R3._bl || (R3._bl = new Float32Array([0, 0, 0, a]))); G.draw(R3.plane); };
