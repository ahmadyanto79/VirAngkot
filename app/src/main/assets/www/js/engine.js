/* Mesin 3D kecil berbasis WebGL 1 (jalan di Android 5.0 ke atas). Tanpa library luar. */
'use strict';
var M4 = {
  id: function () { var m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul: function (a, b, o) {
    o = o || new Float32Array(16);
    for (var c = 0; c < 4; c++) {
      var x = b[c * 4], y = b[c * 4 + 1], z = b[c * 4 + 2], w = b[c * 4 + 3];
      for (var r = 0; r < 4; r++) M4._t[c * 4 + r] = a[r] * x + a[4 + r] * y + a[8 + r] * z + a[12 + r] * w;
    }
    o.set(M4._t); return o;
  },
  _t: new Float32Array(16),
  persp: function (fov, asp, n, f) {
    var m = new Float32Array(16), t = 1 / Math.tan(fov / 2);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
  },
  ortho: function (s, n, f) {
    var m = new Float32Array(16);
    m[0] = m[5] = 1 / s; m[10] = -2 / (f - n); m[14] = -(f + n) / (f - n); m[15] = 1; return m;
  },
  look: function (e, t, u) {
    var z = V3.nrm(V3.sub(e, t)), x = V3.nrm(V3.cross(u, z)), y = V3.cross(z, x), m = M4.id();
    m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
    m[12] = -V3.dot(x, e); m[13] = -V3.dot(y, e); m[14] = -V3.dot(z, e); return m;
  },
  /* posisi + yaw(y) + pitch(x) + roll(z), depan = +z */
  trs: function (p, yaw, pitch, roll, s, o) {
    o = o || new Float32Array(16); s = s === undefined ? 1 : s;
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch || 0), sx = Math.sin(pitch || 0), cz = Math.cos(roll || 0), sz = Math.sin(roll || 0);
    o[0] = (cy * cz + sy * sx * sz) * s; o[1] = cx * sz * s; o[2] = (-sy * cz + cy * sx * sz) * s; o[3] = 0;
    o[4] = (-cy * sz + sy * sx * cz) * s; o[5] = cx * cz * s; o[6] = (sy * sz + cy * sx * cz) * s; o[7] = 0;
    o[8] = sy * cx * s; o[9] = -sx * s; o[10] = cy * cx * s; o[11] = 0;
    o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return o;
  },
  pt: function (m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; },
  inv: function (m) {
    var a = m, o = new Float32Array(16), i = [], d, k;
    i[0] = a[5] * a[10] * a[15] - a[5] * a[11] * a[14] - a[9] * a[6] * a[15] + a[9] * a[7] * a[14] + a[13] * a[6] * a[11] - a[13] * a[7] * a[10];
    i[4] = -a[4] * a[10] * a[15] + a[4] * a[11] * a[14] + a[8] * a[6] * a[15] - a[8] * a[7] * a[14] - a[12] * a[6] * a[11] + a[12] * a[7] * a[10];
    i[8] = a[4] * a[9] * a[15] - a[4] * a[11] * a[13] - a[8] * a[5] * a[15] + a[8] * a[7] * a[13] + a[12] * a[5] * a[11] - a[12] * a[7] * a[9];
    i[12] = -a[4] * a[9] * a[14] + a[4] * a[10] * a[13] + a[8] * a[5] * a[14] - a[8] * a[6] * a[13] - a[12] * a[5] * a[10] + a[12] * a[6] * a[9];
    i[1] = -a[1] * a[10] * a[15] + a[1] * a[11] * a[14] + a[9] * a[2] * a[15] - a[9] * a[3] * a[14] - a[13] * a[2] * a[11] + a[13] * a[3] * a[10];
    i[5] = a[0] * a[10] * a[15] - a[0] * a[11] * a[14] - a[8] * a[2] * a[15] + a[8] * a[3] * a[14] + a[12] * a[2] * a[11] - a[12] * a[3] * a[10];
    i[9] = -a[0] * a[9] * a[15] + a[0] * a[11] * a[13] + a[8] * a[1] * a[15] - a[8] * a[3] * a[13] - a[12] * a[1] * a[11] + a[12] * a[3] * a[9];
    i[13] = a[0] * a[9] * a[14] - a[0] * a[10] * a[13] - a[8] * a[1] * a[14] + a[8] * a[2] * a[13] + a[12] * a[1] * a[10] - a[12] * a[2] * a[9];
    i[2] = a[1] * a[6] * a[15] - a[1] * a[7] * a[14] - a[5] * a[2] * a[15] + a[5] * a[3] * a[14] + a[13] * a[2] * a[7] - a[13] * a[3] * a[6];
    i[6] = -a[0] * a[6] * a[15] + a[0] * a[7] * a[14] + a[4] * a[2] * a[15] - a[4] * a[3] * a[14] - a[12] * a[2] * a[7] + a[12] * a[3] * a[6];
    i[10] = a[0] * a[5] * a[15] - a[0] * a[7] * a[13] - a[4] * a[1] * a[15] + a[4] * a[3] * a[13] + a[12] * a[1] * a[7] - a[12] * a[3] * a[5];
    i[14] = -a[0] * a[5] * a[14] + a[0] * a[6] * a[13] + a[4] * a[1] * a[14] - a[4] * a[2] * a[13] - a[12] * a[1] * a[6] + a[12] * a[2] * a[5];
    i[3] = -a[1] * a[6] * a[11] + a[1] * a[7] * a[10] + a[5] * a[2] * a[11] - a[5] * a[3] * a[10] - a[9] * a[2] * a[7] + a[9] * a[3] * a[6];
    i[7] = a[0] * a[6] * a[11] - a[0] * a[7] * a[10] - a[4] * a[2] * a[11] + a[4] * a[3] * a[10] + a[8] * a[2] * a[7] - a[8] * a[3] * a[6];
    i[11] = -a[0] * a[5] * a[11] + a[0] * a[7] * a[9] + a[4] * a[1] * a[11] - a[4] * a[3] * a[9] - a[8] * a[1] * a[7] + a[8] * a[3] * a[5];
    i[15] = a[0] * a[5] * a[10] - a[0] * a[6] * a[9] - a[4] * a[1] * a[10] + a[4] * a[2] * a[9] + a[8] * a[1] * a[6] - a[8] * a[2] * a[5];
    d = 1 / (a[0] * i[0] + a[1] * i[4] + a[2] * i[8] + a[3] * i[12]); for (k = 0; k < 16; k++) o[k] = i[k] * d; return o;
  }
};
var V3 = {
  sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
  add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
  mul: function (a, s) { return [a[0] * s, a[1] * s, a[2] * s]; },
  mix: function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
  dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
  cross: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; },
  len: function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); },
  nrm: function (a) { var l = V3.len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var smooth = function (a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
var hex = function (h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255]; };
var lin = function (h) { var c = typeof h === 'string' ? hex(h) : h; return [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)]; };
function RNG(s) { s = (s * 2654435761) >>> 0 || 1; var f = function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; f.r = function (a, b) { return a + (b - a) * f(); }; f.i = function (n) { return Math.floor(f() * n); }; f.p = function (a) { return a[Math.floor(f() * a.length)]; }; f(); f(); return f; }

