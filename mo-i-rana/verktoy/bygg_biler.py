"""Pakker bilene i trafikken: fire modeller til ett binærformat, ett felles teksturkart og en maske for lakk og baklykter.
Bruk: python -I bygg_biler.py <mappe med gazebo_models og car_demo> <spillmappe>
Kilder: osrf/gazebo_models (hatchback, pickup, bus – CC BY 3.0, Nathan Koenig) og osrf/car_demo (prius – Apache 2.0)."""
import sys, re, json, math, numpy as np
from PIL import Image
RA, UT = sys.argv[1:3]; GZ, CD = RA + '/gazebo_models/', RA + '/car_demo/prius_description/'
def obj(f):
    V, N, T, G, g = [], [], [], {}, '?'
    for l in open(f):
        t = l.split()
        if not t: continue
        if t[0] == 'v': V.append([float(q) for q in t[1:4]])
        elif t[0] == 'vn': N.append([float(q) for q in t[1:4]])
        elif t[0] == 'vt': T.append([float(q) for q in t[1:3]])
        elif t[0] in ('g', 'o'): g = ' '.join(t[1:])
        elif t[0] == 'f':
            q = [[int(x) - 1 if x else -1 for x in (p + '//').split('/')[:3]] for p in t[1:]]
            for k in range(1, len(q) - 1): G.setdefault(g, []).append([q[0], q[k], q[k + 1]])
    V, N, T = np.array(V), np.array(N) if N else None, np.array(T); ut = {}
    for k, F in G.items():
        F = np.array(F); P = V[F[..., 0]]; n = N[F[..., 2]] if N is not None and (F[..., 2] >= 0).all() else None
        ut[k] = (P, n, T[F[..., 1]])
    return ut
def dae(f):
    s = open(f).read(); src = {i: np.array([float(q) for q in a.split()]) for i, a in re.findall(r'<source id="([^"]+)"[^>]*>\s*<float_array[^>]*>([^<]*)', s)}; ut = {}
    P, N, T = src['geom-Truck-positions'].reshape(-1, 3), src['geom-Truck-normals'].reshape(-1, 3), src['geom-Truck-map1']
    st = int(re.search(r'<source id="geom-Truck-map1".*?stride="(\d)"', s, re.S).group(1)); T = T.reshape(-1, st)[:, :2]
    for m, p in re.findall(r'<triangles material="([^"]+)"[^>]*>.*?<p>([^<]*)</p>', s, re.S):
        I = np.array([int(q) for q in p.split()]).reshape(-1, 3, 3); ut[m] = (P[I[..., 0]], N[I[..., 1]], T[I[..., 2]])
    return ut
def jevn(P, vinkel=42):                     # glatte normaler med skarpe kanter
    fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); L = np.linalg.norm(fn, axis=1, keepdims=True); en = fn / np.maximum(L, 1e-9); d = {}
    K = np.round(P, 3)
    for i in range(len(P)):
        for k in range(3): d.setdefault(tuple(K[i, k]), []).append(i)
    N = np.zeros_like(P); c = math.cos(math.radians(vinkel))
    for i in range(len(P)):
        for k in range(3):
            J = [j for j in d[tuple(K[i, k])] if en[j] @ en[i] > c]; n = fn[J].sum(0); N[i, k] = n / max(np.linalg.norm(n), 1e-9)
    return N
def snu(a, h=0):                            # z opp og fronten mot -y  ->  y opp og fronten mot +z
    b = np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1); return b * np.array([-1, 1, -1]) if h else b
