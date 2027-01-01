// Fjellhallen under Nasjonalbiblioteket: alle faste flater i meter. Seks robotkraner og kasser uten fast plass er ekte; rommet, målene og innredningen har jeg tegnet selv.
// x mot høyre og z mot døra, sett fra døra og innover. Brukes av spillet og av verktoy/bak_rom.js.
import { Form } from './form.js';
export const HALL = { X: 11, Z: 11, Z1: -54, V: 14.2, B: 4.8, dor: [-7.4, 11], pult: [1.3, 5.15], krakk: [-.9, 6.1], bane: [4.42, -1.5, 3.05], grind: 5.5 };
/** Reolene: første kasse står ved z = Z0, kassene er KB brede og KH høye med alt rundt, og det er KOL × RAD av dem på hver side. */
export const REOL = { Z0: -2.2, Y0: .34, KB: .80, KH: .40, KOL: 60, RAD: 38, D: .72 };
/** Toppen av reolene. */ export const TOPP = REOL.Y0 + REOL.RAD * REOL.KH;
const { X, Z, Z1, V, B, dor: DOR } = HALL, { Z0, Y0, KB, KH, KOL, RAD } = REOL, RL = KOL * KB, RH = RAD * KH;
/** Reolflatene: { x, n: retningen den vender, g: gangen den hører til }. Den siste er den spilleren styrer krana langs. */
export const FLATER = [], GANGER = [-9.375, -6.625, -3.875, -1.125, 1.625, 4.42];
const BLOKK = [[-10.7, -10.0], [-8.75, -7.25], [-6.0, -4.5], [-3.25, -1.75], [-.5, 1.0], [2.25, 3.75]];
BLOKK.forEach(([a, b], i) => { if (i) FLATER.push({ x: a, n: -1, g: i - 1 }); FLATER.push({ x: b, n: 1, g: i }); });
export const ALBEDO = { berg: [.34, .33, .32], gulv: [.36, .37, .37], betong: [.46, .45, .43], reol: [.26, .27, .28], gavl: [.20, .21, .22], staal: [.42, .43, .44], gul: [.62, .44, .04], sort: [.03, .03, .032], lampe: [.8, .8, .8], lampe2: [.8, .8, .8], list: [.8, .8, .8], pult: [.50, .46, .40], bein: [.10, .10, .11], dor: [.30, .33, .35], skilt: [.10, .14, .20], nodskilt: [.1, .4, .2], skjerm: [.03, .04, .05], kanal: [.50, .51, .52], matte: [.05, .05, .055], tavle: [.5, .5, .48], skap: [.34, .37, .40], rod: [.45, .03, .02], tre: [.42, .30, .18], rulle: [.40, .41, .42], nummer: [.5, .4, .1], bok: [.25, .2, .15] };
export const LYS = [], KALD = [.86, .95, 1], VARM = [1, .84, .62];
const l = (p, k, r, f = KALD, o = {}) => LYS.push({ p, e: f.map(q => q * k), r, ...o }), NED = { d: [0, -1, 0], c0: .75, c1: .12 };
/** Lampene over gangveien, pendlene over kontrollplassen og lyslistene øverst i gangene. */
export const HOYE = [-6, -17, -28, -39, -50].map(z => [8.1, 12.2, z]), PENDLER = [[-5.6, 6.2, 4.6], [-.2, 6.2, 4.6], [4.6, 6.2, 5.6], [8.8, 6.2, 4.6]], SOKLER = [];
for (const [x, y, z] of HOYE) l([x, y - .12, z], 120, .28, KALD, NED);
for (const [x, y, z] of PENDLER) l([x, y - .30, z], 105, .16, VARM, { d: [0, -1, 0], c0: .70, c1: .05 });
for (const g of GANGER) for (let z = -4.2; z > -50; z -= 6.4) l([g, TOPP + .95, z], g > 4 ? 11 : 36, .22, KALD, { d: [0, -1, 0], c0: .35, c1: -.3 });
// lys på endene av reolene, så tallene og gangene synes fra pulten
for (const x of [-8, -2.4, 3]) l([x, 9.4, 3.2], 95, .14, [1, .90, .74], { d: [0, -.25, -1], c0: .5, c1: -.1 });
for (let z = -3; z > -53; z -= 5) { SOKLER.push([10.68, .16, z]); l([10.60, .34, z], 4.6, .07, [1, .80, .55], { d: [.25, 1, 0], c0: .4, c1: -.5 }); }
l([1.3, 1.25, 3.95], .55, .22, [.55, .80, 1]); l([DOR[0], 2.9, 10.5], .5, .1, [.25, 1, .5]); l([-10, .5, 8.5], 2.4, .06, [1, .80, .55], { d: [-.3, 1, 0], c0: .4, c1: -.5 });
export const HINDER = [], KLOSS = [], STOLPER = [], NETT = [];
/** Jevn, tilfeldig ruhet, lik hver gang. */
const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) >>> 0; h = Math.imul(h ^ h >>> 13, 1274126177) >>> 0; return ((h ^ h >>> 16) & 65535) / 65535; }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
/** Hvelvet: s går fra høyre gulv, opp, over og ned til venstre gulv. Gir punktet og hvor langt det er langs veggen. */
const BUE = 2 * V + 27.4, PO = 2.6, hvelv = s => { const d = s * BUE; if (d < V) return [X, d]; if (d > BUE - V) return [-X, BUE - d]; const a = (d - V) / (BUE - 2 * V) * Math.PI; const c = Math.cos(a), r = (Math.abs(c) ** PO + Math.sin(a) ** PO) ** (-1 / PO); return [c * r * X, V + Math.sin(a) * r * B]; };
const bukt = (z, d) => (vn(z * .30 + 7, d * .30) - .5) * 1.1 + (vn(z * .95, d * .95 + 31) - .5) * .42 + (vn(z * 2.3 + 3, d * 2.3) - .5) * .12;
export function bygg() {
  const F = new Form(7), K = (...a) => F.kasse(...a); HINDER.length = KLOSS.length = STOLPER.length = NETT.length = 0;
  const klosset = (x0, z0, x1, z1, h) => { HINDER.push([x0, z0, x1, z1]); KLOSS.push([x0, 0, z0, x1, h, z1]); };
  // --- skallet: sprøytebetong på fjell, betonggulv og en støpt vegg med døra
  const skall = (z0, z1, nu, t) => F.bit('berg', nu, 58, (u, v) => { const z = z0 + u * (z1 - z0), [x, y] = hvelv(v), d = v * BUE, k = bukt(z, d) * Math.min(1, .25 + y / 2), a = y <= V ? [x > 0 ? 1 : -1, 0] : (q => [q[0], q[1]])((() => { const c = Math.sign(x) * Math.abs(x / X) ** (PO - 1) / X, d = ((y - V) / B) ** (PO - 1) / B, n = Math.hypot(c, d) || 1; return [c / n, d / n]; })()); return [x + a[0] * (k + .15), y + a[1] * (k + .15), z]; }, { t, uv: (u, v) => [z0 + u * (z1 - z0), v * BUE] });
  skall(Z1, -27, 30, 2.2); skall(-27, 0, 30, 2.4); skall(0, Z, 13, 3);
  F.bit('berg', 26, 22, (u, v) => { const x = -X - .6 + u * (2 * X + 1.2), y = v * (V + B + .6); return [x, y, Z1 - .2 + bukt(x + 90, y) * .9]; }, { t: 1.6, uv: (u, v, p) => [p[0], p[1]] });
  for (const [a, b] of [[0, -18], [-18, -36], [-36, Z1 - .8]]) F.flate('gulv', [-X - .4, 0, a], [2 * X + .8, 0, 0], [0, 0, b - a], { t: 3 }); F.flate('gulv', [-X - .4, 0, Z], [2 * X + .8, 0, 0], [0, 0, -Z], { t: 7 });
  { const [dx] = DOR, d0 = dx - 1.15, d1 = dx + 1.15, H = V + B + .6, v = (a, c, y0, y1) => F.flate('betong', [c, y0, Z], [a - c, 0, 0], [0, y1 - y0, 0], { t: 2.6 }); v(-X - .5, d0, 0, 2.5); v(d1, X + .5, 0, 2.5); v(-X - .5, X + .5, 2.5, H); K('dor', d0, 0, Z + .10, d1, 2.5, Z + .16, 'z', { fast: 1, t: 9 }); for (const [a, c, y0, y1] of [[d0, d0 + .09, 0, 2.5], [d1 - .09, d1, 0, 2.5], [d0, d1, 2.41, 2.5]]) K('staal', a, y0, Z - .03, c, y1, Z + .12, 'xXyz', { t: 6 }); F.flate('nodskilt', [dx + .36, 2.66, Z - .03], [-.72, 0, 0], [0, .30, 0], { fast: 1, t: 12 }); }
  F.flate('skilt', [8.6, 3.0, Z - .02], [-7.6, 0, 0], [0, 1.3, 0], { fast: 1, t: 5 }); K('matte', DOR[0] - 1.1, 0, 8.9, DOR[0] + 1.1, .012, Z - .05, 'YzxX', { t: 7 });
  // --- reolene: én flate per side. Kassene tegnes av js/fjell.js
  FLATER.forEach((f, i) => { const u = (a, b) => [a * RL, b * RH]; if (f.n > 0) F.flate('reol', [f.x, Y0, Z0], [0, 0, -RL], [0, RH, 0], { t: 1.7, uv: u, tag: i }); else F.flate('reol', [f.x, Y0, Z0 - RL], [0, 0, RL], [0, RH, 0], { t: 1.7, uv: u, tag: i }); });
  BLOKK.forEach(([a, b], i) => { K('gavl', a, 0, Z0 + .005, b, Y0 + RH + .1, Z0 + .01, 'Z', { t: 2.2 }); K('sort', a, 0, Z0 - RL, b, Y0, Z0, i ? 'xXZ' : 'XZ', { t: 1.6 }); K('sort', a, Y0 + RH, Z0 - RL, b, Y0 + RH + .1, Z0, i ? 'xXYZ' : 'XYZ', { t: 1.2 }); KLOSS.push([a, 0, Z0 - RL, b, Y0 + RH, Z0]); F.flate('nummer', [(a + b) / 2 - .32, 3.1, Z0 + .03], [.64, 0, 0], [0, .64, 0], { fast: 1, tag: i, t: 9 }); });
  // --- skinner i gulvet, og styreskinne i taket over hver gang
  for (const g of GANGER) { K('staal', g - .04, 0, Z0 - RL - .6, g + .04, .10, Z0 + .9, 'xXYZ', { t: 2 }); K('sort', g - .025, Y0 + RH + .35, Z0 - RL - .4, g + .025, Y0 + RH + .47, Z0 + .6, 'xXyZ', { t: 1 }); K('gul', g - .16, .0, Z0 + .9, g + .16, .34, Z0 + 1.06, 'xXZY', { t: 6 }); }
  for (const x of [-8, -2.4, 3]) { K('sort', x - .2, 9.4, 3.22, x + .2, 9.66, 3.44, 'xXyYzZ', { t: 4 }); K('sort', x - .012, 9.66, 3.3, x + .012, 18, 3.32, 'xXzZ', { t: 1 }); F.flate('lampe2', [x + .17, 9.43, 3.215], [-.34, 0, 0], [0, .2, 0], { t: 6 }); }
  for (const x of [5.95, 8.7]) K('gul', x - .04, 0, -50, x + .04, .004, -.5, 'Y', { t: 1.4 }); K('gul', -10.4, 0, .02, 5.5, .004, .10, 'Y', { t: 2 });
  for (const g of GANGER) for (let z = -4.2; z > -50; z -= 6.4) K('list', g - .05, TOPP + 1.18, z - .7, g + .05, TOPP + 1.22, z + .7, 'yxX', { t: 3 });
  // --- lampene
  for (const [x, y, z] of HOYE) { F.flate('lampe', [x - .24, y, z - .6], [.48, 0, 0], [0, 0, 1.2], { t: 4 }); K('sort', x - .26, y, z - .62, x + .26, y + .12, z + .62, 'xXzZ', { t: 3 }); for (const s of [-.5, .5]) K('sort', x - .006, y + .12, z + s, x + .006, 16.6, z + s + .012, 'xXzZ', { t: 1 }); }
  for (const [x, y, z] of PENDLER) { F.dreid('sort', x, y - .20, z, [[.34, 0], [.31, .10], [.16, .26], [.05, .34]], 18, { t: 8 }); F.dreid('sort', x, y - .20, z, [[.33, .005], [.30, .10], [.15, .25]], 18, { t: 8, snu: 1 }); F.flate('lampe2', [x - .15, y - .14, z - .15], [.30, 0, 0], [0, 0, .30], { t: 7 }); K('sort', x - .008, y + .1, z - .008, x + .008, 18, z + .008, 'xXzZ', { t: 1 }); }
  for (const [x, y, z] of SOKLER) K('sort', x - .07, 0, z - .07, x + .07, y, z + .07, 'xXzZY', { t: 7 });
  // --- kontrollplassen: pult med tre skjermer, vendt mot reolene
  { const a = -.5, b = 3.1, z0 = 3.55, z1 = 4.5; K('pult', a, .72, z0, b, .76, z1, 'xXyYzZ', { t: 10 }); for (const x of [a + .12, b - .18]) K('bein', x, 0, z0 + .1, x + .06, .72, z1 - .1, 'xXzZ', { t: 7 }); K('bein', a + .2, .30, z0 + .08, b - .2, .70, z0 + .11, 'zZ', { t: 6 }); klosset(a - .05, z0 - .05, b + .05, z1 + .02, .8);
    for (const [i, x, r] of [[0, .30, .30], [1, 1.3, 0], [2, 2.3, -.30]]) { const c = Math.cos(r), s = Math.sin(r), p = (u, y, d) => [x + u * c + d * s, y, 3.95 - u * s + d * c], q = (m, A, U, W2, o) => F.flate(m, A, [0, 1, 2].map(k => U[k] - A[k]), [0, 1, 2].map(k => W2[k] - A[k]), o); q('skjerm', p(-.44, .94, .02), p(.44, .94, .02), p(-.44, 1.45, .02), { fast: 1, tag: i, t: 9 }); q('sort', p(.46, .92, -.02), p(-.46, .92, -.02), p(.46, 1.47, -.02), { t: 6 }); q('sort', p(-.46, 1.47, .018), p(.46, 1.47, .018), p(-.46, 1.47, -.02), { t: 8 }); q('sort', p(-.46, .92, -.02), p(.46, .92, -.02), p(-.46, .92, .018), { t: 8 }); for (const [u0, u1] of [[-.46, -.44], [.44, .46]]) q('sort', p(u0, .92, .021), p(u1, .92, .021), p(u0, 1.47, .021), { t: 8 }); for (const [y0, y1] of [[.92, .94], [1.45, 1.47]]) q('sort', p(-.44, y0, .021), p(.44, y0, .021), p(-.44, y1, .021), { t: 8 }); K('sort', x - .03, .76, 3.90, x + .03, .95, 3.94, 'xXzZ', { t: 7 }); K('sort', x - .15, .76, 3.82, x + .15, .775, 4.02, 'xXzZY', { t: 7 }); } }
  // --- rullebanen: krana setter kassa her, og rullene fører den fram til pulten
  { const [x, a, b] = HALL.bane; for (const s of [-1, 1]) { K('gul', x + s * .46 - .03, .66, a, x + s * .46 + .03, .80, b, 'xXYyzZ', { t: 7 }); for (let z = a + .15; z < b; z += 1.45) { K('bein', x + s * .46 - .03, 0, z, x + s * .46 + .03, .66, z + .06, 'xXzZ', { t: 6 }); } } for (let z = a + .1; z < b - .03; z += .15) F.bit('rulle', 6, 1, (u, v) => { const q = Math.PI * (1 - u); return [x - .43 + v * .86, .725 + Math.sin(q) * .032, z + Math.cos(q) * .032]; }, { t: 6, snu: 1 }); klosset(x - .52, a, x + .52, b + .03, .95); }
  // --- gjerdet: gule stolper og netting mellom folk og kraner
  { const g = HALL.grind, stolpe = (x, z) => { K('gul', x - .035, 0, z - .035, x + .035, 2.2, z + .035, 'xXzZY', { t: 6 }); STOLPER.push([x, z]); }, felt = (x0, z0, x1, z1) => { NETT.push([x0, z0, x1, z1]); HINDER.push([Math.min(x0, x1) - .05, Math.min(z0, z1) - .05, Math.max(x0, x1) + .05, Math.max(z0, z1) + .05]); for (const y of [.12, 2.12]) x0 === x1 ? K('gul', x0 - .018, y, z0, x0 + .018, y + .035, z1, 'xXYy', { t: 4 }) : K('gul', x0, y, z0 - .018, x1, y + .035, z0 + .018, 'zZYy', { t: 4 }); };
    const xs = [-11, -8.9, -6.8, -4.7, -2.6, -.5, 1.6, 3.55]; for (let i = 0; i < xs.length; i++) { stolpe(xs[i], -.5); if (i) felt(xs[i - 1], -.5, xs[i], -.5); } felt(3.55, -.5, 3.86, -.5); stolpe(3.86, -.5); stolpe(g, -.5); felt(4.96, -.5, g, -.5); for (let z = -.5; z > -50; z -= 2.5) { stolpe(g, z - 2.5); felt(g, z, g, z - 2.5); } HINDER.push([-X, Z1, X, -52.6]); }
  // --- langs veggene: skap, hyller med filmbokser, tavle, brannslukker, kabelbru og ventilasjon
  for (let i = 0; i < 4; i++) K('skap', -10.55, 0, 1.0 + i * .82, -9.95, 2.0, 1.79 + i * .82, 'XYzZ', { t: 6 }); klosset(-X, .95, -9.9, 4.3, 2);
  K('tavle', -10.62, 1.0, 5.2, -10.56, 2.2, 7.6, 'XYyzZ', { t: 8 }); K('rod', 10.20, .55, 8.6, 10.38, 1.08, 8.78, 'xXzZY', { t: 9 }); K('staal', 10.18, .50, 8.56, 10.42, .55, 8.82, 'xXzZyY', { t: 7 });
  { const x0 = 9.0, x1 = 10.1, a = 1.2, b = 6.6; for (const y of [.12, .62, 1.12, 1.62, 2.12]) K('staal', x0, y, a, x1, y + .03, b, 'xYyzZ', { t: 7 }); for (const z of [a, (a + b) / 2, b]) for (const x of [x0, x1 - .05]) K('bein', x, 0, z - .025, x + .05, 2.2, z + .025, 'xXzZ', { t: 6 }); klosset(x0 - .05, a - .05, X, b + .05, 2.2); }
  F.bit('kanal', 16, 1, (u, v) => { const a = -u * 6.283185; return [9.35 + Math.cos(a) * .55, 14.3 + Math.sin(a) * .55, Z - v * (Z - Z1 - 1)]; }, { t: 1.5, uv: (u, v) => [u * 3.45, v * 64] });
  for (let z = -52; z < 10; z += 6) K('sort', 9.33, 14.85, z, 9.37, 17, z + .04, 'xXzZ', { t: 1 }); K('staal', 7.0, 15.0, Z1 + .5, 7.5, 15.05, Z, 'yYxX', { t: 1.2 });
  // pulten til nattevakta: benk med kaffe, og en pall med bokser
  K('tre', -3.9, .70, 9.2, -1.7, .74, 10.0, 'xXyYzZ', { t: 10 }); for (const x of [-3.85, -1.79]) for (const z of [9.25, 9.92]) K('bein', x, 0, z, x + .04, .70, z + .04, 'xXzZ', { t: 6 }); klosset(-3.95, 9.15, -1.65, 10.1, .8);
  for (let i = 0; i < 3; i++) K('tre', 6.2, .0 + i * .001, 7.9 + i * .5, 7.4, .10, 8.0 + i * .5, 'xXzZ', { t: 6 }); K('tre', 6.2, .10, 7.9, 7.4, .13, 9.1, 'xXYzZ', { t: 7 }); klosset(6.15, 7.85, 7.45, 9.15, 1);
  return F;
}
export const innenfor = (q, m) => { q.x = Math.max(-10.55 + m, Math.min(10.25 - m, q.x)); q.z = Math.max(-52.4 + m, Math.min(Z + .3, q.z)); if (q.z > Z - .12 - m && Math.abs(q.x - DOR[0]) > 1.0 - m) q.z = Z - .12 - m; };
/** Midten av en kasse på flaten spilleren styrer langs: hvor langt inn i hallen (u) og hvor høyt (y). */
export const kassePos = (k, r) => [(k + .5) * KB, Y0 + (r + .5) * KH];