var VS = [
  'attribute vec3 aP; attribute vec3 aN; attribute vec2 aT; attribute vec4 aC;',
  'uniform mat4 uVP, uM, uSM;',
  '#ifdef GL_FRAGMENT_PRECISION_HIGH', '#define FP highp', '#else', '#define FP mediump', '#endif', 'uniform FP float uTime; uniform FP vec3 uCam; uniform float uWind;',
  '#ifdef SKIN', 'attribute vec4 aJ, aW; uniform vec4 uB[45];', '#endif',
  'varying vec3 vP, vN; varying vec2 vT; varying vec4 vC;',
  '#ifdef SHADOW', 'uniform FP vec3 uSun; varying vec3 vS;', '#endif',
  'void main(){',
  ' vec4 p=vec4(aP,1.0); vec3 n=aN;',
  '#ifdef SKIN',
  ' p.xyz*=2.0479375; ivec4 j=ivec4(aJ*3.0+0.5); vec4 a=vec4(0.0),b=vec4(0.0),c=vec4(0.0);',
  ' a=uB[j.x]*aW.x+uB[j.y]*aW.y+uB[j.z]*aW.z+uB[j.w]*aW.w;',
  ' b=uB[j.x+1]*aW.x+uB[j.y+1]*aW.y+uB[j.z+1]*aW.z+uB[j.w+1]*aW.w;',
  ' c=uB[j.x+2]*aW.x+uB[j.y+2]*aW.y+uB[j.z+2]*aW.z+uB[j.w+2]*aW.w;',
  ' p=vec4(dot(a,p),dot(b,p),dot(c,p),1.0); n=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));',
  '#endif',
  '#ifdef SWAY', /* batang & dahan condong mengikuti angin; makin tinggi makin jauh */
  ' float hy=max(p.y-1.0,0.0), gs=sin(uTime*.55+p.x*.021+p.z*.017)*.5+.5, am=min(hy*hy*.0042,.55)*uWind*(.35+1.1*gs);',
  ' p.xz+=vec2(sin(uTime*1.35+p.x*.05+p.z*.04)+.45,.7*cos(uTime*1.12+p.z*.05+p.x*.03))*am;',
  '#endif',
  '#ifdef WIND', /* daun bergetar */
  ' float w=aC.a*uWind*(.45+.8*gs); p.xyz+=vec3(sin(uTime*3.3+p.x*1.7+p.y*2.3),.7*sin(uTime*3.9+p.z*1.9+p.x),cos(uTime*2.9+p.z*1.3+p.y*1.7))*w*.085;',
  '#endif',
  '#ifndef STATIC', ' p=uM*p; n=mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*n;', '#endif',
  ' vP=p.xyz; vN=n; vT=aT; vC=aC;',
  '#ifdef NOCOL', ' vC=vec4(1.0);', '#endif',
  '#ifdef SHADOW', ' vec3 nn=normalize(n), np=p.xyz+nn*(.04+.11*(1.0-clamp(dot(nn,uSun),0.0,1.0))); vS=(uSM*vec4(np,1.0)).xyz*.5+.5;', '#endif',
  ' gl_Position=uVP*p; }'].join('\n');
