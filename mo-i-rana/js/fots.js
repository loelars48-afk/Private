// Spilleren til fots: gå ut av bilen, gå rundt i byen, gå inn i husene som er åpne, og bære ting tilbake til bilen.
import { EGEN } from './folk.js';
import { W, H, XM } from './delt.js';
const kl = (v, a, b) => Math.min(b, Math.max(a, v)), vri = a => Math.atan2(Math.sin(a), Math.cos(a));
const person = () => ({ spiller: 1, x: 0, z: 0, y: 0, yaw: 0, v: 0, vx: 0, vz: 0, fase: 0, A: 0, vink: 0, pause: 0, flukt: 0, sint: 0, synlig: 1, h: .98, br: 1, J: [.70, .070, .26], B: [.03, .035, .05], L: [.60, .58, .55], S: .1, re: 0 });
export class Fots {
  /** ute: til fots. inne: i et rom (da gjelder rq, med rommets egne koordinater). dorer: innganger fra pizzabygg.js og kirkebygg.js. har: det spilleren bærer på. */
  constructor(ter, fys, folk, dorer) { Object.assign(this, { ter, fys, folk, dorer, sitter: null, q: person(), rq: person(), ute: false, inne: false, har: null, kYaw: 0, meter: 0 }); this.sjafor = { ...person(), A: -1 }; this.med = { ...person(), spiller: 0, A: -1, h: .96 }; }
  /** Klær etter anledningen: 'fest', 'sorg', 'dans' (uten ytterklær) eller null for klærne spilleren har valgt i klesskapet. Hår, ansikt og kropp er alltid spillerens egne. */
  kle(m) {
    if (m === this.moter) return; this.moter = m; const F = EGEN.fig, v = F?.valg; if (!v) return; const pen = ['dress', 'kaape'].includes(v.topp), sk = v.bunn === 'skjort';
    const uten = { toppF2: 0, skjerf: 'ingen', haender: 'ingen', sekk: 'ingen' }; F.sett(v, m === 'dans' ? { skjerf: 'ingen', haender: 'ingen', sekk: 'ingen', ...(['dun', 'kaape', 'refleks', 'parkas'].includes(v.topp) && { topp: 'skjorte' }), ...(v.sko === 'stovel' && { sko: 'pen' }), ...(['dusk', 'lue', 'hjelm'].includes(v.hode) && { hode: 'ingen' }) } : m === 'sorg' ? { ...uten, topp: v.topp === 'dress' ? 'dress' : 'kaape', toppF: 0, bunn: sk ? 'skjort' : 'bukse', bunnF: 0, sko: sk ? 'stovel' : 'pen', skoF: 0, hode: 'ingen', ...(v.briller === 'sol' && { briller: 'ingen' }) } : m === 'fest' ? { ...uten, ...(!pen && { topp: 'dress', toppF: 14 }), ...(!pen && !sk && { bunn: 'bukse', bunnF: 14 }), ...(!sk && { sko: 'pen', skoF: 0 }), hode: v.hode === 'krone' ? 'krone' : 'ingen', ...(v.briller === 'sol' && { briller: 'ingen' }) } : null);
  }
  /** Høyden følger valget i klesskapet. */
  klaer(v) { this.q.h = this.rq.h = this.sjafor.h = v.hoyde; }
  /** Holder spilleren noe i hendene? Folk som blir med, bæres ikke. */
  get baerer() { return !!this.har && this.har !== 'truls'; }
  get aktiv() { return this.inne ? this.rq : this.q; }
  /** Avstand fra spilleren til nærmeste side av bilen. */
  get tilBil() { return this.til(this.fys); }
  /** Avstand til siden av et av spillerens egne kjøretøy. */
  til(f) { const q = this.q, [m, l, b0] = f.K.rek, x = q.x - f.x, z = q.z - f.z, s = Math.sin(f.yaw), c = Math.cos(f.yaw), a = Math.abs(x * s + z * c - m) - l, b = Math.abs(x * c - z * s) - b0; return Math.hypot(Math.max(0, a), Math.max(0, b)); }
  fritt(x, z) { if (this.folk.vegg(x, z, .4) || this.vann(x, z, this.fys.y)) return false; const f = this.fys; for (const s of f.sh.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) || []) if (Math.hypot(x - s[0], z - s[1]) < s[2] + .32) return false; if (f.stille.some(b => Math.hypot(b.x - x, b.z - z) < 9 && this.til.call({ q: { x, z } }, b) < .4)) return false; return !f.andre.some(b => { const dx = x - b.x, dz = z - b.z, s = Math.sin(b.yaw), c = Math.cos(b.yaw); return Math.abs(dx * s + dz * c) < b.t.l + .4 && Math.abs(dx * c - dz * s) < b.t.b + .4; }); }
  vann(x, z, y) { return this.ter.bakke(x, z) < .25 && !this.fys.bro(x, z, y + .5); }
  hoyde(x, z, y) { for (const D of this.dorer) { const t = D.trapp(x, z); if (t) return t; } const b = this.fys.bro(x, z, y + .6); if (b) return b.h; const t = this.ter.topp(x, z), s = this.fys.spor?.hoyde(x, z, y + .3); return s != null && s > t ? s : t; }
  /** Går ut på førersiden, på siden mot målet hvis det er oppgitt, eller der det er plass. */
  gaUt(mot) { const f = this.fys, s = Math.sin(f.yaw), c = Math.cos(f.yaw), q = this.q, h = mot && (mot.x - f.x) * c - (mot.z - f.z) * s < 0 ? -1 : 1; for (const [m, a] of f.K.ut) { const l = m * h; const x = f.x + c * l + s * a, z = f.z - s * l + c * a; if (!this.fritt(x, z)) continue; Object.assign(q, { x, z, y: this.hoyde(x, z, f.y), yaw: f.yaw + (l ? Math.sign(l) * 1.2 : 0), v: 0, vx: 0, vz: 0, A: 0, vink: 0 }); this.ute = true; this.inne = false; this.folk.meg = q; return true; } return false; }
  settInn() { this.ute = this.inne = false; this.bort(); }
  bort() { this.folk.meg = null; const i = this.folk.folk.indexOf(this.q); if (i >= 0) this.folk.folk.splice(i, 1); }
  /** mx mot høyre og my framover på skjermen (-1 til 1), k er kameraets retning. */
  gange(q, dt, mx, my, k, topp) { const m = Math.min(1, Math.hypot(mx, my)); let v = 0; if (m > .08) { const vil = k - Math.atan2(mx, my), d = vri(vil - q.yaw); q.yaw = vri(q.yaw + d * Math.min(1, dt * 11)); v = topp * (m < .55 ? .5 : 1) * kl(1.2 - Math.abs(d) * .5, .25, 1); } q.v += (v - q.v) * Math.min(1, dt * (v > q.v ? 7 : 11)); if (q.v < .03) q.v = 0;
    const fart = q.v, x0 = q.x, z0 = q.z; q.x += Math.sin(q.yaw) * fart * dt; q.z += Math.cos(q.yaw) * fart * dt; this.x0 = x0; this.z0 = z0; }
  etter(q, dt) { const gikk = Math.hypot(q.x - this.x0, q.z - this.z0) / Math.max(dt, 1e-4), v = Math.min(q.v, gikk + .15); q.vx = (q.x - this.x0) / Math.max(dt, 1e-4); q.vz = (q.z - this.z0) / Math.max(dt, 1e-4); const A = v > 2.6 ? 1.6 : v > .15 ? kl(v / 1.35, .45, 1.1) : 0; q.A += (A - q.A) * Math.min(1, dt * 9); const f0 = q.fase; q.fase += dt * v / (v > 2.6 ? 2.2 : 1.45) * 6.283; q.vink += ((this.baerer ? -1 : 0) - q.vink) * Math.min(1, dt * 9); if (v > .3 && Math.floor(f0 / Math.PI) !== Math.floor(q.fase / Math.PI)) this.skritt?.(this.inne, v); }
  steg(dt, mx, my, k) {
    const q = this.q, F = this.folk, f = this.fys, R = .30; this.gange(q, dt, mx, my, k, this.baerer ? 2.5 : 3.6);
    for (let n = 0; n < 2; n++) { for (const b of F.kjoretoy()) { const dx = q.x - b.x, dz = q.z - b.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9 || Math.abs(b.y - q.y) > 2.5) continue; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), la = dx * s + dz * c, lb = dx * c - dz * s, ma = b.l + R, mb = b.b + R; if (Math.abs(la) >= ma || Math.abs(lb) >= mb) continue; if (mb - Math.abs(lb) < ma - Math.abs(la)) { const e = (lb >= 0 ? 1 : -1) * (mb - Math.abs(lb)); q.x += c * e; q.z -= s * e; } else { const e = (la >= 0 ? 1 : -1) * (ma - Math.abs(la)); q.x += s * e; q.z += c * e; } }
      const i0 = Math.floor(q.x / 8), j0 = Math.floor(q.z / 8); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { for (const w of f.vh.get(i * 4096 + j) || []) { if (w[4] < q.y + .5) continue; const dx = w[2] - w[0], dz = w[3] - w[1], t = kl(((q.x - w[0]) * dx + (q.z - w[1]) * dz) / (dx * dx + dz * dz), 0, 1), ex = q.x - w[0] - dx * t, ez = q.z - w[1] - dz * t, e = Math.hypot(ex, ez); if (e < R && e > 1e-4) { q.x += ex / e * (R - e); q.z += ez / e * (R - e); } } for (const s of f.sh.get(i * 4096 + j) || []) { const ex = q.x - s[0], ez = q.z - s[1], e = Math.hypot(ex, ez), m = s[2] + .22; if (e < m && e > 1e-4) { q.x += ex / e * (m - e); q.z += ez / e * (m - e); } } }
      for (const D of this.dorer) if (Math.abs(q.x - D.x) < 9 && Math.abs(q.z - D.z) < 9) for (const p of D.stolper) { const ex = q.x - p[0], ez = q.z - p[1], e = Math.hypot(ex, ez), m = p[2] > .3 ? p[2] + .12 : .24; if (e < m && e > 1e-4) { q.x += ex / e * (m - e); q.z += ez / e * (m - e); } } }
    if (F.vegg(q.x, q.z, .10) || this.vann(q.x, q.z, q.y) || Math.abs(q.x - XM) > W / 2 - 18 || Math.abs(q.z) > H / 2 - 18) { q.x = this.x0; q.z = this.z0; } const y = this.hoyde(q.x, q.z, q.y); q.y += (y - q.y) * Math.min(1, dt * 12); this.etter(q, dt); this.meter += Math.hypot(q.x - this.x0, q.z - this.z0);
  }
  /** Setter seg på et ledig sete, eller reiser seg (null). */
  settDeg(p) { const q = this.rq; if (p) { this.sitter = { x: q.x, z: q.z }; Object.assign(q, { x: p.x, z: p.z, y: p.y ?? -.42, yaw: p.yaw ?? Math.PI, A: -1, v: 0, vink: -1 }); } else if (this.sitter) { Object.assign(q, { x: this.sitter.x, z: this.sitter.z, y: 0, A: 0, v: 0, vink: this.baerer ? -1 : 0 }); this.sitter = null; } }
  stegInne(dt, mx, my, k, rom) { const q = this.rq; if (this.sitter) { q.fase += dt * .6; if (Math.hypot(mx, my) > .4) this.settDeg(null); return; } this.gange(q, dt, mx, my, k, 2.2); rom.flytt(q); this.etter(q, dt); }
  /** Sjåføren i setet og den som eventuelt sitter på, tegnet av folk.js. med: fargene til passasjeren. */
  sett(kamInne, med) { const f = this.fys, s = this.sjafor, S = Math.sin(f.yaw), C = Math.cos(f.yaw), [l, a, h] = f.K.sete; if (med) { const m = this.med; Object.assign(m, med, { x: f.x - C * l + S * a, z: f.z + S * l + C * a, y: f.y + h, yaw: f.yaw - f.styr * .06 }); m.fase += .02; this.folk.med = m; } else this.folk.med = null; if (this.ute || kamInne) { this.folk.sitter = null; return; } s.x = f.x + C * l + S * a; s.z = f.z - S * l + C * a; s.y = f.y + h; s.yaw = f.yaw - f.styr * .10; this.folk.sitter = s; }
}
