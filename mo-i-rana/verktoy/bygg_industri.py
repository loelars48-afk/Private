"""Mo industripark fra laserdata: haller med riktig takform, rørgater, transportbånd, piper, siloer, stabler og brøytede plasser.
Kjøres etter utvid_ost.py. Bruk: python bygg_industri.py <rådata> <stripemappe> <data> <arbeidsmappe>
Rørgatene og pipene er tegnet av etter laserkartet (se RØR, PIPER, SILOER). Høydene leses ut av laserdataene."""
import sys, os, json, math, pickle, numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point, MultiPoint, box
from shapely.ops import split, unary_union
from scipy import ndimage as nd
from PIL import Image, ImageDraw
RA, ST, UT, AR = sys.argv[1:5]; HER = os.path.dirname(os.path.abspath(__file__)); X0, Z0 = -1280, -1152
D = np.hstack([np.load(f'{RA}/dom.npy'), np.load(f'{ST}/dom.npy')[:, 160:]]); T = np.hstack([np.load(f'{RA}/dtm.npy'), np.load(f'{ST}/dtm.npy')[:, 160:]]); h = np.clip(D - T, 0, 90); H, W = h.shape
hoy = lambda x, z, r=1, A=h: float(A[max(0, int(z - Z0) - r):int(z - Z0) + r + 1, max(0, int(x - X0) - r):int(x - X0) + r + 1].max())
r1 = lambda v: round(float(v), 1); r2 = lambda v: round(float(v), 2)
def maske(P, b=0):
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
    for p in P:
        p = p.buffer(b) if b else p
        for q in (p.geoms if hasattr(p, 'geoms') else [p]):
            if not q.is_empty: d.polygon([(x - X0 - .5, z - Z0 - .5) for x, z in q.exterior.coords], fill=1)
    return np.array(im, bool)
# ---- linjer tegnet av etter laserkartet, i spillets meter ----
ROR = [dict(p=[(801, 295), (809, 321), (797.5, 360), (851.5, 429), (951, 462), (916.5, 562)], r=.45, n=2), dict(p=[(1219, 193), (1266.5, 207), (1350, 236), (1420, 315), (1470, 436), (1471, 452)], r=.4, n=3), dict(p=[(1350, 236), (1430, 137)], r=.35, n=2),
       dict(p=[(1226, 31), (1290, 51), (1305, 90), (1287, 150), (1266.5, 207)], r=.35, n=2), dict(p=[(1085, 20), (1079, 42)], r=.6, n=1), dict(p=[(1065, 100), (1049, 134)], r=.6, n=1), dict(p=[(1470, 436), (1490, 432)], r=.35, n=2),
       dict(p=[(1127, -112), (1117, -90), (1105, -57)], r=1.3, n=1), dict(p=[(1543, 118), (1544, 150), (1530, 172), (1518, 190)], r=1.3, n=2)]
BAND = dict(p=[(127, -1451), (1315, -432), (1390, -142), (1505, 183), (1514, 193)], b=3.2)
OMR = box(640, -150, 1700, 700)
B = json.load(open(f'{UT}/bygg.json')); fot = [Polygon([(p[0], p[1]) for p in d['v'][0]]).buffer(0) for b in B for d in b['d'] if len(d['v'][0]) > 2 and b['c'][0] > 500]
# ---- omriss fra kartet i industriområdet (også de to store hallene som manglet) ----
from pyproj import Transformer
tr = Transformer.from_crs(4326, 25833, always_xy=True); OM = []; sett = set()
for f in (RA, ST):
    for x in pickle.load(open(f'{f}/building.pkl', 'rb')):
        if x['id'] in sett: continue
        sett.add(x['id']); g = shapely.affinity.translate(shapely.transform(shapely.from_wkb(x['geometry']), lambda a: np.stack(tr.transform(a[:, 0], a[:, 1]), 1)), -461572, -7355040)
        for q in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
            c = q.centroid
            if OMR.contains(Point(c.x, -c.y)) and q.area > 250 and x.get('class') != 'office': OM.append((q, x.get('class') or x.get('subtype'), x.get('num_floors'), None))