var FS = [
  '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
  'uniform sampler2D uTex, uLamp; uniform float uFar; uniform vec3 uSunD, uDisc; uniform vec3 uCam, uSun, uSunC, uSkyC, uGndC, uFogC, uHorC; uniform float uFogD, uNight, uWet, uTime; uniform vec4 uTint;',
  'uniform vec4 uHL[2]; uniform vec2 uSpec; uniform vec4 uGlow; uniform float uWorld;',
  '#ifdef SHADOW', 'uniform sampler2D uShadow; uniform float uSPx; varying vec3 vS;', '#endif',
  'varying vec3 vP, vN; varying vec2 vT; varying vec4 vC;',
  'vec3 sky(vec3 r){ float y=max(r.y,0.0); vec3 c=mix(uHorC,uSkyC*1.25,pow(min(y*1.6,1.0),.55)); float g=smoothstep(-.02,-.22,r.y); return mix(c,uGndC*.7,g);}',
  'vec3 tone(vec3 c){ c*=.92; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.0,1.0),vec3(.4545)); }',
  'void main(){',
  ' vec4 t=vec4(1.0);',
  '#ifdef TEX', ' t=texture2D(uTex,vT); ',
  ' #ifdef ALPHA', '  if(t.a<.42)discard;', ' #endif',
  ' #ifdef BODY', '  if(t.a<.75)discard;', ' #endif',
  ' #ifdef GLASS', '  if(t.a>=.75||t.a<.25)discard;', ' #endif',
  ' t.rgb*=t.rgb*(.7+.3*t.rgb);', '#endif',
  '#ifdef INNER', ' t.rgb=vec3(.085,.085,.082);', '#endif',
  '#ifdef BLOB', ' gl_FragColor=vec4(0.0,0.0,0.0,t.a*uTint.a); if(t.a>-1.0)return;', '#endif',
  ' #ifdef PAINT',
 ' float pm=smoothstep(.7,.95,t.a),gm=1.0-smoothstep(.3,.5,t.a); vec3 al=t.rgb*vC.rgb*mix(vec3(1.0),uTint.rgb,pm);',
 ' #else',
 ' vec3 al=t.rgb*vC.rgb*uTint.rgb;',
 ' #endif',
  ' vec3 V=uCam-vP; float dist=length(V); V/=dist;',
  ' vec3 N=normalize(vN);',
  '#ifdef TWOSIDE', ' if(!gl_FrontFacing)N=-N;', '#endif',
  '#ifdef LEAF', ' N=normalize(N+vec3(0.0,.35,0.0));', '#endif',
  ' float nl=dot(N,uSun);',
  '#ifdef LEAF', ' nl=nl*.6+.4;', '#endif',
  ' nl=max(nl,0.0); float sh=1.0;',
  '#ifdef SHADOW', ' nl*=smoothstep(.0,.16,nl);', '#endif',
  '#ifdef SHADOW',
  ' vec2 e=abs(vS.xy-.5); if(max(e.x,e.y)<.495&&vS.z<1.0){ float z=vS.z-.0012; vec2 q=vS.xy;',
  '  float s=step(z,texture2D(uShadow,q+vec2(-.6,-.9)*uSPx).r)+step(z,texture2D(uShadow,q+vec2(.9,-.5)*uSPx).r)+step(z,texture2D(uShadow,q+vec2(.5,.9)*uSPx).r)+step(z,texture2D(uShadow,q+vec2(-.9,.6)*uSPx).r);',
  '  s*=.25; float f=smoothstep(.38,.49,max(e.x,e.y)); sh=mix(s,1.0,f);}',
  '#endif',
  '#ifdef SHUSE', ' sh*=vC.a;', '#endif',
  ' float hemi=N.y*.5+.5; vec3 amb=mix(uGndC,uSkyC,hemi);',
  '#ifdef VAO', ' amb*=vC.a; sh*=mix(1.0,vC.a,.35);', '#endif',
  ' vec3 L=uSunC*nl*sh+amb;',
  ' vec2 sp=uSpec;',
  '#ifdef WATER', ' vec2 wq=vP.xz; vec3 wn=vec3(sin(wq.x*.21+uTime*.9)+.7*sin(wq.x*.53+wq.y*.31-uTime*1.3)+.5*sin(wq.x*1.7-wq.y*1.1+uTime*2.1),0.0,sin(wq.y*.27-uTime*.8)+.7*sin(wq.y*.61-wq.x*.23+uTime*1.1)+.5*sin(wq.y*1.9+wq.x*.9-uTime*2.4)); float wk=1.0/(1.0+dist*.022); N=normalize(vec3(wn.x*.085*wk,1.0,wn.z*.085*wk)); al=vec3(.012,.045,.052); sp=vec2(.80,200.0*wk+40.0);', '#endif',
  '#ifdef WIN', ' float wg=1.0-smoothstep(.45,.7,t.a); sp=mix(vec2(.03,12.0),vec2(.85,220.0),wg);', '#endif',
  '#ifdef PAINT', ' sp=mix(vec2(sp.x*.35,30.0),sp,max(pm,gm)); sp.x=mix(sp.x,.95,gm);', '#endif',
  ' float wet=uWet*smoothstep(.75,.98,N.y);',
  '#ifdef GROUND', ' float pud=0.0; if(uWet>0.0){ pud=smoothstep(.62,.80,sin(vP.x*.83+sin(vP.z*.61)*2.1)*sin(vP.z*.72+sin(vP.x*.47)*2.3)*.5+.5)*.8; al*=mix(1.0,.55,uWet); } sp=mix(sp,vec2(.16+.44*pud,60.0+300.0*pud),wet);', '#endif',
  '#ifdef NIGHT',
  ' vec3 lp=texture2D(uLamp,vP.xz/uWorld+.5).rgb; lp*=lp; float lh=clamp(1.15-vP.y*.13,.12,1.0); L+=lp*uNight*lh*(.35+.65*max(N.y,0.0)+.25*(1.0-abs(N.y)))*vec3(2.5,1.75,.95);',
  ' vec3 hv=vP-uHL[0].xyz; float hd=length(hv); hv/=hd; float hc=dot(hv,uHL[1].xyz); float hs=smoothstep(.80,.985,hc)*uHL[0].w; L+=vec3(1.0,.93,.80)*hs*(6.5/(1.0+hd*hd*.012))*max(dot(N,-hv)*.8+.2*step(0.0,dot(N,-hv)),0.0);',
  '#endif',
  ' vec3 c=al*L;',
  ' vec3 R=reflect(-V,N); float fr=pow(1.0-max(dot(N,V),0.0),5.0);',
  '#ifdef GLASS',
  ' vec3 g=t.rgb*.4*L*.25; float k=.06+.75*fr; vec3 rf=sky(R); c=g+rf*k; float ss=pow(max(dot(R,uSun),0.0),220.0)*sh; c+=uSunC*ss*2.0; float ga=clamp(uTint.a+fr*.6,0.0,1.0);',
  '#else',
  ' if(sp.x>0.0){ float s=pow(max(dot(R,uSun),0.0),sp.y)*sh; float ref=sp.x*(.04+.96*fr); c+=uSunC*s*sp.x*.8*(.2+sp.y*.006); c+=sky(R)*ref*(1.0-.55*step(R.y,0.0));',
  '#ifdef NIGHT', '  c+=lp*uNight*lh*sp.x*vec3(.7,.5,.27)*(.15+fr*2.5);', '#endif', ' }',
  '#endif',
  '#ifdef WIN',
  '#ifdef LITA', ' float lt=1.0-smoothstep(.16,.30,t.a); c+=vec3(1.0,.86,.62)*uGlow.rgb*lt*vC.a*.11*step(.02,uNight);', '#else', ' c+=al*uGlow.rgb*wg*vC.a;', '#endif', '#endif',
  '#ifdef ASPAL', /* pantulan matahari di aspal */
  ' vec3 Ng=normalize(N+vec3((t.r-.12)*.9,0.0,(.12-t.g)*.8)); float gl=pow(max(dot(reflect(-V,Ng),uSun),0.0),14.0)*pow(1.0-max(dot(N,V),0.0),2.0); c+=uSunC*sh*gl*(.15+t.g*1.5);', '#endif',
  '#ifdef EMIS', ' c+=al*uGlow.rgb*mix(1.0,vC.a,uGlow.a);', '#endif',
  ' float fd=dist*uFogD; float fg=1.0-exp(-fd*fd); fg=max(fg,smoothstep(uFar*.70,uFar,dist)); float sd=max(dot(-V,uSunD),0.0); vec3 fc=uFogC+uDisc*(.07*pow(sd,5.0)+.16*pow(sd,36.0)); c=mix(c,fc,fg);',
  '#ifdef GLASS', ' gl_FragColor=vec4(tone(c),mix(ga,1.0,fg));', '#else', ' gl_FragColor=vec4(tone(c),uTint.a);', '#endif',
  '}'].join('\n');
