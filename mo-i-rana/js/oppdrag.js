// Oppdrag: hente og levere mellom ekte steder i byen, rute langs veinettet, målpunkt i terrenget og lasten i bilen.
import * as THREE from 'three';
import { U, KART, STOY } from './delt.js';
import { HOYDE } from './terreng.js';
const kl = (v, a, b) => Math.min(b, Math.max(a, v)), v = a => a[Math.floor(Math.random() * a.length)];
/** Korteste vei i veinettet fra data/trafikk.json. Mot enveiskjøring er lov, men regnes som fire ganger så langt. */
export class Rute {
  constructor(d, unngaa = []) { this.k = d.k; const x = i => unngaa.includes(i) ? 30 : 1; this.ut = d.n.map(() => []); this.L = d.k.map(e => { const s = [0]; for (let i = 1; i < e[7].length; i++) s.push(s[i - 1] + Math.hypot(e[7][i][0] - e[7][i - 1][0], e[7][i][1] - e[7][i - 1][1])); return s; }); d.k.forEach((e, i) => { const L = this.lengde(i); this.ut[e[0]].push([e[1], i, L / e[3] * x(i), 1]); this.ut[e[1]].push([e[0], i, L / e[3] * (e[5] ? 4 : 1) * x(i), -1]); }); }
  lengde(i) { return this.L[i][this.L[i].length - 1]; }
  naermest(x, z) { let b = null; this.k.forEach((e, i) => { const p = e[7]; for (let j = 0; j < p.length - 1; j++) { const dx = p[j + 1][0] - p[j][0], dz = p[j + 1][1] - p[j][1], t = kl(((x - p[j][0]) * dx + (z - p[j][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - p[j][0] - dx * t, z - p[j][1] - dz * t); if (!b || d < b.d) b = { d, i, s: this.L[i][j] + Math.hypot(dx, dz) * t }; } }); return b; }
  /** Punktene på strekning i fra s0 til s1 (i den rekkefølgen). */
  bit(i, s0, s1) { const p = this.k[i][7], L = this.L[i], pkt = s => { let j = 0; while (j < L.length - 2 && L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j] || 1); return [p[j][0] + (p[j + 1][0] - p[j][0]) * t, p[j][1] + (p[j + 1][1] - p[j][1]) * t]; }, a = Math.min(s0, s1), b = Math.max(s0, s1), r = [pkt(a)]; for (let j = 0; j < L.length; j++) if (L[j] > a && L[j] < b) r.push(p[j]); r.push(pkt(b)); return s0 <= s1 ? r : r.reverse(); }
  /** {p: punkter, L: meter} eller null når det ikke finnes noen vei. */
  finn(a, b) {
    const ea = this.k[a.i], eb = this.k[b.i], La = this.lengde(a.i), Lb = this.lengde(b.i), D = new Float64Array(this.ut.length).fill(Infinity), F = [], ferdig = new Uint8Array(this.ut.length); D[ea[0]] = a.s / ea[3] * (ea[5] ? 4 : 1); D[ea[1]] = Math.min(D[ea[1]], (La - a.s) / ea[3]);
    for (; ;) { let u = -1; for (let n = 0; n < D.length; n++) if (!ferdig[n] && D[n] < Infinity && (u < 0 || D[n] < D[u])) u = n; if (u < 0) break; ferdig[u] = 1; for (const [n, i, c, r] of this.ut[u]) if (D[u] + c < D[n]) { D[n] = D[u] + c; F[n] = [u, i, r]; } }
    const c0 = D[eb[0]] + b.s / eb[3], c1 = D[eb[1]] + (Lb - b.s) / eb[3] * (eb[5] ? 4 : 1), rett = a.i === b.i ? Math.abs(a.s - b.s) / ea[3] * (ea[5] && b.s < a.s ? 4 : 1) : Infinity; if (Math.min(c0, c1, rett) === Infinity) return null; let p;
    if (rett <= Math.min(c0, c1)) p = this.bit(a.i, a.s, b.s); else { const slutt = c0 <= c1 ? 0 : 1, ledd = []; let n = eb[slutt]; while (F[n]) { const [u, i, r] = F[n]; ledd.unshift(r > 0 ? this.bit(i, 0, this.lengde(i)) : this.bit(i, this.lengde(i), 0)); n = u; } p = [this.bit(a.i, a.s, n === ea[0] && !(ea[0] === ea[1]) ? 0 : La), ...ledd, this.bit(b.i, slutt ? Lb : 0, b.s)].flat(); }
    let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return { p, L };
  }
}
/** hent/til: nøkkel eller liste med nøkler fra data/oppdrag.json. Uten «til» leveres det i en tilfeldig gate. */
export const OPPDRAG = {
  pizza: { navn: 'Pizza', hent: 'pizza', h: 'Hent pizza hos Pizzabakeren', fikk: 'Pizzaen er med. Lever den før den blir kald!', l: 'Lever pizzaen i ', frist: 'Varm i', sent: 'Pizzaen er blitt kald', ok: 'Kunden fikk varm pizza!', nei: 'Kunden fikk kald pizza', last: 'pizza', inne: 1 },
  drosje: { navn: 'Drosje', hent: 'stasjon', til: ['meyer', 'museum', 'kino', 'helma', 'hallen'], h: 'Hent passasjeren ved Mo stasjon', fikk: 'Passasjeren er med', l: 'Kjør passasjeren til ', frist: 'Framme om', sent: 'Dere er forsinket', ok: 'Passasjeren er fornøyd!', nei: 'Framme, men for sent', folk: 1 },
  tog: { navn: 'Rekk toget', hent: ['museum', 'hallen', 'helma'], til: 'stasjon', h: 'Hent passasjeren ved ', fikk: 'Passasjeren er med. Skynd deg til toget!', l: 'Kjør til ', frist: 'Toget går om', sent: 'Toget har gått', ok: 'Passasjeren rakk toget!', nei: 'Toget gikk uten passasjeren', folk: 1 },
  teater: { navn: 'Teater', hent: ['svartisen', 'meyer', 'hallen'], til: 'teater', h: 'Hent skuespilleren ved ', fikk: 'Skuespilleren er med. Forestillingen starter snart!', l: 'Kjør til ', frist: 'Teppet går opp om', sent: 'Forestillingen er i gang', ok: 'Skuespilleren rakk forestillingen!', nei: 'Skuespilleren kom for sent', folk: 1 },
  blomster: { navn: 'Blomster', hent: 'floriss', til: 'kirke', h: 'Hent brudebuketten hos Floriss', fikk: 'Buketten er med. Brudeparet venter!', l: 'Kjør blomstene til ', frist: 'Bryllupet starter om', sent: 'Bryllupet har startet', ok: 'Bruden fikk buketten i tide!', nei: 'Buketten kom for sent', last: 'pose' },
  bakst: { navn: 'Kake', hent: 'bakeri', til: ['meyer', 'museum', 'hallen'], h: 'Hent kaka hos Helgeland Bakeri', fikk: 'Kaka er med. Kjør pent!', l: 'Lever kaka ved ', frist: 'Festen starter om', sent: 'Festen har startet', ok: 'Kaka kom i tide!', nei: 'Kaka kom for sent', last: 'pose', skjor: 1 },
  handle: { navn: 'Handletur', hent: 'obs', h: 'Hent varene til bestemor på Obs', fikk: 'Varene er med. Kjør til bestemor!', l: 'Lever varene i ', frist: 'Middag om', sent: 'Bestemor er sulten', ok: 'Bestemor fikk varene i tide!', nei: 'Bestemor fikk varene, men sent', last: 'pose' },
  skrens: { navn: 'Skrens', maal: 1500 }, pent: { navn: 'Kjør pent', maal: 1000 }
};
const tall = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0'), tid = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const meter = m => m < 1000 ? Math.max(0, Math.round(m / 10) * 10) + '\u00a0m' : (m / 1000).toFixed(1).replace('.', ',') + '\u00a0km';
export class Oppdrag {
  constructor(d, graf, fys, folk) { Object.assign(this, { s: d.s, g: d.g, fys, folk, r: new Rute(graf, d.x), id: null, vent: 0, ko: [], gamle: [], T: 0 }); for (const k in d.s) { const s = d.s[k]; s.pkt = this.r.naermest(s[1], s[2]); } }
  /** Starter et bestemt oppdrag, eller det neste i en blandet rekke. Første gang er det alltid pizza. */
  start(id) {
    if (!id) { if (!this.ko.length) { this.ko = Object.keys(OPPDRAG).filter(k => k !== this.id && (this.id || k !== 'pizza')); for (let i = this.ko.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.ko[i], this.ko[j]] = [this.ko[j], this.ko[i]]; } if (!this.id) this.ko.unshift('pizza'); } id = this.ko.shift(); } else this.ko = this.ko.filter(k => k !== id);
    this.stopp(); this.id = id; const o = this.o = OPPDRAG[id]; this.steg = 0; this.sek = 0; this.smell = 0; this.stot = 0; this.beste = 0; this.kjort = 0; this.px = null; this.vent = 0; this.naer = 0;
    if (o.maal) { this.tittel = id === 'skrens' ? 'Få ' + tall(o.maal) + ' poeng i én skrens' : 'Kjør 1 km uten å krasje'; return; }
    const h = this.s[Array.isArray(o.hent) ? v(o.hent.filter(k => Math.hypot(this.s[k][1] - this.fys.x, this.s[k][2] - this.fys.z) > 60)) : o.hent]; this.fra = h; if (o.til) { const L = (Array.isArray(o.til) ? o.til : [o.til]).filter(k => this.s[k] !== h); this.til = this.s[v(L)]; } else { const L = this.g.filter(q => { const d = Math.hypot(q[1] - h[1], q[2] - h[2]); return d > 280 && d < 900; }); this.til = v(L); this.til.pkt ||= this.r.naermest(this.til[1], this.til[2]); }
    this.settMaal(h, o.h.endsWith(' ') ? o.h + h[0] : o.h); if (o.folk) this.person = this.nyPerson(h);
  }
  /** Stedet spilleren ser fra: bilen, eller spilleren selv til fots. */
  get P() { const f = this.fot; return f?.ute ? { x: f.q.x, z: f.q.z, yaw: f.kYaw } : this.fys; }
  get tilFots() { return !!(this.fot?.ute && this.o?.inne && this.steg === 0); }
  /** Det pila peker mot nå. Til fots i et henteoppdrag er det døra, og deretter bilen. */
  get mal() { const m = this.maal, f = this.fot; if (!m || !this.tilFots) return m; if (f.inne) return null; return f.har ? { x: this.fys.x, z: this.fys.z, lever: 1, liten: 1, bil: 1 } : { x: f.dor.x, z: f.dor.z, lever: 0, liten: 1 }; }
  get overskrift() { const f = this.fot; if (!this.tilFots) return this.parkert ? 'Gå ut og hent pizzaen' : this.tittel; return f.inne ? f.har ? 'Gå ut med pizzaen' : 'Hent pizzaen ved disken' : f.har ? 'Ta med pizzaen til bilen' : 'Gå inn på Pizzabakeren'; }
  settMaal(s, t) { this.maal = { x: s[1], z: s[2], pkt: s.pkt, lever: this.steg }; this.tittel = t; this.T = 0; this.finnVei(); }
  stopp() { this.parkert = false; if (this.fot) this.fot.har = null; if (this.person) this.gamle.push(this.person); this.person = null; this.id = this.o = this.maal = this.vei = null; this.last = null; this.tittel = ''; }
  /** En som står og venter ved veikanten. Hopper unna bilen som alle andre. */
  nyPerson(s) { const F = this.folk, J = [[.62, .05, .04], [.10, .24, .55], [.62, .42, .05], [.10, .38, .22], [.55, .12, .35]]; return { fast: [s[4], s[5]], x: s[4], z: s[5], y: F.ter.topp(s[4], s[5]), yaw: s[3], v: 0, v0: 1.4, vx: 0, vz: 0, fase: 0, A: 0, vink: 0, pause: 0, vent: 0, flukt: 0, sint: 0, h: .95 + Math.random() * .1, br: 1, J: v(J), B: [.03, .035, .05], L: v(J), S: .5 + Math.random() * .5, re: 0 }; }
  finnVei() { const f = this.P, m = this.maal; if (!m) return; const a = this.r.naermest(f.x, f.z); this.vei = this.r.finn(a, m.pkt); this.avvei = a.d; }
  /** Luftlinje når ruta mangler eller målet er like ved. */
  get avstand() { const f = this.P, m = this.mal, d = Math.hypot(m.x - f.x, m.z - f.z); return this.vei && !m.liten && d > 40 ? Math.max(d, this.vei.L + this.avvei) : d; }
  /** Vinkel fra bilens nese til neste punkt på ruta, positiv mot høyre. */
  get pil() { const f = this.P, m = this.mal; if (!m) return 0; let t = [m.x, m.z]; if (this.vei && !m.liten && Math.hypot(m.x - f.x, m.z - f.z) > 45) { let r = 38; const p = this.vei.p; for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (L >= r) { const k = r / L; t = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; break; } r -= L; } } const a = f.yaw - Math.atan2(t[0] - f.x, t[1] - f.z); return Math.atan2(Math.sin(a), Math.cos(a)); }
  get under() {
    const o = this.o; if (!o) return ''; if (this.id === 'skrens') return this.beste ? 'Beste forsøk: ' + tall(this.beste) : 'Trykk håndbrekket i svingen, så gass'; if (this.id === 'pent') return tall(this.kjort) + ' av 1\u00a0000 m';
    if (this.tilFots) return this.fot.inne ? this.fot.har ? 'Ut døra bak deg' : 'Gå til ringen på gulvet' : meter(this.avstand).replace(/^0/, '5'); if (this.parkert) return 'Inn døra under skiltet';
    const d = this.avstand; if (d < 26) return this.fot?.ute ? 'Du må komme med bilen' : 'Stopp i ringen'; return meter(d) + (this.steg ? ' · ' + (this.sek > 0 ? o.frist + '\u00a0' + tid(this.sek) : o.sent) : '');
  }
  /** r er siste skrensresultat. Gir {type: 'nytt'|'hentet'|'ferdig', tekst, poeng} når noe skjer. */
  oppdater(dt, r) {
    const f = this.fys, F = this.folk; for (let i = this.gamle.length - 1; i >= 0; i--) { const q = this.gamle[i]; if (Math.hypot(q.x - f.x, q.z - f.z) > 55 || q.borte) { const n = F.folk.indexOf(q); if (n >= 0) F.folk.splice(n, 1); this.gamle.splice(i, 1); } }
    if (this.vent > 0) { if ((this.vent -= dt) > 0) return null; this.start(); return { type: 'nytt' }; } if (!this.o) return null;
    this.stot -= dt; if (f.stot > .3 && this.stot <= 0) { this.stot = 1.2; this.smell++; if (this.id === 'pent') this.kjort = 0; }
    if (this.id === 'skrens') { if (r && r.type !== 'pagar') { this.beste = Math.max(this.beste, r.type === 'ferdig' ? r.poeng : 0); if (r.type === 'ferdig' && r.poeng >= this.o.maal) return this.ferdig('Skrensen satt!', 2000); } return null; }
    if (this.id === 'pent') { const d = this.px === null ? 0 : Math.hypot(f.x - this.px, f.z - this.pz); this.px = f.x; this.pz = f.z; if (d < 3 + Math.abs(f.fart) * dt * 2 && f.fart > 1) this.kjort += d; return this.kjort >= this.o.maal ? this.ferdig('1 km uten en eneste bulk!', 2000) : null; }
    const m = this.maal, d = Math.hypot(m.x - f.x, m.z - f.z), P = this.person; if ((this.T += dt) > 1) { this.T = 0; this.finnVei(); } if (this.steg) this.sek -= dt;
    if (P && !P.borte) { const i = F.folk.indexOf(P), n = Math.hypot(P.fast[0] - f.x, P.fast[1] - f.z); if (i < 0 && n < 100) F.folk.unshift(P); else if (i >= 0 && n > 120) F.folk.splice(i, 1); } else if (P) this.person = this.nyPerson(this.steg ? this.til : this.fra);
    const o = this.o; this.parkert = !!o.inne && !this.steg && d < 16 && Math.abs(f.fart) < .8; if (o.inne && !this.steg) return null;   // her må spilleren gå inn og hente selv
    this.naer = d < 9 && Math.abs(f.fart) < 2.6 ? this.naer + dt : 0; if (this.naer < .3) return null; this.naer = 0; return this.framme(); }
  /** Lasten eller passasjeren er i bilen (steg 0), eller framme (steg 1). */
  framme() { const o = this.o, F = this.folk; this.parkert = false;
    if (!this.steg) { if (this.person) { const i = F.folk.indexOf(this.person); if (i >= 0) F.folk.splice(i, 1); this.person = null; } this.steg = 1; this.smell = 0; this.last = o.last || null; this.settMaal(this.til, o.l + this.til[0]); this.sek = this.frist = 25 + (this.vei?.L ?? 600) / 9.5; if (!o.folk) this.person = this.nyPerson(this.til); return { type: 'hentet', tekst: o.fikk }; }
    const ok = this.sek > 0, trekk = Math.min(1000, this.smell * (o.skjor ? 400 : 200)), t = ok ? o.ok : o.nei; if (o.folk) { this.person = this.nyPerson(this.til); F.folk.unshift(this.person); } return this.ferdig(t, (ok ? 3000 : 1500) - trekk, trekk);
  }
  ferdig(t, poeng, trekk = 0) { if (this.person) this.gamle.push(this.person); this.person = null; this.maal = this.vei = this.last = this.o = null; this.tittel = ''; this.vent = 5; return { type: 'ferdig', tekst: t, poeng, trekk }; }
}
/** Lysende ring på bakken og en lyssøyle som synes over hustakene. */
export function lagMaal() {
  const g = new THREE.Group(), uni = { ...U, uM: { value: new THREE.Vector4() }, uR: { value: 1 }, uC: { value: new THREE.Color() } }, M = (vs, fs, side) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: uni, vertexShader: vs, fragmentShader: fs }), A = 48, B = 10, p = [], ix = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) p.push(i / A, j / B, 0); for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const q = j * (A + 1) + i; ix.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); } const G = () => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); return q; };
  const ring = new THREE.Mesh(G(), M('uniform vec4 uM; uniform float uR; uniform vec3 uKam; varying float r;' + STOY + KART + HOYDE + 'void main(){ r=position.y*7.5; float a=position.x*6.28318; vec2 q=uM.xy+vec2(cos(a),sin(a))*r*uR; vec3 w=vec3(q.x,topp(q)+.05,q.y), t=uKam-w; float e=length(t); w+=t/e*min(e*.5,.12+e*.006); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', 'uniform vec3 uC; uniform vec4 uM; varying float r; void main(){ float k=smoothstep(6.0,6.6,r)*(1.-smoothstep(6.9,7.5,r)), b=fract(uM.w*.55)*7.; k+=.35*smoothstep(b-1.6,b,r)*step(r,b)*(1.-b/7.); gl_FragColor=vec4(uC*(k*1.5+.05*(1.-smoothstep(5.,7.,r))),0.); }', THREE.DoubleSide));
  const soyle = new THREE.Mesh(G(), M('uniform vec4 uM; uniform float uR; uniform vec3 uKam; varying vec2 q; varying float d,k;' + 'void main(){ q=position.xy; vec3 c=vec3(uM.x,uM.z,uM.y); d=distance(c.xz,uKam.xz); float a=position.x*6.28318, R=1.1*mix(.36,1.,step(.9,uR))+d*.0035; k=abs(dot(vec2(cos(a),sin(a)),normalize(uKam.xz-c.xz+1e-3))); vec3 w=c+vec3(cos(a)*R,position.y*(46.+d*.05)*mix(.09,1.,step(.9,uR)),sin(a)*R); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', 'uniform vec3 uC; varying vec2 q; varying float d,k; void main(){ float f=k*k*1.25*pow(1.-q.y,1.4)*smoothstep(4.,16.,d)*mix(.55,.26,smoothstep(30.,200.,d)); gl_FragColor=vec4(uC*f*.5,0.); }', THREE.DoubleSide));
  for (const m of [ring, soyle]) { m.frustumCulled = false; m.renderOrder = 4; g.add(m); } g.visible = false;
  return { g, ring, sett(m, ter, t) { if (m?.bil) m = null; g.visible = !!m; if (!m) return; uni.uM.value.set(m.x, m.z, ter.bakke(m.x, m.z) + (m.liten ? .3 : 0), t); uni.uR.value = m.liten ? .12 : 1; uni.uC.value.setRGB(...(m.lever ? [.10, .95, .45] : [1, .50, .12])); }, vis(kam) { ring.visible = g.visible && Math.hypot(uni.uM.value.x - kam.x, uni.uM.value.y - kam.z) < 260; } };
}
const lerret = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, ST = map => new THREE.MeshStandardMaterial({ map, roughness: .8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .05 }), kasse = (a, b, c, side, topp) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), [side, side, topp, side, side, side]); m.castShadow = true; return m; };
/** To pizzaesker oppå hverandre, med bunnen i y=0. kob kan koble materialene til gatelysene. */
export function lagEsker(kob = m => m) {
  const hvit = kob(ST(lerret(8, 8, q => { q.fillStyle = '#e9e4d8'; q.fillRect(0, 0, 8, 8); }))), lokk = kob(ST(lerret(256, 256, q => { q.fillStyle = '#efeadf'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#c4231c'; q.fillRect(0, 0, 256, 34); q.fillRect(0, 222, 256, 34); q.font = '800 62px Overpass, Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.translate(128, 130); q.rotate(Math.PI); q.fillText('PIZZA', 0, 0); }))), g = new THREE.Group(); for (let i = 0; i < 2; i++) { const k = kasse(.40, .045, .40, hvit, lokk); k.position.set(i * .012, .0225 + i * .047, 0); k.rotation.y = [.05, -.07][i]; g.add(k); } return g;
}
/** Pizzaesker eller papirpose på passasjersetet. */
export function lagLast(FREM) {
  const g = new THREE.Group(), brun = ST(lerret(8, 8, q => { q.fillStyle = '#b08a5a'; q.fillRect(0, 0, 8, 8); })), pizza = lagEsker(), pose = kasse(.30, .36, .20, brun, brun); pose.position.y = .16; g.add(pizza, pose); g.position.set(-.37, .56, .02 + FREM); g.rotation.x = -.06;
  return { g, sett(t) { g.visible = !!t; pizza.visible = t === 'pizza'; pose.visible = t === 'pose'; } };
}
