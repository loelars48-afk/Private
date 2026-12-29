// Gatelys, trær, skilt, jernbane, broer, vann, himmel, snøfall og lys i det fjerne.
import * as THREE from 'three';
import { U, W, H, CELLE, CX, CZ, NORD_GLOD, STOY, KART, TAAKE, koble } from './delt.js';
import { FLATE } from './terreng.js';
const GLOD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
const rnd = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
/** Fordeler lyktene på ruter à 20 m. Der det er flere lykter enn skjermkortet får bruke (tak), kortes rekkevidden på de svakeste,
 *  slik at lyset toner ut mykt i stedet for å bli kuttet ved rutekanten. */
export function lagLysnett(alle, tak = 16) {
  const L = alle.map(l => ({ ...l })), av = (l, x, z) => Math.hypot(Math.max(0, Math.abs(l.x + W / 2 - (x + .5) * CELLE) - CELLE / 2), Math.max(0, Math.abs(l.z + H / 2 - (z + .5) * CELLE) - CELLE / 2)); let kuttet = 0;
  const ruter = Array.from({ length: CX * CZ }, () => []); L.forEach(l => { for (let z = Math.max(0, Math.floor((l.z + H / 2 - l.r) / CELLE)); z <= Math.min(CZ - 1, Math.floor((l.z + H / 2 + l.r) / CELLE)); z++) for (let x = Math.max(0, Math.floor((l.x + W / 2 - l.r) / CELLE)); x <= Math.min(CX - 1, Math.floor((l.x + W / 2 + l.r) / CELLE)); x++) { const d = av(l, x, z); if (d < l.r) ruter[z * CX + x].push([d, l]); } });
  for (const q of ruter) if (q.length > tak) { q.sort((a, b) => b[1].i / (b[0] * b[0] + 16) - a[1].i / (a[0] * a[0] + 16)); for (const [d, l] of q.slice(tak)) if (d < l.r) { l.r = d; kuttet++; } }
  lagLysnett.stat = { tak, kuttet, slukket: L.filter(l => l.r < 1).length, alle: L.length }; U.uLykt.value?.dispose(); U.uCelle.value?.dispose();
  const n = L.length + 1, rad = Math.ceil(n / 512), a = new Float32Array(1024 * rad * 4), c = new Uint16Array(CX * 4 * CZ * 4), celler = Array.from({ length: CX * CZ }, () => []);
  L.forEach((l, i) => { const k = i + 1, o = ((k >> 9) * 1024 + (k & 511) * 2) * 4; a.set([l.x, l.y, l.z, l.r, l.f[0] * l.i, l.f[1] * l.i, l.f[2] * l.i, l.kj ? 1 : -1], o);
    const x0 = Math.floor((l.x + W / 2 - l.r) / CELLE), x1 = Math.floor((l.x + W / 2 + l.r) / CELLE), z0 = Math.floor((l.z + H / 2 - l.r) / CELLE), z1 = Math.floor((l.z + H / 2 + l.r) / CELLE);
    for (let z = Math.max(0, z0); z <= Math.min(CZ - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(CX - 1, x1); x++) { const dx = Math.max(0, Math.abs(l.x + W / 2 - (x + .5) * CELLE) - CELLE / 2), dz = Math.max(0, Math.abs(l.z + H / 2 - (z + .5) * CELLE) - CELLE / 2), d2 = dx * dx + dz * dz; if (l.r > .5 && d2 < l.r * l.r - 1e-6) celler[z * CX + x].push([l.i / (d2 + 16), k]); } });
  celler.forEach((q, i) => { q.sort((a, b) => b[0] - a[0]); const x = i % CX, z = (i / CX) | 0; q.slice(0, 16).forEach((e, j) => { c[(z * CX * 4 + x * 4 + (j >> 2)) * 4 + (j & 3)] = e[1]; }); });
  const t = new THREE.DataTexture(a, 1024, rad, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; U.uLykt.value = t;
  const u = new THREE.DataTexture(c, CX * 4, CZ, THREE.RGBAIntegerFormat, THREE.UnsignedShortType); u.internalFormat = 'RGBA16UI'; u.minFilter = u.magFilter = THREE.NearestFilter; u.needsUpdate = true; U.uCelle.value = u;
}
export function lagLykter(L, ter) {
  const G = new THREE.Group(), lys = [], n = L.length, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), P = new THREE.Vector3();
  const stal = koble(new THREE.MeshStandardMaterial({ color: 0x4a4e52, metalness: .55, roughness: .5 }), { navn: 'stal' }), hode = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'attribute vec3 iF; varying vec3 vF,vVP; void main(){ vF=iF; vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); vVP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: TAAKE + 'varying vec3 vF,vVP; void main(){ gl_FragColor=vec4(taake(vF,vVP),1.); }' });
  const stolpe = new THREE.CylinderGeometry(.045, .085, 1, 10, 1).translate(0, .5, 0), arm = new THREE.CylinderGeometry(.03, .035, 1, 8, 1).rotateZ(-Math.PI / 2).translate(.5, 0, 0), kasse = new THREE.BoxGeometry(.62, .075, .26).translate(0, .04, 0), glass = new THREE.BoxGeometry(.44, .02, .19).translate(0, -.008, 0);
  const a = new THREE.InstancedMesh(stolpe, stal, n), b = new THREE.InstancedMesh(arm, stal, n), c = new THREE.InstancedMesh(kasse, stal, n), d = new THREE.InstancedMesh(glass, hode, n), F = new Float32Array(n * 3), HP = new Float32Array(n * 3);
  L.forEach(([x, z, h, v, t], i) => {
    const y = ter.bakke(x, z), al = [.7, 1.4, 2][t], dx = Math.cos(v), dz = Math.sin(v), hx = x + dx * (al + .2), hz = z + dz * (al + .2), hy = y + h; Q.setFromAxisAngle(Y, -v);
    a.setMatrixAt(i, M.compose(P.set(x, y - .2, z), Q, S.set(t ? 1.15 : .9, h + .2, t ? 1.15 : .9))); b.setMatrixAt(i, M.compose(P.set(x, hy, z), Q, S.set(al, 1, 1))); S.set(1, 1, 1); c.setMatrixAt(i, M.compose(P.set(hx, hy, hz), Q, S)); d.setMatrixAt(i, M);
    const na = !t && rnd(Math.floor(x / 210), Math.floor(z / 210)) < .38, f = na ? [1, .47, .13] : t === 2 ? [1, .83, .62] : [1, .77, .51]; F.set(f.map(q => q * 26), i * 3); HP.set([hx, hy - .05, hz], i * 3);
    lys.push({ x: hx, y: hy - .1, z: hz, f, i: [150, 235, 370][t] * (na ? .8 : 1), r: [27, 32, 38][t], kj: 1 });
  });
  glass.setAttribute('iF', new THREE.InstancedBufferAttribute(F, 3)); for (const m of [a, b, c, d]) { m.frustumCulled = false; G.add(m); } a.castShadow = true;
  // lysdis rundt lampehodene
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new THREE.InstancedBufferAttribute(HP, 3)); g.setAttribute('iF', new THREE.InstancedBufferAttribute(F, 3)); g.instanceCount = n;
  const dis = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...GLOD, uniforms: U, vertexShader: 'attribute vec3 iP,iF; varying vec2 q; varying vec3 vF; void main(){ q=position.xy; vec4 p=viewMatrix*vec4(iP,1.); float d=-p.z; vF=iF*exp(-d*.0022)*smoothstep(2.,14.,d); p.xy+=q*(1.7+d*.006); p.z+=.35; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 q; varying vec3 vF; void main(){ float r=length(q); float g=pow(max(0.,1.-r),2.6); gl_FragColor=vec4(vF*g*.0135,0.); }' })); dis.frustumCulled = false; dis.renderOrder = 5; G.add(dis);
  return { gruppe: G, lys };
}
export function lagTraer(T, ter, tx, txN) {
  const C = 200, K = new Map(), G = new THREE.Group(); for (const t of T) { const k = Math.floor(t[0] / C) + ',' + Math.floor(t[1] / C); (K.get(k) || K.set(k, []).get(k)).push(t); }
  const vp = 'attribute vec4 iP; attribute vec2 iQ; varying vec2 vTU; varying vec3 vFr;', vk = /* glsl */`
    vec2 dk=uKam.xz-iP.xz; float an=atan(dk.x,dk.y); vec2 r=vec2(cos(an),-sin(an)); float br=iP.w*.5; vFr=vec3(sin(an),0.,cos(an));
    transformed=vec3(iP.x+r.x*position.x*br,iP.y+position.y*iP.w,iP.z+r.y*position.x*br); float fr=mod(floor((an+iQ.y)/.7853982+.5)+16.,8.);
    vTU=vec2((fr+clamp(position.x+.5,.004,.996))/8.,(iQ.x+clamp(1.-position.y,.002,.998))/4.);`;
  const uniforms = { tT: { value: tx }, tTN: { value: txN } };
  const mat = koble(new THREE.MeshStandardMaterial({ roughness: .95, side: THREE.DoubleSide, alphaToCoverage: true }), { navn: 'tre', uniforms, vpars: 'uniform vec3 uKam;' + vp, vert: vk, pars: 'uniform sampler2D tT,tTN; varying vec2 vTU; varying vec3 vFr; float gA;',
    kart: 'vec4 tc=texture2D(tT,vTU); float av=distance(vVP,uKam); gA=clamp((tc.a-mix(.42,.22,smoothstep(20.,160.,av)))/max(fwidth(tc.a),.02)+.5,0.,1.); if(gA<.02) discard; diffuseColor.rgb=tc.rgb*tc.rgb;',
    normal: 'vec3 q=texture2D(tTN,vTU).xyz*2.-1.; normal=normalize((viewMatrix*vec4(vec3(vFr.z,0.,-vFr.x)*q.x+vec3(0.,1.,0.)*q.y+vFr*q.z,0.)).xyz);', ao: '.62', alfa: 'gA' });
  const dyb = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }); dyb.onBeforeCompile = s => { Object.assign(s.uniforms, { uKam: U.uKam }, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uKam;' + vp).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vk); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tT; varying vec2 vTU;').replace('#include <map_fragment>', '#include <map_fragment>\nif(texture2D(tT,vTU).a<.4) discard;'); };
  for (const L of K.values()) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const p = new Float32Array(L.length * 4), q = new Float32Array(L.length * 2); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; L.forEach(([x, z, h, gr], i) => { const r = rnd(x, z); p.set([x, ter.bakke(x, z) - .05, z, h * (gr ? 1.06 : 1)], i * 4); q.set([gr ? (r < .5 ? 0 : 1) : (r < .5 ? 2 : 3), r * 62.8], i * 2); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(q, 2)); g.instanceCount = L.length; const y = ter.bakke((x0 + x1) / 2, (z0 + z1) / 2); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, y + 8, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + 45);
    const m = new THREE.Mesh(g, mat); m.customDepthMaterial = dyb; m.castShadow = true; G.add(m);
  }
  return G;
}
export function lagSkilt(S) {
  const c = document.createElement('canvas'), N = 2048, ppm = 84, rh = 66; c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); let x = 0, y = 0; const p = [], uv = [], a = [], lys = [];
  const pal = [['#8e1016', '#fff'], ['#0b3a78', '#fff'], ['#f2f2ee', '#15181c'], ['#0d5a34', '#fff'], ['#101216', '#fff'], ['#101216', '#ffd9a0'], ['#e8a90c', '#17150f'], ['#f2f2ee', '#0b3a78'], ['#101216', '#ff5a48'], ['#17313c', '#fff']];
  for (const [t, sx, sz, sy, v, w] of S) {
    const pw = Math.min(N, Math.ceil(w * ppm)); if (x + pw > N) { x = 0; y += rh; } if (y + rh > N) break; const [bg, fg] = pal[Math.floor(rnd(t.length * 3.1 + t.charCodeAt(0), t.charCodeAt(t.length - 1)) * pal.length)];
    g.fillStyle = bg; g.fillRect(x, y, pw, rh); g.fillStyle = fg; let fs = 42; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `700 ${fs}px Overpass, "Helvetica Neue", Arial, sans-serif`; fs -= 2; } while (g.measureText(t).width > pw - 22 && fs > 14); g.fillText(t, x + pw / 2, y + rh / 2 + 3);
    const dx = Math.cos(v), dz = Math.sin(v), nx = -dz, nz = dx, hw = w / 2, hh = .36, P = (u, o, h) => [sx + dx * u + nx * o, sy + h, sz + dz * u + nz * o], q = (A, B, C, D, U_, k) => { p.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(...U_); for (let i = 0; i < 6; i++) a.push(k); }, u0 = x / N, u1 = (x + pw) / N, v0 = y / N, v1 = (y + rh) / N, z12 = new Array(12).fill(0);
    q(P(-hw, .2, -hh), P(hw, .2, -hh), P(hw, .2, hh), P(-hw, .2, hh), [u0, v1, u1, v1, u1, v0, u0, v1, u1, v0, u0, v0], 1); q(P(-hw, 0, -hh), P(-hw, .2, -hh), P(-hw, .2, hh), P(-hw, 0, hh), z12, 0); q(P(hw, .2, -hh), P(hw, 0, -hh), P(hw, 0, hh), P(hw, .2, hh), z12, 0); q(P(-hw, 0, -hh), P(hw, 0, -hh), P(hw, .2, -hh), P(-hw, .2, -hh), z12, 0); q(P(-hw, .2, hh), P(hw, .2, hh), P(hw, 0, hh), P(-hw, 0, hh), z12, 2);
    lys.push({ x: sx + nx * 1.2, y: sy - .3, z: sz + nz * 1.2, f: [.9, .85, .8], i: 5, r: 8 }); x += pw + 2;
  }
  const tx = new THREE.CanvasTexture(c); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('aK', new THREE.Float32BufferAttribute(a, 1));
  return { mesh: new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: { ...U, t: { value: tx } }, vertexShader: 'attribute float aK; varying vec2 u; varying float k; varying vec3 vVP; void main(){ u=uv; k=aK; vVP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: TAAKE + 'uniform sampler2D t; varying vec2 u; varying float k; varying vec3 vVP; void main(){ vec3 c=texture2D(t,u).rgb; c=k<.5?vec3(.02):k<1.5?c*(.55+1.5*dot(c,vec3(.33)))*1.5+.004:vec3(.16,.2,.28); gl_FragColor=vec4(taake(c,vVP),1.); }' })), lys };
}
export function lagSpor(S, ter) {
  const p = [], n = [], ix = []; for (const l of S) for (const o of [-.72, .72]) { let pr = null; const pk = []; for (let i = 0; i < l.length - 1; i++) { const [a, b] = l[i], [c, d] = l[i + 1], L = Math.hypot(c - a, d - b), m = Math.max(1, Math.ceil(L / 5)); for (let k = 0; k < m + (i === l.length - 2 ? 1 : 0); k++) pk.push([a + (c - a) * k / m, b + (d - b) * k / m, (c - a) / (L || 1), (d - b) / (L || 1)]); }
    for (const [x, z, dx, dz] of pk) { if (Math.abs(x) > W / 2 - 5 || Math.abs(z) > H / 2 - 5) { pr = null; continue; } const cx = x - dz * o, cz = z + dx * o, y = ter.bakke(x, z) + .42, i = p.length / 3; for (const [s, h, q, r] of [[-.036, -.4, -1, 0], [-.036, 0, -1, 0], [-.036, 0, 0, 1], [.036, 0, 0, 1], [.036, 0, 1, 0], [.036, -.4, 1, 0]]) { p.push(cx - dz * s, y + h, cz + dx * s); n.push(-dz * q, r, dx * q); } if (pr !== null) for (const k of [0, 2, 4]) ix.push(pr + k, i + k, i + k + 1, pr + k, i + k + 1, pr + k + 1); pr = i; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return new THREE.Mesh(g, koble(new THREE.MeshStandardMaterial({ color: 0x6a5a50, metalness: .85, roughness: .32, side: THREE.DoubleSide }), { navn: 'stal' }));
}
export function lagBroer(B, tx) {
  const G = new THREE.Group(), p = [], n = [], c = [], q = [], qn = []; const qd = (P, N, a, b, d, e, m) => { P.push(...a, ...b, ...d, ...a, ...d, ...e); for (let i = 0; i < 6; i++) N.push(...m); };
  for (const b of B) { const w = b.b / 2 + .4, R = b.p.map((v, i) => { const a = b.p[Math.max(0, i - 1)], d = b.p[Math.min(b.p.length - 1, i + 1)], L = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1; return { x: v[0], z: v[1], y: v[2], nx: -(d[1] - a[1]) / L, nz: (d[0] - a[0]) / L }; });
    for (let i = 0; i < R.length - 1; i++) { const a = R[i], d = R[i + 1], f = (r, s, h) => [r.x + r.nx * s, r.y + h, r.z + r.nz * s]; qd(p, n, f(a, -w, .02), f(a, w, .02), f(d, w, .02), f(d, -w, .02), [0, 1, 0]); c.push(-w, w, w, -w, w, -w);
      for (const s of [-1, 1]) { const m = [a.nx * s, 0, a.nz * s]; qd(q, qn, f(a, w * s, -.9), f(d, w * s, -.9), f(d, w * s, .28), f(a, w * s, .28), m); qd(q, qn, f(a, (w - .3) * s, .28), f(d, (w - .3) * s, .28), f(d, w * s, .28), f(a, w * s, .28), [0, 1, 0]); qd(q, qn, f(a, (w - .3) * s, 0), f(d, (w - .3) * s, 0), f(d, (w - .3) * s, .28), f(a, (w - .3) * s, .28), m.map(v => -v)); for (const [h0, h1] of [[1.05, 1.13], [.62, .67]]) for (const o of [0, .06]) qd(q, qn, f(a, (w - .15 + o) * s, h0), f(d, (w - .15 + o) * s, h0), f(d, (w - .15 + o) * s, h1), f(a, (w - .15 + o) * s, h1), m); const t = { ...a, x: a.x + (d.x - a.x) * .02, z: a.z + (d.z - a.z) * .02 }; qd(q, qn, f(a, (w - .15) * s, .2), f(t, (w - .15) * s, .2), f(t, (w - .15) * s, 1.1), f(a, (w - .15) * s, 1.1), m); }
      qd(q, qn, f(a, w, -.9), f(a, -w, -.9), f(d, -w, -.9), f(d, w, -.9), [0, -1, 0]); } }
  const F = a => new THREE.Float32BufferAttribute(a, 3), g = new THREE.BufferGeometry(); g.setAttribute('position', F(p)); g.setAttribute('normal', F(n)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 1)); const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', F(q)); g2.setAttribute('normal', F(qn));
  const d = new THREE.Mesh(g, koble(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), { navn: 'bro', uniforms: tx, vpars: 'attribute float aC; varying float vC;', vert: 'vC=aC;', pars: FLATE + 'varying float vC; Fl gO;', kart: 'float cc=abs(vC); gO=flate(vVP.xz,vec3(cc-3.6,cc,.7),vec3(6.,6.,1.),0.,1.-smoothstep(25.,140.,distance(vVP,uKam))); diffuseColor.rgb=gO.a;', rough: 'roughnessFactor=gO.r;', normal: 'normal=normalize((viewMatrix*vec4(gO.n.x,1.,gO.n.z,0.)).xyz);', ao: '1.', refl: 'gO.w' })); d.receiveShadow = true;
  const s = new THREE.Mesh(g2, koble(new THREE.MeshStandardMaterial({ color: 0x77787a, roughness: .8, side: THREE.DoubleSide }), { navn: 'std' })); s.castShadow = true; G.add(d, s); return G;
}
export function lagVann(tx) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2), koble(new THREE.MeshStandardMaterial({ color: 0x050a10, roughness: .09 }), { navn: 'vann', uniforms: tx, pars: 'uniform sampler2D tSnoN;',
    normal: 'vec2 p=vVP.xz; float dv=distance(vVP,uKam); vec2 q=(texture2D(tSnoN,p*.045+uTid*vec2(.012,.007)).xy+texture2D(tSnoN,p.yx*.11-uTid*vec2(.017,-.011)).xy+texture2D(tSnoN,p*.013+uTid*.004).xy-1.5)*.30/(1.+dv*.0035); normal=normalize((viewMatrix*vec4(q.x,1.,q.y,0.)).xyz);', rough: 'roughnessFactor=mix(.10,.32,smoothstep(40.,2500.,distance(vVP,uKam)));', ao: '1.', refl: '.8' })); m.position.y = .12; return m;
}
const HIM = /* glsl */`uniform sampler2D uHimmel; vec3 himmel(vec3 d){ float az=atan(d.x,-d.z), u=fract((az-${NORD_GLOD.toFixed(4)})/6.2831853+.5), v=1.-max(asin(clamp(d.y,-1.,1.)),0.)/1.5707963; vec3 c=textureLod(uHimmel,vec2(u,clamp(v,.001,.999)),0.).rgb; return c*c*(.72+.28*c)*.84; }`;
export function lagHimmel() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, uEnv: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }',
    fragmentShader: HIM + TAAKE + STOY + `varying vec3 d; uniform float uEnv; void main(){ vec3 r=normalize(d), c=himmel(r); if(uEnv<.5){ vec3 g=vec3(0.); c=mix(c,taake(vec3(0.),uKam+vec3(r.x,0.,r.z)*30000.),exp(-max(r.y,0.)*20.)*.75);
      vec3 q=r*260.; ivec3 i=ivec3(floor(q)); float s=h21(i.xy*7+i.z*131); if(s>.9985&&r.y>.25){ vec3 f=fract(q)-.5; c+=vec3(.6,.7,.9)*exp(-dot(f,f)*60.)*(s-.9985)*420.*smoothstep(.25,.7,r.y)*max(0.,1.-dot(c,vec3(4.))); } }
      else if(r.y<0.) c=mix(vec3(.09,.12,.175),vec3(.135,.11,.095),.38+.3*r.x); gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
export function lagSnofall(n) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('iS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const u = { ...U, uFart: { value: new THREE.Vector3() }, uLP: { value: new THREE.Vector3() }, uLR: { value: new THREE.Vector3(0, 0, 1) }, uMengde: { value: 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...GLOD, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: 'attribute vec4 iS; varying vec2 q; varying vec4 vC; uniform vec3 uKam,uFart,uLP,uLR; uniform float uTid,uMengde; uniform highp sampler2D uLykt; uniform highp usampler2D uCelle;' + STOY + KART + /* glsl */`
    void main(){ q=position.xy; const vec3 B=vec3(26.,14.,26.); vec3 vl=vec3(.7+.5*sin(iS.w*40.),-1.15-iS.w*.7,.35); vec3 p=iS.xyz*B+vl*uTid+vec3(sin(uTid*1.3+iS.w*60.),0.,cos(uTid*1.1+iS.x*60.))*.35; p=mod(p-uKam,B)-B*.5+uKam; if(iS.w>uMengde){ gl_Position=vec4(2.,2.,2.,1.); return; }
      vec3 L=vec3(.19,.235,.32); ivec2 cc=ivec2(floor((p.xz+KM*.5)/${CELLE}.)); if(cc.x>=0&&cc.y>=0&&cc.x<${CX}&&cc.y<${CZ}) for(int k=0;k<2;k++){ uvec4 id=texelFetch(uCelle,ivec2(cc.x*4+k,cc.y),0); for(int j=0;j<4;j++){ int n=int(id[j]); if(n==0) break; vec4 a=texelFetch(uLykt,ivec2((n&511)*2,n>>9),0),b=texelFetch(uLykt,ivec2((n&511)*2+1,n>>9),0); vec3 d=a.xyz-p; float r2=dot(d,d); L+=b.rgb*(b.w>0.?smoothstep(.1,.6,d.y/sqrt(r2)):1.)*max(0.,1.-r2/(a.w*a.w))/max(r2,1.2)*.42; } }
      vec3 h=p-uLP; float r=length(h), c=dot(h/r,uLR); L+=vec3(1.,.95,.86)*smoothstep(.80,.97,c)*step(h.y,.45+r*.02)*260./max(r*r,9.)*.22;
      vec4 v=viewMatrix*vec4(p,1.); vec3 f=mat3(viewMatrix)*(vl-uFart); float sz=.012+.016*iS.x*iS.x; vec2 st=f.xy*.0085; float l=length(st); vec2 e=l>1e-5?st/l:vec2(0.,1.); v.xy+=e*q.y*(sz+l*.5)+vec2(e.y,-e.x)*q.x*sz; float av=length(p-uKam); vC=vec4(L,smoothstep(.9,2.6,av)*(1.-smoothstep(9.,13.,av))*.95*sz/(sz+l*.32)); gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying vec2 q; varying vec4 vC; void main(){ float a=smoothstep(1.,.25,length(q))*vC.a; gl_FragColor=vec4(vC.rgb*a,a); }' })); m.frustumCulled = false; m.renderOrder = 8; m.uni = u; return m;
}
export function lagFjernlys(P, ter) {
  const p = [], f = []; for (const [x, z] of P) { const y = ter.bakke(x, z); if (y < 1) continue; const r = rnd(x, z), i = 3 + 9 * r * r; p.push(x, y + 4 + r * 3, z); f.push(...(r < .3 ? [1, .5, .17] : r < .8 ? [1, .76, .48] : [.92, .95, 1]).map(q => q * i)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('iF', new THREE.Float32BufferAttribute(f, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...GLOD, uniforms: { ...U, uPx: { value: 1 } }, vertexShader: 'attribute vec3 iF; varying vec3 vF; uniform float uPx,uTid; void main(){ vec4 p=viewMatrix*vec4(position,1.); float d=-p.z; vF=iF*exp(-d*.00022)*(.8+.2*sin(uTid*3.+position.x))*clamp(700./d,.12,1.)*smoothstep(150.,500.,d); gl_PointSize=uPx*clamp(2600./d,1.6,4.); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 vF; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vF*max(0.,1.-r*r)*.42,0.); }' })); m.frustumCulled = false; m.renderOrder = 4; return m;
}