AT = (2048, 2560); RUTE = {'smaabil': (0, 0, 1024), 'prius': (1024, 0, 1024), 'pickup': (0, 1024, 1024), 'buss': (1024, 1024, 1024), 'hjul3': (0, 2048, 512), 'hjul2': (512, 2048, 512)}
def atlas(T, r): x, y, s = RUTE[r]; T = np.clip(T, .002, .998) if (T.min() > -.02 and T.max() < 1.02) else T - np.floor(T); return np.stack([(x + T[..., 0] * s) / AT[0], (y + (1 - T[..., 1]) * s) / AT[1]], -1)
biler = {}; deler = []
def legg(P, N, T, glass=0): deler.append((P, N, T, np.full(P.shape[:2], glass)))
def ferdig(navn, hjulP, r, rute, belte, front):
    P, N, T, G = [np.concatenate([d[i] for d in deler]).reshape(-1, *deler[0][i].shape[2:]) for i in range(4)]; deler.clear()
    q = np.concatenate([np.round(P * 1000), G[:, None] * 1000], 1).astype(np.int16); n = np.round(N * 127).astype(np.int8); n = np.concatenate([n, np.zeros((len(n), 1), np.int8)], 1); t = np.round(np.clip(T, 0, 1) * 65535).astype(np.uint16)
    rad = np.concatenate([q.view(np.uint8).reshape(len(q), -1), n.view(np.uint8).reshape(len(n), -1), t.view(np.uint8).reshape(len(t), -1)], 1); u, ix = np.unique(rad, axis=0, return_inverse=True); ix = ix.reshape(-1)
    biler[navn] = dict(v=u, i=ix.astype(np.uint16), hjul=[[round(float(c), 3) for c in h] for h in hjulP], r=round(r, 3), min=[round(float(c), 3) for c in P.min(0)], maks=[round(float(c), 3) for c in P.max(0)], belte=belte); print(navn, len(u), 'punkter', len(ix) // 3, 'trekanter', biler[navn]['min'], biler[navn]['maks'], 'hjul', biler[navn]['hjul'], r)
def hjulmidt(P): lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0); return (lo + hi) / 2, (hi[1] - lo[1]) / 2
def par(P): v = P[:, :, 0].mean(1) > 0; return [P[v], P[~v]]
# småbil (tommer)
g = obj(GZ + 'hatchback/meshes/hatchback.obj'); s = .0254; P = snu(g['Hatchback'][0]) * s; H = [snu(g[k][0]) * s for k in ('Wheel_Front_Left_', 'Wheel_Front_Right')] + par(snu(g['Wheels_Rear'][0]) * s); H = [hjulmidt(h) for h in H]; y0 = min(h[0][1] - h[1] for h in H); zc = (P[..., 2].min() + P[..., 2].max()) / 2; o = np.array([0, y0, zc])
legg(P - o, jevn(P), atlas(g['Hatchback'][2], 'smaabil')); ferdig('smaabil', [h[0] - o for h in H], H[0][1], 'smaabil', .90, 0)
# Prius (centimeter)
g = obj(CD + 'meshes/hybrid_body.obj'); s = .01; P = snu(g['Hybrid'][0]) * s; W = snu(g['Hybrid_Windows'][0]) * s; zc = (P[..., 2].min() + P[..., 2].max()) / 2
o = np.array([0, 0, zc]); legg(P - o, jevn(P), atlas(g['Hybrid'][2], 'prius')); legg(W - o, jevn(W), atlas(g['Hybrid_Windows'][2] * 0 + .5, 'prius'), 1); PR = [(.76, .305, 1.41), (-.76, .305, 1.41), (.786, .305, -1.45), (-.786, .305, -1.45)]
ferdig('prius', [np.array(h) for h in PR], .305, 'prius', .90, 0)
# hjul (deles av alle)
g = obj(CD + 'meshes/wheel.obj'); P = snu(g['Wheel_Front_Left_'][0]) * .01; lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0); P = (P - (lo + hi) / 2) / ((hi[1] - lo[1]) / 2); print('hjul uv', g['Wheel_Front_Left_'][2].reshape(-1, 2).min(0), g['Wheel_Front_Left_'][2].reshape(-1, 2).max(0))
legg(P, jevn(P, 35), atlas(g['Wheel_Front_Left_'][2], 'hjul3')); ferdig('hjul', [], 1, 'hjul3', 9, 0)
# pickup (tommer, z opp, fronten andre veien)
g = dae(GZ + 'pickup/meshes/pickup.dae'); s = .0254; k = 1.0
P0 = g['Pickup'][0]; L = P0[..., 1].max() - P0[..., 1].min(); s = 5.6 / L; P = snu(P0) * s; h = snu(g['Pickup_Wheels'][0]) * s; m = h.mean(1); H = [hjulmidt(h[((m[:, 0] > 0) == a) & ((m[:, 2] > m[:, 2].mean()) == b)]) for b in (True, False) for a in (True, False)]
foran = 1 if abs(P[..., 2].max() - max(q[0][2] for q in H)) < abs(P[..., 2].min() - min(q[0][2] for q in H)) else -1; print('pickup front', foran, 'enhet', round(s, 4))
if foran < 0: P = P * [-1, 1, -1]; H = [(q * [-1, 1, -1], r) for q, r in H]
y0 = min(q[1] - r for q, r in H); zc = (P[..., 2].min() + P[..., 2].max()) / 2; o = np.array([0, y0, zc]); legg(P - o, jevn(P), atlas(g['Pickup'][2], 'pickup')); H = sorted([(q - o, r) for q, r in H], key=lambda q: (-round(q[0][2]), -q[0][0])); ferdig('pickup', [q for q, r in H], H[0][1], 'pickup', 1.18, 0)
# buss (centimeter)
g = obj(GZ + 'bus/meshes/bus.obj'); s = .01; P = snu(g['Bus'][0]) * s; H = [hjulmidt(snu(g[k][0]) * s) for k in ('Wheel_Front_Left', 'Wheel_Front_Right')] + [hjulmidt(q) for q in par(snu(g['Wheels_Rear'][0]) * s)]; y0 = min(q[1] - r for q, r in H); zc = (P[..., 2].min() + P[..., 2].max()) / 2; o = np.array([0, y0, zc])
legg(P - o, jevn(P), atlas(g['Bus'][2], 'buss')); ferdig('buss', [q - o for q, r in H], H[0][1], 'buss', 1.35, 0)
# teksturkart og maske (R lakk, G rødt lys)
A = np.zeros((AT[1], AT[0], 3), np.uint8); M = np.zeros((AT[1], AT[0], 3), np.uint8)
for r, f in {'smaabil': GZ + 'hatchback/materials/textures/hatchback.png', 'prius': CD + 'meshes/Hybrid.png', 'pickup': GZ + 'pickup/materials/textures/pickup_diffuse.jpg', 'buss': GZ + 'bus/materials/textures/bus.png', 'hjul3': GZ + 'hatchback/materials/textures/wheels3.png', 'hjul2': GZ + 'pickup/materials/textures/wheels2.jpg'}.items():
    x, y, s = RUTE[r]; im = Image.open(f); a = np.array(im.convert('RGBA').resize((s, s), Image.LANCZOS) if im.size != (s, s) else im.convert('RGBA')); c = a[..., :3].astype(float); mx, mn = c.max(-1), c.min(-1); sat = (mx - mn) / np.maximum(mx, 1)
    lakk = np.zeros((s, s)) if r.startswith('hjul') else a[..., 3] / 255 if r != 'pickup' else np.clip((mx - 118) / 50, 0, 1) * (sat < .16)
    roed = ((c[..., 0] > 95) & (c[..., 0] > 1.7 * c[..., 1]) & (c[..., 0] > 1.7 * c[..., 2])).astype(float) * (0 if r.startswith('hjul') else 1)
    A[y:y + s, x:x + s] = a[..., :3]; M[y:y + s, x:x + s, 0] = lakk * 255; M[y:y + s, x:x + s, 1] = roed * 255
Image.fromarray(A).save(UT + '/modell/biler.webp', quality=84, method=6); Image.fromarray(M).resize((AT[0] // 2, AT[1] // 2), Image.BOX).save(UT + '/modell/biler_m.webp', lossless=True, method=6)
meta, ut, p = {}, b'', 0
for k, b in biler.items():
    v, i = b.pop('v').tobytes(), b.pop('i').tobytes(); i += b'\0' * (-len(i) % 4); meta[k] = dict(b, v=[p, len(v) // 16], i=[p + len(v), len(i) // 2]); ut += v + i; p = len(ut)
open(UT + '/modell/biler.bin', 'wb').write(ut); json.dump(meta, open(UT + '/modell/biler.json', 'w'), separators=(',', ':')); print('bin', len(ut))
