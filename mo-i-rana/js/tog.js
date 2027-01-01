// Malmtoget: kjører av seg selv langs hovedsporet, eller etter ordre fra oppdraget. Stedet måles som s, meter langs linja til lokets front.
import * as THREE from 'three';
import { U } from './delt.js';
import { flekk, lysprikker } from './trafikk.js';
import { SKINNE } from './bane.js';
import { LOK, VOGN, lokForm, vognForm, malmForm, togMat } from './togform.js';
const kl = (v, a, b) => Math.min(b, Math.max(a, v)), Y = new THREE.Vector3(0, 1, 0), V1 = new THREE.Vector3(1, 1, 1);
export class Tog {
  constructor(bane, ter, liten) {
    Object.assign(this, { bane, linje: bane.linje, ter, N: liten ? 18 : 30, naerR: liten ? 60 : 95, s: 0, v: 0, dir: 1, paa: false, last: true, vent: 25, maal: 16, stopp: null, biler: [], hendelser: [], regi: null, rist: 0 }); this.L = LOK + this.N * VOGN; this.lys = { value: new THREE.Vector3(1, 0, 1) };
    const m = togMat(this.lys), I = (g, n, sk) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('iV', a); a.setUsage(THREE.DynamicDrawUsage); const q = new THREE.InstancedMesh(g, m, n); q.iV = a; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.castShadow = sk; q.receiveShadow = true; q.frustumCulled = false; q.count = 0; return q; };
    this.m = { lok: I(lokForm(true), 1, true), lokF: I(lokForm(false), 1, false), vogn: I(vognForm(true), this.N, true), vognF: I(vognForm(false), this.N, false), malm: I(malmForm(true), this.N, false), malmF: I(malmForm(false), this.N, false) }; this.g = new THREE.Group(); this.g.add(...Object.values(this.m)); this.kj = flekk(2, 1); this.g.add(this.kj); Object.assign(this, lysprikker(8)); this.g.add(this.glo); this.g.visible = false;
    { const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '800 54px Overpass, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('MALMEKSPRESSEN', 4, 35); g.font = '700 40px Overpass, Arial, sans-serif'; g.textAlign = 'right'; g.fillText('24 001', 1018, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const M = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .035 }), P = new THREE.PlaneGeometry(9.6, .6); this.navn = new THREE.Group(); for (const s of [1, -1]) { const q = new THREE.Mesh(P, M); q.position.set(1.466 * s, 2.03, 0); q.rotation.y = s * Math.PI / 2; this.navn.add(q); } this.g.add(this.navn); }
  }
  /** Lar toget begynne ved s. dir 1: mot sørvest gjennom byen, -1: tilbake mot gruva. */
  start(s, v, { dir = 1, last = dir > 0, maal = v } = {}) { Object.assign(this, { s, v, dir, last, maal, stopp: null, paa: true, staar: 0, tuta: 0 }); this.g.visible = true; }
  bort() { this.paa = false; this.g.visible = false; this.biler.length = 0; this.v = 0; this.bane.uTogS.value.set(-9, -9); this.vent = 75 + Math.random() * 70; }
  /** Oppdraget slipper toget: det kjører videre av seg selv. */
  fri() { this.regi = null; this.mannskap = null; this.stopp = null; this.maal = 15; }
  /** Et sted på plattformen, o meter ut fra midten av sporet. */
  plattform(s, o) { const q = this.linje.ved(s), [x, z] = this.linje.ret(s), k = this.bane.plass[2] * o; return { x: q.x - z * k, z: q.z + x * k }; }
  /** s på linja for et punkt d meter bak fronten. */
  bak(d) { return this.dir > 0 ? this.s - d : this.linje.L - this.s + d; }
  tut() { this.hendelser.push('horn'); this.tuta = 7; }
  /** Meter igjen til et sted på linja, regnet i kjøreretningen. */
  igjen(s) { return (this.dir > 0 ? s : this.linje.L - s) - this.s; }
  oppdater(dt, F, folk, kam) {
    if (!this.paa) { if (!this.regi && (this.vent -= dt) < 0) { const d = this.sist === 1 ? -1 : 1; this.sist = d; this.start(d > 0 ? this.foerste ? 0 : 1800 : 0, 15, { dir: d }); this.foerste = 1; } if (!this.paa) return; }
    const L = this.linje; let v1 = this.maal; if (this.stopp != null) v1 = Math.min(v1, Math.sqrt(Math.max(0, 2 * .62 * (this.stopp - this.s - .05)))); this.brems = v1 < this.v - .05; this.v = this.v < v1 ? Math.min(v1, this.v + .45 * dt) : Math.max(v1, this.v - 1.1 * dt); if (this.stopp != null && this.stopp - this.s < .3) this.v = 0; this.s += this.v * dt; this.staar = this.v < .02 ? this.staar + dt : 0; this.tuta -= dt; this.vakt(dt, folk.folk); if (this.s - this.L > L.L) { this.bort(); return; }
    // plasser vognene: hver står på to boggier som følger sporet
    const B = this.biler, a = this._a ||= {}, b = this._b ||= {}; B.length = this.N + 1; for (let i = 0; i <= this.N; i++) { const c = i ? LOK + VOGN * (i - .5) : LOK / 2, p = i ? 3.35 : 6.75, q = B[i] ||= {}; L.ved(this.bak(c - p), a); L.ved(this.bak(c + p), b); q.x = (a.x + b.x) / 2; q.z = (a.z + b.z) / 2; q.y = (a.y + b.y) / 2 + SKINNE; q.yaw = Math.atan2(a.x - b.x, a.z - b.z); q.hell = Math.atan2(a.y - b.y, 2 * p); q.hl = (i ? VOGN : LOK) / 2; q.ute = this.bak(c) < 4 || this.bak(c) > L.L - 4; }
    this.bane.uTogS.value.set(Math.min(this.bak(this.L), this.bak(0)), Math.max(this.bak(this.L), this.bak(0)));
    // spilleren: stengt av toget, og kastet unna hvis det kommer i fart
    const P = F; this.varsle(P, folk); this.rist = 0; for (const q of B) { const d = Math.hypot(q.x - kam.x, q.z - kam.z); if (d < 40) this.rist = Math.max(this.rist, (1 - d / 40) * Math.min(1, this.v / 12)); } this.treff(F, folk); this.tegn(kam);
  }
  /** Vaktbyttet: toget står til lokføreren har gått om bord, tuter og kjører videre. */
  vakt(dt, F) {
    const q = this.mannskap; if (q && this.staar > .6) { if (F.indexOf(q) < 0 || q.borte || this.staar > 40 || Math.hypot(q.x - q.fast[0], q.z - q.fast[1]) < .9 && (this.om = (this.om || 0) + dt) > .5) { q.borte = true; this.mannskap = null; this.om = 0; this.avgang = 3; } }
    if (this.avgang > 0 && (this.avgang -= dt) <= 0) { this.fri(); this.tut(); }
  }
  /** Tuter når noen står i veien foran, og før plattformen. */
  varsle(F, folk) { if (this.tuta > 0 || this.v < 3) return; const pl = this.bane.plass, ig = this.igjen(this.dir > 0 ? pl[0] : pl[1]); if (ig > 60 && ig < 75) return this.tut(); for (const q of folk.meg ? [folk.meg] : [F]) { const n = Math.hypot(q.x - this.biler[0].x, q.z - this.biler[0].z) < 260 && this.linje.naermest(q.x, q.z); if (n && n.e < 3.4) { const g = this.igjen(n.s); if (g > 0 && g < 190) return this.tut(); } } }
  treff(F, folk) {
    const gaar = folk.meg, prov = (x, z, y, r, f) => { for (const q of this.biler) { if (q.ute || Math.abs(x - q.x) > 15 || Math.abs(z - q.z) > 15 || Math.abs(y - q.y) > 2.6) continue; const s = Math.sin(q.yaw), c = Math.cos(q.yaw), dx = x - q.x, dz = z - q.z, la = dx * s + dz * c, lb = dx * c - dz * s, hl = q.hl, hb = 1.55; let qa = kl(la, -hl, hl), qb = kl(lb, -hb, hb), na = la - qa, nb = lb - qb, e = Math.hypot(na, nb), dyb; if (e >= r) continue; if (e < 1e-3) { const sd = hb - Math.abs(lb), fr = q === this.biler[0] ? hl - la : 99; if (fr < sd + 1.2) { na = 1; nb = 0; dyb = fr + r; } else { na = 0; nb = lb >= 0 ? 1 : -1; dyb = sd + r; } } else { na /= e; nb /= e; dyb = r - e; } f(q, x - (na * s + nb * c) * 0, na * s + nb * c, na * c - nb * s, dyb, na, lb); return true; } return false; };
    const fart = q => [Math.sin(q.yaw) * this.v, Math.cos(q.yaw) * this.v];
    { const { o: SO, R } = F.K; for (const o of SO) { const s = Math.sin(F.yaw), c = Math.cos(F.yaw), x = F.x + s * o, z = F.z + c * o; prov(x, z, F.y, R, (q, _, nx, nz, dyb, na, lb) => { const [tx, tz] = fart(q); if (gaar) { F.x += nx * dyb; F.z += nz * dyb; if (na > .5) { const k = lb >= 0 ? 1 : -1; F.x += Math.cos(q.yaw) * k * .5; F.z -= Math.sin(q.yaw) * k * .5; } return; } F.vx -= tx; F.vz -= tz; F.dytt(x - nx * R, z - nz * R, nx, nz, dyb, .3); F.vx += tx; F.vz += tz; if (na > .5 && this.v > 3) { const k = (lb >= 0 ? 1 : -1) * Math.min(7, this.v * .5); F.vx += Math.cos(q.yaw) * k; F.vz -= Math.sin(q.yaw) * k; F.r += k * .25; F.dy += Math.min(3.2, this.v * .2); if (!(this.kTid > 0)) { this.kTid = 4; F.melding = 'Toget kan ikke stoppe. Hold sporet fritt!'; } } }); } this.kTid = (this.kTid || 0) - 1 / 60; }
    for (const b of F.stille) prov(b.x, b.z, b.y, 1.6, (q, _, nx, nz, dyb, na, lb) => { b.x += nx * dyb; b.z += nz * dyb; if (na > .5) { const k = lb >= 0 ? .7 : -.7; b.x += Math.cos(q.yaw) * k; b.z -= Math.sin(q.yaw) * k; } });
    if (gaar) prov(gaar.x, gaar.z, gaar.y, .38, (q, _, nx, nz, dyb, na, lb) => { gaar.x += nx * dyb; gaar.z += nz * dyb; if (na > .5) { const k = lb >= 0 ? 1 : -1; gaar.x += Math.cos(q.yaw) * k * 2.4; gaar.z -= Math.sin(q.yaw) * k * 2.4; } });
  }
  tegn(kam) {
    const M = this._M ||= new THREE.Matrix4(), Q = this._Q ||= new THREE.Quaternion(), E = this._E ||= new THREE.Euler(0, 0, 0, 'YXZ'), P = this._P ||= new THREE.Vector3(), m = this.m, n = { lok: 0, lokF: 0, vogn: 0, vognF: 0, malm: 0, malmF: 0 }, sett = (k, v) => { const I = m[k]; I.setMatrixAt(n[k], M); I.iV.setX(n[k]++, v); };
    this.biler.forEach((q, i) => { if (q.ute) return; const naer = Math.hypot(q.x - kam.x, q.z - kam.z) < this.naerR; M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E.set(-q.hell, q.yaw, 0)), V1); if (!i) { sett(naer ? 'lok' : 'lokF', 0); this.navn.position.copy(P); this.navn.quaternion.copy(Q); this.navn.updateMatrixWorld(true); this.lokM = (this.lokM ||= new THREE.Matrix4()).copy(M); } else { const v = 1 + (i * 37 % 29) / 29; sett(naer ? 'vogn' : 'vognF', v); if (this.last) sett(naer ? 'malm' : 'malmF', v); } });
    for (const k in m) { const I = m[k]; I.count = n[k]; I.visible = n[k] > 0; I.instanceMatrix.needsUpdate = I.iV.needsUpdate = true; } this.navn.visible = n.lok > 0;
    const l = this.biler[0]; let g = 0; const s = Math.sin(l.yaw), c = Math.cos(l.yaw), prikk = (x, y, z, r, F) => { P.set(x, y, z).applyMatrix4(this.lokM); this.gP.setXYZ(g, P.x, P.y, P.z); this.gR.setXYZ(g, s * r, 0, c * r); this.gF.setXYZ(g++, ...F); }; if (!l.ute) { for (const x of [-.98, .98]) prikk(x, 1.84, 11.3, 1, [5.2, 4.8, 4.1]); prikk(0, 3.9, 10.36, 1, [4.2, 3.9, 3.3]); }
    this.glo.geometry.setDrawRange(0, g); this.gP.needsUpdate = this.gF.needsUpdate = this.gR.needsUpdate = true; this.kj.A.setXYZW(0, l.x, l.y - SKINNE + .05, l.z, l.yaw); this.kj.B.setXYZW(0, 3.2, 40, 11.2, 1); this.kj.A.setXYZW(1, l.x, l.y - SKINNE + .05, l.z, l.yaw); this.kj.B.setXYZW(1, 2.6, 40, 24, 1); this.kj.geometry.instanceCount = l.ute ? 0 : 2; this.kj.A.needsUpdate = this.kj.B.needsUpdate = true;
  }
  /** Avstanden fra et punkt til loket og til nærmeste vogn, til lyden. */
  avstander(x, z) { let v = 1e9, n = null; for (let i = 1; i < this.biler.length; i++) { const q = this.biler[i], d = Math.hypot(q.x - x, q.z - z); if (d < v) { v = d; n = q; } } const l = this.biler[0]; return { lok: Math.hypot(l.x - x, l.z - z), vogn: v, l, n }; }
  /** Tegner toget og sporet på kartet. Nullpunktet er der spilleren er. */
  kart(g, x, z, R) { g.strokeStyle = 'rgba(205,212,220,.55)'; g.lineWidth = 3; g.setLineDash([7, 5]); g.beginPath(); let p = false; for (let i = 0; i < this.linje.p.length; i += 3) { const q = this.linje.p[i], dx = q[0] - x, dz = q[1] - z; if (Math.abs(dx) > R || Math.abs(dz) > R) { p = false; continue; } p ? g.lineTo(dx, dz) : g.moveTo(dx, dz); p = true; } g.stroke(); g.setLineDash([]); if (!this.paa) return; for (const [f, b] of [['#fff', 13], ['#e5342b', 8]]) { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); p = false; for (let i = this.biler.length - 1; i >= 0; i--) { const q = this.biler[i], dx = q.x - x, dz = q.z - z; if (Math.abs(dx) > R * 1.3 || Math.abs(dz) > R * 1.3) { p = false; continue; } p ? g.lineTo(dx, dz) : g.moveTo(dx, dz); p = true; } g.stroke(); } const l = this.biler[0], dx = l.x - x, dz = l.z - z; if (Math.abs(dx) < R && Math.abs(dz) < R) { g.fillStyle = '#e5342b'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(dx, dz, 11, 0, 7); g.fill(); g.stroke(); } }
}
