// Havmannen av Antony Gormley, forenklet tolkning i granitt. Plassering fra OpenStreetMap og Kartverkets laserdata, samlet høyde fra Store norske leksikon.
import * as THREE from 'three';
import { U, koble } from './delt.js';
export const HAV = { x: -694.5, z: 285.5, yaw: Math.atan2(-1, .22), topp: 7.35, h: 10.15 };       // ryggen mot byen, blikket ut fjorden
const FOT = HAV.topp - HAV.h, LYS = [[-660.5, 3.9, 276.5], [-660.5, 3.9, 289.5]];
// Kroppen beskrives som avstand til en myk form (meter, føttene i y=0) og gjøres om til et nett når spillet starter
const sm = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; };
const kap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t; };
const ell = (x, y, z, cy, cz, a, b, c) => { const p = x / a, q = (y - cy) / b, r = (z - cz) / c, k = Math.hypot(p, q, r), m = Math.hypot(p / a, q / b, r / c); return m < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / m; };
function kropp(X, y, z) {
  const x = Math.abs(X); let d = kap(x, y, z, .50, 0, 0, .53, 4.9, 0, .50, .63);                    // bein
  d = sm(d, ell(x, y, z, 5.15, -.04, 1.10, .85, .76), .5); d = sm(d, ell(x, y, z, 6.25, .02, .98, 1.5, .66), .5);   // hofter og mage
  d = sm(d, ell(x, y, z, 7.3, .03, 1.24, 1.12, .76), .5); d = sm(d, kap(x, y, z, 0, 8.02, -.02, 1.12, 7.88, 0, .44, .42), .45);   // bryst og skuldre
  d = sm(d, kap(x, y, z, 0, 8.1, 0, 0, 8.95, .05, .44, .40), .35); d = sm(d, ell(x, y, z, 9.42, .10, .55, .73, .65), .22);   // hals og hode
  let a = kap(x, y, z, 1.27, 7.80, 0, 1.40, 6.25, -.02, .42, .37); a = sm(a, kap(x, y, z, 1.40, 6.25, -.02, 1.38, 4.75, .12, .37, .30), .2); a = sm(a, kap(x, y, z, 1.38, 4.6, .13, 1.34, 4.05, .16, .30, .24), .2);   // armer og hender
  return sm(d, a, .10);
}
function nett() {                                                                                    // «surface nets»: ett punkt per rute som flaten går gjennom
  const s = .105, x0 = -2.1, y0 = 1.9, z0 = -1.05, nx = 41, ny = 80, nz = 21, D = new Float32Array(nx * ny * nz), ix = (i, j, k) => (k * ny + j) * nx + i, V = new Int32Array(D.length).fill(-1), P = [], N = [], I = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[ix(i, j, k)] = kropp(x0 + i * s, y0 + j * s, z0 + k * s);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, a = 0, b = 0, c = 0; const kant = (i1, j1, k1, i2, j2, k2) => { const p = D[ix(i + i1, j + j1, k + k1)], q = D[ix(i + i2, j + j2, k + k2)]; if (p < 0 === q < 0) return; const t = p / (p - q); a += i1 + (i2 - i1) * t; b += j1 + (j2 - j1) * t; c += k1 + (k2 - k1) * t; n++; };
    for (const u of [0, 1]) for (const v of [0, 1]) { kant(0, u, v, 1, u, v); kant(u, 0, v, u, 1, v); kant(u, v, 0, u, v, 1); } if (!n) continue;
    const x = x0 + (i + a / n) * s, y = y0 + (j + b / n) * s, z = z0 + (k + c / n) * s, e = .02, g = [kropp(x + e, y, z) - kropp(x - e, y, z), kropp(x, y + e, z) - kropp(x, y - e, z), kropp(x, y, z + e) - kropp(x, y, z - e)], L = Math.hypot(...g) || 1; V[ix(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(g[0] / L, g[1] / L, g[2] / L); }
  const f = (a, b, c, d, inn) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; inn ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = D[ix(i, j, k)] < 0;
    if (o !== D[ix(i + 1, j, k)] < 0) f(V[ix(i, j - 1, k - 1)], V[ix(i, j, k - 1)], V[ix(i, j, k)], V[ix(i, j - 1, k)], o);
    if (o !== D[ix(i, j + 1, k)] < 0) f(V[ix(i - 1, j, k - 1)], V[ix(i - 1, j, k)], V[ix(i, j, k)], V[ix(i, j, k - 1)], o);
    if (o !== D[ix(i, j, k + 1)] < 0) f(V[ix(i - 1, j - 1, k)], V[ix(i, j - 1, k)], V[ix(i, j, k)], V[ix(i - 1, j, k)], o); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setIndex(I); return G;
}
export function lagHavmann(ter) {
  const G = new THREE.Group(), v = a => `vec3(${a.map(q => q.toFixed(2)).join()})`;
  const stein = koble(new THREE.MeshStandardMaterial({ color: 0x8b8c8d, roughness: .86 }), { navn: 'havmann', pars: 'vec3 gVN; float gFu;\n',
    kart: /* glsl */`{ float y=vVP.y-(${FOT.toFixed(2)}), f=y/${(HAV.h / 9).toFixed(4)}; float e=(fract(f+.5)-.5)*${(HAV.h / 9).toFixed(4)}; e+=(vn(vVP.xz*2.3+floor(f+.5)*7.)-.5)*.03; gFu=1.-smoothstep(.006,.026+.0010*distance(vVP,uKam),abs(e));   // fuger mellom ni steinblokker
      vec2 a=vec2(vVP.x+vVP.z*.9,vVP.y); float n=vn(a*1.1)*.5+vn(a*4.7)*.3+vn(a*21.)*.2, k=vn(vec2(vVP.x-vVP.z,vVP.y)*62.)*exp(-distance(vVP,uKam)*.05); float blokk=h21(ivec2(int(floor(f+.5)),3));
      vec3 c=mix(vec3(.17,.175,.18),vec3(.37,.365,.355),n)*(.86+.24*blokk)*(1.+.35*(k-.5)); c*=1.-.40*gFu; float vaat=1.-smoothstep(.25,1.35,vVP.y-.12+.5*vn(a*1.7)); c*=1.-.6*vaat; c=mix(c,vec3(.05,.06,.04),vaat*.35);
      diffuseColor.rgb=c; }`,
    normal: /* glsl */`{ vec3 w=normalize((vec4(normal,0.)*viewMatrix).xyz); vec2 a=vec2(vVP.x+vVP.z*.9,vVP.y); w=normalize(w+vec3(vn(a*6.)-.5,vn(a*6.+9.)-.5,vn(a*6.+23.)-.5)*.22); float s=smoothstep(.56,.82,w.y+.18*(vn(a*3.1)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.83,.88),s); w=normalize(mix(w,vec3(0.,1.,0.),s*.35)); gVN=w; normal=normalize((viewMatrix*vec4(w,0.)).xyz); }`,
    // to flomlys på strandkanten (min tilføyelse, så skulpturen synes om kvelden)
    emis: /* glsl */`{ vec3 L=vec3(0.); for(int i=0;i<2;i++){ vec3 d=(i==0?${v(LYS[0])}:${v(LYS[1])})-vVP; float r=length(d); L+=vec3(1.,.83,.60)*max(0.,dot(gVN,d/r)); } totalEmissiveRadiance+=diffuseColor.rgb*L*.95*(1.-.25*smoothstep(5.,8.,vVP.y)); }`, ao: '1.' });
  const m = new THREE.Mesh(nett(), stein); m.position.set(HAV.x, FOT, HAV.z); m.rotation.y = HAV.yaw; G.add(m);
  const hus = koble(new THREE.MeshStandardMaterial({ color: 0x25282b, roughness: .5, metalness: .4 }), { navn: 'std' }), glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 11, 7.4), toneMapped: false });
  for (const [x, , z] of LYS) { const y = ter.bakke(x, z), f = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .75, 8).translate(0, .375, 0), hus), k = new THREE.Mesh(new THREE.BoxGeometry(.42, .28, .18), hus), g = new THREE.Mesh(new THREE.PlaneGeometry(.36, .22), glass); k.position.y = .82; g.position.set(0, .82, .092); f.add(s, k, g); f.position.set(x, y, z); f.lookAt(HAV.x, y, HAV.z); G.add(f); }
  return G;
}
