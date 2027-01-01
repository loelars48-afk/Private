"""Hovedsporet til Malmtoget: data/tog.json (jevn linje med egen høyde), to veibruer til i broer.json, og skinnegangen ryddet i terreng og kart.
Linja er Nordlandsbanen i OpenStreetMap. Mellom (1031,-1182) og (370,-1161) går den utenfor kartet i spillet, og den biten er gjort kortere.
Bruk: python bygg_tog.py <data> <rådata med dom.npy>. Kjøres etter bygg_fjellport.py. Kan kjøres flere ganger."""
import sys, json, math, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
UT, RA = sys.argv[1:3]; W, H = 3040, 2304; L = lambda n: json.load(open(f'{UT}/{n}.json')); S = L('spor')
def linjer(n, a): open(f'{UT}/{n}.json', 'w').write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in a) + '\n]')
h = np.fromfile(f'{UT}/hoyde2m.bin', '<u2').reshape(H // 2, W // 2) / 100 - 10; h1 = np.fromfile(f'{UT}/hoyde_mellom.bin', '<u2').reshape(1024, 1024) / 20 - 50; DOM = np.load(f'{RA}/dom.npy')
naer = lambda a, x, z: np.squeeze(nd.map_coordinates(a, [(np.atleast_1d(z) + 1151) / 2, (np.atleast_1d(x) + 1279) / 2], order=1, mode='nearest')); dom = lambda x, z: float(np.median(DOM[int(z + 1152) - 1:int(z + 1152) + 2, int(x + 1280) - 1:int(x + 1280) + 2]))
fjern = lambda x, z: nd.map_coordinates(h1, [(np.asarray(z) + 5120) / 10 - .5, (np.asarray(x) + 5120) / 10 - .5], order=1)
def kjede(ids, start):
    P = [list(start)]
    for i in ids: q = S[i]; q = q[::-1] if math.dist(q[-1], P[-1]) < math.dist(q[0], P[-1]) else q; P += q if math.dist(q[0], P[-1]) > .5 else q[1:]
    return np.array(P, float)
def jevn(P, d):
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = int(s[-1] // d); t = np.arange(n + 1) * d; return np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])]
HOVED = [48, 46, 2, 1, 24, 22, 23, 25, 40, 17, 41, 15, 44, 45, 26]; topp = min((S[22][0], S[22][-1]), key=lambda p: p[1])
A = jevn(kjede(HOVED[:5], S[48][-1]), 2)[300:940]; B = jevn(kjede(HOVED[5:], topp), 2)[75:2150]   # fra 600 m før kartkanten i nordøst, til 1 km etter kartkanten i sørvest
a, b = A[-1], B[0]; ta = (A[-1] - A[-8]); tb = (B[7] - B[0]); ta /= np.hypot(*ta); tb /= np.hypot(*tb); k = math.dist(a, b) * .46; t = np.linspace(0, 1, 400)[:, None]
K = (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * (a + ta * k) + 3 * (1 - t) * t * t * (b - tb * k) + t ** 3 * b
P = jevn(np.r_[A[:-1], K, B[1:]], 2); G = np.c_[nd.gaussian_filter1d(P[:, 0], 5, mode='nearest'), nd.gaussian_filter1d(P[:, 1], 5, mode='nearest')]; P = jevn(G, 2); print('flyttet mest', round(float(np.hypot(*(G[20:-20] - jevn(np.r_[A[:-1], K, B[1:]], 2)[20:-20]).T).max()), 2), 'm')
x, z = P.T; kant = np.minimum(W / 2 - np.abs(x - 240), H / 2 - np.abs(z)); g = np.where(kant > 2, naer(h, x, z), np.nan); m = np.isnan(g); g[m] = np.interp(np.where(m)[0], np.where(~m)[0], g[~m])
y = nd.gaussian_filter1d(nd.median_filter(g, 111, mode='nearest'), 22, mode='nearest')   # høyden under skinnene: bruer og groper på under 110 m jevnes ut
ds = 2; stig = np.abs(np.diff(y)) / ds * 1000; r = []; v = np.unwrap(np.arctan2(np.gradient(x), np.gradient(z))); kr = np.abs(nd.gaussian_filter1d(np.gradient(v), 6)) / ds; print('lengde', len(P) * 2, 'm, brattest', round(float(stig.max()), 1), 'promille ved', P[int(stig.argmax())].round(), 'krappest', round(1 / kr[30:-30].max()), 'm ved', P[30 + int(kr[30:-30].argmax())].round())
# bruer: der bakken ligger mer enn 1,3 m under linja
bru = []; lav = (g < y - 1.3) & (kant > 4); i = 0
while i < len(P):
    if lav[i]:
        j = i
        while j + 1 < len(P) and lav[j + 1:j + 7].any(): j += 1
        bru.append([max(0, i * 2 - 5), j * 2 + 5]); i = j
    i += 1
print('bruer', [(q, P[q[0] // 2].round().tolist(), P[q[1] // 2].round().tolist()) for q in bru])
paa = np.zeros(len(P), bool)
for q in bru: paa[q[0] // 2:q[1] // 2 + 1] = True
# --- terreng: linja får stå fritt, med skråninger opp til 50 grader opp og 34 grader ned ---
def rydd(P, y, m, halv=2.7, R=14):
    global h
    lo = np.full(h.shape, -1e3); hi = np.full(h.shape, 1e3)
    for (px, pz), yy, ok in zip(P, y, m):
        if not ok: continue
        i0, i1 = int((px - R + 1280) // 2), int((px + R + 1280) // 2) + 1; j0, j1 = int((pz - R + 1152) // 2), int((pz + R + 1152) // 2) + 1; i0, j0 = max(0, i0), max(0, j0); X = np.arange(i0, min(i1, W // 2)) * 2. + 1 - 1280; Z = np.arange(j0, min(j1, H // 2)) * 2. + 1 - 1152
        if not len(X) or not len(Z): continue
        d = np.maximum(0, np.hypot(X[None] - px, Z[:, None] - pz) - halv); s = np.s_[j0:j0 + len(Z), i0:i0 + len(X)]; hi[s] = np.minimum(hi[s], np.where(d < R - halv, yy + d * 1.2, 1e3)); lo[s] = np.maximum(lo[s], np.where(d < R - halv, yy - d * .67, -1e3))
    n = np.clip(h, lo, np.maximum(hi, lo)); m = np.abs(n - h) > .01; print('terreng endret', int(m.sum()), 'ruter, opp', round(float((n - h).max()), 2), 'ned', round(float((h - n).max()), 2)); h = n
rydd(P, y, (kant > 2) & ~paa)
Q = jevn(np.array(S[0], float), 2); q0 = nd.gaussian_filter1d(nd.median_filter(naer(h, *Q.T), 41, mode='nearest'), 8, mode='nearest'); nå = np.hypot(Q[:, 0] + 577, Q[:, 1] - 867) < 60; rydd(Q, q0, nå)
# --- veibruene over linja, med høyde fra overflatemodellen ---
broer = [b for b in L('broer') if b['navn'] not in ('Midtre gate', 'Koksverksgata bru', 'Plattform')]; vei = Image.open(f'{UT}/vei.webp').convert('RGB'); VA = np.array(vei); fl = np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); r1, r2 = VA.shape[1] / W, fl.shape[1] / W
def flekk(A, r, poly): im = Image.new('L', (A.shape[1], A.shape[0])); ImageDraw.Draw(im).polygon([((u + 1280) * r - .5, (v + 1152) * r - .5) for u, v in poly], fill=1); return np.array(im, bool)
for navn, bred, *pkt in (('Midtre gate', 9.2, (-502.5, -414.9), (-507.9, -415.6), (-514.7, -418.1), (-531, -424.5)), ('Koksverksgata bru', 10.4, (270, -759.6), (266, -764.2), (257.6, -770.9), (247.6, -777.5), (234.5, -785.6))):
    pk = jevn(np.array(pkt, float), 2.2); a, b = pk[0], pk[-1]; n = len(pk) - 1; hy = nd.gaussian_filter1d(nd.median_filter([dom(*q) for q in pk], 5, mode='nearest'), 1.2, mode='nearest'); e0, e1 = naer(h, *a), naer(h, *b); w = np.linspace(0, 1, n + 1); hy = np.maximum(hy, e0 + (e1 - e0) * w); hy[0], hy[-1] = e0 + .04, e1 + .04
    broer.append(dict(navn=navn, b=bred, p=[[round(float(q[0]), 2), round(float(q[1]), 2), round(float(o) + .03, 2)] for q, o in zip(pk, hy)])); i = int(np.argmin(np.hypot(*(P[:, None] - pk[None]).transpose(2, 0, 1)).min(1))); print('bru', navn, hy.round(1).tolist(), 'høyde over skinna', round(float(np.interp(.5, w, hy)) - .9 - y[i] - .6, 2), 'm')
    t = (b - a) / np.hypot(*(b - a)); u = np.array([-t[1], t[0]]); inne = [q for q, o in zip(pk, hy) if naer(h, *q) < o - 1.25]; c0, c1 = inne[0], inne[-1]; poly = [c0 + u * 9, c1 + u * 9, c1 - u * 9, c0 - u * 9]; m = flekk(VA, r1, poly); VA[m] = (255, 255, 0); m = flekk(fl, r2, poly); fl[m, 0] = 255; fl[m, 1] = 255
# --- plattformen på Mo stasjon ---
s0 = int(np.argmin(np.hypot(x + 455, z - 268))); s1 = int(np.argmin(np.hypot(x + 422, z - 474))); nx, nz = -np.gradient(z), np.gradient(x); nl = np.hypot(nx, nz); nx, nz = nx / nl, nz / nl; side = 1 if nx[s0] > 0 else -1; pl = range(s0, s1 + 1, 2); ph = y[s0:s1].mean() + .42 + .55
broer.append(dict(navn='Plattform', b=3.5, p=[[round(float(x[i] + nx[i] * side * 3.55), 2), round(float(z[i] + nz[i] * side * 3.55), 2), round(float(ph), 2)] for i in pl])); print('plattform', len(pl) * 4, 'm, høyde', round(float(ph), 2), 'bakken 6 m ut', [round(float(naer(h, x[i] + nx[i] * side * 6.5, z[i] + nz[i] * side * 6.5)), 2) for i in list(pl)[::8]])
# --- rydd vekk trær og lykter i skinnegangen ---
fri = lambda q, d: np.hypot(x - q[0], z - q[1]).min() > d
sidespor = np.concatenate([jevn(np.array(l, float), 1.5) for l in S]); fri2 = lambda q: np.hypot(sidespor[:, 0] - q[0], sidespor[:, 1] - q[1]).min() > 2.6
for n, d in (('traer', 4.6), ('lykter', 3.)): a = L(n); b = [q for q in a if fri(q, d) and (n == 'lykter' or fri2(q))]; print(n, 'fjernet', len(a) - len(b)); linjer(n, b)
for b in L('bygg'):
    for e in b['d']:
        for ring in e['v']:
            q = np.array([p[:2] for p in ring], float)
            if np.hypot(x[:, None] - q[:, 0], z[:, None] - q[:, 1]).min() < 4: print('NB hus nær sporet', q.mean(0).round(), round(float(np.hypot(x[:, None] - q[:, 0], z[:, None] - q[:, 1]).min()), 1))
np.round((h + 10) * 100).clip(0, 65535).astype('<u2').tofile(f'{UT}/hoyde2m.bin'); Image.fromarray(VA).save(f'{UT}/vei.webp', lossless=True, quality=60, method=4); Image.fromarray(fl).save(f'{UT}/flate.webp', lossless=True, quality=60, method=4)
open(f'{UT}/broer.json', 'w').write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in broer) + '\n]')
naa = lambda px, pz: int(np.argmin(np.hypot(x - px, z - pz))) * 2
json.dump(dict(d=4, p=[[round(float(a), 2), round(float(b), 2), round(float(c), 2)] for a, b, c in zip(x[::2], z[::2], y[::2])], bru=bru, plattform=[s0 * 2, s1 * 2, side, round(float(ph), 2)], hoved=HOVED, selfors=naa(1401, -951)), open(f'{UT}/tog.json', 'w'), separators=(',', ':')); print('merker', dict(selfors=naa(1401, -951), ut=naa(1070, -1150), inn=naa(367, -1150), gullsmed=naa(114, -674), stasjon=naa(-439, 372), slutt=naa(-1280, 1080), alt=len(P) * 2))