var FSD = 'precision mediump float; uniform sampler2D uTex; varying vec2 vT; void main(){\n#ifdef ALPHA\n if(texture2D(uTex,vT).a<.42)discard;\n#endif\n#ifdef BODYS\n if(texture2D(uTex,vT).a<.1)discard;\n#endif\n gl_FragColor=vec4(1.0);}';

var G = {
  gl: null, progs: {}, tex: {}, cur: null, stats: { d: 0, t: 0 },
  init: function (cv, aa) {
    var o = { antialias: aa, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEPBUF };
    var gl = cv.getContext('webgl', o) || cv.getContext('experimental-webgl', o);
    if (!gl) return false;
    G.gl = gl; G.cv = cv;
    G.depthTex = gl.getExtension('WEBGL_depth_texture') || gl.getExtension('WEBKIT_WEBGL_depth_texture');
    G.aniso = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    G.vao = gl.getExtension('OES_vertex_array_object');
    G.u32 = gl.getExtension('OES_element_index_uint');
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    G.white = G.texData(new Uint8Array([255, 255, 255, 255]), 1, 1);
    return true;
  },
  texData: function (d, w, h) { var gl = G.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; },
  texImg: function (img, o) {
    o = o || {}; var gl = G.gl, t = gl.createTexture(), src = img;
    if (o.max && Math.max(img.width, img.height) > o.max) { var k = o.max / Math.max(img.width, img.height), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; if (!o.alpha) { c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); src = c; } }
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    var wr = o.clamp ? gl.CLAMP_TO_EDGE : gl.REPEAT; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
    if (G.aniso && o.aniso) gl.texParameterf(gl.TEXTURE_2D, G.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, gl.getParameter(G.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  },
  prog: function (defs, vs, fs) {
    var k = defs + '|' + (vs ? vs.length : 0) + '|' + (fs ? fs.length : 0), p = G.progs[k]; if (p) return p;
    var gl = G.gl, d = defs ? defs.split(' ').filter(Boolean).map(function (x) { return '#define ' + x + ' 1'; }).join('\n') + '\n' : '';
    var mk = function (ty, s) { var o = gl.createShader(ty), i = s.indexOf('#extension'); if (i === 0) { var e = s.indexOf('\n') + 1; s = s.substr(0, e) + d + s.substr(e); } else s = d + s; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(defs, gl.getShaderInfoLog(o)); G.err = gl.getShaderInfoLog(o); } return o; };
    var o = gl.createProgram(); gl.attachShader(o, mk(gl.VERTEX_SHADER, vs || VS)); gl.attachShader(o, mk(gl.FRAGMENT_SHADER, fs || FS));
    ['aP', 'aN', 'aT', 'aC', 'aJ', 'aW'].forEach(function (a, i) { gl.bindAttribLocation(o, i, a); });
    gl.linkProgram(o); if (!gl.getProgramParameter(o, gl.LINK_STATUS)) { console.error(defs, gl.getProgramInfoLog(o)); G.err = gl.getProgramInfoLog(o); }
    p = { o: o, u: {}, ver: -1 }; var n = gl.getProgramParameter(o, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(o, i), nm = a.name.replace('[0]', ''); p.u[nm] = gl.getUniformLocation(o, a.name); }
    gl.useProgram(o); if (p.u.uTex) gl.uniform1i(p.u.uTex, 0); if (p.u.uShadow) gl.uniform1i(p.u.uShadow, 1); if (p.u.uLamp) gl.uniform1i(p.u.uLamp, 2); G.cur = p;
    return G.progs[k] = p;
  },
  /* uniform per-frame disimpan di F, dikirim sekali per program per frame */
  F: { ver: 0 },
  use: function (p) {
    var gl = G.gl, f = G.F, u = p.u; if (G.cur !== p) { gl.useProgram(p.o); G.cur = p; }
    if (p.ver !== f.ver) {
      p.ver = f.ver;
      if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, f.VP); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, f.SM);
      if (u.uCam) gl.uniform3fv(u.uCam, f.cam); if (u.uSun) gl.uniform3fv(u.uSun, f.sun); if (u.uSunC) gl.uniform3fv(u.uSunC, f.sunC);
      if (u.uSkyC) gl.uniform3fv(u.uSkyC, f.skyC); if (u.uGndC) gl.uniform3fv(u.uGndC, f.gndC); if (u.uFogC) gl.uniform3fv(u.uFogC, f.fogC); if (u.uHorC) gl.uniform3fv(u.uHorC, f.horC);
      if (u.uFogD) gl.uniform1f(u.uFogD, f.fogD); if (u.uNight) gl.uniform1f(u.uNight, f.night); if (u.uWet) gl.uniform1f(u.uWet, f.wet); if (u.uTime) gl.uniform1f(u.uTime, f.time);
      if (u.uHL) gl.uniform4fv(u.uHL, f.HL); if (u.uWind) gl.uniform1f(u.uWind, f.wind); if (u.uFar) gl.uniform1f(u.uFar, f.far); if (u.uSunD) gl.uniform3fv(u.uSunD, f.sunD); if (u.uDisc) gl.uniform3fv(u.uDisc, f.disc); if (u.uSPx) gl.uniform1f(u.uSPx, 1 / f.sres); if (u.uWorld) gl.uniform1f(u.uWorld, f.world);
      p.tint = 0; p.spec = 0; p.glow = 0;
    }
    return p;
  },
  set: function (p, M, tint, spec, glow) {
    var gl = G.gl, u = p.u; if (M && u.uM) gl.uniformMatrix4fv(u.uM, false, M);
    if (u.uTint && p.tint !== tint) { gl.uniform4fv(u.uTint, tint || G.one); p.tint = tint; }
    if (u.uSpec && p.spec !== spec) { gl.uniform2fv(u.uSpec, spec || G.nospec); p.spec = spec; }
    if (u.uGlow && p.glow !== glow) { gl.uniform4fv(u.uGlow, glow || G.noglow); p.glow = glow; }
  },
  one: new Float32Array([1, 1, 1, 1]), nospec: new Float32Array([0, 1]), noglow: new Float32Array(4),
  bindTex: function (t, unit) { var gl = G.gl; unit = unit || 0; if (G['_t' + unit] === t && unit) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); G['_t' + unit] = t; if (unit) gl.activeTexture(gl.TEXTURE0); },
  /* mesh: verteks 28 byte (pos f32x3, normal i8x4, uv f32x2, warna u8x4) */
  mesh: function (vb, ib, skin) {
    var gl = G.gl, m = { n: ib.length, skin: skin, ty: ib instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
    m.vb = gl.createBuffer(); m.ib = gl.createBuffer(); if (G.vao) { m.vao = G.vao.createVertexArrayOES(); G.vao.bindVertexArrayOES(m.vao); }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, vb, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ib, gl.STATIC_DRAW);
    if (G.vao) { G.attr(m); G.vao.bindVertexArrayOES(null); } return m;
  },
  attr: function (m) {
    var gl = G.gl; gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    if (m.skin) {
      gl.vertexAttribPointer(0, 3, gl.SHORT, true, 24, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 8); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 24, 12);
      gl.enableVertexAttribArray(4); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, false, 24, 16); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 24, 20); gl.disableVertexAttribArray(3); gl.vertexAttrib4f(3, 1, 1, 1, 1);
    } else {
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 28, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 28, 16);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 28, 24); gl.disableVertexAttribArray(4); gl.disableVertexAttribArray(5);
    }
  },
  draw: function (m) { var gl = G.gl; if (G.vao) G.vao.bindVertexArrayOES(m.vao); else G.attr(m); if (m.skin) gl.vertexAttrib4f(3, 1, 1, 1, 1); gl.drawElements(gl.TRIANGLES, m.n, m.ty, 0); G.stats.d++; G.stats.t += m.n / 3; },
  free: function (m) { var gl = G.gl; gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); if (G.vao) G.vao.deleteVertexArrayOES(m.vao); },
  shadowRT: function (res) {
    var gl = G.gl; if (G.sfb) { gl.deleteFramebuffer(G.sfb); gl.deleteTexture(G.stex); gl.deleteTexture(G.scol); G.sfb = null; }
    if (!res || !G.depthTex) { G.F.sres = 0; return false; }
    G.stex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, G.stex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, res, res, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
    G.scol = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, G.scol); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, res, res, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    G.sfb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, G.sfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.scol, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, G.stex, 0);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) { gl.deleteFramebuffer(G.sfb); G.sfb = null; G.F.sres = 0; return false; } G.F.sres = res; return true;
  },
  /* bidang frustum untuk culling */
  frustum: function (m) { var p = []; for (var i = 0; i < 3; i++) for (var s = -1; s < 2; s += 2) { var a = [m[3] + s * m[i], m[7] + s * m[4 + i], m[11] + s * m[8 + i], m[15] + s * m[12 + i]], l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); p.push([a[0] / l, a[1] / l, a[2] / l, a[3] / l]); } return p; },
  vis: function (fr, c, r) { for (var i = 0; i < 6; i++) { var p = fr[i]; if (p[0] * c[0] + p[1] * c[1] + p[2] * c[2] + p[3] < -r) return false; } return true; }
};