dekk = maske(fot) | maske([shapely.transform(q[0], lambda a: a * [1, -1]) for q in OM], 1)
# ---- hus uten omriss: tette, jevne klosser i laserdataene ----
rug = nd.uniform_filter(np.abs(h - nd.median_filter(h, 3)), 7); lb, n = nd.label((h > 2.9) & ~dekk & (rug < .55)); EKS = []
for q, sl in enumerate(nd.find_objects(lb), 1):
    j, i = np.where(lb[sl] == q)
    if len(j) < 70: continue
    j = j + sl[0].start; i = i + sl[1].start; c = (i.mean() + X0 + .5, j.mean() + Z0 + .5)
    if not OMR.contains(Point(c)): continue
    g = MultiPoint(np.c_[i + X0 + .5, j + Z0 + .5]).buffer(.5).minimum_rotated_rectangle
    if len(j) / g.area < .74 or g.area > 1500 or np.percentile(h[j, i], 95) > 20 or g.length < 30: continue
    EKS.append(g); OM.append((shapely.transform(g, lambda a: a * [1, -1]), 'warehouse', None, None))
print('hus uten omriss', len(EKS), [(round(g.centroid.x), round(g.centroid.y), round(g.area)) for g in EKS]); dekk |= maske(EKS, 1)
# ---- brøytede plasser: rundt haller, stabler og veier inne på området ----
from shapely.strtree import STRtree
V = json.load(open(f'{UT}/veier.json')); tomt = Polygon([(650, -70), (770, -100), (1000, -90), (1380, -150), (1400, -140), (1640, 60), (1680, 330), (1650, 610), (1440, 690), (1230, 600), (1030, 640), (760, 640), (770, 420), (700, 330), (640, 230)])
stabel = (h > 1.1) & (h < 5) & ~dekk & (rug < 1.2)
# ---- stabler: lave, lange klosser på plassene ----
lb, n = nd.label(stabel & maske([tomt]) & (nd.distance_transform_edt(~dekk) > 2), np.ones((3, 3))); S_ = []
for q, sl in enumerate(nd.find_objects(lb), 1):
    j, i = np.where(lb[sl] == q)
    if len(j) < 8 or len(j) > 260: continue
    j = j + sl[0].start; i = i + sl[1].start; g = MultiPoint(np.c_[i + X0 + .5, j + Z0 + .5]).buffer(.42).minimum_rotated_rectangle; c = np.array(g.exterior.coords); e, f = c[1] - c[0], c[2] - c[1]; L, b = np.hypot(*e), np.hypot(*f)
    if L < b: L, b, e = b, L, f
    if b > 9 or L < 4 or len(j) / g.area < .62: continue
    hs = float(np.percentile(h[j, i], 70)); S_.append([r1(g.centroid.x), r1(g.centroid.y), r2(math.atan2(e[1], e[0])), r1(L), r1(min(b, 7)), r1(hs)])
