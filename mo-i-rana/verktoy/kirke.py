"""Mo kirke som korskirke: grunnplan fra OpenStreetMap, saltak tilpasset laserhøydene (NHM, 1 m). Kjøres etter bygg_bygninger.py.
Bruk: python kirke.py <mappe med dom.npy og dtm.npy> <data-mappe>, og deretter python kirke.py foto <data-mappe>.
Det siste retter gesims på våpenhuset, deler sakristiet i to og fjerner takrytteren, etter foto. js/kirkebygg.js tegner resten."""
import json, math, sys, numpy as np
RA, UT = sys.argv[1:3]
if RA == 'foto':
    J = json.load(open(f'{UT}/bygg.json')); b = next(q for q in J if q.get('navn') == 'Mo kirke'); g = b['g']; A = -.0325; pk = lambda u, v, y: [round(65.25 + u * math.cos(A) - v * math.sin(A), 2), round(320.6 + u * math.sin(A) + v * math.cos(A), 2), round(g + y, 2)]
    def del_(u0, u1, v0, v1, gesims, mone, o=.3):
        m = (v0 + v1) / 2; ned = gesims - (mone - gesims) / (v1 - m) * o; return dict(k=1, v=[[pk(u0, v1, gesims), pk(u1, v1, gesims), pk(u1, m, mone), pk(u1, v0, gesims), pk(u0, v0, gesims), pk(u0, m, mone)]], t=[[[pk(u0 - o, v1 + o, ned), pk(u1 + o, v1 + o, ned), pk(u1 + o, m, mone), pk(u0 - o, m, mone)]], [[pk(u0 - o, m, mone), pk(u1 + o, m, mone), pk(u1 + o, v0 - o, ned), pk(u0 - o, v0 - o, ned)]]], g=[[99] * 6])
    b['d'] = b['d'][:2] + [del_(-19, -14.2, -3.2, 3.4, 4.25, 9.6), del_(13.4, 18.9, -2.9, 2.9, 4.6, 8.5), del_(18.9, 22.8, -2.35, 2.35, 2.95, 6.3)]; b['egen'] = 2
    open(f'{UT}/bygg.json', 'w').write('[\n' + ',\n'.join(json.dumps(u, ensure_ascii=False, separators=(',', ':')) for u in J) + '\n]'); sys.exit(print('Kirken er formet etter foto'))
W, H = 2560, 2304; D, T = np.load(f'{RA}/dom.npy'), np.load(f'{RA}/dtm.npy'); CX, CZ, A = 65.25, 320.6, -.0325
ut = lambda u, v: (CX + u * math.cos(A) - v * math.sin(A), CZ + u * math.sin(A) + v * math.cos(A)); r2 = lambda v: round(float(v), 2)
def hoyde(u, v): x, z = ut(u, v); return D[int(z + H / 2), int(x + W / 2)]
def sal(u0, u1, v0, v1, langs, hopp=lambda u, v: False):
    """Tilpasser mønehøyde og takfall med minste kvadraters metode. langs='u': mønet går langs u."""
    P = [(u, v, hoyde(u, v)) for u in np.arange(u0 + 1, u1 - .9, .5) for v in np.arange(v0 + 1, v1 - .9, .5) if not hopp(u, v)]; m = (v0 + v1) / 2 if langs == 'u' else (u0 + u1) / 2
    d = np.array([abs((v if langs == 'u' else u) - m) for u, v, _ in P]); z = np.array([q[2] for q in P]); ok = np.ones(len(z), bool)
    for _ in range(4): c, *_ = np.linalg.lstsq(np.stack([np.ones(ok.sum()), -d[ok]], 1), z[ok], rcond=None); r = z - (c[0] - c[1] * d); ok = np.abs(r) < max(.5, 1.6 * np.std(r[ok]))
    print(f'{langs} {u0:6.1f}..{u1:5.1f} {v0:5.1f}..{v1:4.1f}  møne {c[0] - gulv:4.1f} m  gesims {c[0] - c[1] * ((v1 - v0) if langs == "u" else (u1 - u0)) / 2 - gulv:4.1f} m  avvik {np.std(r[ok]):.2f} m  punkter {ok.sum()}/{len(ok)}'); f = lambda u, v: c[0] - c[1] * abs((v if langs == 'u' else u) - m)
    ring = [(u0, v1), (u1, v1), (u1, m), (u1, v0), (u0, v0), (u0, m)] if langs == 'u' else [(u0, v1), (m, v1), (u1, v1), (u1, v0), (m, v0), (u0, v0)]; o = .3
    tak = [[(u0 - o, v1 + o), (u1 + o, v1 + o), (u1 + o, m), (u0 - o, m)], [(u0 - o, m), (u1 + o, m), (u1 + o, v0 - o), (u0 - o, v0 - o)]] if langs == 'u' else [[(u0 - o, v1 + o), (m, v1 + o), (m, v0 - o), (u0 - o, v0 - o)], [(m, v1 + o), (u1 + o, v1 + o), (u1 + o, v0 - o), (m, v0 - o)]]
    pk = lambda q: [*map(r2, ut(*q)), r2(f(*q))]; return dict(k=1, v=[[pk(q) for q in ring]], t=[[[pk(q) for q in t]] for t in tak])
J = json.load(open(f'{UT}/bygg.json')); b = next(q for q in J if q.get('navn') == 'Mo kirke'); gulv = b['g']; taarn = lambda u, v: abs(u) < 3 and abs(v) < 3
dl = [sal(-14.3, 13.4, -4.75, 4.75, 'u', lambda u, v: abs(u) < 4.5), sal(-3.55, 3.55, -8.5, 8.6, 'v', taarn), sal(-19.0, -14.3, -3.2, 3.4, 'u'), sal(13.4, 22.8, -2.75, 2.75, 'u')]
h, q = max(hoyde(u, v) for u in np.arange(-1.5, 1.6, .5) for v in np.arange(-1.5, 1.6, .5)), 1.55; R = [(-q, q), (q, q), (q, -q), (-q, -q)]; g0 = h - 1.3; pk = lambda p, y: [*map(r2, ut(*p)), r2(y)]; o = 1.18
dl.append(dict(k=1, v=[[pk(p, g0) for p in R]], t=[[[pk((a[0] * o, a[1] * o), g0 - .1), pk((c[0] * o, c[1] * o), g0 - .1), pk((0, 0), h + 1.1)]] for a, c in zip(R, R[1:] + R[:1])])); print(f'takrytter: laser {h - gulv:.1f} m, spir satt til {h + 1.1 - gulv:.1f} m (1 m-rutenettet treffer ikke selve spissen)')
for i, d in enumerate(dl): d['g'] = [[99] * len(r) for r in d['v']]
dl[1]['g'][0][0] = dl[1]['g'][0][1] = 20; b['d'] = dl; b['n'] = 1
open(f'{UT}/bygg.json', 'w').write('[\n' + ',\n'.join(json.dumps(u, ensure_ascii=False, separators=(',', ':')) for u in J) + '\n]')
