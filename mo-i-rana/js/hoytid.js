// De to høytidene i Mo kirke: vielsen, der spilleren kommer med ringene, og begravelsen fra kransen til jordpåkastelsen.
// Et oppdrag lager en av dem (OPPDRAG[..].hoytid), kirkerommet viser den, og hoved.js spør den om bilde, handling og styring underveis.
import * as THREE from 'three';
import { lagRing, lerret, T } from './rom.js';
import { BENKER } from './kirkerom.js';
import { kisteForm, lagKrans, ringForm, bukettForm, albaForm, kjoleForm, slorForm, stakeForm, bukkForm } from './blomst.js';
const kl = (v, a, b) => Math.min(b, Math.max(a, v)), vri = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = Math.random, PI = Math.PI;
const SVART = [.018, .018, .022], KULL = [.045, .045, .052], KAAPE = [[.03, .03, .035], [.05, .045, .05], [.035, .045, .07], [.07, .05, .045]], FEST = [[.10, .16, .30], [.42, .09, .12], [.10, .24, .16], [.45, .33, .10], [.34, .14, .30], [.12, .30, .38], [.62, .40, .36]];
// S under null: hår i stedet for lue. Under -1: dress med skjorte og slips (L er slipset). Under -2: glatt kåpe eller kjole.
const HERRE = [-1.13, -1.3, -1.05, -1.22], DAME = [-2.35, -2.42, -2.3, -2.6, -2.8];
const pers = (x, z, yaw, J, S, o = {}) => ({ x, z, y: 0, yaw, v: 0, fase: rnd() * 6, A: 0, vink: 0, h: S < -2 ? .93 + rnd() * .05 : .98 + rnd() * .06, br: S < -2 ? .95 : 1.02, J, B: S < -2 ? J : [.02, .02, .025], L: [.10, .02, .03], S, re: 0, ...o });
/** Går mot et punkt i rolig gange. Sant når personen er framme. */
function til(p, x, z, dt, v = 1.15, yaw = null) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); let m = yaw, f = 0; if (d > .03) { f = Math.min(v, d * 3 + .12); const s = Math.min(d, f * dt); p.x += dx / d * s; p.z += dz / d * s; if (d > .3) m = Math.atan2(dx, dz); } if (m !== null) p.yaw += vri(m - p.yaw) * Math.min(1, dt * 5); gang(p, f, dt); return d < .06; }
const gang = (p, f, dt) => { p.A += ((f > .12 ? kl(f / 1.35, .45, 1.1) : 0) - p.A) * Math.min(1, dt * 8); p.fase += dt * (f > .12 ? f / 1.45 * 6.283 : .6); };
/** Folk i benkene. L: [benk fra BENKER, andel av bredden fra 0 til 1, dame] */
const gjester = (n, farger, opptatt) => { const L = []; for (let i = 0; i < 400 && L.length < n; i++) { const rad = [14, 15, 16, 17, 32, 33, 34, 35, 11, 12, 28, 29, 30][rnd() * 13 | 0], [a, b, z] = BENKER[rad], x = a + .35 + rnd() * (b - a - .7); if (opptatt(x, z) || L.some(p => Math.abs(p.z0 - z) < .3 && Math.abs(p.x - x) < .60)) continue; const d = rnd() < .5; L.push(pers(x, z - .02, PI, d ? farger[rnd() * farger.length | 0] : rnd() < .6 ? SVART : KULL, d ? DAME[rnd() * 5 | 0] : HERRE[rnd() * 4 | 0], { z0: z - .02, opp: 0, tr: rnd() * .9, sitt: 1, L: farger[rnd() * farger.length | 0] })); } return L; };
/** Reiser eller setter gjestene. klapp: hvor mye de klapper. */
function benk(L, opp, dt, t, klapp = 0) { for (const p of L) { if (!p.sitt) continue; p.vent = opp === p.vil ? (p.vent ?? 0) - dt : p.tr; p.vil = opp; if (p.vent <= 0) p.opp = kl(p.opp + (opp ? dt : -dt) * 1.9, 0, 1); const o = p.opp, s = o * o * (3 - 2 * o); p.y = -.42 * (1 - s); p.A = o > .55 ? 0 : -1; p.z = p.z0 - .30 * s; p.fase += dt * .6; p.vink = klapp && o > .55 ? -.80 - .20 * Math.sin(t * 15 + p.tr * 9) : o > .55 ? 0 : -1; } }
class Hoytid {
  constructor(opp) { this.opp = opp; this.fase = 0; this.t = 0; this.folk = []; this.klaer = []; this.gjort = 0; this.blikk = null; }
  /** Tekst på skjermen fra presten eller folkene. */
  si(t, s = 5) { this.RF?.si(t, s); }
  ny(f) { this.fase = f; this.t = 0; this.gjort = 0; }
  /** Det som skjer på bestemte tidspunkt i fasen. L: [[sekund, funksjon], …] */
  manus(L) { while (this.gjort < L.length && this.t >= L[this.gjort][0]) L[this.gjort++][1](); }
  /** Kobler høytiden til kirkerommet. Tingene bygges på nytt hvis rommet er lastet på nytt. */
  paa(rom, RF) { this.RF = RF; if (this.rom === rom) return; this.rom = rom; this.ring = lagRing(rom, 1.1); this.g = new THREE.Group(); rom.scene.add(this.g); const M = (r, o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, envMapIntensity: 1.7, ...o }); this.mat = M(.66); this.lakk = M(.30, { envMapIntensity: 1.35 }); this.klaer = []; this.bygg(); }
  av() { if (!this.rom) return; this.rom.scene.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); }); this.ring.skjul(); this.rom = null; }
  mesh(f, m = this.mat, x = 0, y = 0, z = 0, ry = 0) { const q = new THREE.Mesh(f, m); q.position.set(x, y, z); q.rotation.y = ry; this.g.add(q); return q; }
  /** Plagg som følger en person. */
  plagg(p, f, m) { this.klaer.push([p, this.mesh(f, m)]); }
  kle() { for (const [p, m] of this.klaer) { m.visible = this.folk.includes(p) && p.A >= 0; m.position.set(p.x, p.y, p.z); m.rotation.set(.02 * p.A * Math.sin(p.fase * 2), p.yaw, .012 * p.A * Math.sin(p.fase)); m.scale.setScalar(p.h); } }
  /** Nærmeste ledige plass i benkene. */
  sete(q) { let b = null; for (const [a, c, z] of BENKER) { const x = kl(q.x, a + .30, c - .30), d = Math.hypot(x - q.x, (z - q.z) * 1.2); if (d < 1.05 && (!b || d < b.d) && !this.folk.some(p => p.sitt && Math.abs(p.z0 - z) < .3 && Math.abs(p.x - x) < .5)) b = { d, x, z: z - .02 }; } return b; }
  settSeg(q, f) { const s = this.sete(q); return s && { t: 'Sett deg', viktig: 1, f: () => { f.fots.settDeg(s); this.satt(); } }; }
  /** Skyver spilleren ut av folk som står. */
  skyv(q) { for (const p of this.folk) if (p.A >= 0 && !p.sitt) { const dx = q.x - p.x, dz = q.z - p.z, e = Math.hypot(dx, dz); if (e < .52 && e > 1e-3) { q.x += dx / e * (.52 - e); q.z += dz / e * (.52 - e); } } }
  /** Hvor brudene, bærerne og andre skal ha noe i hendene. */
  hender(m, p, y = 0, fram = .41) { m.visible = true; m.position.set(p.x + Math.sin(p.yaw) * fram, p.y + 1.06 * p.h + y, p.z + Math.cos(p.yaw) * fram); m.rotation.y = p.yaw; }
  ute = false; baerer = false; stille = false; kanUt() { return true; } get mal() { return null; } handlingUte() { return null; } kamera() { return null; } slutt() { this.av(); } hoppet() { }
}
/** Vielsen. Faser: 0 ringene leveres, 1 spilleren setter seg, 2 bruden kommer, 3 vielsen, 4 brudeparet går ut, 5 ferdig. */
export class Vielse extends Hoytid {
  musikk = 'musikk/kirke.mp3'; hilsen = 'Brudgommen venter framme ved alteret. Skynd deg!';
  bygg() {
    this.brudgom = pers(.45, -8.05, .1, SVART, -1.3, { h: 1.02, L: [.70, .68, .62] }); this.forlover = pers(1.25, -7.95, -.3, KULL, -1.22, { L: [.08, .12, .34] }); this.prest = pers(0, -9.18, 0, [.80, .785, .74], -1.05, { y: .16, h: 1 }); this.brud = pers(0, 12.7, PI, [.84, .82, .78], -2.35, { h: .965, B: [.8, .78, .74] });
    this.pynt = gjester(24, FEST, (x, z) => x > 0 && x < 2.2 && z < -5.5); this.folk = [this.prest, this.brudgom, this.forlover, ...this.pynt]; if (this.fase >= 3) this.folk.push(this.brud);
    this.plagg(this.prest, albaForm([.74, .70, .58], [.80, .55, .18])); this.plagg(this.brud, kjoleForm()); this.plagg(this.brud, slorForm(), new THREE.MeshStandardMaterial({ color: new THREE.Color(.90, .90, .88), roughness: .9, transparent: true, opacity: .46, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.8 })); this.bukett = this.mesh(bukettForm()); this.bukett.visible = false; this.pute = this.mesh(ringForm()); this.pute.visible = false;
    for (const [i, s] of [-1, 1].entries()) { const b = this.mesh(bukettForm(), this.mat, s * .90, .78, -7.05, i); b.scale.setScalar(1.5); const c = this.mesh(bukettForm(), this.mat, s * .90, .78, -4.2, i + 2); c.scale.setScalar(1.35); }
  }
  get hud() { return [[this.opp.sek > 0 ? 'Gi ringene til brudgommen' : 'Skynd deg fram med ringene', 'Gå opp midtgangen til alteret · ' + this.opp.fristTekst], ['Sett deg på benken', 'Ringen på gulvet viser hvor'], ['Bruden kommer', 'Dra for å se deg rundt'], ['Vielsen er i gang', 'Dra for å se deg rundt'], ['Brudeparet går ut', 'Du reddet dagen!'], ['Bryllupet er over', 'Gå ut samme dør']][this.fase]; }
  satt() { if (this.fase === 1) this.ny(2); }
  handling(q, f) {
    if (this.fase === 0 && f.fots.har === 'ring') { if (Math.hypot(q.x - this.brudgom.x, q.z - this.brudgom.z) < 1.75) return { t: 'Gi dem ringene', viktig: 1, f: () => { f.fots.har = null; const sen = this.opp.sek <= 0; this.sen = sen; this.ny(1); this.RF.melding({ type: 'del', tekst: sen ? '«Endelig! Vi trudde du hadde kjørt te Nesna.»' : '«Tusen takk! No kan vi begynne.»' }); } }; return null; }
    if (f.fots.sitter) return this.fase >= 5 ? { t: 'Reis deg', f: () => f.fots.settDeg(null) } : null; return this.fase === 1 || this.fase >= 5 ? this.settSeg(q, f) : null;
  }
  kanUt() { return this.fase === 0 || this.fase >= 5; }
  /** Faste bilder mens spilleren sitter: foran bruden inn midtgangen, bak paret ved alteret, og foran dem ut igjen. */
  kamera(rq, sitter) {
    if (!sitter) return null; const B = this.brud, alter = { x: 0, y: 1.32, z: -8.15, yaw: PI + .42, L: 3.5, v: .17 };
    if (this.fase === 2) { if (!this.folk.includes(B)) return null; return B.z > -3.6 ? { x: 0, y: 1.25, z: B.z, yaw: .10, L: kl(B.z + 7.2, 2.3, 4.6), v: .13 } : { ...alter, z: -7.6, L: 4.1 }; }
    if (this.fase === 3) return this.t > 11.2 && this.t < 23 ? { ...alter, yaw: PI + .16, L: 2.5, v: .10 } : alter;
    if (this.fase === 4) return { x: 0, y: 1.25, z: B.z, yaw: PI - .10, L: kl(13.0 - B.z, 1.7, 4.4), v: .13 }; return null;
  }
  oppdater(dt, meg) {
    this.t += dt; const t = this.t, { prest: P, brudgom: G, brud: B, forlover: F } = this, kom = this.fase, alter = PI;
    if (kom === 0) { this.ring.sett(0, -6.75, [1, .55, .15]); if (!this.ropt && meg.z < 5) { this.ropt = 1; this.si('«Der e du! Kom hit med ringan!»', 5); } F.vink += ((this.ropt && meg.z > -4 ? 1 : 0) - F.vink) * Math.min(1, dt * 5); G.yaw += vri(Math.atan2(meg.x - G.x, meg.z - G.z) - G.yaw) * Math.min(1, dt * 3); F.yaw += vri(Math.atan2(meg.x - F.x, meg.z - F.z) - F.yaw) * Math.min(1, dt * 3); benk(this.pynt, 0, dt, t); }
    else this.ring.skjul();
    if (kom === 1) { F.vink += ((t < 60 ? -1 : 0) - F.vink) * Math.min(1, dt * 5); this.ring.sett(.62, -7.0, [.25, 1, .5]); if (t > 25) this.ny(2); benk(this.pynt, 0, dt, t); }
    if (kom === 2) {
      this.manus([[.2, () => { this.RF.musikk('musikk/brudemarsj.mp3'); this.si('Orgelet spiller. Bruden kommer!', 5); }], [1.2, () => { Object.assign(B, { x: 0, z: 12.7, yaw: PI, vink: -1 }); this.folk.push(B); }]]);
      this.blikk = t < 11 ? -.12 : PI + .42; benk(this.pynt, 1, dt, t); const se = this.folk.includes(B) ? B : null; if (se) { til(G, .45, -8.05, dt, 1, Math.atan2(B.x - G.x, B.z - G.z)); const l = B.z > -6.4 ? til(B, 0, -6.45, dt, 1.12) && 0 : til(B, -.45, -8.05, dt, .9, alter); if (l) this.ny(3); }
    }
    if (kom === 3) {
      const par = (a, b, x = .45) => { til(B, -x, -8.05, dt, .5, a); til(G, x, -8.05, dt, .5, b); };
      this.manus([[0, () => this.RF.musikk(false)], [1.2, () => this.si('Presten: «Kjære brudepar, familie og venner. Velkommen til Mo kirke!»', 5)], [7, () => this.si('Presten: «Vil dere elske og ære hverandre, i gode og onde dager?»', 5)], [12.4, () => this.si('Brudgommen: «Ja!»', 2)], [14.8, () => this.si('Bruden: «Ja!»', 2)], [17.4, () => this.si('Presten: «Da kan dere gi hverandre ringene.»', 4.5)], [23.5, () => { this.si('Presten: «Nå er dere rette ektefolk!»', 5); this.RF.klapp(); this.RF.musikk('musikk/kirke.mp3'); this.RF.klokke(6, 1.7); }], [30, () => this.ny(4)]]);
      P.vink += ((t > 1 && t < 24 ? -.55 : 0) - P.vink) * Math.min(1, dt * 4); if (t < 11) par(alter, alter); else if (t < 24) par(PI / 2, -PI / 2, t > 17 ? .36 : .45); else par(PI / 2, -PI / 2, .235); const gi = t > 18.5 && t < 23 ? -.8 : 0; G.vink += (gi - G.vink) * Math.min(1, dt * 5); B.vink += ((t > 24 ? -.9 : -1) - B.vink) * Math.min(1, dt * 5); F.vink += ((t < 18 ? -1 : t > 24 ? -.8 - .2 * Math.sin(t * 15) : 0) - F.vink) * Math.min(1, dt * 6); F.yaw += vri(-1.2 - F.yaw) * Math.min(1, dt * 2); benk(this.pynt, t > 23.6 ? 1 : 0, dt, t, t > 23.6);
      this.blikk = t < 2.5 ? PI + .42 : null;
    }
    if (kom === 4) {
      til(B, -.33, 12.9, dt, 1.12, 0); til(G, .33, 12.9, dt, 1.12, 0); benk(this.pynt, 1, dt, t, t < 9); F.vink += ((t < 9 ? -.8 - .2 * Math.sin(t * 15) : 0) - F.vink) * Math.min(1, dt * 6); this.blikk = t < 9 ? -.12 : null; B.vink += ((t > 1.2 && t < 5 ? 1 : -1) - B.vink) * Math.min(1, dt * 5);
      this.manus([[1.3, () => this.si('Bruden: «Takk førr at du redda dagen!»', 5)]]); if (B.z > 12.6) { this.folk = this.folk.filter(p => p !== B && p !== G); this.ny(5); this.RF.ferdig(); }
    }
    if (kom === 5) benk(this.pynt, t < 3 ? 1 : 0, dt, t);
    this.kle(); this.bukett.visible = false; if (this.folk.includes(B)) this.hender(this.bukett, B, .02); this.pute.visible = false; if (kom >= 1 && kom < 4 && !(kom === 3 && t > 18)) this.hender(this.pute, F, 0);
  }
}
// Veien fra kirkedøra til graven. Kista starter litt ute på veien, så følget får plass bak.
const VEI = [[45.5, 321.35], [43.0, 321.2], [41.9, 319.6], [41.35, 316.6], [41.35, 308.6]], VL = VEI.map((_, i) => i ? VEI.slice(1, i + 1).reduce((s, p, j) => s + Math.hypot(p[0] - VEI[j][0], p[1] - VEI[j][1]), 0) : 0); export const GRAV = { x: 41.35, z: 308.6 };
/** Punkt og retning på veien, litt avrundet i svingene. */
const paaVei = s => { const f = q => { q = kl(q, 0, VL.at(-1)); let i = 1; while (i < VL.length - 1 && q > VL[i]) i++; const k = (q - VL[i - 1]) / (VL[i] - VL[i - 1]); return [0, 1].map(j => VEI[i - 1][j] + (VEI[i][j] - VEI[i - 1][j]) * k); }; let x = 0, z = 0; for (const o of [-.9, -.45, 0, .45, .9]) { const p = f(s + o); x += p[0] / 5; z += p[1] / 5; } if (s > VL.at(-1) - 1) [x, z] = f(s); const a = f(s - .9), b = f(s + .9); return { x, z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
const S0 = 3.6, S1 = VL.at(-1), KZ = -7.45, PLASS = [[1, .62], [-1, .62], [1, 0], [-1, 0], [1, -.62], [-1, -.62]];   // plassene rundt kista: spilleren går først til venstre
/** Begravelsen. Faser inne: 0 kransen, 1 sett deg, 2 seremonien, 3 løft kista, 4 ut midtgangen. Ute: 5 til graven, 6 senk, 7 senkes, 8 jordpåkastelse, 9 rose, 10 stillhet, 11 ferdig. */
export class Avskjed extends Hoytid {
  vri = 0; musikk = 'musikk/stille.mp3'; hilsen = 'Gå stille fram midtgangen med kransen.'; stille = true; s = 0; v = 0;
  bygg() {
    const w = [...KAAPE]; this.prest = pers(-.95, -9.15, 0, [.80, .785, .74], -1.05, { y: .16, h: 1 }); this.pynt = gjester(20, w, (x, z) => (x > 0 && x < 2.1 && z < -4.8) || (x < 0 && x > -2.2 && z < -5.5)); this.baerere = [[-1.35, 17], [-1.95, 17], [-1.35, 16], [-1.95, 16], [2.3, 35]].map(([x, r], i) => pers(x, BENKER[r][2] - .02, PI, i % 2 ? KULL : SVART, HERRE[i % 4], { z0: BENKER[r][2] - .02, opp: 0, tr: i * .15, sitt: 1, L: [.02, .02, .02], h: 1 })); this.folk = [this.prest, ...this.baerere, ...this.pynt];
    this.plagg(this.prest, albaForm([.115, .035, .20], [.62, .50, .22])); this.kiste = this.mesh(kisteForm(), this.lakk, 0, .56, KZ); this.bukk = this.mesh(bukkForm(), this.mat, 0, 0, KZ); this.krans = lagKrans(this.mat, new THREE.MeshStandardMaterial({ map: baandT(), roughness: .6, side: THREE.DoubleSide, envMapIntensity: 1.6 })); this.krans.visible = this.fase > 0; this.krans.position.set(0, .30, KZ + 1.13); this.krans.rotation.x = -.16; this.g.add(this.krans);
    for (const s of [-1, 1]) for (const z of [-8.35, -6.55]) { if (z > -7) continue; this.mesh(stakeForm(), this.mat, s * 1.02, 0, z); const f = this.mesh(new THREE.SphereGeometry(.016, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 7.6, 2.6) }), s * 1.02, 1.475, z); f.scale.y = 2.2; }
    if (this.fase >= 5) { this.kiste.visible = this.krans.visible = false; this.folk = this.pynt = []; }
  }
  get hud() { return [['Legg ned kransen', 'Gå fram til kista'], ['Sett deg på benken', 'Ringen på gulvet viser hvor'], ['Seremonien', 'Dra for å se deg rundt'], ['Hjelp til å bære kista', 'Gå til ringen på gulvet'], ['Bær kista ut', 'Gå rolig framover'], ['Bær kista til graven', 'Gå rolig framover'], ['Senk kista', this.naerG ? '' : 'Gå bort til graven'], ['Kista senkes', ''], ['Jordpåkastelse', ''], ['Legg ned en rose', this.naerG ? '' : 'Gå bort til graven'], ['Et stille øyeblikk', '']][this.fase]; }
  satt() { if (this.fase === 1) this.ny(2); }
  handling(q, f) {
    if (this.fase === 0) return f.fots.har === 'krans' && Math.hypot(q.x, q.z - (KZ + 1.13)) < 1.45 ? { t: 'Legg ned kransen', viktig: 1, f: () => { f.fots.har = null; this.krans.visible = true; this.opp.last = null; this.ny(1); this.si('Du la kransen ved kista.', 4); } } : null;
    if (this.fase === 2) return this.t > 3 && this.t < 38 ? { t: 'Gå videre', f: () => { this.t = 44; this.gjort = 8; this.RF.musikk('musikk/avskjed.mp3'); } } : null; if (f.fots.sitter && this.fase !== 3) return null; if (this.fase === 1) return this.settSeg(q, f);
    if (this.fase === 3) return f.fots.sitter ? { t: 'Reis deg', viktig: 1, f: () => f.fots.settDeg(null) } : this.klare && Math.hypot(q.x - .62, q.z - (KZ + .62)) < 1.25 ? { t: 'Løft kista', viktig: 1, f: () => { this.ny(4); this.s = 0; this.v = 0; this.baerer = true; this.bukk.visible = true; this.si('Bær rolig. Kirkeklokkene ringer.', 5); this.neste = 0; } } : null;
    return null;
  }
  kanUt() { return this.fase < 2; }
  oppdater(dt, meg) {
    this.t += dt; const t = this.t, P = this.prest, F = this.fase; this.ring.skjul(); if (F === 0) this.ring.sett(0, -5.55, [.75, .80, 1]); if (F === 1) this.ring.sett(.62, -6.1, [.75, .80, 1]);
    if (F === 2) { this.manus([[1.5, () => this.si('Presten: «Kjære familie og venner. Vi er samlet for å ta farvel.»', 5.5)], [8, () => this.si('Presten: «Vi minnes et langt liv, og alt dere fikk sammen.»', 5.5)], [14.5, () => this.si('Presten: «Takk for latteren, omsorgen og de gode dagene.»', 5.5)], [21, () => { this.RF.musikk(false); this.si('Vi er stille sammen.', 5); this.RF.klokke(1); }], [28, () => { this.RF.musikk('musikk/avskjed.mp3'); this.si('Presten: «La oss reise oss og synge sammen.»', 5); }], [34, () => this.si('♪ Alle synger.', 7)], [44, () => { }], [44, () => { }], [44.1, () => this.si('Presten: «Bærerne kan komme fram.»', 5)], [45, () => this.ny(3)]]); P.vink += ((t > 1 && t < 20 || t > 44 ? -.5 : 0) - P.vink) * Math.min(1, dt * 4); this.blikk = t < 2.5 ? PI + .34 : null; }
    const opp = F === 2 ? t > 29 : F >= 3; benk(this.pynt, opp ? 1 : 0, dt, t);
    if (F < 3) benk(this.baerere, opp ? 1 : 0, dt, t); if (F === 3) { const pv = [[-.72, -8.6], [-.72, -5.5], [0, KZ + 2.5]]; P.ledd ??= 0; if (P.ledd < 3 && til(P, ...pv[P.ledd], dt, 1.2)) P.ledd++; else if (P.ledd === 3) til(P, 0, KZ + 2.5, dt, 1.1, 0); if (P.z > -8.9) P.y = 0; let n = 0; this.baerere.forEach((p, i) => { if (p.sitt) { p.sitt = 0; p.y = 0; p.A = 0; p.vink = 0; p.ledd = 0; } const [s, z] = PLASS[i + 1], V = [[Math.sign(p.x) * .72, p.z], [Math.sign(p.x) * .72, KZ + 1.75], [s * .72, KZ + 1.75], [s * .60, KZ + z]], m = V[Math.min(3, p.ledd)]; if (t > 2.6 + i * .5 && til(p, ...m, dt, 1.1, 0)) { if (p.ledd >= 3) n++; else p.ledd++; } }); this.klare = n === 5 || t > 24; if (this.klare) this.ring.sett(.62, KZ + .62, [.75, .80, 1]); }
    if (F === 4) { const z = KZ + this.s, l = kl(this.t / 1.6, 0, 1); this.kiste.position.set(0, .56 + .04 * l + .006 * Math.sin(meg.fase * 2) * meg.A, z); this.baerere.forEach((p, i) => { const [s, a] = PLASS[i + 1]; p.x = s * .50; p.z = z + a; p.y = 0; p.yaw = 0; p.vink = 0; gang(p, this.v, dt); }); til(P, 0, z + 2.5, dt, 1.6, 0); this.pynt.forEach(p => { if (z > p.z + 1.5) p.yaw += vri(.0 + Math.sign(-p.x) * .6 - p.yaw) * Math.min(1, dt * 2); }); if (this.krans.visible) { this.krans.position.set(0, .62, KZ); this.krans.rotation.x = -1.2; } this.klokker(dt); }
    this.kle();
  }
  klokker(dt) { if ((this.neste = (this.neste ?? 0) - dt) <= 0) { this.neste = 5.2; this.RF.klokke(1); } }
  /** Spilleren går først til venstre og styrer farten til hele følget. */
  baerInne(dt, g, fots) { const q = fots.rq, m = Math.min(1, Math.hypot(g.x, g.y)); this.v += ((this.t > 1.6 && m > .15 ? .95 * Math.min(1, m * 1.2) : 0) - this.v) * Math.min(1, dt * 3); this.s = Math.min(this.s + this.v * dt, 12.0 - KZ - .4); fots.x0 = q.x; fots.z0 = q.z; q.x += (.50 - q.x) * Math.min(1, dt * 6); q.z = KZ + this.s + .62; q.y = 0; q.yaw += vri(0 - q.yaw) * Math.min(1, dt * 6); q.v = this.v; fots.etter(q, dt); return this.s >= 12.0 - KZ - .41; }
  /** Kameraet går bak følget, høyt nok til at man ser hvor man går. */
  kamera(rq) { if (this.ute && this.gp && [7, 8, 10].includes(this.fase) && Math.hypot(this.opp.fot.q.x - this.gp.x, this.opp.fot.q.z - this.gp.z) < 7) return { x: this.gp.x, y: this.gp.y + .25, z: this.gp.z - .1, yaw: PI + .30 - .05 * this.vri, L: this.fase === 7 ? 4.3 : 5.2, v: this.fase === 7 ? .72 : .50 }; if (!this.baerer) return null; if (!this.ute) { const z = KZ + this.s; return { x: 0, y: 1.1, z: z + .4, yaw: 0, L: kl(z + 11.6, 3.4, 5.2), v: .40 }; } const p = paaVei(this.s); return { x: p.x, y: this.gp.y + 1.1, z: p.z, yaw: p.yaw, L: 5.6, v: .42 }; }
  // --- ute ---
  /** Følget kommer ut av kirkedøra. */
  utDora(fots, RF) { this.RF = RF; this.ute = true; this.fase = 5; this.t = 0; this.s = S0; this.v = 0; this.gp = this.opp.gp; this.plass = null; const F = this.opp.folk, mk = (J, i, o) => ({ regi: 1, x: VEI[0][0], z: VEI[0][1], y: this.gp.y, yaw: -1.57, v: 0, vx: 0, vz: 0, fase: rnd() * 6, A: 0, vink: 0, pause: 0, flukt: 0, sint: 0, h: .97 + rnd() * .07, br: 1, J, B: [.02, .02, .025], L: KAAPE[i % 4], S: 1.1 + (i * .17) % .28, re: 0, ...o }); this.baerU = PLASS.slice(1).map((_, i) => mk(i % 2 ? KULL : SVART, i, { h: 1 })); this.prestU = mk([.80, .785, .74], 0, { h: 1, L: [.02, .02, .02] }); this.folge = Array.from({ length: 10 }, (_, i) => mk(KAAPE[i % 4], i + 1, { bak: 1.9 + (i / 2 | 0) * .95, side: i % 2 ? .42 : -.42 })); F.folk.push(...this.baerU, this.prestU, ...this.folge); this.alba ||= (() => { const m = new THREE.Mesh(albaForm([.115, .035, .20], [.62, .50, .22]), this.gp.mat); m.castShadow = true; this.gp.g.parent.add(m); return m; })(); this.alba.visible = this.gp.kiste.visible = true; const k = this.gp.kiste; if (!k.parent) this.gp.g.parent.add(k); this.stegUte(0, { x: 0, y: 0 }, fots); }
  /** Bæringen ute, og det som skjer ved graven. */
  stegUte(dt, g, fots) {
    this.t += dt; const q = fots.q, G = this.gp, H = (p, y) => { const h = fots.hoyde(p.x, p.z, p.y ?? G.y); p.y += (Math.max(h, y ?? -99) - p.y) * (dt ? Math.min(1, dt * 12) : 1); }, k = G.kiste, F = this.fase;
    if (F === 5) { const m = Math.min(1, Math.hypot(g.x, g.y)); this.v += ((m > .15 ? .95 * Math.min(1, m * 1.2) : 0) - this.v) * Math.min(1, dt * 3); this.s = Math.min(S1, this.s + this.v * dt); const p = paaVei(this.s), s = Math.sin(p.yaw), c = Math.cos(p.yaw), slutt = kl((this.s - (S1 - 2.6)) / 1.6, 0, 1), b = .50 + .24 * slutt, st = (o, a) => [p.x + c * b * o + s * a, p.z - s * b * o + c * a]; if (this.s >= S1) { this.v = 0; }
      fots.x0 = q.x; fots.z0 = q.z; [q.x, q.z] = st(...PLASS[0]); q.yaw += vri(p.yaw - q.yaw) * (dt ? Math.min(1, dt * 8) : 1); q.v = this.v; H(q); if (dt) fots.etter(q, dt); this.baerU.forEach((r, i) => { [r.x, r.z] = st(...PLASS[i + 1]); r.yaw = p.yaw; H(r); gang(r, this.v, dt); }); const y0 = Math.max(fots.hoyde(p.x, p.z, G.y), G.y - .02); k.position.set(p.x, y0 + .60 - .46 * kl((this.s - (S1 - .35)) / .35, 0, 1), p.z); k.rotation.y = p.yaw; this.klokker(dt);
      const P = this.prestU, a = paaVei(Math.min(S1 + 0, this.s + 2.5)); if (this.s + 2.5 < S1 - 1.2) { const px = P.x, pz = P.z; P.x = a.x; P.z = a.z; P.yaw = a.yaw; gang(P, this.v, dt); } else til(P, G.x - .95, G.z - 1.9, dt, 1.1, .4); H(P);
      this.folge.forEach(r => { const a = paaVei(this.s - r.bak), e = Math.sin(a.yaw), d = Math.cos(a.yaw), x = a.x + d * r.side, z = a.z - e * r.side; r.x = x; r.z = z; r.yaw = a.yaw; gang(r, this.v, dt); if (this.s - r.bak < .5) r.y = -60; else if (r.y < -20) r.y = fots.hoyde(x, z, G.y); else H(r); });
      if (this.s >= S1 && this.t > .5) { this.baerer = false; this.ny(6); this.neste = 99; this.folge.forEach(r => { if (r.y < -20) { r.x = VEI[1][0]; r.z = VEI[1][1]; r.y = G.y; } }); this.si('Kista står over graven.', 4); } this.alb(); return; }
    this.vri = (this.vri || 0) + dt * .25;   // kameraet glir sakte rundt graven
    // Følget stiller seg i to rekker nord og vest for graven, så spilleren ser den fra sør. De på høyre side går langs graven forbi jordhaugen først.
    this.plass ||= (() => { const H = this.baerU.filter(r => r.x > G.x), V = this.baerU.filter(r => r.x <= G.x); return [...H.sort((a, b) => a.z - b.z), ...this.folge, ...V.sort((a, b) => a.z - b.z)].map((r, i, L) => { const a = 2.25 + i / (L.length - 1) * 2.85, R1 = 2.15 + (i % 2) * .68; return [r, G.x + Math.sin(a) * R1 * .95, G.z + Math.cos(a) * (R1 + .75)]; }); })();
    for (const [r, x, z] of this.plass) { if (F < 11) { const dx = r.x - G.x, dz = r.z - G.z, ost = dx > .5 && dx < 1.35 && dz > -1.85 && dz < 1.9, sor = !ost && dz > -1.2 && dx > -1.5; til(r, ost ? G.x + 1.0 : sor ? G.x - 1.8 : x, ost ? G.z - 2.15 : sor ? Math.max(r.z - .8, G.z + (dz > 1.9 ? 1.9 : -9)) : z, dt, 1.05, Math.atan2(G.x - r.x, G.z - r.z)); this.utenom(r); } H(r); }
    const P = this.prestU; til(P, G.x - .55, G.z - 1.95, dt, 1, .25); H(P); if (F === 7) { G.senk(kl((this.t - .4) / 7, 0, 1) * 1.05); if (this.t > 8.2) this.ny(8); } if (F <= 8 || F >= 9) k.position.set(G.x, G.y + .14 - G.senket, G.z);
    if (F === 8) { this.manus([[.4, () => { this.si('Presten: «Av jord er du kommet.»', 3.4); this.RF.jord(); }], [4.2, () => { this.si('Presten: «Til jord skal du bli.»', 3.4); this.RF.jord(); }], [8, () => { this.si('Presten: «Av jorden skal du igjen oppstå.»', 4); this.RF.jord(); }], [12.5, () => { this.ny(9); this.si('Du kan legge ned en rose.', 5); }]]); P.vink += (((this.t % 3.8) < 1.6 ? -.9 : 0) - P.vink) * Math.min(1, dt * 5); } else P.vink += (0 - P.vink) * Math.min(1, dt * 4);
    if (G.rose.visible) { const m = G.rose.position; m.y += (-G.senket + .14 + .52 - m.y) * Math.min(1, dt * 2.6); }
    if (F === 10) { this.klokker(dt); this.manus([[.5, () => this.si('Et stille øyeblikk.', 5)], [9, () => { this.si('Presten: «Takk for følget. Dere er velkomne til minnesamvær på Meyergården.»', 6.5); }], [12, () => { this.fase = 11; this.slipp(); this.RF.neste(); }]]); }
    this.alb();
  }
  alb() { const p = this.prestU, m = this.alba; m.position.set(p.x, p.y, p.z); m.rotation.set(0, p.yaw, .012 * p.A * Math.sin(p.fase)); m.scale.setScalar(p.h); }
  /** Holder folk og spiller unna den åpne graven. */
  utenom(q, m = .30) { const G = this.gp, dx = q.x - G.x, dz = q.z - G.z, a = G.HB + .16 + m - Math.abs(dx), b = G.HL + .24 + m - Math.abs(dz); if (a > 0 && b > 0) { if (a < b) q.x += (Math.sign(dx) || 1) * a; else q.z += (Math.sign(dz) || 1) * b; } const X = q.x - G.x - 2.15, Z = q.z - G.z + .2, r = Math.hypot(X, Z / 1.6); if (r < .75 + m && r > 1e-3) { q.x += X / r * (.75 + m - r); q.z += Z / r * (.75 + m - r); } }
  get mal() { if (!this.ute || this.fase >= 11) return null; const q = this.opp.fot.q; return { x: this.gp.x, z: this.gp.z, lever: 1, liten: 1, skjult: this.fase === 5 || Math.hypot(q.x - this.gp.x, q.z - this.gp.z) < 7 }; }
  get naerG() { const q = this.opp.fot?.q; return !!q && !!this.gp && Math.hypot(q.x - this.gp.x, q.z - this.gp.z) < 3.4; }
  handlingUte(q) { if (this.baerer) return null; const d = Math.hypot(q.x - this.gp.x, q.z - this.gp.z); if (d > 3.4) return null; if (this.fase === 6) return { t: 'Senk kista', viktig: 1, f: () => { this.ny(7); this.si('Kista senkes ned i graven.', 5); } }; if (this.fase === 9) return { t: 'Legg ned en rose', viktig: 1, f: () => { const r = this.gp.rose; r.visible = true; r.position.set(.05, 1.1, .25); r.rotation.y = .5; this.ny(10); this.neste = 1.5; } }; return null; }
  /** Folkene går hver til sitt når alt er over. */
  slipp() { for (const r of [...(this.baerU || []), ...(this.folge || []), ...(this.prestU ? [this.prestU] : [])]) { r.A = r.vink = 0; if (r.y < -20) r.borte = 1; this.opp.gamle.push(r); } }
  /** Spilleren hoppet til et annet sted mens kista ble båret: følget går videre alene. */
  hoppet(fots, RF) { if (!this.baerer) return; if (!this.ute) this.utDora(fots, RF); this.s = S1; this.baerer = false; this.ny(6); }
  slutt() { this.av(); if (this.ute) { if (this.fase < 11) this.slipp(); } if (this.alba) this.alba.visible = false; }
}
let bT = null; export const baandT = () => bT ||= T(lerret(64, 256, (g, w, h) => { g.fillStyle = '#efeadd'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8a24e'; g.fillRect(3, 0, 3, h); g.fillRect(w - 6, 0, 3, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-PI / 2); g.fillStyle = '#2c2620'; g.font = 'italic 600 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Hvil i fred', 0, 2); g.restore(); }), true, false, true);
export const HOYTID = { vielse: Vielse, avskjed: Avskjed };