/* Penyusun mesh statis: semua objek kota digambar lewat ini */
function IBuf() { this.a = new Uint16Array(96); this.n = 0; }
IBuf.prototype.push = function () { var k = arguments.length, i; if (this.n + k > this.a.length) { var o = this.a; this.a = new o.constructor(Math.max(o.length * 2, this.n + k)); this.a.set(o); } for (i = 0; i < k; i++) { var v = arguments[i]; if (v > 65535 && this.a.BYTES_PER_ELEMENT === 2) { o = this.a; this.a = new Uint32Array(o.length); this.a.set(o); } this.a[this.n++] = v; } };
function Builder() { this.cap = 64; this._al(new ArrayBuffer(64 * 28)); this.i = new IBuf(); this.n = 0; this.mx = null; this.lo = [1e9, 1e9, 1e9]; this.hi = [-1e9, -1e9, -1e9]; }
Builder.prototype = {
  _al: function (ab) { this.ab = ab; this.f = new Float32Array(ab); this.b = new Int8Array(ab); this.u = new Uint8ClampedArray(ab); },
  vert: function (p, n, u, w, c) {
    var x = p[0], y = p[1], z = p[2], nx = n[0], ny = n[1], nz = n[2], m = this.mx;
    if (m) { var X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13]; z = m[2] * x + m[6] * y + m[10] * z + m[14]; x = X; y = Y; X = m[0] * nx + m[4] * ny + m[8] * nz; Y = m[1] * nx + m[5] * ny + m[9] * nz; nz = m[2] * nx + m[6] * ny + m[10] * nz; nx = X; ny = Y; var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; }
    if (this.n >= this.cap) { var o = this.u; this.cap *= 2; this._al(new ArrayBuffer(this.cap * 28)); this.u.set(o); }
    var k = this.n * 7, q = k * 4, f = this.f, lo = this.lo, hi = this.hi; f[k] = x; f[k + 1] = y; f[k + 2] = z; f[k + 4] = u; f[k + 5] = w; this.b[q + 12] = nx * 127; this.b[q + 13] = ny * 127; this.b[q + 14] = nz * 127; var U = this.u; U[q + 24] = c[0] * 255; U[q + 25] = c[1] * 255; U[q + 26] = c[2] * 255; U[q + 27] = c[3] === undefined ? 255 : c[3] * 255;
    if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z; if (x > hi[0]) hi[0] = x; if (y > hi[1]) hi[1] = y; if (z > hi[2]) hi[2] = z; return this.n++;
  },
  tri: function (a, b, c) { this.i.push(a, b, c); },
  /* segiempat a-b-c-d berlawanan jarum jam dilihat dari depan */
  quad: function (a, b, c, d, uv, col, cb, n) {
    n = n || V3.nrm(V3.cross(V3.sub(b, a), V3.sub(d, a))); cb = cb || col; uv = uv || [0, 0, 1, 1];
    var i = this.vert(a, n, uv[0], uv[1], cb); this.vert(b, n, uv[2], uv[1], cb); this.vert(c, n, uv[2], uv[3], col); this.vert(d, n, uv[0], uv[3], col); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  },
  /* balok; s = ukuran ubin tekstur (meter); faces: string huruf yang dilewati */
  box: function (x0, y0, z0, x1, y1, z1, col, s, skip, ao) {
    s = s || 1; skip = skip || ''; var cb = ao ? [col[0], col[1], col[2], ao] : col; var c = col.length > 3 ? col : [col[0], col[1], col[2], 1];
    if (skip.indexOf('f') < 0) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0 / s, -y0 / s, x1 / s, -y1 / s], c, cb);
    if (skip.indexOf('b') < 0) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [-x1 / s, -y0 / s, -x0 / s, -y1 / s], c, cb);
    if (skip.indexOf('r') < 0) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [-z1 / s, -y0 / s, -z0 / s, -y1 / s], c, cb);
    if (skip.indexOf('l') < 0) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0 / s, -y0 / s, z1 / s, -y1 / s], c, cb);
    if (skip.indexOf('t') < 0) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0 / s, -z1 / s, x1 / s, -z0 / s], c, c);
    if (skip.indexOf('u') < 0) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0 / s, z0 / s, x1 / s, z1 / s], cb, cb);
  },
  cyl: function (a, b, r0, r1, seg, col, capEnd, vs, colTop) {
    var d = V3.nrm(V3.sub(b, a)), u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = V3.nrm(V3.cross(u, d)), y = V3.cross(d, x), L = V3.len(V3.sub(b, a)), st = this.n; vs = vs || 1; colTop = colTop || col;
    for (var i = 0; i <= seg; i++) { var t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), n = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s]; this.vert(V3.add(a, V3.mul(n, r0)), n, i / seg * 2, 0, col); this.vert(V3.add(b, V3.mul(n, r1)), n, i / seg * 2, L * vs, colTop); }
    for (i = 0; i < seg; i++) { var k = st + i * 2; this.i.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    if (capEnd) { var c0 = this.vert(b, d, .5, .5, colTop), f = this.n; for (i = 0; i <= seg; i++) { t = i / seg * Math.PI * 2; c = Math.cos(t); s = Math.sin(t); this.vert(V3.add(b, V3.mul([x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s], r1)), d, .5 + c * .5, .5 + s * .5, colTop); } for (i = 0; i < seg; i++) this.i.push(c0, f + i, f + i + 1); }
  },
  sphere: function (c, r, seg, col, ry) {
    ry = ry || r; var st = this.n, h = Math.max(4, seg >> 1); for (var j = 0; j <= h; j++) for (var i = 0; i <= seg; i++) { var a = i / seg * Math.PI * 2, b = j / h * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; this.vert([c[0] + n[0] * r, c[1] + n[1] * ry, c[2] + n[2] * r], n, i / seg, j / h, col); }
    for (j = 0; j < h; j++) for (i = 0; i < seg; i++) { var k = st + j * (seg + 1) + i; this.i.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
  },
  build: function () { if (!this.n) return null; var ix = this.i.a.subarray(0, this.i.n); if (ix.BYTES_PER_ELEMENT === 4 && !G.u32) { ix = ix.filter ? new Uint16Array(ix.filter(function (v, k, a) { var t = k - k % 3; return a[t] < 65536 && a[t + 1] < 65536 && a[t + 2] < 65536; })) : new Uint16Array(0); } var m = G.mesh(new Uint8Array(this.ab, 0, this.n * 28), ix); m.n = ix.length; this.ab = this.f = this.b = this.u = this.i = null; return m; }
};

