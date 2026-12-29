"""Lager data/oppdrag.json: stoppesteder for oppdragene. Bruk: python bygg_oppdrag.py <mappe med bygg.pkl> <data-mappe>
s = kjente steder {nøkkel: [navn, stopp x, z, retning, person x, z]}, g = leveringssteder [[gatenavn, stopp x, z, retning, person x, z]].
Plasseringene er fra OpenStreetMap, bortsett fra Floriss og Helgeland Bakeri (Overture Maps). Leveringer oppgir bare gatenavn, ikke husnummer. x = veistykker i trafikk.json som rutene skal unngå."""
import json, math, pickle, sys, collections
from shapely.affinity import scale
from shapely.geometry import Point
from shapely.strtree import STRtree
RA, UT = sys.argv[1:3]
STEDER = {'pizza': ('Pizzabakeren', 767, -542), 'stasjon': ('Mo stasjon', -421, 350), 'meyer': ('Scandic Meyergården', -332, 51), 'helma': ('Hotel Helma', -171, 445), 'svartisen': ('Hotel Svartisen', -322, 539),
          'teater': ('Nordland teater', -119, 276), 'kino': ('Rana Kino', -119, 219), 'kirke': ('Mo kirke', 68, 322), 'museum': ('Rana museum', -567, -45), 'hallen': ('Ranahallen', 421, 198),
          'obs': ('Obs', 298, 686), 'floriss': ('Floriss', -286, 312), 'bakeri': ('Helgeland Bakeri', -531, 731)}
T = json.load(open(f'{UT}/trafikk.json')); V = json.load(open(f'{UT}/veier.json'))
hus = [scale(p, 1, -1, origin=(0, 0)) for p, _ in pickle.load(open(f'{RA}/bygg.pkl', 'rb'))]; tre = STRtree(hus)   # omrissene har nord som positiv retning, spillet har sør
nabo = collections.defaultdict(set)
for e in T['k']: nabo[e[0]].add(e[1]); nabo[e[1]].add(e[0])
hoved, ko = {T['k'][0][0]}, [T['k'][0][0]]
while ko:
    for v in nabo[ko.pop()]:
        if v not in hoved: hoved.add(v); ko.append(v)
def i_hus(x, z, m=.5): p = Point(x, z).buffer(m); return any(hus[i].intersects(p) for i in tre.query(p))
def naermest(x, z, segs):
    b = None
    for a, q, r in segs:
        dx, dz = q[0] - a[0], q[1] - a[1]; L2 = dx * dx + dz * dz
        if L2 < 1e-6: continue
        t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); px, pz = a[0] + dx * t, a[1] + dz * t; d = math.hypot(x - px, z - pz)
        if b is None or d < b[0]: b = (d, px, pz, math.atan2(dx, dz), r)
    return b
SEG = [(p, q, e) for e in T['k'] if e[0] in hoved and not e[6] and e[2] <= 3 for p, q in zip(e[7], e[7][1:])]
VS = [(p, q, v[0]) for v in V if v[0] for p, q in zip(v[3], v[3][1:])]
def stopp(x, z, maks=70):
    """Stopp ved veikanten nær målet, og et sted å stå rett utenfor kanten. Prøver neste punkt langs veien hvis et hus står i veien."""
    K = []
    for a, q, e in SEG:
        L = math.hypot(q[0] - a[0], q[1] - a[1]); n = max(1, int(L / 4))
        if min(math.hypot(x - a[0], z - a[1]), math.hypot(x - q[0], z - q[1])) > maks + L: continue
        for t in range(n + 1): px, pz = a[0] + (q[0] - a[0]) * t / n, a[1] + (q[1] - a[1]) * t / n; K.append((math.hypot(x - px, z - pz), px, pz, math.atan2(q[0] - a[0], q[1] - a[1]), e))
    for d, px, pz, y, e in sorted(K, key=lambda k: k[0]):
        if d > maks: break
        nx, nz = math.cos(y), -math.sin(y); si = 1 if (x - px) * nx + (z - pz) * nz >= 0 else -1; b = e[4] / 2; o = max(0, b - 1.5)
        for m in (1.3, .9, 2.0):
            ux, uz = nx * si, nz * si; X, Z = px + ux * (b + m), pz + uz * (b + m)
            if not i_hus(X, Z) and naermest(X, Z, [(a, q, f) for a, q, f in SEG if math.hypot(a[0] - X, a[1] - Z) < 20 + math.hypot(q[0] - a[0], q[1] - a[1])])[0] > e[4] / 2 + .3: return d, [round(v, 2) for v in (px + ux * o, pz + uz * o, y, X, Z)], e
    return None
s = {}
for k, (n, x, z) in STEDER.items():
    r = stopp(x, z); assert r and r[0] < 70, (n, r and r[0]); s[k] = [n, *r[1]]; print(f'{n}: {r[0]:.0f} m fra veien, {r[1]}')
g = []
for h in hus:
    c = h.centroid
    if h.area < 60 or h.area > 420 or abs(c.x) > 1180 or abs(c.y) > 1060: continue
    r = stopp(c.x, c.y, 24)
    if not r or not 8 < r[0] < 24 or r[2][2] != 1: continue
    vd = naermest(r[1][0], r[1][1], VS)
    if vd[0] > 3 or any(math.hypot(q[1] - r[1][0], q[2] - r[1][1]) < (170 if q[0] == vd[4] else 60) for q in g): continue
    g.append([vd[4], *r[1]])
def sperret(e):
    for a, q in zip(e[7], e[7][1:]):
        n = max(1, int(math.hypot(q[0] - a[0], q[1] - a[1]) / 2))
        if any(i_hus(a[0] + (q[0] - a[0]) * t / n, a[1] + (q[1] - a[1]) * t / n, .6) for t in range(n + 1)): return True
    return False
x = [i for i, e in enumerate(T['k']) if not e[6] and sperret(e)]; print('veier som går gjennom et hus, og som rutene unngår:', x)
json.dump({'s': s, 'g': g, 'x': x}, open(f'{UT}/oppdrag.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(g), 'leveringssteder i', len({q[0] for q in g}), 'gater')
