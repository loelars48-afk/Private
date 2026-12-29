// Former beskrevet som avstand til en flate, og omgjøring til nett. Brukes av Havmannen og fotgjengerne.
import * as THREE from 'three';
export const sm = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; };
export const kap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t; };
export const ell = (x, y, z, cy, cz, a, b, c) => { const p = x / a, q = (y - cy) / b, r = (z - cz) / c, k = Math.hypot(p, q, r), m = Math.hypot(p / a, q / b, r / c); return m < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / m; };
export function nett(form, s, x0, y0, z0, nx, ny, nz, e = .02) {                                                                                    // «surface nets»: ett punkt per rute som flaten går gjennom
  const D = new Float32Array(nx * ny * nz), ix = (i, j, k) => (k * ny + j) * nx + i, V = new Int32Array(D.length).fill(-1), P = [], N = [], I = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[ix(i, j, k)] = form(x0 + i * s, y0 + j * s, z0 + k * s);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, a = 0, b = 0, c = 0; const kant = (i1, j1, k1, i2, j2, k2) => { const p = D[ix(i + i1, j + j1, k + k1)], q = D[ix(i + i2, j + j2, k + k2)]; if (p < 0 === q < 0) return; const t = p / (p - q); a += i1 + (i2 - i1) * t; b += j1 + (j2 - j1) * t; c += k1 + (k2 - k1) * t; n++; };
    for (const u of [0, 1]) for (const v of [0, 1]) { kant(0, u, v, 1, u, v); kant(u, 0, v, u, 1, v); kant(u, v, 0, u, v, 1); } if (!n) continue;
    const x = x0 + (i + a / n) * s, y = y0 + (j + b / n) * s, z = z0 + (k + c / n) * s, g = [form(x + e, y, z) - form(x - e, y, z), form(x, y + e, z) - form(x, y - e, z), form(x, y, z + e) - form(x, y, z - e)], L = Math.hypot(...g) || 1; V[ix(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(g[0] / L, g[1] / L, g[2] / L); }
  const f = (a, b, c, d, inn) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; inn ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = D[ix(i, j, k)] < 0;
    if (o !== D[ix(i + 1, j, k)] < 0) f(V[ix(i, j - 1, k - 1)], V[ix(i, j, k - 1)], V[ix(i, j, k)], V[ix(i, j - 1, k)], o);
    if (o !== D[ix(i, j + 1, k)] < 0) f(V[ix(i - 1, j, k - 1)], V[ix(i - 1, j, k)], V[ix(i, j, k)], V[ix(i, j, k - 1)], o);
    if (o !== D[ix(i, j, k + 1)] < 0) f(V[ix(i - 1, j - 1, k)], V[ix(i, j - 1, k)], V[ix(i, j, k)], V[ix(i - 1, j, k)], o); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setIndex(I); return G;
}
