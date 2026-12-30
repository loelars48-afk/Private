// Kjente bygg i Mo i Rana, formet etter foto på Wikimedia Commons (se LES-MEG.md). Omriss og høyder kommer fra kart- og laserdata.
// En oppskrift sier hvordan en vegg ser ut. bygg.js tegner den i fasadeshaderen, detalj.js lager karmene. Tall i meter.
import * as THREE from 'three';
const lin = h => [h >> 16, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2);
export const FL = { BUTIKK: 1, BAND: 2, PANEL: 4, KONTOR: 8, SPREDT: 16, SOYLE: 32, PORT: 64, INDU: 128 };
const { BUTIKK, BAND, PANEL, KONTOR, SPREDT, SOYLE, PORT, INDU } = FL;
// Industrihallene: stålplater med lange vindusbånd i fabrikkglass, som på fotoene av jernverket.
/** v: [vegg, materiale], n: [vegg nederst, materiale, høyde], c: farge mellom vinduer, k: karmer, r: vindu [bredde på feltet, halv bredde, halv høyde, midt over gulv], e: [etasjehøyde, start, antall], p: andel med lys.
 *  Materialer: 0 liggende panel, 1 stående panel, 2 og 3 tegl, 4 ru betong, 5 puss, 6 stålplater, 7 plater med fuger. */
