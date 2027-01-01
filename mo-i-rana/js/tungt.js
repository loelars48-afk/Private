// Lastebilen som eget kjøretøy: hentes når den trengs, bytte mellom bilen og lastebilen, lasting under portalkrana og lossing på kaia.
// «fys» er alltid det spilleren kjører. Det andre kjøretøyet står parkert i fys.stille.
import * as THREE from 'three';
import { FERRARI, LASTEBIL } from './bil.js';
import { KAI, LOFT } from './kai.js';
import { flekk } from './trafikk.js';
/** Fast plass i stållageret, og stedet bilen blir kjørt til mens spilleren frakter stål. */
export const HJEM = [1289.3, 294.1, -.261]; const KAIPLASS = [-833.5, -186.5, .38];
const TONN = 12, kopi = f => ({ K: f.K, x: f.x, y: f.y, z: f.z, yaw: f.yaw, nikk: f.nikk, rull: f.rull, hjul: [...f.hjul], styr: f.styr, spinn: f.spinn, rpm: 0, fart: 0, brems: 0, gass: 0, vx: 0, vz: 0 });
export class Tungt {
  /** bil: modellen av spillerens bil (med lyskasteren). klargjor: bygger grafikkprogrammene før lastebilen vises. hendelse: 'tatt', 'satt' eller 'ferdig' under et løft. */
  constructor(o) { Object.assign(this, o, { m: null, henter: null, lastet: false, jobb: null, kryp: 0, film: null }); this.skygge = flekk(2, 0); this.scene.add(this.skygge); this.p = this.hvile(LASTEBIL, HJEM); this.b = null; this.still(); }
  get aktiv() { return this.fys.K.id === 'lastebil'; }
  /** Der lastebilen er nå. */
  get her() { return this.aktiv ? this.fys : this.p; }
  get andre() { return this.aktiv ? this.b : this.p; }
  get laast() { return !!this.jobb; }
  /** Regner ut hvordan et kjøretøy står i ro på et sted, uten å flytte det spilleren kjører. */
  hvile(K, [x, z, yaw]) { const f = this.fys, K0 = f.K, t = (f.M - K0.M) / 1000, q = { ...kopi(f), vx: f.vx, vz: f.vz, r: f.r, dy: f.dy, dn: f.dn, dr: f.dr, gir: f.gir, rpm: f.rpm, rus: f.rus, skift: f.skift, fart: f.fart, gass: f.gass, brems: f.brems, drift: f.drift }; delete q.K; f.bytt(K); f.sett(x, z, yaw); const p = kopi(f); f.bytt(K0, t); Object.assign(f, q); return p; }
  still() { this.fys.stille = [this.andre].filter(Boolean); const S = this.fys.stille; S.forEach((q, i) => { const [m, l, b] = q.K.rek; this.skygge.A.setXYZW(i, q.x + Math.sin(q.yaw) * m, q.y, q.z + Math.cos(q.yaw) * m, q.yaw); this.skygge.B.setXYZW(i, b, l, q.K === LASTEBIL && !this.m ? 0 : .8, 0); }); this.skygge.geometry.instanceCount = S.length; this.skygge.A.needsUpdate = this.skygge.B.needsUpdate = true; }
  /** Setter spilleren i «bil» eller «lastebil». Det andre blir stående der det er. */
  bytt(til) { const f = this.fys; if (f.K.id === til || til === 'lastebil' && !this.m) return false; const P = kopi(f), Q = this.andre; if (til === 'lastebil') { this.b = P; f.bytt(LASTEBIL, this.lastet ? TONN : 0); } else { this.p = P; f.bytt(FERRARI); } f.sett(Q.x, Q.z, Q.yaw); f.trygg = [Q.x, Q.z, Q.yaw]; f._n = null; f.rus = 0; if (til === 'bil') this.b = null; this.still(); this.lysTil(); return true; }
  /** Kjørelyset henger på det kjøretøyet spilleren er i. */
  lysTil() { const s = this.bil.spot, m = this.aktiv && this.m ? this.m : this.bil; m.rot.add(s, s.target); s.position.set(...m.lys[0]); s.target.position.set(...m.lys[1]); }
  settLast(ja) { this.lastet = ja; if (this.m) this.m.last.visible = ja; if (this.aktiv) this.fys.tyngde(ja ? TONN : 0); if (this.kai.pakke && !this.kai.jobb) this.kai.pakke.visible = !ja; }
  /** Flytter lastebilen hjem til stållageret, tom. */
  hjem() { this.settLast(false); this.kai.nullstill(); if (!this.aktiv) { this.p = this.hvile(LASTEBIL, HJEM); this.still(); } }
  /** Bilen blir kjørt ned til kaia, så spilleren har den der når stålet er levert. */
  tilKaia() { this.b = this.hvile(FERRARI, KAIPLASS); this.still(); }
  /** Oppdraget er avbrutt eller begynner på nytt. */
  avbryt() { this.jobb = null; this.film = null; this.settLast(false); this.kai.nullstill(); }
  /** Lager modellen. Kalles når spilleren nærmer seg, så den som aldri drar til parken slipper å hente den. */
  hent() {
    return this.henter ||= (async () => {
      const { lagLastebil, stalForm } = await import('./lastebil.js'); await this.pust(); const m = lagLastebil(LASTEBIL, stalForm()); m.spot = this.bil.spot; await this.pust(); const pk = m.last.children[0].clone(); pk.visible = true; m.last.visible = this.lastet; m.oppdater(this.p, false, false); m.rot.visible = false; pk.visible = false; this.scene.add(m.rot); this.kai.settPakke(pk); pk.visible = false; await this.klargjor([m.rot, pk]); this.m = m; m.rot.visible = true; if (!this.lastet) this.kai.nullstill(); else pk.visible = false; this.still(); return m;
    })().catch(e => { this.henter = null; console.warn('Fikk ikke hentet lastebilen:', e.message); throw e; });
  }
  /** Midten av lasteplanet, der stålet skal ligge. */
  plan(v) { return this.m.last.getWorldPosition(v); }
  /** hv: 'lager' laster bilen, 'skip' losser den. */
  start(hv) { if (!this.m || this.jobb) return false; this.jobb = { hv, t: 0 }; const f = this.fys; f.vx = f.vz = f.r = 0; const F = hv === 'lager' ? [LOFT.m, LOFT.n, LOFT.t, 12.5, 13, 6.2, -1.5, 0, 2.6] : [KAI.ring, KAI.n, KAI.t, 12, -15, 8.6, -5.5, -1, 4.4], [c, n, t, a, b, h, a2, b2, h2] = F, y = this.ter.bakke(...c); this.film = { p: new THREE.Vector3(c[0] + n[0] * a + t[0] * b, y + h, c[1] + n[1] * a + t[1] * b), s: new THREE.Vector3(c[0] + n[0] * a2 + t[0] * b2, y + h2, c[1] + n[1] * a2 + t[1] * b2) }; return true; }
  oppdater(dt, inne, sx, sz) {
    const f = this.fys, h = this.her, d = Math.hypot(h.x - sx, h.z - sz), j = this.jobb; if (!this.m) { if (!this.henter && this.kanHente() && (d < 620 || this.trengs())) this.hent().catch(() => { }); }
    if (j && dt > 0) {
      j.t += dt; if (!j.gaar) {   // under portalkrana rulles bilen sakte til planet står midt under bjelken
        let e = 0; if (j.hv === 'lager') { const v = this.plan(this.v ||= new THREE.Vector3()), hx = Math.sin(f.yaw), hz = Math.cos(f.yaw), k = hx * LOFT.t[0] + hz * LOFT.t[1]; e = -((v.x - LOFT.m[0]) * LOFT.t[0] + (v.z - LOFT.m[1]) * LOFT.t[1]) / k; const s = Math.sign(e) * Math.min(Math.abs(e), dt * Math.min(1.3, .25 + Math.abs(e) * 1.4)); f.x += hx * s; f.z += hz * s; f.spinn += s / f.K.RH; f.fjaer(dt); }
        if (Math.abs(e) < .03 && j.t > .9) { j.gaar = true; this.kai.start(j.hv, v => this.plan(v), f.yaw); } }
      else { const e = this.kai.oppdater(dt); if (e === 'tatt' && j.hv === 'skip') { this.m.last.visible = false; f.dy -= .25; } if (e === 'satt' && j.hv === 'lager') { this.settLast(true); this.kai.pakke.visible = false; f.dy -= .5; } if (e) this.hendelse(e, j.hv); if (e === 'ferdig') { this.jobb = null; this.film = null; if (j.hv === 'skip') { this.lastet = false; f.tyngde(0); if (Math.hypot(this.b.x - f.x, this.b.z - f.z) > 150) this.tilKaia(); } this.hendelse('klar', j.hv); } }
    }
    // mens stålet er på vei, blir bilen kjørt ned til kaia. Lastebilen blir hentet hjem når ingen bruker den
    if (dt > 0 && (this.T = (this.T || 0) + dt) > 1) { this.T = 0; if (this.aktiv && this.lastet && Math.hypot(this.b.x - f.x, this.b.z - f.z) > 320 && Math.hypot(KAIPLASS[0] - f.x, KAIPLASS[1] - f.z) > 320 && Math.hypot(this.b.x - KAIPLASS[0], this.b.z - KAIPLASS[1]) > 5) this.tilKaia(); if (!this.aktiv && !this.trengs() && d > 240 && Math.hypot(this.p.x - HJEM[0], this.p.z - HJEM[1]) > 3) this.hjem(); }
    if (this.aktiv) { this.m.lb.uVarsel.value = j ? 1 : 0; this.m.oppdater(f, inne, true); if (this.b && dt >= 0) this.bil.oppdater(this.b, false, false); } else { if (this.m) { this.m.lb.uVarsel.value = 0; this.m.rot.visible = d < 900; if (d < 900) this.m.oppdater(this.p, false, false); } this.bil.oppdater(f, inne, true); }
  }
  lagret() { const q = this.andre; return { k: this.aktiv ? 1 : 0, l: this.lastet ? 1 : 0, p: q ? [q.x, q.z, q.yaw] : null }; }
  /** Setter alt tilbake slik det var. Kalles før spillerens egen plass settes. */
  async gjenopprett(q) { if (!q?.p?.every?.(Number.isFinite)) return; if (q.k) { await this.hent(); this.bytt('lastebil'); this.b = this.hvile(FERRARI, q.p); } else this.p = this.hvile(LASTEBIL, q.p); this.still(); }
}
