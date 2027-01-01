// Brøytevakta: nysnø i sentrumsgatene, og skjæret som skyver den til høyre. Snølaget er et kart på 1024 × 1024 punkter
// som både bakken (terreng.js, NYSNO) og fysikken (Terreng.topp) leser. 0 er brøytet, NORMAL er nattas snø, og over det er snøvollen etter skjæret.
import * as THREE from 'three';
import { U, TAAKE, STOY } from './delt.js';
const kl = (v, a, b) => Math.min(b, Math.max(a, v)), ss = t => { t = kl(t, 0, 1); return t * t * (3 - 2 * t); };
export const N = 1024, M = .3, X0 = -240, Z0 = 130, NORMAL = 110, HOYDE = .42, REST = 5;
/** Gatene som skal brøytes: [x, z, bredde]. Linjene er fra data/veier.json: Kirkegata fra Sørlandsveien, og kvartalet Elias Blix' gate, Per Hellerviks gate og Kirkegata. */
export const GATER = [
  [[-184.4, 350.9, 7], [-131.4, 344.1, 7], [-24.7, 330.1, 7]],
  [[-24.7, 330.1, 7], [-34.9, 276.5, 7], [-44.3, 231.1, 7], [-43.7, 224.2, 7], [-40.1, 218.1, 7], [-15.8, 208.7, 7]],
  [[-15.8, 208.7, 5.6], [1.5, 251.8, 5.6], [9.9, 292.1, 5.6], [10.9, 301, 5.6], [11.6, 313.9, 5.6], [11.4, 327, 5.6]],
  [[11.4, 327, 5.6], [-24.7, 330.1, 5.6]]];