const O = {
  tingHvit: { v: [0xe4dfd2, 7], k: 0x5a3426, r: [3.1, .62, .46, 1.75], e: [3.35, .5, 4], p: .3, f: KONTOR },
  tingBlank: { v: [0xe8e3d6, 7], k: 0x5a3426, r: [3, .5, .5, 1.5], e: [3.35, .5, 0], p: 0, f: 0 },
  tingTegl: { v: [0x8a6257, 2], k: 0x4a2f28, r: [2.5, .82, .72, 1.65], e: [3.35, .5, 5], p: .28, f: KONTOR },
  campusGraa: { v: [0x8b8e98, 7], n: [0x9a9a98, 7, 1.2], k: 0x2b2f36, r: [3.2, .78, .82, 1.75], e: [3.45, .5, 5], p: .34, f: KONTOR | PANEL },
  campusTre: { v: [0xbd9c74, 0], k: 0x54575c, r: [3.6, .55, 1.05, 1.8], e: [3.45, .5, 5], p: .4, f: KONTOR | SPREDT },
  radhus: { v: [0xe0ddd5, 7], n: [0xa9a59a, 4, 1.4], c: 0x3c4148, k: 0xd9d7d0, r: [1.9, .84, .74, 1.7], e: [3.3, .6, 3], p: .26, f: KONTOR | BAND },
  kinoGlass: { v: [0x9b9688, 7], c: 0x9a1f2b, k: 0xa3222f, r: [1.32, .60, 1.34, 1.42], e: [2.85, .3, 3], p: .82, f: KONTOR | BAND },
  kinoEnde: { v: [0x9b9688, 7], c: 0x9a1f2b, k: 0xa3222f, r: [1.5, .69, 1.25, 1.33], e: [2.66, 4, 2], p: .95, f: KONTOR | BAND },
  kinoVegg: { v: [0xc9c1aa, 7], n: [0x928d80, 4, 4.2], c: 0x9a1f2b, k: 0xa3222f, r: [2.2, 1.0, .42, .9], e: [3, 8.4, 1], p: .5, f: KONTOR | BAND },
  teaterBlaa: { v: [0x8587ad, 5], n: [0xa9a9a2, 7, 3.1], k: 0x2c3036, r: [1.9, .72, .34, 1.5], e: [4, 3.6, 1], p: .55, f: KONTOR },
  teaterGraa: { v: [0x626166, 7], k: 0x2c3036, r: [6, .5, .5, 1.5], e: [4, 3.6, 0], p: 0, f: 0 },
  jernb4: { v: [0xe0dccf, 2], n: [0xaaa79c, 4, 2.9], k: 0x8a2b30, r: [1.62, .60, .66, 1.6], e: [2.95, .1, 4], p: .32, f: KONTOR },
  jernb4Lav: { v: [0xe0dccf, 2], n: [0xaaa79c, 4, 1.2], k: 0x8a2b30, r: [2.6, .9, .8, 1.7], e: [3.4, .3, 1], p: .7, f: KONTOR },
  amfiBoks: { v: [0xded8c3, 7], k: 0x33373c, r: [3, .5, .5, 1.5], e: [3, 3.4, 0], p: 0, f: BUTIKK },
  amfiHvit: { v: [0xe5e4de, 7], c: 0x24282e, k: 0x24282e, r: [2.6, 1.18, .72, 1.5], e: [3.5, 3.6, 2], p: .35, f: BUTIKK | BAND | KONTOR },
  bank: { v: [0xcda25c, 2], n: [0x9a5a40, 2, .9], k: 0x3a2a22, r: [3.0, .62, .78, 1.7], e: [3.3, 3.5, 3], p: .3, f: BUTIKK | KONTOR },
  stasjon: { v: [0x8a6054, 2], k: 0x2f4583, r: [1.62, .66, .44, 1.0], e: [2.2, 4.4, 1], p: .75, f: KONTOR },
  hoyblokk: { v: [0xe6e8ea, 6], c: 0x1a2536, k: 0xcfd2d5, r: [1.75, .72, .62, 1.55], e: [2.72, 5.9, 5], p: .42, f: BAND },
  hoyblokkLav: { v: [0xc6ced4, 6], n: [0x5e6468, 7, 1], k: 0x2a2e33, r: [3.1, 1.1, .34, 2.1], e: [3, 2.2, 1], p: .5, f: KONTOR },
  tobias: { v: [0xdcb862, 1], n: [0x8d4635, 2, 3.0], k: 0x7a2b28, r: [2.35, .46, .72, 1.6], e: [3.1, .2, 3], p: .48, f: 0 },
  ranheim3: { v: [0x7d7770, 5], k: 0x6a2529, r: [2.3, .66, .74, 1.6], e: [3.0, 3.3, 2], p: .42, f: BUTIKK },
  ranheim4: { v: [0x6b5138, 0], n: [0x33493b, 0, 3.2], k: 0x8d5b2c, r: [1.75, .56, .62, 1.55], e: [2.9, 3.2, 1], p: .4, f: BUTIKK },
  hvitPanel: { v: [0xe3e2dc, 0], k: 0xeeeeea, r: [2.9, .55, .66, 1.55], e: [2.8, .5, 3], p: .5, f: 0 },
  strand13: { v: [0xe2dccb, 1], k: 0x5d6d3e, r: [4.4, .44, .92, 1.75], e: [4, .4, 1], p: .55, f: 0 },
  strand15: { v: [0xc98a22, 1], k: 0xdfe3e6, r: [2.9, .48, .72, 1.6], e: [2.85, .5, 3], p: .55, f: 0 },
  midtre4: { v: [0xa5342f, 0], n: [0xd8d5cc, 5, 3.1], k: 0x23262b, r: [4.4, 1.5, .52, 1.9], e: [3.6, 3.3, 1], p: .35, f: BUTIKK | SOYLE | KONTOR },
  midtre12: { v: [0x9caa8b, 5], n: [0xd9dccf, 5, .5], k: 0xf0f0ec, r: [4.2, 1.35, .46, 1.7], e: [3.4, 3.4, 1], p: .35, f: PORT | SOYLE | KONTOR },
  midtre14: { v: [0xb32a22, 0], n: [0xb32a22, 0, 1], k: 0xf0f0ec, r: [3.6, 1.35, .95, 1.5], e: [3.3, .1, 2], p: .5, f: KONTOR },
  bakeri: { v: [0xdfd2b4, 0], n: [0xb9b2a4, 5, .6], k: 0x8a6d50, r: [2.3, .54, .66, 1.6], e: [3.1, .4, 4], p: .5, f: 0 },
  nav: { v: [0xdfd0ad, 5], n: [0x9c8f7a, 5, .7], k: 0x6a5846, r: [2.3, .52, .66, 1.6], e: [3.05, .6, 4], p: .3, f: KONTOR },
  indMork: { v: [0x4d4644, 6], n: [0x77736b, 4, 1.3], k: 0x24282c, r: [3.4, 1.62, .95, 1.4], e: [7.6, 6.6, 4], p: .62, f: INDU },
  indRust: { v: [0x6a4a42, 6], n: [0x6d6a64, 4, 1.3], k: 0x24282c, r: [3.4, 1.62, .8, 1.3], e: [8.4, 7.2, 3], p: .55, f: INDU },
  indGraa: { v: [0xa3a5a4, 6], n: [0x7b7a75, 4, 1.1], k: 0x2b3036, r: [3.2, 1.45, .55, 1.2], e: [5.2, 5.4, 2], p: .5, f: INDU },
  indBlaa: { v: [0x5b636b, 6], n: [0x76756f, 4, 1.3], k: 0x20262c, r: [3.6, 1.7, .9, 1.4], e: [8.8, 8.4, 4], p: .6, f: INDU },
  indLav: { v: [0xb3b0a6, 6], n: [0x7b7a75, 4, .8], k: 0x2b3036, r: [4.6, .9, .4, 2.4], e: [3, 0, 1], p: .55, f: INDU | SPREDT },
};
const N0 = Object.keys(O); const rgb = c => c ?? 0x20242a;
N0.forEach((k, i) => { const o = O[k], [bw, X, Y, my] = o.r, [fh, v0, nf] = o.e; Object.assign(o, { nr: i, navn: k, bw, X, Y, my, fh, v0, nf, fl: o.f, lag: o.v[1], list: lin(o.k), n: o.n || [o.v[0], o.v[1], 0] }); });
/** Oppskriftene til shaderen: fire vektorer hver. Fargene er pakket i ett tall. */
export const uKj = N0.flatMap(k => { const o = O[k]; return [new THREE.Vector4(o.v[0], o.n[0], rgb(o.c), o.k), new THREE.Vector4(o.lag, o.n[1], o.n[2], o.p), new THREE.Vector4(...o.r), new THREE.Vector4(o.fh, o.v0, o.fl, o.nf)]; });
/** Samme vinduer som i shaderen, til karmene i detalj.js. hx er slumptallet derfra. */
export function kjApninger(b, w, hx) {
  const K = w.kj, s = K.nr, L = w.L, ut = [], top = u => w.t0 + (w.t1 - w.t0) * Math.min(1, Math.max(0, u / L)), but = (K.fl & BUTIKK) && L > 3.5 && w.g < 26; if (L < 1.3) return ut;
  const rad = (bw, fi, v, my, X, Y, o) => { const nb = Math.max(1, Math.floor((L - .5) / bw)), B = (L - .5) / nb; for (let bi = 0; bi < nb; bi++) { const h1 = hx(bi, fi, s), h2 = hx(bi + 50, fi, s), u = .25 + (bi + .5) * B, x = o.butikk ? B * .5 - .07 : o.port ? Math.min(1.6, B * .5 - .3) : X; if (o.port && hx(bi, 30, s) >= .6 || o.sp && h2 < .35 || v + my + Y + .06 > Math.min(top(u - x), top(u + x)) || w.du >= 0 && !o.butikk && Math.abs(w.du - u) < B * .5 && v < 2.7) continue; ut.push({ u, v: v + my, X: x, Y, dor: false, port: !!o.port, butikk: !!o.butikk, balk: false, fi, bi, bw: B, h1, h2, gulv: v }); } };
  if (but) rad(3.4, 20, 0, 1.62, 0, 1.32, { butikk: 1 }); else if (K.fl & PORT) rad(K.bw, 0, 0, 1.45, 0, 1.45, { port: 1 });
  for (let i = 0; i < K.nf; i++) rad(K.bw, i, K.v0 + i * K.fh, K.my, K.X, K.Y, { sp: K.fl & SPREDT });
  if (w.du >= 0 && !but) ut.push({ u: w.du, v: 1.12, X: .52, Y: 1.08, dor: true, port: false, butikk: false, balk: false, fi: 0, bi: 0, bw: K.bw, h1: .5, h2: .5, gulv: 0 }); return ut;
}
// ---- pynt: det som stikker ut fra veggene ----
const KOBBER = [.17, .075, .040], SVART = [.012, .012, .014], GLASS = [.05, .06, .065], RODT = [.42, .022, .030], HVIT = [.74, .73, .69], SNO = [.86, .89, .94], LYSRUTE = [.30, .235, .15], STAL = [.30, .31, .32], TRE = [.40, .25, .11];
const retn = w => (Math.atan2(w.nx, -w.nz) * 180 / Math.PI + 360) % 360, avv = (a, b) => Math.abs((a - b + 540) % 360 - 180);
/** Veggen som vender mot retning r og er nærmest lengden L. */
const vegg = (b, r, L) => b.W.filter(w => avv(retn(w), r) < 14).sort((a, c) => Math.abs(a.L - L) - Math.abs(c.L - L))[0];
const pkt = (w, u, v, d) => [w.x + w.tx * u + w.nx * d, w.y + v, w.z + w.tz * u + w.nz * d];
/** Strek på veggen fra (u0,v0) til (u1,v1), med tykkelse t. */
function strek(N, w, u0, v0, u1, v1, t, d, col, ty = 0) { const l = Math.hypot(u1 - u0, v1 - v0) || 1, a = (v1 - v0) / l * t / 2, c = (u1 - u0) / l * t / 2, e = [(u1 - u0) / l * t / 2, (v1 - v0) / l * t / 2], K = [[u0 - e[0] + a, v0 - e[1] - c], [u1 + e[0] + a, v1 + e[1] - c], [u1 + e[0] - a, v1 + e[1] + c], [u0 - e[0] - a, v0 - e[1] + c]]; N.flate(K.map(p => pkt(w, p[0], p[1], d)), [w.nx, 0, w.nz], col, ty); for (let i = 0; i < 4; i++) { const p = K[i], q = K[(i + 1) % 4], m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, un = (q[1] - p[1]) / m, vn = -(q[0] - p[0]) / m; N.flate([pkt(w, p[0], p[1], 0), pkt(w, q[0], q[1], 0), pkt(w, q[0], q[1], d), pkt(w, p[0], p[1], d)], [w.tx * un, vn, w.tz * un], col, ty); } }
const BOK = { T: [[0, 1, 1, 1], [.5, 1, .5, 0]], I: [[.5, 0, .5, 1]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], G: [[1, .85, .7, 1], [.7, 1, .3, 1], [.3, 1, 0, .7], [0, .7, 0, .3], [0, .3, .3, 0], [.3, 0, 1, 0], [1, 0, 1, .48], [1, .48, .6, .48]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5]], U: [[0, 1, 0, .25], [0, .25, .25, 0], [.25, 0, .75, 0], [.75, 0, 1, .25], [1, .25, 1, 1]], S: [[1, .88, .75, 1], [.75, 1, .25, 1], [.25, 1, 0, .78], [0, .78, .25, .54], [.25, .54, .75, .48], [.75, .48, 1, .24], [1, .24, .75, 0], [.75, 0, .2, 0], [.2, 0, 0, .12]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, .5, .82, .5], [0, 0, 1, 0]], O: [[.28, 0, .72, 0], [.72, 0, 1, .28], [1, .28, 1, .72], [1, .72, .72, 1], [.72, 1, .28, 1], [.28, 1, 0, .72], [0, .72, 0, .28], [0, .28, .28, 0]], R: [[0, 0, 0, 1], [0, 1, .75, 1], [.75, 1, 1, .82], [1, .82, 1, .66], [1, .66, .75, .48], [.75, .48, 0, .48], [.55, .48, 1, 0]], D: [[0, 0, 0, 1], [0, 1, .6, 1], [.6, 1, 1, .7], [1, .7, 1, .3], [1, .3, .6, 0], [.6, 0, 0, 0]], L: [[0, 1, 0, 0], [0, 0, .9, 0]], A: [[0, 0, .5, 1], [.5, 1, 1, 0], [.2, .36, .8, .36]], C: [[1, .82, .72, 1], [.72, 1, .28, 1], [.28, 1, 0, .72], [0, .72, 0, .28], [0, .28, .28, 0], [.28, 0, .72, 0], [.72, 0, 1, .18]], M: [[0, 0, 0, 1], [0, 1, .5, .35], [.5, .35, 1, 1], [1, 1, 1, 0]], P: [[0, 0, 0, 1], [0, 1, .75, 1], [.75, 1, 1, .8], [1, .8, 1, .66], [1, .66, .75, .46], [.75, .46, 0, .46]], J: [[.8, 1, .8, .25], [.8, .25, .55, 0], [.55, 0, .25, 0], [.25, 0, 0, .22]] };
/** Bokstaver av metall. ned: loddrett, én under den andre. */
function tekst(N, w, t, u, v, h, { ned = 0, col = SVART, ty = 0, d = .09 } = {}) { const b = h * .62; let x = u, y = v; for (const c of t) { for (const [a, e, f, g] of BOK[c] || []) strek(N, w, x + a * b, y + e * h, x + f * b, y + g * h, h * .135, d, col, ty); if (ned) y -= h * 1.52; else x += c === ' ' ? h * .55 : c === 'I' ? h * .62 : h * .92; } }
const bredde = (t, h) => [...t].reduce((a, c) => a + (c === ' ' ? .55 : c === 'I' ? .62 : .92) * h, 0) - h * .3;
/** Kvist med gavl på taket over veggen. */
function kvist(N, w, u0, u1, v0, h, ny, dyb, vegger, ramme) { const m = (u0 + u1) / 2, F = (u, v, d) => pkt(w, u, v, d), n = [w.nx, 0, w.nz], s = .28; N.flate([F(u0, v0, -.05), F(u1, v0, -.05), F(u1, v0 + h, -.05), F(m, v0 + ny, -.05), F(u0, v0 + h, -.05)], n, vegger, 0); N.kasse(w, u0 + .25, u1 - .25, v0 + .25, v0 + h - .05, -.06, .0, ramme, 0, 31); const k = Math.max(2, Math.round((u1 - u0 - .7) / 1.1)), b = (u1 - u0 - .7) / k; for (let i = 0; i < k; i++) N.kasse(w, u0 + .35 + i * b + .05, u0 + .35 + (i + 1) * b - .05, v0 + .36, v0 + h - .16, 0, .012, i % 3 === 1 ? LYSRUTE : GLASS, i % 3 === 1 ? 3 : 5, 1);
  for (const [a, sg] of [[u0, -1], [u1, 1]]) N.flate(sg < 0 ? [F(a, v0, -dyb), F(a, v0, -.05), F(a, v0 + h, -.05), F(a, v0 + h, -dyb)] : [F(a, v0, -.05), F(a, v0, -dyb), F(a, v0 + h, -dyb), F(a, v0 + h, -.05)], [w.tx * sg, 0, w.tz * sg], vegger, 0);
  for (const sg of [-1, 1]) { const a = sg < 0 ? u0 - s : u1 + s, y = v0 + h - (ny - h) * s / (m - u0), L = Math.hypot(m - u0, ny - h), nn = [w.tx * sg * (ny - h) / L, (m - u0) / L, w.tz * sg * (ny - h) / L]; for (const [o, c, ty, r] of [[.16, SNO, 1, 1], [0, HVIT, 0, -1]]) { const P = [F(a, y + o, .32), F(m, v0 + ny + o, .32), F(m, v0 + ny + o, -dyb), F(a, y + o, -dyb)]; N.flate((sg < 0) === (r > 0) ? P : P.reverse(), nn.map(q => q * r), c, ty); } strek(N, { ...w, x: w.x + w.nx * .3, z: w.z + w.nz * .3 }, a, y + .06, m, v0 + ny + .06, .24, .04, HVIT, 0); } }
