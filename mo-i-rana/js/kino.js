// Kveldens film på Rana Kino: nedtelling, tre klipp av byen i svart-hvitt og en slutt-tekst. Klippene filmes direkte i spillet, med korn og riper i post.js.
const $ = id => document.getElementById(id), DEL = 3.4, NED = 3;
/** Hvert klipp: fra og til [x, høyde over bakken, z], det kameraet ser på, tekst. */
const KLIPP = [
  { a: [-717, 6.2, 300], b: [-706.5, 7.4, 290.5], s: [-694, 9.0, 285], t: 'Havmannen venter på våren' },
  { a: [5, 7, 297], b: [17, 15, 346], s: [62, 13, 322], t: 'Kirka ringer inn kvelden' },
  { a: [-233.6, 2.1, 268.7], b: [-210.3, 3.2, 293.2], s: [-164.3, 3.2, 340.9], t: 'Gatelys og nysnø' }
];
export class Film {
  constructor(post, ter) { this.post = post; this.ter = ter; this.t = -1; }
  get paa() { return this.t >= 0; }
  start(lyd) { this.t = 0; this.lyd = lyd; this.sist = -1; $('film').hidden = false; document.body.classList.add('filmvis'); this.T0 = performance.now(); lyd?.projektor?.(true); }
  /** Trykk eller tast hopper over, men ikke det samme trykket som startet den. */
  hopp() { if (this.paa && performance.now() - this.T0 > 700) this.slutt(); }
  slutt() { this.t = -1; this.post.film(0); $('film').hidden = true; document.body.classList.remove('filmvis'); this.lyd?.projektor?.(false); this.ferdig?.(); }
  /** Flytter kameraet. Gir brennvidden, eller null når filmen er over. */
  steg(dt, kam) {
    const t = this.t += Math.min(dt, .1), e = $('film'), N = KLIPP.length, k = Math.floor((t - NED) / DEL), slutt = NED + DEL * N; if (t > slutt + 1.8) { this.slutt(); return null; }
    const mode = t < NED ? 'ned' : k < N ? 'klipp' : 'slutt'; if (e.className !== mode) e.className = mode; const tx = mode === 'ned' ? String(NED - Math.floor(t)) : mode === 'klipp' ? KLIPP[k].t : 'SLUTT'; if ($('filmT').textContent !== tx) { $('filmT').textContent = tx; if (mode === 'ned') this.lyd?.hallyd?.('pip', 0); } e.style.setProperty('--v', (t % 1 * 360).toFixed(0) + 'deg');
    const q = KLIPP[Math.max(0, Math.min(N - 1, k))], f = mode === 'klipp' ? (t - NED - k * DEL) / DEL : mode === 'ned' ? 0 : 1, H = (p, d = 0) => [p[0], this.ter.topp(p[0], p[2]) + p[1] + d, p[2]], a = H(q.a), b = H(q.b), s = H(q.s), u = f * f * (3 - 2 * f) * .8 + f * .2, r = Math.sin(t * 47) * .012 + Math.sin(t * 31) * .010;
    kam.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + r, a[2] + (b[2] - a[2]) * u); kam.up.set(0, 1, 0); kam.lookAt(s[0], s[1] + r * 3, s[2]); this.post.film(1); return 46;
  }
}
