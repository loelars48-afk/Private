// Pizzeriaen innvendig: alle faste flater som kasser i meter. Brukes både av spillet og av verktoy/bak_pizza.js, som regner ut lyset.
// x mot høyre sett fra døra, z mot gata, y opp. Innredningen er funnet på.
export const ROM = { x0: -3.6, x1: 3.6, z0: -3.7, z1: 4.4, h: 2.9, dor: [.4, 1.4], disk: -.6 };
/** Hvor mye lys hvert materiale kaster tilbake (til lysberegningen). */
export const ALBEDO = { gulv: [.15, .14, .13], tak: [.78, .77, .74], flis: [.74, .73, .70], vegg: [.205, .031, .019], tre: [.40, .25, .13], spiler: [.30, .185, .095], stein: [.05, .05, .055], staal: [.42, .42, .43], svart: [.03, .03, .032], hvit: [.72, .70, .66], eske: [.72, .68, .60], roed: [.50, .03, .02], matte: [.03, .03, .032], sekk: [.62, .52, .38], bilde: [.3, .2, .12], lys: [0, 0, 0], skjerm: [.02, .02, .02], kjol: [.05, .05, .05], rute: [.03, .03, .03], glo: [.02, .01, .01] };
export const KASSER = []; const k = (m, x0, y0, z0, x1, y1, z1, f = 'xXyYzZ', e = null, o = {}) => KASSER.push({ m, p: [x0, y0, z0, x1, y1, z1], f, e, ...o }), { x0, x1, z0, z1, h } = ROM;
// skall
k('gulv', x0, -.1, z0, x1, 0, z1, 'Y'); k('tak', x0, h, z0, x1, h + .1, z1, 'y'); k('flis', x0, 0, z0 - .1, x1, h, z0, 'Z'); k('vegg', x0 - .1, 0, z0, x0, h, z1, 'X'); k('vegg', x1, 0, z0, x1 + .1, h, z1, 'x');
k('spiler', x0, 0, -.6, x0 + .035, 1.05, z1, 'XYz'); k('spiler', x1 - .035, 0, -.6, x1, 1.05, z1, 'xYz'); k('tre', x0, 1.05, -.6, x0 + .06, 1.09, z1, 'XYyz'); k('tre', x1 - .06, 1.05, -.6, x1, 1.09, z1, 'xYyz');
k('flis', x0, 0, z0, x0 + .02, h, -1.5, 'XZ'); k('flis', x1 - .02, 0, z0, x1, h, -1.5, 'xZ');
// front mot gata: brystning, stolper, overligger, og rutene som viser gata utenfor
k('vegg', x0, 0, z1, -2.38, h, z1 + .12, 'zX'); k('vegg', -.63, 0, z1, .28, h, z1 + .12, 'zxX'); k('vegg', 1.52, 0, z1, x1, h, z1 + .12, 'zx'); k('vegg', -2.38, 0, z1, -.63, .42, z1 + .12, 'zY'); k('vegg', -2.38, 2.42, z1, -.63, h, z1 + .12, 'zy'); k('vegg', .28, 2.42, z1, 1.52, h, z1 + .12, 'zy');
k('hvit', -2.38, .42, z1 - .03, -2.31, 2.42, z1 + .10, 'zXx'); k('hvit', -.70, .42, z1 - .03, -.63, 2.42, z1 + .10, 'zxX'); k('hvit', -2.38, 2.35, z1 - .03, -.63, 2.42, z1 + .10, 'zyY'); k('hvit', -2.42, .38, z1 - .10, -.59, .47, z1 + .10, 'zyYxX');
k('svart', .28, 0, z1 - .05, .40, 2.42, z1 + .12, 'xXz'); k('svart', 1.40, 0, z1 - .05, 1.52, 2.42, z1 + .12, 'xXz'); k('svart', .40, 2.12, z1 - .05, 1.40, 2.42, z1 + .12, 'yz');
k('rute', x0, .42, z1 + .10, x1, 2.42, z1 + .12, 'z', [.05, .075, .12]); k('rute', .40, 0, z1 + .10, 1.40, .42, z1 + .12, 'z', [.05, .06, .08]); k('svart', .40, .02, z1 + .01, 1.40, .16, z1 + .05, 'zY'); k('svart', .40, .02, z1 + .01, .47, 2.12, z1 + .05, 'zX'); k('svart', 1.33, .02, z1 + .01, 1.40, 2.12, z1 + .05, 'zx'); k('staal', .50, .85, z1 - .05, .53, 1.35, z1 - .02);
k('matte', .30, 0, 3.05, 1.50, .012, 4.28, 'YzxX');
// disk med glassmonter, kasse og stabel med esker
k('spiler', -2.6, 0, -1.30, 2.4, 1.0, -.66, 'xXzZ'); k('svart', -2.6, 0, -.66, 2.4, .09, -.65, 'ZY'); k('stein', -2.66, 1.0, -1.38, 2.46, 1.05, -.58); k('spiler', 2.46, .12, -.72, 3.56, 1.0, -.68, 'zZY');
k('staal', -2.45, 1.05, -1.25, -.75, 1.09, -.72); k('svart', -2.45, 1.47, -1.25, -.75, 1.50, -.98); k('svart', -2.45, 1.09, -1.25, -2.42, 1.47, -1.22); k('svart', -.78, 1.09, -1.25, -.75, 1.47, -1.22); k('lys', -2.40, 1.455, -1.16, -.80, 1.468, -1.13, 'yZz', [30, 23, 15]);
k('svart', -.36, 1.05, -1.22, -.04, 1.09, -.94); k('svart', -.35, 1.12, -1.10, -.05, 1.36, -1.07); k('skjerm', -.33, 1.135, -1.115, -.07, 1.345, -1.10, 'z', [.6, .7, .8]); k('svart', .20, 1.05, -.92, .29, 1.085, -.76);
for (let i = 0; i < 9; i++) { const a = [.012, -.01, .02, 0, -.016, .008, .014, -.02, .004][i]; k('eske', 1.72 + a, 1.05 + i * .047, -1.24 - a, 2.12 + a, 1.095 + i * .047, -.84 - a, 'xXzZY'); }
// ovn med hette og glo
k('svart', -3.0, 0, -3.62, -.95, .82, -2.78, 'xXzZ'); k('staal', -3.04, .82, -3.68, -.91, 1.02, -2.70); k('staal', -3.0, 1.02, -3.68, -2.62, 1.46, -2.72); k('staal', -1.33, 1.02, -3.68, -.95, 1.46, -2.72); k('staal', -3.0, 1.46, -3.68, -.95, 1.84, -2.72); k('glo', -2.62, 1.02, -3.66, -1.33, 1.46, -3.50, 'Z', [7.5, 2.1, .32]); k('sekk', -2.62, 1.00, -3.5, -1.33, 1.025, -2.72, 'Y'); k('staal', -2.55, 1.84, -3.68, -1.40, h, -3.05, 'xXZ'); k('svart', -1.20, 1.55, -2.72, -1.05, 1.75, -2.705, 'Z');
// arbeidsbenk, hyller og varer
k('staal', -.70, 0, -3.62, 2.45, .86, -2.98, 'xXzZ'); k('staal', -.74, .86, -3.70, 2.49, .90, -2.92); for (const y of [1.52, 1.98]) k('staal', -.55, y, -3.70, 2.35, y + .035, -3.36);
for (const [x, z, n] of [[-.42, -3.40, 3], [.12, -3.42, 2]]) for (let i = 0; i < n; i++) k('hvit', x, .90 + i * .085, z, x + .44, .98 + i * .085, z + .32, 'xXzZY');
k('sekk', .95, .90, -3.55, 1.27, 1.33, -3.33); k('sekk', 1.31, .90, -3.57, 1.61, 1.28, -3.36); k('hvit', -.45, 1.555, -3.62, -.12, 1.80, -3.40); k('roed', -.05, 1.555, -3.62, .22, 1.74, -3.42); k('eske', 1.05, 1.555, -3.66, 1.47, 1.93, -3.38); k('eske', 1.55, 1.555, -3.66, 1.97, 1.84, -3.38); k('sekk', -.42, 2.015, -3.62, -.10, 2.32, -3.42); k('hvit', .10, 2.015, -3.63, .56, 2.25, -3.40); k('roed', .75, 2.015, -3.62, 1.10, 2.22, -3.42); k('eske', 1.40, 2.015, -3.66, 1.82, 2.36, -3.38);
// kjøleskap
k('svart', 2.70, 0, -3.66, 3.54, 2.05, -2.98); k('kjol', 2.76, .22, -2.98, 3.48, 1.84, -2.965, 'Z', [1.5, 1.75, 1.9]); k('lys', 2.76, 1.88, -2.98, 3.48, 2.00, -2.965, 'Z', [2.2, 2.4, 2.5]);
// menytavler over disken og skilt
for (const a of [-2.45, -.80, .85]) { k('svart', a - .03, 2.02, -1.60, a + 1.53, 2.62, -1.55); k('skjerm', a, 2.05, -1.55, a + 1.50, 2.59, -1.54, 'Z', [.95, .82, .62], { t: a }); k('svart', a + .3, 2.62, -1.585, a + .33, h, -1.565, 'xXzZ'); k('svart', a + 1.17, 2.62, -1.585, a + 1.20, h, -1.565, 'xXzZ'); }
// bord og krakker ved vinduet, bilder, søppelkasse
for (const [a, b] of [[-3.05, -1.95], [-1.45, -.35], [2.2, 3.2]]) { k('tre', a, 1.02, 3.35, b, 1.06, 3.95); for (const x of [a + .06, b - .10]) k('svart', x, 0, 3.63, x + .04, 1.02, 3.67, 'xXzZ'); k('svart', a + .02, 0, 3.45, a + .14, .02, 3.85, 'xXzZY'); k('svart', b - .14, 0, 3.45, b - .02, .02, 3.85, 'xXzZY'); for (const x of [a + .14, b - .46]) { k('tre', x, .68, 2.86, x + .32, .72, 3.18); for (const [p, q] of [[0, 0], [.29, 0], [0, .29], [.29, .29]]) k('svart', x + p, 0, 2.86 + q, x + p + .03, .68, 2.89 + q, 'xXzZ'); k('svart', x, .24, 2.86, x + .32, .265, 2.88); } }
k('bilde', x0, 1.45, .55, x0 + .03, 2.25, 1.75, 'XYyzZ', null, { t: 1 }); k('bilde', x0, 1.45, 2.05, x0 + .03, 2.25, 2.85, 'XYyzZ', null, { t: 2 }); k('bilde', x1 - .03, 1.45, .75, x1, 2.25, 1.95, 'xYyzZ', null, { t: 3 });
k('svart', 3.12, 0, 1.95, 3.54, .98, 2.40); k('staal', 3.20, .98, 2.02, 3.46, .985, 2.33, 'Y');
// lys: paneler på kjøkkenet, spotter i taket og pendler over bordene (pendlene tegnes som kuler)
for (const x of [-2.4, -.2, 2.0]) k('lys', x, h - .012, -2.75, x + .9, h, -2.45, 'y', [17, 15.8, 13.5]); for (const x of [-2.7, -.9, .9, 2.7]) for (const z of [-.25, 1.55]) k('lys', x - .10, h - .012, z - .10, x + .10, h, z + .10, 'y', [68, 50, 31]);
export const PENDLER = [-2.5, -.9, 2.7].map(x => [x, 1.98, 3.65]); for (const [x, y, z] of PENDLER) k('lampe', x - .085, y - .085, z - .085, x + .085, y + .085, z + .085, 'xXyYzZ', [17, 11.5, 6.2], { skjult: 1 });
/** Hver synlig flate får sin egen rute i lysteksturen. Rekkefølgen er den samme i verktøyet og i spillet. */
export function flater(N = 512, tett = 15) {
  const F = []; KASSER.forEach((b, i) => { if (b.skjult) return; for (const c of b.f) { const a = 'xyz'.indexOf(c.toLowerCase()), u = a === 0 ? 2 : 0, v = a === 1 ? 2 : 1, p = b.p; F.push({ i, a, s: c < 'a' ? 1 : -1, u, v, w: Math.max(2, Math.min(150, Math.ceil((p[u + 3] - p[u]) * tett))), h: Math.max(2, Math.min(150, Math.ceil((p[v + 3] - p[v]) * tett))) }); } });
  const O = F.map((f, n) => n).sort((a, b) => F[b].h - F[a].h || F[b].w - F[a].w || a - b); let x = 1, y = 1, r = 0; for (const n of O) { const f = F[n]; if (x + f.w + 1 > N) { x = 1; y += r + 2; r = 0; } f.x = x; f.y = y; x += f.w + 2; r = Math.max(r, f.h); } return { F, N, H: Math.ceil((y + r + 2) / 4) * 4 };
}