/** Glasspyramide eller spisst tak over et punkt. */
function kjegle(N, x, y, z, r, h, k, col, ty, rib, fase = 0) { const P = i => [x + Math.cos(i / k * 6.28318 + fase) * r, y, z + Math.sin(i / k * 6.28318 + fase) * r], T = [x, y + h, z]; for (let i = 0; i < k; i++) { const a = P(i), b = P(i + 1), m = (i + .5) / k * 6.28318 + fase, l = Math.hypot(r, h); N.flate([b, a, T], [Math.cos(m) * h / l, r / l, Math.sin(m) * h / l], col, ty); if (rib) { N.stav(a, T, .05, .035, rib, 4); N.stav(a, b, .06, .06, rib, 4); N.stav([(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2], T, .03, .02, rib, 4); } } }
const PYNT = {
  tinghus(N, b, lys) {
    const w = vegg(b, 83, 9.3), a = vegg(b, 83, 16.2), k = (...q) => N.kasse(w, ...q); if (!w || !a) return;
    k(1.7, 4.4, 3.7, w.t0 - .15, 0, .10, KOBBER, 4); for (let i = 0; i < 4; i++) { const v = 4.35 + i * 3.2; for (const [p, q] of [[1.86, 3.02], [3.08, 4.24]]) k(p, q, v, v + 2.35, .10, .125, i === 1 || i === 3 ? LYSRUTE : GLASS, i === 1 || i === 3 ? 3 : 5, 1); }
    const T = new Date(), m = T.getMinutes() / 60, t = (T.getHours() % 12 + m) / 12, cu = 6.95, cv = 12.9; for (let i = 0; i < 12; i++) { const g = i / 12 * 6.28318, s = Math.sin(g), c = Math.cos(g); strek(N, w, cu + s * 1.02, cv + c * 1.02, cu + s * 1.30, cv + c * 1.30, .13, .10, SVART); } for (const [g, l, y] of [[t, .72, .15], [m, 1.08, .10]]) strek(N, w, cu, cv, cu + Math.sin(g * 6.28318) * l, cv + Math.cos(g * 6.28318) * l, y, .13, SVART);
    tekst(N, w, 'TINGHUSET', 4.95, 9.5, .44, { ned: 1 }); k(.7, 6.4, 3.25, 3.55, 0, 2.3, KOBBER, 4); k(.72, 6.38, 3.55, 3.72, 0, 2.28, SNO, 1); for (const u of [.85, 6.15]) k(u, u + .12, -1, 3.25, 2.0, 2.12, KOBBER, 4); k(1.7, 4.4, 0, 2.7, 0, .05, SVART, 4); for (let i = 0; i < 4; i++) k(1.78 + i * .65, 1.78 + i * .65 + .57, .1, 2.6, .05, .06, [.50, .37, .22], 3, 1);
    const p = pkt(w, 3.2, 2.9, 1.3), q = pkt(w, 6, 9, 5); lys.push({ x: p[0], y: p[1], z: p[2], f: [1, .8, .55], i: 26, r: 11 }, { x: q[0], y: q[1], z: q[2], f: [1, .9, .75], i: 60, r: 14 });
    const h = a.t0; N.kasse(a, -.02, a.L + .02, h - 3.6, h - .1, 0, .07, KOBBER, 4); for (let i = 0; i < 6; i++) { const u = .7 + i * 2.55; if (i !== 4) N.kasse(a, u, u + 1.5, h - 3.1, h - .75, .07, .10, i % 2 ? LYSRUTE : GLASS, i % 2 ? 3 : 5, 1); }
  },
  campus(N, b, lys) { const w = vegg(b, 172, 26.2), k = (...q) => N.kasse(w, ...q); if (!w) return; const [a, c] = [9.5, 19], h = w.t0; for (const [p, q] of [[a, a + 1.5], [c - 1.5, c]]) k(p, q, 0, h + .3, 0, 1.5, TRE, 0); k(a, c, h - 2.2, h + .3, 0, 1.5, TRE, 0); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const u = a + 1.55 + i * 1.6, l = (i + j * 2) % 3 === 0 || j === 0; k(u, u + 1.52, .1 + j * 2.95, .1 + j * 2.95 + 2.8, .03, .06, l ? LYSRUTE : GLASS, l ? 3 : 5, 1); } tekst(N, w, 'CAMPUS HELGELAND', 7.6, 13.6, .42, { ned: 1 }); const p = pkt(w, 14, 3, 2.5); lys.push({ x: p[0], y: p[1], z: p[2], f: [1, .85, .62], i: 40, r: 14 }); },
  kino(N, b, lys) { const w = vegg(b, 262, 5.2), n = vegg(b, 351, 69.7); if (!w || !n) return; N.kasse(w, -.1, w.L + .1, 3.55, 4.05, -.1, .5, [.33, .31, .26], 0); for (const [q, L] of [[w, w.L], [n, n.L]]) N.kasse(q, -.1, L + .1, q.t0 - .55, q.t0 + .05, -.02, .30, [.40, .38, .33], 0); N.kasse(n, 24, 41, 5.3, 6.05, 0, 1.6, HVIT, 0); for (const v of [5.45, 5.72]) N.kasse(n, 24, 41, v, v + .1, 1.6, 1.62, RODT, 0, 1); for (let u = 25; u < 41; u += 3) { const p = pkt(n, u, 4.9, 1.3); lys.push({ x: p[0], y: p[1], z: p[2], f: [1, .78, .52], i: 14, r: 9 }); } },
  teater(N, b, lys) { const s = vegg(b, 172, 31), v = vegg(b, 262, 20); if (s) { const h = .72, t = 'NORDLAND TEATER'; tekst(N, s, t, s.L - 2 - bredde(t, h), 7.55, h, { col: [.03, .03, .035], d: .12 }); N.kasse(s, 0, s.L, 3.1, 3.55, 0, .04, SVART, 0); const p = pkt(s, s.L - 7, 6.4, 3.5); lys.push({ x: p[0], y: p[1], z: p[2], f: [.8, .85, 1], i: 46, r: 13 }); } if (v) { const k = (...q) => N.kasse(v, ...q); k(1, 6.6, 3.9, 4.15, 0, 1.5, RODT, 0); k(1, 6.6, 6.45, 6.7, 0, 1.5, RODT, 0); k(1, 1.25, 4.15, 6.45, 0, 1.5, RODT, 0); k(6.35, 6.6, 4.15, 6.45, 0, 1.5, RODT, 0); for (let i = 0; i < 3; i++) k(1.3 + i * 1.7, 2.92 + i * 1.7, 4.2, 6.4, .9, .93, LYSRUTE, 3, 1); k(0, v.L, 3.1, 3.55, 0, .04, SVART, 0); } },
  jernb4(N, b, lys) {
    const V = vegg(b, 352, 18), T = vegg(b, 351, 3.8), H = vegg(b, 351, 11.2); if (!V || !T || !H) return; for (let i = 0; i < 3; i++) kvist(N, V, .7 + i * 5.6, 6.1 + i * 5.6, V.t0 - .1, 1.25, 2.35, 4.5, HVIT, RODT); kvist(N, H, 3.2, 9.2, H.t0 - .1, 1.45, 2.8, 4.5, HVIT, RODT);
    const k = (...q) => N.kasse(T, ...q), h = 15.4; k(-.1, T.L + .1, 0, h, -3, .45, HVIT, 0); k(.25, 1.75, 3.2, h - .5, .45, .48, GLASS, 5, 1); for (let i = 0; i < 9; i++) k(.25, 1.75, 3.2 + i * 1.35, 3.28 + i * 1.35, .48, .51, SVART, 4); k(-.5, T.L + .5, h, h + .18, -3.3, .85, [.05, .05, .055], 4); k(-.48, T.L + .48, h + .18, h + .42, -3.28, .83, SNO, 1);
    const g = { ...T, x: T.x + T.nx * .45, z: T.z + T.nz * .45 }; N.kasse(g, .2, 4.6, 2.75, 2.95, 0, 2.6, [.05, .05, .055], 4); N.kasse(g, .22, 4.58, 2.95, 3.2, 0, 2.58, SNO, 1); for (const u of [.35, 4.3]) N.kasse(g, u, u + .14, -.6, 2.75, 2.3, 2.44, HVIT, 0); for (let i = 0; i < 3; i++) N.kasse(g, .5 + i * 1.3, 1.65 + i * 1.3, .1, 2.45, .02, .05, i === 1 ? LYSRUTE : RODT, i === 1 ? 3 : 0, 1); const p = pkt(g, 2.3, 2.5, 1.4); lys.push({ x: p[0], y: p[1], z: p[2], f: [1, .8, .55], i: 22, r: 10 });
  },
  stasjon(N, b, lys) {
    const [x, z] = b.c, y = b.g + 7; for (const w of b.W) { N.kasse(w, -.35, w.L + .35, w.t0 - .1, w.t0 + .28, -.6, .75, [.10, .10, .105], 4); N.kasse(w, -.3, w.L + .3, w.t0 + .28, w.t0 + .48, -.6, .72, SNO, 1); }
    kjegle(N, x, y + .1, z, 6.2, .9, 8, SNO, 1, null, .39); kjegle(N, x, y + .75, z, 5.2, 3.9, 8, [.085, .105, .115], 3, [.42, .44, .45], .39);
    for (const r of [80, 260]) { const w = vegg(b, r, 11.2), m = w.L / 2, k = (...q) => N.kasse(w, ...q); k(m - 3, m + 3, 2.75, 6.2, 0, .9, [.215, .105, .078], 0); for (const s of [-1, 1]) k(m + s * 2.75 - .28, m + s * 2.75 + .28, 0, 2.75, 0, .9, [.215, .105, .078], 0); for (let i = 0; i < 4; i++) k(m - 2.4 + i * 1.2 + .05, m - 1.2 + i * 1.2 - .05, .1, 2.6, .05, .08, LYSRUTE, 3, 1); const p = pkt(w, m, 2.6, 2.2); lys.push({ x: p[0], y: p[1], z: p[2], f: [1, .82, .58], i: 38, r: 13 }); }
  },
  amfi(N, b) { const W = b.W.filter(w => avv(retn(w), 256) < 12 && w.L > 6); for (const w of W) { for (const u of [.4, w.L - .4]) { const a = pkt(w, u, w.t0 - .4, .1), c = [a[0], a[1] + 4.6, a[2]]; N.stav(a, c, .09, .05, RODT, 4); N.stav([c[0], c[1] - .3, c[2]], pkt(w, u < 1 ? 3 : w.L - 3, w.t0, 0), .018, .018, RODT, 4); } } },
  bakeriPipe(N, b) { const [x, z] = b.c; for (const o of [-7, 3]) N.kasse({ x: x + o * .33, y: b.g, z: z + o * -.94, tx: 1, tz: 0, nx: 0, nz: 1 }, -.4, .4, 11.5, 14.6, -.4, .4, [.42, .40, .36], 0); },
  paviljong(N, b, lys) {   // den hvite musikkpaviljongen foran Bakeribygget
    const [x, z] = b.c, y = b.g, R = 2.75, P = (i, r, h) => [x + Math.cos(i / 8 * 6.28318 + .39) * r, y + h, z + Math.sin(i / 8 * 6.28318 + .39) * r]; for (let i = 0; i < 8; i++) { const a = P(i, R, 0), c = P(i + 1, R, 0), m = (i + .5) / 8 * 6.28318 + .39, n = [Math.cos(m), 0, Math.sin(m)], f = (h0, h1, col, ty, r = 1) => N.flate([[c[0], y + h0, c[2]], [a[0], y + h0, a[2]], [a[0], y + h1, a[2]], [c[0], y + h1, c[2]]], n, col, ty); f(-.6, .95, [.62, .60, .55], 0); f(3.35, 3.65, HVIT, 0); N.flate([P(i, R, .96), P(i + 1, R, .96), [x, y + .96, z]].reverse(), [0, 1, 0], [.45, .40, .33], 0); N.stav(P(i, R - .1, .9), P(i, R - .1, 3.4), .075, .075, HVIT, 0); if (i !== 4) { N.stav(P(i, R - .1, 1.85), P(i + 1, R - .1, 1.85), .045, .045, HVIT, 0); for (let j = 1; j < 6; j++) { const l = (q, e) => q[0].map((v, o) => v + (q[1][o] - v) * e), lo = l([P(i, R - .1, .95), P(i + 1, R - .1, .95)], j / 6); N.stav(lo, [lo[0], lo[1] + .88, lo[2]], .022, .022, HVIT, 0); } } }
    kjegle(N, x, y + 3.6, z, 3.35, 1.5, 8, SNO, 1, null, .39); kjegle(N, x, y + 4.6, z, 1.35, 1.9, 8, [.12, .10, .085], 0, null, .39); N.stav([x, y + 6.3, z], [x, y + 7.3, z], .04, .02, STAL, 4); lys.push({ x, y: y + 3, z, f: [1, .74, .46], i: 26, r: 11 });
  },
};
/** c: midten av bygget i bygg.json. v: [himmelretning, slingring, oppskrift, evt. lengde], første treff gjelder. dor: retning døra vender. */
const B = [
  { c: [-230.96, 193.13], v: [[83, 12, 'tingBlank', 9.3], [83, 12, 'tingHvit', 16.2]], std: 'tingTegl', pynt: 'tinghus' },
  { c: [-209.92, 142.45], v: [[172, 12, 'campusTre', 26.2]], std: 'campusGraa', pynt: 'campus' },
  { c: [-128.33, 175.74], v: [], std: 'radhus' },
  { c: [-111.65, 221.4], v: [[351, 6, 'kinoGlass', 69.7], [262, 6, 'kinoEnde', 5.2], [81, 6, 'kinoEnde', 5.2]], std: 'kinoVegg', pynt: 'kino' },
  { c: [-115.36, 278.23], v: [[172, 20, 'teaterBlaa'], [262, 20, 'teaterBlaa']], std: 'teaterGraa', pynt: 'teater' },
  { c: [-397.02, 263.21], v: [], std: 'jernb4', lav: 'jernb4Lav', pynt: 'jernb4' },
  { c: [-349.66, 191.38], v: [], std: 'amfiBoks', pynt: 'amfi' }, { c: [-327.12, 276.29], v: [], std: 'amfiHvit' }, { c: [-272.99, 202.36], v: [], std: 'bank' },
  { c: [-421.04, 350.04], v: [], std: 'stasjon', pynt: 'stasjon' }, { c: [-420.79, 67.41], v: [], std: 'hoyblokk', lav: 'hoyblokkLav' }, { c: [-393.13, -11.52], v: [], std: 'tobias', dor: 80 },
  { c: [-281.57, 88.78], v: [], std: 'ranheim3' }, { c: [-245.72, 90.43], v: [], std: 'ranheim4' }, { c: [-199.24, 81.63], v: [], std: 'hvitPanel', dor: 260 },
  { c: [-485.6, -134.16], v: [], std: 'strand13', pipe: 1, dor: 82 }, { c: [-489.54, -171.75], v: [], std: 'strand15', pipe: 1, dor: 82 },
  { c: [-679, -175.06], v: [], std: 'midtre4' }, { c: [-664.22, -256.21], v: [], std: 'midtre12' }, { c: [-691.08, -235.78], v: [], std: 'midtre12' }, { c: [-604.14, -222.47], v: [], std: 'midtre14' },
  { c: [-532.84, 53.12], v: [], std: 'bakeri', dor: 251, pynt: 'bakeriPipe' }, { c: [-267.91, 145.39], v: [], std: 'nav', dor: 262 }, { c: [-552.71, 40.33], usynlig: 1, pynt: 'paviljong' },
];
export const kjent = b => { const k = B.find(q => Math.abs(q.c[0] - b.c[0]) < .6 && Math.abs(q.c[1] - b.c[1]) < .6); return k || (b.i ? industri(b) : null); };
const industri = b => { const x = b.c[0], s = Math.abs(Math.sin(x * 12.9 + b.c[1] * 78.2) * 43758.5) % 1; return { std: b.a > 20000 ? (x > 1300 ? 'indBlaa' : x > 1100 ? 'indMork' : 'indRust') : b.a > 5000 ? 'indGraa' : ['indGraa', 'indMork', 'indBlaa', 'indRust', 'indGraa'][Math.floor(s * 5)], lav: 'indLav', v: [] }; };
/** Oppskriften for en vegg. maks: høyden på bygget, så lave fløyer kan få sin egen. */
export function veggtype(k, r, L, h) { if (k.usynlig) return null; if (k.lav && h < 7) return O[k.lav]; for (const [a, t, n, l] of k.v) if (avv(a, r) <= t && (!l || Math.abs(l - L) < .8)) return O[n]; return O[k.std]; }
export const retning = (nx, nz) => (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360, likt = (a, b, t = 14) => avv(a, b) < t;
export const pynt = (k, N, b, lys) => PYNT[k.pynt]?.(N, b, lys);
/** De gamle trehusene på Moholmen er røde, oker, gule, hvite og grønne. Gir frøet som velger den fargen. */
export const moholmen = (b, s) => { const [x, z] = b.c; return b.s === 0 && x > -660 && x < -535 && z > 30 && z < 125 ? ([2, 3, 11, 7, 2, 10, 3, 9][Math.floor(s * 8)] + .15 + .7 * (s * 97 % 1)) / 12 : s; };
/** Lyktestolper med tre kuler, som i gågata og parken ved Amfi. */
export const KULER = [[-156, 203.5], [-172, 219], [-186, 222.4], [-201, 223], [-216, 224.6], [-231, 220.5], [-246, 228], [-262, 231], [-278, 233], [-294, 235.4], [-394, 232], [-404, 214], [-388, 214], [-409, 248], [-212, 184], [-206, 197]].map(([x, z]) => [x, z, 4.1, 0, 3]);
export const SKILT = [['Mo stasjon', -408.0 + 1.05, 347.5, 3.99 + 4.7, 80, 3.6, '#16357a', '#fff'], ['Mo i Rana', -434.1 - 1.05, 352.5, 3.99 + 4.7, 260, 3.6, '#16357a', '#fff']].map(([t, x, z, y, r, ...o]) => [t, x, z, y, (r + 180) * Math.PI / 180, ...o]);