/** Her står brøytebilen når vakta begynner. */
export const PLASS = [-179.6, 379.5, -3.024];
/** Skjæret i lastebilens egne mål: venstre ende lengst fram, høyre ende bakerst. */
export const SKJAER = { v: [1.78, 5.50], h: [-1.78, 4.72] };
export class Broyt {
  constructor(ter) {
    this.ter = ter; this.x0 = X0; this.z0 = Z0; this.bredde = N * M; this.hoyde = HOYDE; this.a = new Uint8Array(N * N); this.paa = false; this.celler = []; this.rekt = null; this.lagT = null; this.skum = null; this.last = 0; this.mengde = 0; this.hopp = 0;
  }
  /** Nysnø i gatene. Uten lagre begynner vakta på nytt. lagre: cellene som allerede er brøytet. */
  start(lagre) {
    const a = this.a; a.fill(0); this.celler = []; this.paa = true; this.ferdig = false; this.styrke = 1; this.sist = null;
    const gate = P => {
      for (let i = 0; i < P.length - 1; i++) { const [ax, az, w0] = P[i], [bx, bz, w1] = P[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, R = 6.2; const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - X0) / M)), i1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + R - X0) / M)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - Z0) / M)), j1 = Math.min(N - 1, Math.ceil((Math.max(az, bz) + R - Z0) / M));
        for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = X0 + (k + .5) * M - ax, z = Z0 + (j + .5) * M - az, t = kl((x * dx + z * dz) / l2, 0, 1), d = Math.hypot(x - dx * t, z - dz * t), h = (Math.min(w0, w1) / 2) + .5, v = NORMAL * ss((h + 1.7 - d) / 1.7); const q = j * N + k; if (v > a[q]) a[q] = v; } }
      // ruter på seks meter i hvert kjørefelt: de viser hva som gjenstår
      let L = 0; for (let i = 0; i < P.length - 1; i++) L += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); const n = Math.round(L / 6); let i = 0, s0 = 0; for (let k = 0; k < n; k++) { const s = (k + .5) * L / n; let l; while (s > s0 + (l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])) && i < P.length - 2) { s0 += l; i++; } const t = (s - s0) / l, hx = (P[i + 1][0] - P[i][0]) / l, hz = (P[i + 1][1] - P[i][1]) / l, x = P[i][0] + hx * l * t, z = P[i][1] + hz * l * t, o = Math.min(P[i][2], P[i + 1][2]) / 4 + .05; for (const f of [1, -1]) this.celler.push({ x: x - hz * o * f, z: z + hx * o * f, hx: hx * f, hz: hz * f, l: L / n / 2, ok: false }); }
    };
    for (const g of GATER) gate(g); this.celler = this.celler.filter((c, i, A) => !A.slice(0, i).some(d => Math.hypot(c.x - d.x, c.z - d.z) < 1.6));   // kryssene telles én gang
    if (lagre) { this.celler.forEach((c, i) => { if (lagre[i] === '1') { c.ok = true; for (let u = -c.l - .3; u <= c.l + .3; u += M * .7) for (let v = -1.9; v <= 1.9; v += M * .7) { const k = this.ix(c.x + c.hx * u - c.hz * v, c.z + c.hz * u + c.hx * v); if (k >= 0) a[k] = REST; } } }); }
    this.ant = this.celler.length; this.tell(); this.lagTekstur(); this.tex.needsUpdate = true; this.rekt = null; this.ter.nysno(this); return this;
  }
  get inngang() { return [GATER[0][0][0], GATER[0][0][1]]; }
  lagTekstur() { if (this.tex) return; const T = () => { const t = new THREE.DataTexture(this.a, N, N, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }; this.tex = T(); this.kilde = T(); }
  ix(x, z) { const i = Math.floor((x - X0) / M), j = Math.floor((z - Z0) / M); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; }
  /** Snølagets tykkelse i meter. */
  dybde(x, z) { if (!this.paa) return 0; const u = (x - X0) / M - .5, v = (z - Z0) / M - .5; if (u < 0 || v < 0 || u > N - 2 || v > N - 2) return 0; const i = u | 0, j = v | 0, s = u - i, t = v - j, a = this.a, k = j * N + i; return ((a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + N] * (1 - s) + a[k + N + 1] * s) * t) / 255 * HOYDE * this.styrke; }
  tell() { this.gjort = this.celler.reduce((s, c) => s + c.ok, 0); this.andel = this.gjort / (this.ant || 1); }
  lagret() { return this.celler.map(c => c.ok ? 1 : 0).join(''); }
  /** Er et punkt i gatene som skal brøytes? Brukes til å holde trafikken unna. */
  naer(x, z) { return x > X0 + 30 && x < X0 + N * M - 20 && z > Z0 + 10 && z < Z0 + N * M - 10 && this.celler.some(c => Math.abs(c.x - x) < 9 && Math.abs(c.z - z) < 9); }
  sett(k, v) { this.a[k] = v; const i = k % N, j = (k / N) | 0, r = this.rekt; if (!r) this.rekt = [i, j, i, j]; else { if (i < r[0]) r[0] = i; if (j < r[1]) r[1] = j; if (i > r[2]) r[2] = i; if (j > r[3]) r[3] = j; } }
  /** Flytter skjæret fra forrige til nåværende plass og skyver snøen til høyre. Gir mengden snø som ble flyttet (m³). */
  skyv(f, ned) {
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw), P = ([l, a]) => [f.x + c * l + s * a, f.z - s * l + c * a], A = P(SKJAER.v), B = P(SKJAER.h), S = this.sist; this.sist = ned ? [A, B] : null; if (!ned || !S) return 0;
    const v = Math.abs(f.fart) * 3.6, mister = ss((v - 42) / 16), rest = Math.round(REST + mister * NORMAL * .62); this.hopp = mister; const n = Math.min(12, Math.max(1, Math.ceil(Math.max(Math.hypot(A[0] - S[0][0], A[1] - S[0][1]), Math.hypot(B[0] - S[1][0], B[1] - S[1][1])) / (M * .7)))), m = 18; let tatt = 0;
    for (let q = 1; q <= n; q++) { const t = q / n, ax = S[0][0] + (A[0] - S[0][0]) * t, az = S[0][1] + (A[1] - S[0][1]) * t, bx = S[1][0] + (B[0] - S[1][0]) * t, bz = S[1][1] + (B[1] - S[1][1]) * t; let bit = 0;
      for (let i = 0; i <= m; i++) for (const b of [0, -.24]) { const k = this.ix(ax + (bx - ax) * i / m + s * b, az + (bz - az) * i / m + c * b); if (k < 0) continue; const h = this.a[k]; if (h > rest) { bit += h - rest; this.sett(k, rest); } }
      if (bit > 0) { tatt += bit; const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L; let igjen = bit * .62; for (let u = .22; u < 1.9 && igjen > 0; u += M * .8) { const tak = 235 - Math.max(0, u - .55) * 120, k = this.ix(bx + ux * u - s * .15, bz + uz * u - c * .15); if (k < 0) continue; const h = this.a[k], g = Math.min(igjen, Math.max(0, tak - h)); if (g > 0) { this.sett(k, Math.round(h + g)); igjen -= g; } } } }
    return tatt / 255 * HOYDE * M * M;
  }
  /** Hjulene trykker ned spor i snøen. */
  hjul(f) { const { A, B, SPOR } = f.K, s = Math.sin(f.yaw), c = Math.cos(f.yaw), tung = f.K.tak > 2, W = tung ? .22 : .13; for (const a of tung ? [A, -B, -B - 1.35] : [A, -B]) for (const l of [SPOR, -SPOR]) for (let u = -W; u <= W; u += .15) { const k = this.ix(f.x + c * (l + u) + s * a, f.z - s * (l + u) + c * a); if (k >= 0 && this.a[k] > 48) this.sett(k, 48); } }
  /** Oppdaterer rutene nær bilen. Gir hvor mange som ble ferdige. */
  sjekk(f) { let n = 0; const a = this.a; for (const c of this.celler) { if (c.ok || Math.abs(c.x - f.x) > 14 || Math.abs(c.z - f.z) > 14) continue; let s = 0, q = 0; for (const u of [-.8, -.4, 0, .4, .8]) for (const v of [-.95, -.5, 0, .5, .95]) { const k = this.ix(c.x + c.hx * u * c.l - c.hz * v, c.z + c.hz * u * c.l + c.hx * v); if (k >= 0) { s += a[k] > 40 ? 1 : 0; q++; } } if (s / q < .34) { c.ok = true; n++; } } if (n) this.tell(); return n; }
  /** Neste rute å ta: nær, helst rett fram, og i kjøreretningen til feltet. */
  neste(f) { const s = Math.sin(f.yaw), c = Math.cos(f.yaw); let best = null, b = 1e9; for (const e of this.celler) { if (e.ok) continue; const dx = e.x - f.x, dz = e.z - f.z, d = Math.hypot(dx, dz), fram = d > .1 ? (dx * s + dz * c) / d : 1, med = e.hx * s + e.hz * c, k = d * (1.7 - fram * .7) + (1 - med) * 7 + (d < 7 && fram < .3 ? 30 : 0); if (k < b) { b = k; best = e; } } return best; }
  /** Laster opp bare den delen av kartet som er endret. */
  tilSkjerm(r) { const q = this.rekt; if (!q || !this.tex) return; this.rekt = null; if (!r.properties.get(this.tex).__webglTexture) { this.tex.needsUpdate = true; return; } (this.boks ||= new THREE.Box2()).min.set(q[0], q[1]); this.boks.max.set(q[2] + 1, q[3] + 1); r.copyTextureToTexture(this.kilde, this.tex, this.boks, (this.pos ||= new THREE.Vector2()).set(q[0], q[1])); }
  /** Snøen er borte når vakta er over og spilleren har dratt derfra. */
  slutt() { if (!this.paa) return; this.paa = false; this.sist = null; this.celler = []; this.ter.nysno(null); }
}
/** Snøspruten ved enden av skjæret og det løse som virvler foran det. */
export function lagSprut(n = 110) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', A); g.setAttribute('iB', B); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uLys: { value: new THREE.Vector3(.20, .24, .32) } }, vertexShader: 'attribute vec4 iA; attribute vec2 iB; varying vec2 q; varying float vA,vS; varying vec3 vW; void main(){ q=position.xy; vA=iB.x; vS=iB.y; vec4 v=viewMatrix*vec4(iA.xyz,1.); v.xy+=position.xy*iA.w; vW=iA.xyz; gl_Position=iB.x<=0.?vec4(2.,2.,2.,1.):projectionMatrix*v; }',
    fragmentShader: STOY + TAAKE + 'varying vec2 q; varying float vA,vS; varying vec3 vW; uniform vec3 uLys; void main(){ float r=length(q), k=vn(q*2.3+vS*37.)*.6+vn(q*5.1+vS*11.)*.4, a=smoothstep(1.,.15,r+(k-.5)*.9)*vA; if(a<.01) discard; gl_FragColor=vec4(taake(uLys*(1.1+.9*k),vW),a); }' })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false;
  const P = Array.from({ length: n }, () => ({ t: 9, l: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: .1, r: 0 })); let i = 0, kø = 0;
  return { g: m, lys: m.material.uniforms.uLys.value, /** mengde 0–1 */
    oppdater(dt, f, mengde, loft) {
      const s = Math.sin(f.yaw), c = Math.cos(f.yaw), v = Math.max(0, f.fart); kø = mengde > .02 && v > 1 ? Math.min(20, kø + dt * (26 + 70 * mengde) * Math.min(1.4, v / 6)) : 0; while (kø >= 1) { kø--; const p = P[i = (i + 1) % n], e = Math.random(), t = .25 + .75 * Math.pow(e, .4), l = SKJAER.v[0] + (SKJAER.h[0] - SKJAER.v[0]) * t, a = SKJAER.v[1] + (SKJAER.h[1] - SKJAER.v[1]) * t + .12, u = t > .8 ? 1 : .35; p.t = 0; p.l = .5 + Math.random() * .55; p.x = f.x + c * l + s * a; p.z = f.z - s * l + c * a; p.y = f.y + loft + .12 + Math.random() * .3; const ut = (1.2 + Math.random() * 2.2) * u * Math.min(1.5, v / 6), fr = v * (.55 + Math.random() * .35); p.vx = -c * ut + s * fr; p.vz = s * ut + c * fr; p.vy = (1 + Math.random() * 1.9) * u * Math.min(1.3, v / 7); p.s = .12 + Math.random() * .22; p.r = Math.random(); }
      let ant = 0; P.forEach((p, k) => { if (p.t < p.l) { p.t += dt; p.vy -= 5.2 * dt; const d = 1 - dt * 1.5; p.vx *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < f.y + .05) p.y = f.y + .05; ant++; } const q = p.t / p.l; A.setXYZW(k, p.x, p.y, p.z, p.s * (1 + q * 2.1)); B.setXY(k, p.t < p.l ? .62 * (1 - q) * Math.min(1, q * 9) : 0, p.r); }); m.visible = ant > 0; if (ant) A.needsUpdate = B.needsUpdate = true;
    } };
}