print('stabler', len(S_), 'lengde', np.percentile([s[3] for s in S_], [10, 50, 90]).round(1), 'høyde', np.percentile([s[5] for s in S_], [10, 50, 90]).round(1))
naer = nd.distance_transform_edt(~(maske([g for g in EKS] + [shapely.transform(q[0], lambda a: a * [1, -1]) for q in OM if q[0].area > 400]) | maske([Point(q[0], q[1]).buffer(max(3, q[3] / 2)) for q in S_])))
vm = maske([LineString(v[3]).buffer(v[2] / 2 + 1) for v in V if v[1] in ('service', 'unclassified')]); dv = nd.distance_transform_edt(~vm); bratt = nd.gaussian_filter(np.hypot(*np.gradient(nd.gaussian_filter(T, 2))), 2) > .16; skog = nd.uniform_filter((h > 3) & ~dekk & (rug > .5), 11) > .22
y, x = np.mgrid[0:H, 0:W]; st = nd.gaussian_filter(np.random.default_rng(5).normal(size=(H, W)), 9); st /= st.std(); pl = maske([tomt]) & (naer + st * 4 < 17) | maske([tomt]) & (dv + st * 2 < 7); pl &= ~bratt & ~skog; pl = nd.gaussian_filter(pl.astype(float), 3.2) > .5; lb, n = nd.label(pl); st_ = np.bincount(lb.ravel()); pl &= st_[lb] > 700; lb, n = nd.label(~pl); st_ = np.bincount(lb.ravel()); pl |= (st_[lb] < 260)
sdf = nd.distance_transform_edt(~pl) - nd.distance_transform_edt(pl); fl = np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); k = fl.shape[1] / W; Y, X = np.mgrid[0:fl.shape[0], 0:fl.shape[1]]; sd = nd.map_coordinates(sdf, [(Y + .5) / k - .5, (X + .5) / k - .5], order=1, mode='nearest')
ny = np.minimum(fl[..., 1], np.clip(np.round(sd / 6 * 127.5 + 127.5), 0, 255)).astype(np.uint8); fl[..., 1] = ny; Image.fromarray(fl).save(f'{UT}/flate.webp', lossless=True, quality=60, method=3); print('brøytet plass', int(pl.sum()), 'm2'); Image.fromarray((np.stack([pl * 200, dekk * 200, maske([Point(q[0], q[1]).buffer(q[3] / 2) for q in S_]) * 255], -1)[1000:1870, 1900:]).astype(np.uint8)).save(f'{AR}_plass.png')
# ---- hallene deles i klosser der høyden hopper ----
CX, BW = 1200, 1120; a = CX - BW // 2 - X0; os.makedirs(AR, exist_ok=True); np.save(f'{AR}/dom.npy', D[:, a:a + BW]); np.save(f'{AR}/dtm.npy', T[:, a:a + BW]); np.savez(f'{AR}/felt.npz', S=np.where(vm, -1., np.minimum(dv, 60))[:, a:a + BW], Sg=np.full((H, BW), 60.), Sp=np.clip(sdf, -20, 60)[:, a:a + BW])
src = open(f'{HER}/bygg_bygninger.py').read().replace('W,H=2560,2304', f'W,H={BW},2304').replace('RA,UT=sys.argv[1:3]', f'RA=UT={AR!r}').replace('min(nl,40)', 'min(nl,120)').split("if __name__=='__main__':")[0]; M = {}; exec(compile(src, 'bygg', 'exec'), M); DD = M['D']
def pass_(x, y, z, tung):
    m = float(np.median(z)); best = (np.minimum(np.abs(z - m), 12).sum(), 'flat', (m,))
    if len(z) > 30:
        A = np.stack([np.ones_like(x), x - x.mean(), y - y.mean()], 1); w = np.ones(len(z))
        for _ in range(3): c = np.linalg.lstsq(A * w[:, None], z * w, rcond=None)[0]; w = 1 / np.sqrt(1 + (np.abs(z - A @ c) / .5) ** 2)
        s = math.hypot(c[1], c[2])
        if .03 < s < .9:
            e = np.minimum(np.abs(z - A @ c), 12).sum()
            if e < best[0] * .8 - 12: best = (e, 'pult', (float(c[0]), float(c[1]), float(c[2]), float(x.mean()), float(y.mean())))
        if tung and best[0] / len(z) > .35:
            for n_ in tung:
                v = x * n_[0] + y * n_[1]; lo, hi = v.min(), v.max()
                for f in (.5, .4, .6):
                    p = lo + (hi - lo) * f; A2 = np.stack([np.ones_like(v), -np.abs(v - p)], 1); c = np.linalg.lstsq(A2, z, rcond=None)[0]
                    if .04 < c[1] < 1.5:
                        e = np.minimum(np.abs(z - A2 @ c), 12).sum()
                        if e < best[0] * .8 - 12: best = (e, 'sal', (float(c[0]), float(c[1]), float(n_[0]), float(n_[1]), float(p)))
    return best
