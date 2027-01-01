// Lastebilen som eget kjøretøy: hentes når den trengs, bytte mellom bilen og lastebilen, lasting under portalkrana, og lossing på kaia, torget og rampa.
// «fys» er alltid det spilleren kjører. Det andre kjøretøyet står parkert i fys.stille.
import * as THREE from 'three';
import { FERRARI, LASTEBIL } from './bil.js';
import { KAI, LOFT } from './kai.js';
import { RAMPE, TORG } from './gods.js';
import { flekk } from './trafikk.js';
import { PLASS, SKJAER, lagSprut } from './broyt.js';
/** Fast plass i stållageret. */
export const HJEM = [1289.3, 294.1, -.261];
/** Stedene lasten skal til. Der blir også bilen kjørt mens spilleren frakter, så den står klar etterpå. */
const BILPLASS = { kai: [-833.5, -186.5, .38], torg: [-147.2, 216, -2.97], rampe: [851, 270, -2.9] };
/** Last: tonn på planet. */
const GODS = { stal: 12, is: 1.5, kasser: 4 };
const O0 = LASTEBIL.o, LYS = [[0, 1.97, 3.9], [0, .1, 24]], kl = (v, a, b) => Math.min(b, Math.max(a, v)), kopi = f => ({ K: f.K, x: f.x, y: f.y, z: f.z, yaw: f.yaw, nikk: f.nikk, rull: f.rull, hjul: [...f.hjul], styr: f.styr, spinn: f.spinn, rpm: 0, fart: 0, brems: 0, gass: 0, vx: 0, vz: 0 });
export class Tungt {
  /** bil: modellen av spillerens bil (med lyskasteren). rampe: fra lagGods. klargjor: bygger grafikkprogrammene før lastebilen vises. hendelse: 'tatt', 'neste', 'satt' eller 'ferdig' under et løft. */
  constructor(o) { Object.assign(this, o, { m: null, henter: null, lastet: false, gods: 'stal', laster: {}, jobb: null, kryp: 0, film: null, sone: null, til: null, vist: null }); this.skygge = flekk(2, 0); this.scene.add(this.skygge); this.p = this.hvile(LASTEBIL, HJEM); this.b = null; this.still(); }
  get aktiv() { return this.fys.K.id === 'lastebil'; }
  /** Der lastebilen er nå. */
  get her() { return this.aktiv ? this.fys : this.p; }
  get andre() { return this.aktiv ? this.b : this.p; }
  get laast() { return !!this.jobb; }
  get is() { return this.gods === 'is' ? this.laster.is : null; }
  /** Regner ut hvordan et kjøretøy står i ro på et sted, uten å flytte det spilleren kjører. */
  hvile(K, [x, z, yaw, y]) { const f = this.fys, K0 = f.K, t = (f.M - K0.M) / 1000, q = { ...kopi(f), vx: f.vx, vz: f.vz, r: f.r, dy: f.dy, dn: f.dn, dr: f.dr, gir: f.gir, rpm: f.rpm, rus: f.rus, skift: f.skift, fart: f.fart, gass: f.gass, brems: f.brems, drift: f.drift }; delete q.K; f.bytt(K); f.sett(x, z, yaw, y); const p = kopi(f); f.bytt(K0, t); Object.assign(f, q); return p; }
  still() { this.fys.stille = [this.andre].filter(Boolean); const S = this.fys.stille; S.forEach((q, i) => { const [m, l, b] = q.K.rek; this.skygge.A.setXYZW(i, q.x + Math.sin(q.yaw) * m, q.y, q.z + Math.cos(q.yaw) * m, q.yaw); this.skygge.B.setXYZW(i, b, l, q.K === LASTEBIL && !this.m ? 0 : .8, 0); }); this.skygge.geometry.instanceCount = S.length; this.skygge.A.needsUpdate = this.skygge.B.needsUpdate = true; }
  /** Setter spilleren i «bil» eller «lastebil». Det andre blir stående der det er. */
  bytt(til) { const f = this.fys; if (f.K.id === til || til === 'lastebil' && !this.m) return false; const P = kopi(f), Q = this.andre; if (til === 'lastebil') { this.b = P; f.bytt(LASTEBIL, this.lastet ? GODS[this.gods] : 0); } else { this.p = P; f.bytt(FERRARI); } f.sett(Q.x, Q.z, Q.yaw, Q.y); f.trygg = [Q.x, Q.z, Q.yaw, Q.y]; f._n = null; f.rus = 0; if (til === 'bil') this.b = null; this.still(); this.lysTil(); return true; }
  /** Kjørelyset henger på det kjøretøyet spilleren er i. */
  lysTil() { const s = this.bil.spot, m = this.aktiv && this.m ? this.m : this.bil, l = m === this.m && this.medPlog ? LYS : m.lys; m.rot.add(s, s.target); s.position.set(...l[0]); s.target.position.set(...l[1]); }
  /** Brøyteskjær og strøkasse på eller av. Med skjær er bilen lengre i kollisjoner, og lyset sitter høyere. */
  settPlog(ja) { this.medPlog = ja; LASTEBIL.o = ja ? [4.0, ...O0] : O0; if (this.m && ja && !this.plog) { this.plog = this.lagPlog(this.m.mat, SKJAER.v, SKJAER.h); this.plog.g.visible = false; this.m.kropp.add(this.plog.g); this.sprut = lagSprut(); this.scene.add(this.sprut.g); this.klargjor([this.sprut.g]).catch(() => { }); } if (this.plog) this.plog.g.visible = ja; this.loft = 1; if (this.aktiv) { this.lysTil(); this.fys.motst = 0; } }
  /** Gjør lastebilen klar til brøyting. Sitter ikke spilleren i den, blir den stående i Kirkegata. */
  tilBroyting() { this.settLast(false); this.til = null; this.settPlog(true); if (!this.aktiv) { this.p = this.hvile(LASTEBIL, PLASS); this.still(); } }
  /** Skjæret følger bilen: nede når den kjører fram i snøen, oppe når den rygger. */
  broyting(dt) {
    const B = this.broyt, f = this.fys; if (!B.paa || dt <= 0) { if (this.medPlog && this.aktiv) { this.loft += ((f.fart < -.2 ? 1 : .25) - this.loft) * Math.min(1, dt * 4); this.plog?.sett(this.loft); f.motst = 0; } this.sprut?.oppdater(dt, f, 0, 0); B.mengde = 0; return; }
    const p = this.medPlog && this.aktiv && this.plog; if (p) { const inne = B.dybde(f.x + Math.sin(f.yaw) * 5.4, f.z + Math.cos(f.yaw) * 5.4) > .01 || B.celler.some(c => Math.abs(c.x - f.x) < 12 && Math.abs(c.z - f.z) < 12), ned = f.fart > -.15 && inne; this.loft += ((ned ? 0 : f.fart < -.15 ? 1 : .4) - this.loft) * Math.min(1, dt * (ned ? 6 : 4));
      const m = B.skyv(f, this.loft < .3), v = Math.max(2, Math.abs(f.fart)); B.mengde += (kl(m / (dt * v * .55), 0, 1) - B.mengde) * Math.min(1, dt * 7); f.motst = B.mengde * 9000; p.sett(this.loft, this.loft < .3 ? Math.sin(performance.now() * .09) * .006 * Math.min(1, v / 8) * (1 + B.hopp * 9) : 0); this.sprut.oppdater(dt, f, B.mengde, this.loft * .4); }
    else { f.motst = 0; this.sprut?.oppdater(dt, f, 0, 0); } B.hjul(f);
  }
  /** Velger hva som skal fraktes. Lasten blir laget når den trengs. */
  velg(id) { if (!GODS[id]) id = 'stal'; if (this.medPlog) this.settPlog(false); if (this.gods !== id) { this.settLast(false); this.gods = id; } if (id === 'is') this.slippIs(); if (this.m) { this.lagLast(id); this.vis(); } }
  /** Last nummer to og tre lages først når et oppdrag trenger dem. */
  lagLast(id) { if (this.laster[id] || id === 'stal') return this.laster[id]; const L = this.laster[id] = new this.Last(id); L.bil.position.copy(this.m.last.position); this.m.last.parent.add(L.bil); this.scene.add(L.kran); if (L.skaar) this.scene.add(L.skaar); L.bil.visible = L.kran.visible = false; L.nyl = true; this.klargjor([this.m.rot, L.kran]).catch(() => { }); return L; }
  /** Viser riktig last på planet og under krana. */
  vis() { const m = this.m; if (!m) return; m.last.visible = this.lastet && this.gods === 'stal'; for (const k in this.laster) { const L = this.laster[k]; if (k === 'stal') continue; L.bil.visible = this.lastet && this.gods === k; } const L = this.laster[this.gods], K = this.kai; if (K.jobb) return; if (L && K.pakke !== L.kran) K.settPakke(L.kran, L.hoy); K.nullstill(); if (K.pakke) K.pakke.visible = !this.lastet && !(this.gods === 'is' && this.vist === 'is'); }
  settLast(ja) { this.lastet = ja; if (ja && this.gods !== 'stal' && this.m) { this.lagLast(this.gods); this.laster[this.gods].ny(); } if (this.aktiv) this.fys.tyngde(ja ? GODS[this.gods] : 0); this.vis(); }
  /** Isskulpturen blir stående på torget til neste gang den trengs. */
  slippIs() { const L = this.laster.is; if (!L) return; L.bil.add(L.pall); L.pall.position.set(0, 0, -.25); L.pall.rotation.set(0, 0, 0); L.ny(); this.vist = null; }
  /** Flytter lastebilen hjem til stållageret, tom. */
  hjem() { this.settPlog(false); this.settLast(false); this.kai.nullstill(); this.vis(); if (!this.aktiv) { this.p = this.hvile(LASTEBIL, HJEM); this.still(); } }
  /** Bilen blir kjørt dit lasten skal, så spilleren har den der etterpå. */
  flyttBil() { this.b = this.hvile(FERRARI, BILPLASS[this.til] || BILPLASS.kai); this.still(); }
  /** Oppdraget er avbrutt eller begynner på nytt. */
  avbryt() { this.jobb = null; this.film = null; this.sone = null; this.rampe.avbryt(); this.rampe.linje(null, false); if (this.vist !== 'is') this.slippIs(); this.kai.jobb = null; this.settLast(false); }
  /** Lager modellen. Kalles når spilleren nærmer seg, så den som aldri drar til parken slipper å hente den. */
  hent() {
    return this.henter ||= (async () => {
      const { lagLastebil, stalForm, lagPlog } = await import('./lastebil.js'); this.lagPlog = lagPlog; await this.pust(); const m = lagLastebil(LASTEBIL, stalForm()); m.spot = this.bil.spot; await this.pust(); const pk = m.last.children[0].clone(); pk.visible = true; m.last.visible = this.lastet; m.oppdater(this.p, false, false); m.rot.visible = false; pk.visible = false; this.scene.add(m.rot); this.kai.settPakke(pk); pk.visible = false; this.laster.stal = { kran: pk, hoy: 2.02, ny() { } }; await this.klargjor([m.rot, pk]); this.m = m; m.rot.visible = true; if (this.gods !== 'stal') this.lagLast(this.gods); if (this.lastet) this.laster[this.gods].ny(); if (this.medPlog) this.settPlog(true); this.vis(); this.still(); return m;
    })().catch(e => { this.henter = null; console.warn('Fikk ikke hentet lastebilen:', e.message); throw e; });
  }
  /** Midten av lasteplanet, der lasten skal ligge. */
  plan(v) { return this.m.last.getWorldPosition(v); }
  /** hv: 'lager' laster bilen, 'kai', 'torg' og 'rampe' losser den. */
  start(hv) {
    if (!this.m || this.jobb) return false; this.jobb = { hv, t: 0 }; const f = this.fys; f.vx = f.vz = f.r = 0; this.sone = null; this.rampe.linje(null, false);
    const V = (c, n, t, a, b, h, a2, b2, h2) => { const y = this.ter.bakke(...c); this.film = { p: new THREE.Vector3(c[0] + n[0] * a + t[0] * b, y + h, c[1] + n[1] * a + t[1] * b), s: new THREE.Vector3(c[0] + n[0] * a2 + t[0] * b2, y + h2, c[1] + n[1] * a2 + t[1] * b2) }; };
    if (hv === 'lager') V(LOFT.m, LOFT.n, LOFT.t, 12.5, 13, 6.2, -1.5, 0, 2.6); else if (hv === 'kai') V(KAI.ring, KAI.n, KAI.t, 12, -15, 8.6, -5.5, -1, 4.4);
    else if (hv === 'rampe') { const n = RAMPE.n, t = [Math.cos(RAMPE.yaw), -Math.sin(RAMPE.yaw)]; V(RAMPE.c, n, t, 14.5, 8.6, 4.6, 6.2, 0, 1.5); this.rampe.start('rampe', f, this.laster.kasser); }
    else { this.rampe.start('torg', f, this.laster.is); const j = this.rampe.jobb, a = j.a, h = [Math.sin(f.yaw), Math.cos(f.yaw)]; V([j.P.x, j.P.z], a, h, 11.5, 8.5, 2.7, 4.2, .2, 1.7); }
    return true;
  }
  oppdater(dt, inne, sx, sz) {
    const f = this.fys, h = this.her, d = Math.hypot(h.x - sx, h.z - sz), j = this.jobb; if (!this.m) { if (!this.henter && this.kanHente() && (d < 620 || this.trengs())) this.hent().catch(() => { }); }
    if (j && dt > 0) {
      j.t += dt; if (j.hv === 'torg' || j.hv === 'rampe') { const e = this.rampe.oppdater(dt); if (e === 'tatt' && j.hv === 'torg') { this.vist = 'is'; f.dy += .25; const r = this.rampe.jobb; this.skulptur = [...this.rampe.plass, Math.atan2(r.a[0], r.a[1])]; } if (e === 'tatt' || e === 'neste') { f.dy += .12; } if (e) this.hendelse(e, j.hv); if (e === 'ferdig') this.losset(j.hv); }
      else if (!j.gaar) {   // under portalkrana rulles bilen sakte til planet står midt under bjelken
        let e = 0; if (j.hv === 'lager') { const v = this.plan(this.v ||= new THREE.Vector3()), hx = Math.sin(f.yaw), hz = Math.cos(f.yaw), k = hx * LOFT.t[0] + hz * LOFT.t[1]; e = -((v.x - LOFT.m[0]) * LOFT.t[0] + (v.z - LOFT.m[1]) * LOFT.t[1]) / k; const s = Math.sign(e) * Math.min(Math.abs(e), dt * Math.min(1.3, .25 + Math.abs(e) * 1.4)); f.x += hx * s; f.z += hz * s; f.spinn += s / f.K.RH; f.fjaer(dt); }
        if (Math.abs(e) < .03 && j.t > .9) { j.gaar = true; this.kai.start(j.hv === 'kai' ? 'skip' : 'lager', v => this.plan(v), f.yaw); } }
      else { const e = this.kai.oppdater(dt); if (e === 'tatt' && j.hv === 'kai') { this.m.last.visible = false; f.dy -= .25; } if (e === 'satt' && j.hv === 'lager') { this.settLast(true); this.kai.pakke.visible = false; f.dy -= .5; } if (e) this.hendelse(e, j.hv); if (e === 'ferdig') { if (j.hv === 'kai') this.losset(j.hv); else { this.jobb = null; this.film = null; this.hendelse('klar', j.hv); } } }
    } else if (!j) { this.rampe.oppdater(dt); this.rampe.lukk(dt); }
    { const L = this.laster.is; if (L && dt > 0) { const s = Math.sin(f.yaw), c = Math.cos(f.yaw); if (this.lastet && this.aktiv && !j) { const k = 1 - Math.exp(-dt / .16), vx = f.vx, vz = f.vz, hx = this.pv ? (vx - this.pv[0]) / dt : 0, hz = this.pv ? (vz - this.pv[1]) / dt : 0; this.pv = [vx, vz]; this.al = (this.al || 0) + ((hx * s + hz * c) - (this.al || 0)) * k; this.as = (this.as || 0) + ((hx * c - hz * s) - (this.as || 0)) * k; L.oppdater(dt, this.as, this.al, vx, vz); } else { this.pv = null; this.al = this.as = 0; L.oppdater(dt); } } }
    this.ryggSone(dt); if (this.broyt) this.broyting(dt);
    // mens lasten er på vei, blir bilen kjørt dit den skal. Lastebilen blir hentet hjem når ingen bruker den
    if (dt > 0 && (this.T = (this.T || 0) + dt) > 1) { this.T = 0; const M = BILPLASS[this.til]; if (this.aktiv && this.lastet && M && Math.hypot(this.b.x - f.x, this.b.z - f.z) > 220 && Math.hypot(M[0] - f.x, M[1] - f.z) > 220 && Math.hypot(this.b.x - M[0], this.b.z - M[1]) > 5) this.flyttBil(); if (!this.aktiv && !this.trengs() && d > 240 && Math.hypot(this.p.x - HJEM[0], this.p.z - HJEM[1]) > 3) this.hjem(); }
    if (this.aktiv) { this.m.rot.visible = true; this.m.lb.uVarsel.value = j ? 1 : 0; this.m.oppdater(f, inne, true); if (this.b && dt >= 0) this.bil.oppdater(this.b, false, false); } else { if (this.m) { this.m.lb.uVarsel.value = 0; this.m.rot.visible = d < 900; if (d < 900) this.m.oppdater(this.p, false, false); } this.bil.oppdater(f, inne, true); }
  }
  losset(hv) { const f = this.fys; this.jobb = null; this.film = null; this.lastet = false; this.etter = hv === 'rampe'; if (this.etter) this.rampe.linje(null, false); f.tyngde(0); if (hv !== 'kai') this.laster[this.gods].bil.visible = false; if (this.b && Math.hypot(this.b.x - f.x, this.b.z - f.z) > 150) { this.til = hv; this.flyttBil(); } this.hendelse('klar', hv); }
  /** Nær rampa: avstander til skjermen, kamera ovenfra og hjelpelinjer. Kameraet kan slås av med kameraknappen. */
  ryggSone() {
    const f = this.fys, paa = this.aktiv && (this.lastet || this.etter) && this.til === 'rampe' && !this.jobb; if (!this.aktiv || this.lastet) this.etter = false; if (!paa) { if (this.sone) { this.sone = null; this.rampe.linje(null, false); } this.utenKam = false; return; } const m = this.rampe.maal(f); if (this.etter) { if (m.gap > 7) this.etter = false; m.etter = true; this.sone = m; return; } const inne = m.gap < (this.sone ? 27 : 23) && m.gap > -2 && Math.abs(m.side) < (this.sone ? 15 : 12); if (!inne) { if (this.sone) { this.sone = null; this.rampe.linje(null, false); } this.utenKam = false; return; }
    m.god = Math.abs(m.side) < .35 && Math.abs(m.vink) < .07; this.sone = m; this.rampe.linje(f, true, m.god);
  }
  lagret() { const q = this.andre; return { k: this.aktiv ? 1 : 0, l: this.lastet ? 1 : 0, s: this.medPlog ? 1 : 0, p: q ? [q.x, q.z, q.yaw] : null }; }
  /** Setter alt tilbake slik det var. Kalles før spillerens egen plass settes. */
  async gjenopprett(q) { if (!q?.p?.every?.(Number.isFinite)) return; if (q.s) this.settPlog(true); if (q.k) { await this.hent(); this.bytt('lastebil'); this.b = this.hvile(FERRARI, q.p); } else this.p = this.hvile(LASTEBIL, q.p); this.still(); }
}
