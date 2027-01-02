// Dansen: et skjelett med 15 ledd, bevegelsene, og notene som følger låta.
// Bevegelsene er beskrevet som hvor hender og føtter skal være. Knær og albuer regnes ut, så føttene står støtt i gulvet mens kroppen vrir seg.
import * as THREE from 'three';
const kl = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = kl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, { sin, cos, PI, hypot, exp } = Math;
// --- vektorer og dreininger (matrise: ni tall, radvis) ---
const pl = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mi = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], gg = (a, k) => [a[0] * k, a[1] * k, a[2] * k], pr = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], en = a => gg(a, 1 / (hypot(a[0], a[1], a[2]) || 1));
const MM = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; }, TM = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]], MV = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const Ry = a => [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)], Rx = a => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)], Rz = a => [cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0, 1], eul = (y, x, z) => MM(Ry(y), MM(Rx(x), Rz(z)));
/** Rammen som peker langs d med n vinkelrett på. */
const ramme = (d, n) => { d = en(d); n = en(mi(n, gg(d, pr(n, d)))); const c = kr(d, n); return [d[0], n[0], c[0], d[1], n[1], c[1], d[2], n[2], c[2]]; };
const kvat = (m, o, k) => { const t = m[0] + m[4] + m[8]; let x, y, z, w; if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (m[7] - m[5]) / s; y = (m[2] - m[6]) / s; z = (m[3] - m[1]) / s; } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; w = (m[7] - m[5]) / s; x = s / 4; y = (m[1] + m[3]) / s; z = (m[2] + m[6]) / s; } else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; w = (m[2] - m[6]) / s; x = (m[1] + m[3]) / s; y = s / 4; z = (m[5] + m[7]) / s; } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; w = (m[3] - m[1]) / s; x = (m[2] + m[6]) / s; y = (m[5] + m[7]) / s; z = s / 4; } if (w < 0) { x = -x; y = -y; z = -z; w = -w; } o[k] = x; o[k + 1] = y; o[k + 2] = z; o[k + 3] = w; };
// --- skjelettet: leddene på venstre side (x over null). Høyre side er speilvendt ---
const BEKKEN = [0, .95, 0], BRYST = [0, 1.08, 0], HALS = [0, 1.50, -.012], LEDD = { sk: [.186, 1.388, -.015], al: [.222, 1.12, -.02], ha: [.224, .862, .008], ho: [.088, .93, 0], kn: [.095, .50, .012], an: [.095, .085, -.015], ba: [.100, 0, .100] }, sp = (v, s) => [v[0] * s, v[1], v[2]];
export const TALL = 17;   // bildepunkter per figur: forflytning, 15 ledd, og føttenes løft med fingerstillingen
/** Plassene i en positur. Hender er i brystets ramme, føtter i figurens. L er venstre. */
const N = { x: 0, ned: 1, z: 2, by: 3, bx: 4, bz: 5, ty: 6, tx: 7, tz: 8, hy: 9, hx: 10, hz: 11, fL: 12, fR: 17, hL: 22, hR: 34, vL: 46, vR: 47 }; export const LENGDE = 48;
// føtter: x, z, løft, dreining, hælløft. hender: håndledd xyz, albuens retning xyz, fingrenes retning xyz, håndflatas retning xyz
/** Regner ut leddene for positur p og legger dem i o fra plass k. */
export function skjelett(p, o, k) {
  const t = [p[N.x], -p[N.ned], p[N.z]], R0 = eul(p[N.by], p[N.bx], p[N.bz]), i0 = TM(R0), R1 = eul(p[N.ty], p[N.tx], p[N.tz]), i1 = TM(R1), B = pl(BEKKEN, t), cj = pl(B, MV(R0, mi(BRYST, BEKKEN))), bryst = v => pl(cj, MV(R1, mi(v, BRYST))), q = (n, m) => kvat(m, o, k + n * 4);
  o[k] = t[0]; o[k + 1] = t[1]; o[k + 2] = t[2]; o[k + 3] = 0; q(1, R0); q(2, MM(i0, R1)); q(3, MM(i1, eul(p[N.hy], p[N.hx], p[N.hz])));
  /** To ben fra a til c med knekk mot pol: gir dreiningen av øvre og nedre del. */
  const lem = (a, c, pol, r0, r1, r2, n0) => { const u0 = mi(r1, r0), f0 = mi(r2, r1), l1 = hypot(...u0), l2 = hypot(...f0), d = mi(c, a), L = kl(hypot(...d), Math.abs(l1 - l2) + .02, (l1 + l2) * .9985), e = en(d), n = en(kr(e, pol)), ut = kr(n, e), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), K = pl(gg(e, x), gg(ut, pr(ut, pol) > 0 ? h : -h)), u1 = en(K), f1 = en(mi(gg(e, L), K)); return [MM(ramme(u1, n), TM(ramme(u0, n0))), MM(ramme(f1, n), TM(ramme(f0, n0)))]; };
  for (const [s, j, a, b] of [[1, N.hL, 4, N.fL], [-1, N.hR, 7, N.fR]]) {
    const S = sp(LEDD.sk, s), v = n => [p[j + n], p[j + n + 1], p[j + n + 2]], [U, F] = lem(bryst(S), bryst(v(0)), MV(R1, v(3)), S, sp(LEDD.al, s), sp(LEDD.ha, s), [1, 0, 0]), H = MM(R1, MM(ramme(v(6), v(9)), TM(ramme([0, -1, 0], [-s, 0, 0])))); q(a, MM(i1, U)); q(a + 1, MM(TM(U), F)); q(a + 2, MM(TM(F), H));
    const f = MM(Ry(p[b + 3]), Rx(p[b + 4])), A = pl([p[b], p[b + 2], p[b + 1]], MV(f, mi(sp(LEDD.an, s), sp(LEDD.ba, s)))), ho = sp(LEDD.ho, s), h = pl(B, MV(R0, mi(ho, BEKKEN))), y = (p[b + 3] + p[N.by]) / 2, [T2, L2] = lem(h, A, [sin(y) + s * .22, 0, cos(y)], ho, sp(LEDD.kn, s), sp(LEDD.an, s), [-1, 0, 0]), c = 10 + (s > 0 ? 0 : 3); q(c, MM(i0, T2)); q(c + 1, MM(TM(T2), L2)); q(c + 2, MM(TM(L2), f));
  }
  o[k + 64] = p[N.fL + 2]; o[k + 65] = p[N.fR + 2]; o[k + 66] = p[N.vL]; o[k + 67] = p[N.vR];
}
/** Bøyer figuren i skjermkortet. rad er linja i bildet med leddene. Krever attributtet aD. */
export const BOY = (rad, finger = '') => /* glsl */`uniform highp sampler2D uDans; uniform float uDansPaa;
vec4 dq(int i){ return texelFetch(uDans,ivec2(i,${rad}),0); }
vec3 dv(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void dl(inout vec3 p,inout vec3 n,vec3 j,vec4 q,float w){ float s=length(q.xyz); if(s<1e-5||w<=0.) return; float a=atan(s,q.w)*min(w,1.); q=vec4(q.xyz/s*sin(a),cos(a)); p=j+dv(q,p-j); n=dv(q,n); }
void danse(inout vec3 p,inout vec3 n){ float s=aD<0.?-1.:1., d=abs(aD), y=p.y, y0=p.y, gz=p.z; int o=aD<0.?3:0; vec4 f=dq(16), rot=dq(0); ${finger}
  if(d>2.5){ vec3 a=p,b=p,m=n,k=n; float w=smoothstep(1.02,.74,y)*.88; dl(a,m,vec3(.088,.93,0.),dq(10),w); dl(b,k,vec3(-.088,.93,0.),dq(13),w); float u=smoothstep(-.10,.10,p.x); p=mix(b,a,u); n=normalize(mix(k,m,u)); }
  else if(d>1.5){ dl(p,n,vec3(s*.095,.085,-.015),dq(12+o),smoothstep(.17,.08,y)); dl(p,n,vec3(s*.095,.50,.012),dq(11+o),smoothstep(.585,.415,y)); dl(p,n,vec3(s*.088,.93,0.),dq(10+o),smoothstep(1.0,.86,y)); }
  else if(d>.5){ dl(p,n,vec3(s*.224,.862,.008),dq(6+o),smoothstep(.895,.850,y)); dl(p,n,vec3(s*.222,1.12,-.02),dq(5+o),smoothstep(1.205,1.035,y)); dl(p,n,vec3(s*.186,1.388,-.015),dq(4+o),1.); }
  else dl(p,n,vec3(0.,1.50,-.012),dq(3),smoothstep(1.455,1.555,y));
  if(d<1.5) dl(p,n,vec3(0.,1.08,0.),dq(2),d>.5?1.:smoothstep(.96,1.24,y)); dl(p,n,vec3(0.,.95,0.),dq(1),1.); p+=rot.xyz;
  if(d>1.5&&d<2.5&&y0<.24){ float h=(o==0?f.x:f.y); p.y=max(p.y,h+y0*mix(1.,.9,smoothstep(.0,.1,gz))); } }
`;
/** Bildet med leddene for n figurer. */
export function leddbilde(n) { const d = new Float32Array(TALL * 4 * n), t = new THREE.DataTexture(d, TALL, n, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return { t, d }; }
// --- positurene ---
const BRED = .135, hand = (p, j, w, pol, f, m) => { for (const [i, q] of [[0, w], [3, pol], [6, f], [9, m]]) { p[j + i] = q[0]; p[j + i + 1] = q[1]; p[j + i + 2] = q[2]; } }, fot = (p, j, x, z, loft, dr, hael) => { p[j] = x; p[j + 1] = z; p[j + 2] = loft; p[j + 3] = dr; p[j + 4] = hael; };
const bland = (o, a, w) => { if (w <= 0) return; for (let i = 0; i < LENGDE; i++) o[i] += (a[i] - o[i]) * w; };
const ny = () => new Float32Array(LENGDE);
/** Hendene holdt løst foran kroppen, som i twist. a: hvor mye de svinger, S: hvilken vei. */
const losHender = (p, S, a, h = 0) => { for (const s of [1, -1]) hand(p, s > 0 ? N.hL : N.hR, [s * .205 - S * .13 * a, 1.075 + h + S * s * .075 * a, .235 - S * s * .07 * a], [s * .75, -.35, -.75], [-s * .34 - S * .20 * a, .12 + S * s * .25 * a, .95], [-s * .75, -.66, .05]); };
/** Grunnstegene. S fra -1 til 1 er vridningen, u er takten (ett slag = 1), sving er hvor mye kroppen er med, lav er hvor langt ned i knærne. */
function twist(p, S, u, sving, lav) {
  const b = .5 + .5 * cos(u * 2 * PI), dyp = .050 + .050 * sving + .018 * b * (1 - lav) + lav * (.30 + .02 * b), v = S * sving; p.fill(0);
  p[N.x] = v * .050; p[N.ned] = dyp; p[N.z] = -.02 - lav * .09; p[N.by] = v * .62; p[N.bx] = .05 + lav * .16; p[N.bz] = -v * .07; p[N.ty] = -v * .34; p[N.tx] = .05 + .05 * sving + lav * .26; p[N.tz] = v * .09; p[N.hy] = -v * .10; p[N.hx] = .03 + .05 * b * sving - lav * .08; p[N.hz] = -v * .09;
  for (const s of [1, -1]) fot(p, s > 0 ? N.fL : N.fR, s * (BRED + lav * .035), .055 + s * v * .025, 0, v * .66 + s * (.20 - .1 * sving), .12 + .20 * sving + lav * .44); losHender(p, S, sving, lav * .05);
}
/** To fingrer i V som trekkes forbi øynene. s: hvilken hånd, t: 0 ved nesa, 1 ute til siden. */
function vtegn(p, s, t, S, u) {
  twist(p, S * .6, u, .55, 0); const x = mix(.085, .335, ss(0, 1, t)); hand(p, s > 0 ? N.hL : N.hR, [s * x, 1.652 + .012 * sin(t * PI), mix(.215, .150, t)], [s * .95, -.25, -.30], [-s, .05, mix(.06, .30, t)], [s * mix(0, .22, t), .05, 1]);
  hand(p, s > 0 ? N.hR : N.hL, [-s * .31, .99, .12], [-s * .8, -.2, -.7], [-s * .2, -.75, .6], [s * .8, -.3, .2]); p[s > 0 ? N.vL : N.vR] = 1; p[N.hz] = -s * .11; p[N.hy] = s * mix(.10, -.10, t); p[N.hx] = .03; p[N.tz] = s * .05; p[N.ty] += s * .10;
}
/** Holder seg for nesa og synker ned, med den andre hånda i været. */
function dykk(p, s, lav, S, u) {
  twist(p, S * .8, u, .7, lav); hand(p, s > 0 ? N.hL : N.hR, [s * .060, 1.505, .225], [s * .75, -.75, .1], [-s * .33, .62, -.55], [-s * .75, -.1, -.6]); const v = sin(u * 2 * PI) * .10;
  hand(p, s > 0 ? N.hR : N.hL, [-s * (.30 + v), 1.865, .07], [-s * .9, .1, -.1], [-s * v * 2.2, 1, .08], [0, -.1, 1]); p[N.hx] -= .06; p[N.hz] = s * .08;
}
/** Crawl i lufta. a: armenes runde i radianer. */
function svom(p, a, u) {
  twist(p, sin(a) * .5, u, .62, .10); p[N.tx] = .20; p[N.ty] = sin(a) * .34; p[N.hx] = -.02; p[N.hy] = sin(a) * .12; for (const s of [1, -1]) { const f = a + (s > 0 ? 0 : PI), c = cos(f), d = sin(f), fram = .24 + .26 * d, opp = 1.36 + .25 * c; hand(p, s > 0 ? N.hL : N.hR, [s * mix(.17, .11, .5 + .5 * d), opp + .06, fram], [s * .8, .55 * (.5 + .5 * c) - .15, -.45], [-s * .1, mix(-.55, .10, .5 + .5 * d), .9], [0, -1, -.25]); }
}
/** Armen i været og den andre i sida: sluttposituren. */
function punktum(p, s, u) {
  twist(p, 0, u, .2, 0); p[N.ned] = .045; p[N.x] = -s * .05; p[N.bz] = -s * .11; p[N.tz] = s * .10; p[N.ty] = s * .20; p[N.hy] = s * .30; p[N.hx] = -.16; fot(p, s > 0 ? N.fL : N.fR, s * .27, .10, 0, s * .55, .22); fot(p, s > 0 ? N.fR : N.fL, -s * .12, .02, 0, -s * .15, 0);
  hand(p, s > 0 ? N.hL : N.hR, [s * .44, 1.845, .12], [s * .9, -.4, -.4], [s * .50, .86, .10], [-s * .2, 0, 1]); hand(p, s > 0 ? N.hR : N.hL, [-s * .245, 1.005, .05], [-s, .1, -.35], [s * .55, -.60, .25], [s * .55, -.15, -.4]);
}
/** Gjestene: klapper over magen (k går 0–1 mellom klappene) eller jubler. */
function klapp(p, k, S, u) { twist(p, S, u, .30, 0); const a = .018 + .15 * sin(kl(k, 0, 1) * PI); for (const s of [1, -1]) hand(p, s > 0 ? N.hL : N.hR, [s * (.030 + a), 1.255, .30], [s * .8, -.5, -.4], [-s * .20, .55, .8], [-s, .1, .1]); }
function jubel(p, S, u) { twist(p, S, u, .35, 0); p[N.hx] = -.12; for (const s of [1, -1]) hand(p, s > 0 ? N.hL : N.hR, [s * .30, 1.80 + .07 * sin(u * 2 * PI + s), .08], [s * .9, -.1, -.2], [s * .12, 1, .05], [0, 0, 1]); }
function bart(p, S, u, glass) { twist(p, S, u, .22, 0); p[N.fL + 4] = p[N.fR + 4] = 0; p[N.fL + 3] = .22; p[N.fR + 3] = -.22; p[N.ned] = .022 + .012 * (.5 + .5 * cos(u * 2 * PI)); hand(p, N.hR, [-.17, 1.19, .27], [-.6, -.7, -.5], [.35, .25, .9], [1, 0, -.2]); if (!glass) hand(p, N.hL, [.26, .96, .10], [.8, 0, -.6], [0, -1, .25], [-1, 0, 0]); }
const T0 = ny(), T1 = ny(), T2 = ny();
/** En danser. gjor(k, t) setter i gang et trinn: 0 venstre, 1 høyre, 2 V-tegn, 3 ned. */
export class Danser {
  constructor(o = {}) { Object.assign(this, { p: null, S: 0, m: 0, v: 0, sving: .3, vil: .3, tv: -9, hv: 1, vk: 0, lav: 0, tn: -9, hn: 1, nk: 0, arm: 0, armMaal: 0, sist: -9, stil: 'twist', slutt: 0, sluttT: -9, hs: 1, feil: -9, h: 1, ...o }); }
  nullstill() { Object.assign(this, { S: 0, m: 0, v: 0, sving: .3, vil: .3, tv: -9, vk: 0, lav: 0, tn: -9, nk: 0, arm: 0, armMaal: 0, sist: -9, stil: 'twist', slutt: 0, sluttT: -9, feil: -9 }); }
  /** styrke: 1 for et godt trinn, mindre når det er utenfor takten. t er tida i slag. */
  gjor(k, t, styrke = 1) {
    this.sist = t; this.vil = .55 + .45 * styrke;
    if (k < 2) { this.m = k ? -1 : 1; if (this.stil === 'svom') this.armMaal = Math.max(this.armMaal, this.arm) + PI; } else if (k === 2) { this.hv = -this.hv; this.tv = t; this.m = this.hv * .6; } else { this.hn = -this.hn; this.tn = t; this.m = -this.m || 1; }
  }
  /** u: tida i slag siden starten. Gir posituren for dette øyeblikket. */
  steg(dt, u) {
    const f = (k, v) => 1 - exp(-dt * k), r = u - this.sist; if (r > 1.6) { this.vil = .34; this.m = (Math.floor(u) % 2 ? -1 : 1) * .9; } dt = Math.min(dt, .05);
    this.v += ((this.m - this.S) * 520 - this.v * 31) * dt; this.S = kl(this.S + this.v * dt, -1.35, 1.35); this.sving += (this.vil - this.sving) * f(9); const vp = u - this.tv, np = u - this.tn; this.vk += ((vp < 1.55 ? 1 : 0) - this.vk) * f(vp < 1.55 ? 17 : 9); this.nk += ((np < 1.35 ? 1 : 0) - this.nk) * f(np < 1.35 ? 15 : 8); this.lav += ((np < .95 ? 1 : 0) - this.lav) * f(np < .95 ? 13 : 7); this.arm += (this.armMaal - this.arm) * f(11);
    twist(T0, this.S, u, this.sving, this.lav * .9); this.sk = (this.sk || 0) + ((this.stil === 'svom' ? 1 : 0) - (this.sk || 0)) * f(7); if (this.sk > .01) { svom(T1, this.arm, u); bland(T0, T1, this.sk); } if (this.nk > .01) { dykk(T1, this.hn, this.lav, this.S, u); bland(T0, T1, this.nk); } if (this.vk > .01) { vtegn(T1, this.hv, kl(vp / 1.25, 0, 1), this.S, u); bland(T0, T1, this.vk); }
    const fe = u - this.feil; if (fe < 1.4) { const w = sin(kl(fe / 1.4, 0, 1) * PI); T0[N.tz] += w * .16 * this.hv; T0[N.hx] += w * .22; T0[N.x] += w * .05 * this.hv; for (const j of [N.hL, N.hR]) { T0[j + 1] += w * .16; T0[j] *= 1 + w * .9; } }
    if (this.slutt) { const w = ss(0, .8, u - this.sluttT); punktum(T1, this.hs, u); bland(T0, T1, w); }
    return this.glatt(dt, T0);
  }
  glatt(dt, T) { const p = this.p ||= Float32Array.from(T), k = 1 - exp(-dt * 24); for (let i = 0; i < LENGDE; i++) p[i] += (T[i] - p[i]) * (i >= N.vL ? 1 : k); for (const j of [N.vL, N.vR]) p[j] = T[j] > .5 ? 1 : 0; return p; }
  /** Gjestene rundt gulvet. s: { slag: klapp, jubel, bart eller dans, f: forskyvning i takten, sterk } */
  gjest(dt, u, s) { u += s.f; const S = sin(u * PI + s.f) * (s.sterk || 1); if (s.slag === 'klapp') { const e = ((u - s.f + .5) % 2 + 2) % 2, k = e < .5 ? .5 + e : e > 1.5 ? 0 : (e - .5) / 2 + .0; klapp(T0, (((u - s.f) % 2 + 2) % 2) / 2, S * .5, u); } else if (s.slag === 'jubel') jubel(T0, S, u); else if (s.slag === 'bart') bart(T0, S * .6, u, 1); else twist(T0, kl(S * 1.5, -1, 1), u, .42 * (s.sterk || 1), 0); T0[N.hy] += s.se || 0; return this.glatt(dt, T0); }
}
// --- låta: Malt Shop Bop, 146 slag i minuttet. Første slag ligger .25 s ut i fila ---
export const TAKT = 60 / 146, START = .25, SLAG = t => (t - START) / TAKT, TID = b => START + b * TAKT;
/** Delene i dansen: [fra slag, stil, kamera, beskjed]. */
export const DELER = [[0, 'twist', 0, 'Gjør deg klar'], [8, 'twist', 0, 'Twist!'], [40, 'twist', 1, 'V-tegn forbi øynene!'], [56, 'twist', 2, 'Bland trinnene!'], [72, 'twist', 0, 'Ned i knærne!'], [88, 'svom', 3, 'Svøm!'], [104, 'twist', 1, 'Hør etter takten!'], [120, 'twist', 2, 'Alt på én gang!'], [136, 'twist', 0, 'Finale!']];
/** Notene: [slag, trinn]. 0 venstre, 1 høyre, 2 V-tegn, 3 ned. */
export const NOTER = (() => { const L = [], r = (fra, s) => { [...s].forEach((c, i) => { const k = '<>^v'.indexOf(c); if (k >= 0) L.push([fra + i, k]); }); };
  // ett tegn per slag, fire slag per takt: < venstre, > høyre, ^ V-tegn, v ned, . pause
r(8, '<.>.<.>.<.>.<.>.'); r(24, '<.>.<.>.<>..<>..');
  r(40, '^...^...^.<.>...'); r(56, '<.>.^...<.>.^...');
  r(72, 'v...<.>.v...<>..'); r(88, '<.>.<.>.<.>.<>..');
  r(104, '^...v...^...v...'); r(120, '<>..^.^.<>..v...');
  r(136, '<>.<>.^.<>.<>.v.'); r(152, '<>.<>.^.'); return L; })();
/** Siste slag: her holdes sluttposituren. */ export const SISTE = 160;
