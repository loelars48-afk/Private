// Driftpoeng, kjente steder og nordlysets rytme.
const kl = (v, a, b) => Math.min(b, Math.max(a, v));
/** Poeng for skrens: vinkel × fart, ganget opp jo lenger skrensen holdes. Poengene teller først når bilen er rett igjen, og ryker ved krasj. */
export class Skrens {
  constructor(rekord = 0) { this.rekord = rekord; this.sum = 0; this.null(); }
  null() { this.p = 0; this.t = 0; this.ro = 0; this.vinkel = 0; this.px = null; }
  get gange() { const t = this.t; return t < 1.5 ? 1 : t < 3 ? 2 : t < 5 ? 3 : t < 8 ? 4 : 5; }
  get poeng() { return Math.round(this.p * this.gange / 10) * 10; }
  /** Gir {type:'pagar'|'ferdig'|'krasj', poeng, rekord} når det er noe å vise, ellers null. */
  oppdater(f, dt) {
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw), fram = f.vx * s + f.vz * c, side = f.vx * c - f.vz * s, v = Math.hypot(fram, side), flytt = this.px !== null && Math.hypot(f.x - this.px, f.z - this.pz) > 3 + v * dt * 2; this.px = f.x; this.pz = f.z;
    if (flytt) { this.null(); return null; }
    this.vinkel = v > 1 ? Math.atan2(Math.abs(side), fram) * 57.3 : 0; const aktiv = v > 4.2 && this.vinkel > (this.p ? 9 : 13) && this.vinkel < 100;
    if (this.p && f.stot > .13) { const p = this.poeng; this.null(); return p >= 50 ? { type: 'krasj', poeng: p } : null; }
    if (aktiv) { this.p += Math.min(60, this.vinkel) * v * dt * 1.0; this.t += dt; this.ro = 0; } else if (this.p) this.ro += dt;
    if (this.p && this.ro > (v < 2 ? .35 : .9)) { const p = this.poeng, ny = p > this.rekord; this.null(); if (p < 50) return null; this.sum += p; if (ny) this.rekord = p; return { type: 'ferdig', poeng: p, rekord: ny }; }
    return this.poeng >= 30 ? { type: 'pagar', poeng: this.poeng } : null;
  }
}
/** Poengsummen for turen: ett poeng per meter framover, pluss det som legges til for skrens og steder. */
export class Tur {
  constructor(beste = 0) { this.sum = 0; this.beste = this.maal = beste; this.vist = 0; this.px = null; }
  legg(n) { this.sum += n; }
  /** Gir true i det øyeblikket en tidligere rekord blir slått. */
  oppdater(f, dt) {
    const d = this.px === null ? 0 : Math.hypot(f.x - this.px, f.z - this.pz), v = Math.hypot(f.vx, f.vz); this.px = f.x; this.pz = f.z;
    if (d < 3 + v * dt * 2 && f.fart > 1.5) this.sum += d;   // flytting til et nytt sted, rygging og tomgang gir ingenting
    this.vist += (this.sum - this.vist) * Math.min(1, dt * 7); if (this.sum - this.vist < .6) this.vist = this.sum;
    const ny = this.maal >= 500 && this.sum > this.maal; if (ny) this.maal = Infinity; this.beste = Math.max(this.beste, this.sum); return ny;
  }
}
/** Kjente steder i sentrum. Plassering fra OpenStreetMap; r er hvor nær du må komme (meter). */
export const STEDER = [['Havmannen', -694.5, 285.5, 66], ['Moholmen', -607, 72, 40], ['Rana museum', -567, -45, 58], ['Meyergården', -325, 51, 45], ['Rådhuset', -130, 172, 42], ['Nordland teater', -119, 276, 40], ['Mo kirke', 68, 322, 48], ['Mo stasjon', -421, 350, 42], ['Industriparken', 1240, 330, 120]];
/** Nordlysets styrke 0–1: kommer raskt, blafrer og dør ut igjen i løpet av noen minutter. */
export function nordStyrke(t, valg) {
  if (valg === 'Av') return 0; const blaff = .84 + .10 * Math.sin(t * .31) + .06 * Math.sin(t * .83 + 1); if (valg === 'Hele tiden') return blaff;
  const T = 200, f = (t + 22) % T, n = Math.floor((t + 22) / T), topp = [1, .75, .95, .6][n % 4]; return blaff * topp * kl(f / 26, 0, 1) ** 1.5 * (1 - kl((f - 112) / 40, 0, 1)) ** 1.3;
}