/* ---------- Karakter bertulang ---------- */
function Human(buf, tex) {
  var dv = new DataView(buf), hl = dv.getUint32(0, true), h = JSON.parse(String.fromCharCode.apply(null, new Uint8Array(buf, 4, hl))), base = 4 + hl;
  this.J = h.joints; this.scale = h.scale; this.tex = tex;
  this.lods = h.lods.map(function (l) { return G.mesh(new Uint8Array(buf, base + l.vo, l.nv * 24), new Uint16Array(buf.slice(base + l.io, base + l.io + l.ni * 2)), true); });
}
var PAR = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13];
/* rotasi tulang: [x,y,z] radian (urutan Z*X*Y lalu offset istirahat). Lengan diturunkan dari pose-A lewat z */
function Pose() { this.r = new Float32Array(45); this.B = new Float32Array(180); this.W = []; for (var i = 0; i < 15; i++) this.W.push(new Float32Array(16)); this.y = 0; this.pz = 0; }
Pose.prototype = {
  clear: function () { this.r.fill(0); this.y = 0; this.pz = 0; return this; },
  s: function (b, x, y, z) { this.r[b * 3] = x; this.r[b * 3 + 1] = y || 0; this.r[b * 3 + 2] = z || 0; },
  lerpTo: function (o, t) { for (var i = 0; i < 45; i++) this.r[i] += (o.r[i] - this.r[i]) * t; this.y += (o.y - this.y) * t; this.pz += (o.pz - this.pz) * t; },
  calc: function (J) {
    var W = this.W, r = this.r, B = this.B, L = Pose.L, K = Pose.K;
    for (var i = 0; i < 15; i++) {
      var p = PAR[i], j = J[i], q = p < 0 ? Pose.O : J[p], px = j[0] - q[0], py = j[1] - q[1] + (p < 0 ? this.y : 0), pz = j[2] - q[2] + (p < 0 ? this.pz : 0);
      if (i === 4 || i === 5 || i === 7 || i === 8) { var sd = i < 6 ? 1 : -1; rotAxis(-.766, -.643 * sd, 0, r[i * 3], L); rotAxis(.643 * sd, -.766, 0, r[i * 3 + 1] * sd, K); M4.mul(L, K, L); L[12] = px; L[13] = py; L[14] = pz; }
      else M4.trs([px, py, pz], r[i * 3 + 1], r[i * 3], r[i * 3 + 2], 1, L);
      if (p < 0) W[i].set(L); else M4.mul(W[p], L, W[i]);
      var m = W[i], tx = m[12] - (m[0] * j[0] + m[4] * j[1] + m[8] * j[2]), ty = m[13] - (m[1] * j[0] + m[5] * j[1] + m[9] * j[2]), tz = m[14] - (m[2] * j[0] + m[6] * j[1] + m[10] * j[2]), o = i * 12;
      B[o] = m[0]; B[o + 1] = m[4]; B[o + 2] = m[8]; B[o + 3] = tx; B[o + 4] = m[1]; B[o + 5] = m[5]; B[o + 6] = m[9]; B[o + 7] = ty; B[o + 8] = m[2]; B[o + 9] = m[6]; B[o + 10] = m[10]; B[o + 11] = tz;
    }
    return B;
  }
};
/* rotasi mengelilingi sumbu; siku/pergelangan menekuk ke depan untuk sudut positif */
function rotAxis(x, y, z, a, o) { var c = Math.cos(a), s = Math.sin(a), t = 1 - c; o[0] = t * x * x + c; o[1] = t * x * y + s * z; o[2] = t * x * z - s * y; o[3] = 0; o[4] = t * x * y - s * z; o[5] = t * y * y + c; o[6] = t * y * z + s * x; o[7] = 0; o[8] = t * x * z + s * y; o[9] = t * y * z - s * x; o[10] = t * z * z + c; o[11] = 0; o[12] = o[13] = o[14] = 0; o[15] = 1; return o; }
Pose.O = [0, 0, 0];
Pose.L = new Float32Array(16); Pose.K = new Float32Array(16);
