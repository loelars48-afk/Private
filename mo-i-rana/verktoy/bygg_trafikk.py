"""Veigraf for trafikken og gangnett for fotgjengerne.
Bruk: python bygg_trafikk.py <rådatamappe> <utmappe>   (trenger osm.xml og bygg.json)"""
import sys, json, math
from collections import Counter
from shapely.geometry import LineString, Polygon, Point
from shapely.strtree import STRtree
from osmlib import les
import osmlib, xml.etree.ElementTree as ET
RA, UT = sys.argv[1:3]; P, nt, _ = les(f'{RA}/osm.xml'); MV, MO, MZ = -1236, 1716, 1108         # vest, øst, nord/sør
BR = {'trunk': 8.5, 'trunk_link': 5.5, 'tertiary': 7, 'tertiary_link': 5.5, 'unclassified': 6.5, 'residential': 5.6, 'living_street': 5}; RANG = {'trunk': 4, 'trunk_link': 3, 'tertiary': 3, 'tertiary_link': 3, 'unclassified': 2, 'residential': 1, 'living_street': 1}
FART = {'trunk': 60, 'trunk_link': 40, 'tertiary': 50, 'tertiary_link': 40, 'unclassified': 50, 'residential': 30, 'living_street': 15}; GANG = {'footway': 2.4, 'cycleway': 3.2, 'pedestrian': 3.2, 'path': 1.4}
W = [({x.get('k'): x.get('v') for x in w.findall('tag')}, [n.get('ref') for n in w.findall('nd') if n.get('ref') in P]) for w in ET.parse(f'{RA}/osm.xml').getroot().findall('way')]
inne = lambda i: MV < P[i][0] < MO and abs(P[i][1]) < MZ
def bredde(t):
    h = t['highway']; w = BR[h]
    if t.get('width'):
        try: return float(t['width'].split()[0])
        except ValueError: pass
    if t.get('oneway') == 'yes' and h != 'trunk_link': w = min(w, 5.2) if t.get('lanes') != '2' else 7.5
    if t.get('lanes'):
        try: w = max(w, 3.3 * int(t['lanes']) + .6)
        except ValueError: pass
    return w
def del_opp(veier):                                  # deler veiene i kryss og ved kartkanten
    c = Counter(); ut = []
    for t, n in veier:
        for k, i in enumerate(n): c[i] += 1 if 0 < k < len(n) - 1 else 2
    for t, n in veier:
        cur = []
        for i in n:
            if not inne(i):
                if len(cur) > 1: ut.append((t, cur))
                cur = []; continue
            cur.append(i)
            if c[i] > 1 and len(cur) > 1: ut.append((t, cur)); cur = [i]
        if len(cur) > 1: ut.append((t, cur))
    return ut
tun = lambda t: t.get('tunnel') in ('yes', 'building_passage')
bil = del_opp([(t, n) for t, n in W if t.get('highway') in BR and not tun(t) and t.get('area') != 'yes' and t.get('access') not in ('no', 'private') and len(n) > 1])
ids = {}; N = []
def node(i):
    if i not in ids: ids[i] = len(N); x, y = P[i]; N.append([round(x, 1), round(-y, 1)])
    return ids[i]
K = []
for t, n in bil:
    h = t['highway']; ov = t.get('oneway'); r = t.get('junction') in ('roundabout', 'circular'); en = 1 if ov in ('yes', '1') or r else 0
    if ov == '-1': n = n[::-1]; en = 1
    try: v = int(t.get('maxspeed', ''))
    except ValueError: v = FART[h]
    a, b = node(n[0]), node(n[-1]); p = [[round(P[i][0], 1), round(-P[i][1], 1)] for i in n]
    if a == b and len(p) < 4: continue
    K.append([a, b, 5 if r else RANG[h], v, round(bredde(t), 1), en, 1 if t.get('bridge') else 0, p])
# --- gangnett: gangveier fra kartet og fortau langs gatene i sentrum ---
hus = [Polygon(R) for b in json.load(open(f'{UT}/bygg.json')) for d in b['d'] for R in [[(q[0], q[1]) for q in r] for r in d['v']] if len(R) > 3]; hus = [h.buffer(.45) for h in hus if h.is_valid]; tre = STRtree(hus)
def fri(p):
    l = LineString(p); return not any(hus[i].intersects(l) for i in tre.query(l))
G = []; gid = {}
def gnode(k): return gid.setdefault(k, len(gid))
def legg(a, b, w, p):
    if fri(p): G.append([gnode(a), gnode(b), w, [[round(x, 1), round(z, 1)] for x, z in p]]); return 1
    d = 0                                            # noe står i veien: ta med de frie delene hver for seg
    for k, (q, r) in enumerate(zip(p, p[1:])):
        if math.dist(q, r) > 3 and fri([q, r]): G.append([gnode((a, b, k)) if k else gnode(a), gnode((a, b, k + 1)) if k < len(p) - 2 else gnode(b), w, [[round(x, 1), round(z, 1)] for x, z in (q, r)]]); d = 1
    return d
for t, n in del_opp([(t, n) for t, n in W if t.get('highway') in GANG and not t.get('tunnel') and not t.get('bridge') and t.get('area') != 'yes' and len(n) > 1]): legg(n[0], n[-1], GANG[t['highway']], [(P[i][0], -P[i][1]) for i in n])
g1 = len(G)
for t, n in bil:
    if t['highway'] not in ('tertiary', 'unclassified', 'residential', 'living_street') or t.get('sidewalk') == 'no' or t.get('bridge') or t.get('junction'): continue
    l = LineString([(P[i][0], -P[i][1]) for i in n]); c = l.centroid; w = bredde(t)
    if l.length < 14 or not (t['highway'] == 'tertiary' or (-620 < c.x < 250 and -250 < c.y < 620)): continue
    for s in (1, -1):
        o = l.parallel_offset(w / 2 + 1.25, 'left' if s > 0 else 'right')
        for o in (o.geoms if hasattr(o, 'geoms') else [o]):
            if o.length < 10: continue
            p = [(q.x, q.y) for q in [o.interpolate(d) for d in [4] + [i * 8 for i in range(1, int(o.length // 8)) if 6 < i * 8 < o.length - 6] + [o.length - 4]]]
            if math.dist(p[0], P[n[0]] and (P[n[0]][0], -P[n[0]][1])) > math.dist(p[-1], (P[n[0]][0], -P[n[0]][1])): p = p[::-1]
            legg(n[0], n[-1], 1.6, p)
json.dump({'n': N, 'k': K, 'g': G}, open(f'{UT}/trafikk.json', 'w'), separators=(',', ':'))
L = lambda p: sum(math.dist(a, b) for a, b in zip(p, p[1:])); gr = Counter(q for k in K for q in k[:2])
print('kryss', len(N), 'veibiter', len(K), 'km', round(sum(L(k[-1]) for k in K) / 1000, 1), 'enveis', sum(k[5] for k in K), 'blindveier', sum(v == 1 for v in gr.values()), 'gangbiter', len(G), 'fra kart', g1, 'km', round(sum(L(g[-1]) for g in G) / 1000, 1))
