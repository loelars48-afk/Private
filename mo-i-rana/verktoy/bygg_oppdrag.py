"""Lager data/oppdrag.json: stoppesteder for oppdragene. Bruk: python bygg_oppdrag.py <mappe med bygg.pkl> <data-mappe>
s = kjente steder {nøkkel: [navn, stopp x, z, retning, person x, z]}, g = leveringssteder [[gatenavn, stopp x, z, retning, person x, z]].
Plasseringene er fra OpenStreetMap, bortsett fra Floriss og Helgeland Bakeri (Overture Maps). Leveringer oppgir bare gatenavn, ikke husnummer. t = tingene Havmannen har mistet {hva: [hva, stopp x, z, retning, tingen x, z]}. x = veistykker i trafikk.json som rutene skal unngå. sti = siste stykke til steder uten vei."""
import json, math, pickle, sys, collections
from shapely.affinity import scale
from shapely.geometry import Point
from shapely.strtree import STRtree
RA, UT = sys.argv[1:3]
STEDER = {'pizza': ('Pizzabakeren', 767, -542), 'stasjon': ('Mo stasjon', -421, 350), 'meyer': ('Scandic Meyergården', -332, 51), 'helma': ('Hotel Helma', -171, 445), 'svartisen': ('Hotel Svartisen', -322, 539),
          'teater': ('Nordland teater', -119, 276), 'kino': ('Rana Kino', -119, 219), 'kirke': ('Mo kirke', 68, 322), 'museum': ('Rana museum', -567, -45), 'hallen': ('Ranahallen', 421, 198),
          'obs': ('Obs', 298, 686), 'floriss': ('Floriss', -286, 312), 'bakeri': ('Helgeland Bakeri', -531, 731),
          'prix': ('Coop Prix', -313, 297), 'circlek': ('Circle K', 348, 563), 'bibliotek': ('Rana bibliotek', -192, 160), 'narvesen': ('Narvesen', -287, 250)}
FAST = {'nb': ['Nasjonalbiblioteket', -923.4, 1094.5, .588, -923.4, 1094.5],   # plassen foran fjellporten, se bygg_fjellport.py
        'fest': ['Rana FK-huset', 1087.3, -502.6, 2.87, 1083.2, -503.4],      # i gata rett utenfor oppkjørselen
        'pizza': ['Pizzabakeren', 765.67, -555.43, -1.23, 767.52, -547.6],   # ved den riktige inngangen, satt for hånd etter bilde
        'prix': ['Coop Prix', -297, 327, -1.7, -300, 319.5],                 # ute på plassen, så det er rom til å snu
        'havmann': ['Havmannen', -640, 284, -1.55, -648, 288],
        # lastebiloppdraget: ringen under krana i stållageret og ringen på kaia. Må stemme med LOFT og KAI i js/kai.js
        'lager': ['stållageret', 1282.15, 320.93, -0.259, 0, 0], 'kai': ['Toraneskaia', -853.12, -219, 0.381, 0, 0],
        # Skjør last og Rygg inn til porten. Må stemme med TORG og RAMPE i js/gods.js
        'torg': ['Nytorget', -169.2, 205.6, .165, 0, 0], 'rampe': ['rampa', 819.72, 267.77, 1.244, 0, 0]}                # strandpromenaden, utenfor rutekartet. Ruta følger gatene så langt de går
# siste stykke utenfor rutekartet {sted: punkter fra veien til stedet}. Funnet ved å lete etter bredeste åpne trasé mellom hus, trær og sjø i spillet
STI = {'nb': [(-930.0, 1084.6), (-923.4, 1094.5)],
       'havmann': [(-478, 273), (-611.5, 270), (-640, 283.5)],
       'lager': [(797.4, 400.5), (817.4, 364.3), (836.6, 295.9), (857.4, 299.4), (893.4, 309.2), (1094.3, 375.3), (1178.2, 404.1), (1193.8, 406.6), (1199.3, 407.0), (1214.7, 403.9), (1226.3, 397.5), (1234.8, 390.5), (1241.1, 383.6), (1248.6, 371.5), (1257.4, 351.5), (1263.2, 329.6), (1272, 306), (1282, 299)],
       'rampe': [(797.4, 400.5), (817.4, 364.3), (836.6, 295.9), (834, 276), (819.72, 267.77)],
       'kai': [(-734, -233.4), (-846, -237), (-856.5, -231.5), (-853.12, -219)]}
# tingene Havmannen har mistet: [hva, sted]. Stedene er ekte, tingene er oppdiktet.
TING = {'votten': (-607, 72), 'skjerfet': (68, 322), 'termosen': (-421, 350), 'badebuksa': (421, 198), 'fiskestanga': (-565, 323)}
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
s.update(FAST); assert not i_hus(-640, 284, 3)
g = []
for h in hus:
    c = h.centroid
    if h.area < 60 or h.area > 420 or abs(c.x) > 1180 or abs(c.y) > 1060: continue
    r = stopp(c.x, c.y, 24)
    if not r or not 8 < r[0] < 24 or r[2][2] != 1: continue
    vd = naermest(r[1][0], r[1][1], VS)
    if vd[0] > 3 or any(math.hypot(q[1] - r[1][0], q[2] - r[1][1]) < (170 if q[0] == vd[4] else 60) for q in g): continue
    g.append([vd[4], *r[1]])
t = {}
for k, (x, z) in TING.items():
    d, q, e = stopp(x, z, 110); y, (X, Z) = q[2], q[3:]; ux, uz = X - q[0], Z - q[1]; L = math.hypot(ux, uz)
    for m in (2.4, 1.6, .8, 0):   # helst litt utenfor brøytekanten, så tingen ikke står i veien
        a, b = X + ux / L * m, Z + uz / L * m
        if not i_hus(a, b, 1.6) and naermest(a, b, SEG)[0] > 3.2: break
    t[k] = [k, q[0], q[1], y, round(a, 2), round(b, 2)]; print(f'{k}: {d:.0f} m fra stedet, {t[k]}')
def sperret(e):
    for a, q in zip(e[7], e[7][1:]):
        n = max(1, int(math.hypot(q[0] - a[0], q[1] - a[1]) / 2))
        if any(i_hus(a[0] + (q[0] - a[0]) * t / n, a[1] + (q[1] - a[1]) * t / n, .6) for t in range(n + 1)): return True
    return False
x = [i for i, e in enumerate(T['k']) if not e[6] and sperret(e)]; print('veier som går gjennom et hus, og som rutene unngår:', x)
json.dump({'s': s, 'g': g, 't': t, 'x': x, 'sti': STI}, open(f'{UT}/oppdrag.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(g), 'leveringssteder i', len({q[0] for q in g}), 'gater')