def dele(g, ang, dyp=0):
    q = M['px'](g.buffer(-.6)) or M['px'](g)
    if q is None or len(q[0]) < 6: return []
    x, y, i, j = q; z = DD[j, i]; N = [np.array([-math.sin(t), math.cos(t)]) for t in (ang, ang + math.pi / 2)]; b = pass_(x, y, z, N); leaf = [(g, (b[0] / len(z), b[1], b[2], len(z)))]
    if dyp >= 9 or g.area < 70: return leaf
    s = max(1, len(x) // 2500); xs, ys, zs = x[::s], y[::s], z[::s]; top = None; b0 = pass_(xs, ys, zs, None)[0] * s
    for nn in N:
        v = xs * nn[0] + ys * nn[1]; lo, hi = v.min(), v.max(); steg = max(1., (hi - lo) / 90)
        for c in np.arange(lo + 3.5, hi - 3.5, steg):
            m = v < c
            if m.sum() < 5 or (~m).sum() < 5: continue
            e = sum(np.minimum(np.abs(zs[k] - np.median(zs[k])), 12).sum() if len(xs) > 900 and steg > 1.2 else pass_(xs[k], ys[k], zs[k], None)[0] for k in (m, ~m)) * s
            if top is None or e < top[0]: top = (e, nn, c, steg)
    ref = b0 if b[0] / len(z) > .8 else b[0]              # passer ingen takform, deles det videre selv om ett kutt alene ikke er nok (høy midtdel)
    if not top or ref - top[0] < max(55, .07 * ref): return leaf
    e, nn, c, steg = top; best = (1e18, c)                                    # finjuster kuttet
    for c2 in np.arange(c - steg, c + steg + .1, .5):
        v = x * nn[0] + y * nn[1]; m = v < c2; e2 = sum(np.abs(z[k] - np.median(z[k])).sum() for k in (m, ~m) if k.any()); best = min(best, (e2, float(c2)))
    d = np.array([nn[1], -nn[0]]); l = LineString([nn * best[1] - d * 6000, nn * best[1] + d * 6000]); G = [t for t in split(g, l).geoms if t.area > 5]
    return [r for t in G for r in dele(t, ang, dyp + 1)] if len(G) > 1 else leaf
M['del_opp'] = lambda g, ang, dyp=0: dele(g, ang); ny = []
for q in OM:
    g = shapely.affinity.translate(q[0], -CX, 0).simplify(.3).buffer(-.15, join_style=2).buffer(.15, join_style=2); g = max(g.geoms, key=lambda t: t.area) if hasattr(g, 'geoms') else g; g = Polygon(g.exterior, [r for r in g.interiors if Polygon(r).area > 40]); u = M['bygg']((g, *q[1:]))
    if not u: print('uten hus', [round(v) for v in q[0].centroid.coords[0]]); continue
    u['c'][0] = r2(u['c'][0] + CX)
    for d in u['d']:
        for R in d['v'] + [R for F in d['t'] for R in F] + [e[:4] for e in d.get('e', [])]:
            for p in R: p[0] = r2(p[0] + CX)
    u['i'] = 1; ny.append(u)
gml = {tuple(u['c']) for u in ny}; naerc = lambda b: any(abs(b['c'][0] - c[0]) < 1.5 and abs(b['c'][1] - c[1]) < 1.5 for c in gml); ut = [b for b in B if not b.get('i') and not (b['c'][0] > 600 and naerc(b))]; print('erstattet', len(B) - len(ut), 'nye', len(ny))
for u in sorted(ny, key=lambda u: -u['a'])[:12]: print(u['c'], u['a'], 'klosser', len(u['d']), 'høyder', sorted({round(max(p[2] for p in d['v'][0]) - u['g']) for d in u['d']}), 'takbokser', sum(len(d.get('e', [])) for d in u['d']))
for b in ut:                                             # småhus inne på området får også industrifasade
    if tomt.contains(Point(*b['c'])) and b['s'] in (0, 1, 3, 4, 7): b['i'] = 1
open(f'{UT}/bygg.json', 'w').write('[\n' + ',\n'.join(json.dumps(u, ensure_ascii=False, separators=(',', ':')) for u in ut + ny) + '\n]')
# ---- rørgater og transportbånd med høyder ----
def profil(P, steg, rek):
    l = LineString(P); ut = []; n = max(2, int(l.length / steg))
    for i in range(n + 1):
        s = l.length * i / n; p = l.interpolate(s); q = l.interpolate(min(s + 1, l.length)); q0 = l.interpolate(max(0, s - 1)); dx, dz = q.x - q0.x, q.y - q0.y; m = math.hypot(dx, dz) or 1; dx /= m; dz /= m
        v = [(hoy(p.x - dz * o, p.y + dx * o, 0), -abs(o), o) for o in np.arange(-rek, rek + .1, 1.)] if X0 + 6 < p.x < X0 + W - 6 and Z0 + 6 < p.y < Z0 + H - 6 else [(0, 0, 0)]; hh, _, o = max(v); ut.append([p.x, p.y, hh, float(T[int(np.clip(p.y - Z0, 0, H - 1)), int(np.clip(p.x - X0, 0, W - 1))])])
    return np.array(ut)
def glatt(a, lo, k): v = np.where(a < lo, np.nan, a); i = np.arange(len(v)); ok = ~np.isnan(v); v = np.interp(i, i[ok], v[ok]) if ok.any() else np.full(len(v), lo + 3); return nd.gaussian_filter1d(nd.median_filter(v, k, mode='nearest'), 1.2, mode='nearest')
Rr = []
for q in ROR: a = profil(q['p'], 4, 3); hh = glatt(a[:, 2], 3.2, 5); Rr.append(dict(r=q['r'], n=q['n'], p=[[r1(x), r1(z), r2(t + v)] for (x, z, _, t), v in zip(a, hh)])); print('rør', q['p'][0], 'høyde', hh.min().round(1), hh.max().round(1))
a = profil(BAND['p'], 6, 5); a = a[(a[:, 1] > Z0 + 8)]; hh = nd.median_filter(np.where(a[:, 2] < 4, 0, a[:, 2]), 5, mode='nearest'); y_ = a[:, 3] + hh; ok = hh > 4; y_ = np.interp(np.arange(len(y_)), np.arange(len(y_))[ok], y_[ok]); y_ = nd.gaussian_filter1d(y_, 2.5, mode='nearest'); print('bånd', len(a), 'høyde over bakken', np.percentile(y_ - a[:, 3], [0, 25, 50, 75, 100]).round(1), 'målt i', round(ok.mean(), 2))
Bd = dict(b=BAND['b'], p=[[r1(x), r1(z), r2(v)] for (x, z, _, t), v in zip(a, y_)])
# ---- lysmaster spredt på plassene ----
S_ = [q for q in S_ if dv[int(q[1] - Z0), int(q[0] - X0)] > q[4] / 2 + 1.5]; fri = pl & (nd.distance_transform_edt(~(dekk | maske([Point(q[0], q[1]).buffer(q[3] / 2) for q in S_]))) > 5) & (dv > 3) & (dv < 40); J, I = np.where(fri[::4, ::4]); K_ = sorted(zip(I * 4 + X0 + 2, J * 4 + Z0 + 2), key=lambda q: abs(dv[q[1] - Z0, q[0] - X0] - 6) + (q[0] * 7 + q[1] * 13) % 11 * .4); Ma = []
for x_, z_ in K_:
    if all(math.hypot(x_ - a, z_ - b) > 78 for a, b in Ma): Ma.append((int(x_), int(z_)))
print('master', len(Ma), 'stabler igjen', len(S_)); y_ = np.array([p[2] for p in Bd['p']]); g_ = np.array([hoy(p[0], p[1], 0, T) for p in Bd['p']]); y_ = nd.gaussian_filter1d(np.maximum(y_, g_ + 7.5), 2, mode='nearest')
for p, v in zip(Bd['p'], y_): p[2] = r2(v)
P = dict(ror=Rr, band=Bd, stabler=S_, master=Ma); json.dump(P, open(f'{UT}/industri.json', 'w'), separators=(',', ':'))
