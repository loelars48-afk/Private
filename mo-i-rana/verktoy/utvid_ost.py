"""Utvider det detaljerte kartet østover, fra x=1280 til x=1760, slik at hele industriparken er med.
De vanlige skriptene kjøres på en stripe (x 1120–1760) med egen origo, og resultatet skjøtes på dataene som finnes.
Bruk: python utvid_ost.py stripe <rådata> <stripemappe>    kjører skriptene på stripen
      python utvid_ost.py skjot  <stripemappe> <data>      skjøter inn i data-mappen
Stripemappen må ha dom.npy og dtm.npy (640 x 2304 m fra x=1120), osm.xml, building.pkl og place.pkl for stripen."""
import sys, os, re, json, math, shutil, subprocess, numpy as np, shapely.affinity
HER = os.path.dirname(os.path.abspath(__file__)); C, B, H, X1, X2 = 1440, 640, 2304, 1280, 1760       # stripens midte og bredde, gammel og ny østkant
def patch(navn, t):
    t = t.replace('W,H=2560,2304', f'W,H={B},{H}').replace('N=4096', 'N=1024').replace('OX,OY=461572,7355040', f'OX,OY={461572 + C},7355040').replace('X_-461572', f'X_-{461572 + C}')
    if navn == 'bygg_veier.py': t = re.sub(r"\(o\[0\]=='tertiary' or [^)]*\)", "o[0]=='tertiary'", t); assert "250)" not in t
    if navn == 'bygg_bygninger.py': t = t.replace('bb=box(-W/2+12,-H/2+12,W/2-12,H/2-12)', f'bb=box(-W/2+2,-H/2+12,W/2-12,H/2-12); gml=box(-1268-{C},-H/2+12,1268-{C},H/2-12)').replace('not bb.contains(q)', 'not bb.contains(q) or gml.contains(q)'); assert 'gml.contains' in t
    return t
def stripe(RA, ST):
    ut = f'{ST}/ut'; v = f'{ST}/skript'; os.makedirs(ut, exist_ok=True); os.makedirs(v, exist_ok=True)
    for f in ('mellom.npy', 'fjern.npy'): shutil.copy(f'{RA}/{f}', ST)
    for f in ('osmlib.py', 'bygg_veier.py', 'bygg_bygninger.py', 'bygg_detaljer.py'): open(f'{v}/{f}', 'w').write(patch(f, open(f'{HER}/{f}').read()))
    for f in ('bygg_veier.py', 'bygg_bygninger.py'): subprocess.run([sys.executable, f'{v}/{f}', ST, ut], check=True)
    import pickle, shapely                               # hus som alt er i spillet, skal også skygge for himmelen i stripen
    pickle.dump(pickle.load(open(f'{ST}/bygg.pkl', 'rb')) + [(shapely.affinity.translate(g, -C, 0), u) for g, u in pickle.load(open(f'{RA}/bygg.pkl', 'rb')) if g.bounds[2] > 1100], open(f'{ST}/bygg.pkl', 'wb'))
    subprocess.run([sys.executable, f'{v}/bygg_detaljer.py', ST, ut], check=True)
def skriv(n, L): open(n, 'w').write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in L) + '\n]')
def skjot(ST, UT):
    from shapely.geometry import LineString, Point; from shapely.strtree import STRtree
    vt = STRtree([LineString([(x + C, z) for x, z in v[3]]) for v in json.load(open(f'{ST}/ut/veier.json'))]); teller = [0]
    def tynn(q):                                         # skogen langs elva: alle trær nær vei, færre lenger unna
        teller[0] += 1; d = vt.geometries[vt.nearest(Point(q[0], q[1]))].distance(Point(q[0], q[1])); return d < 45 or teller[0] % (2 if d < 90 else 4) == 0
    from PIL import Image
    J = lambda m, n: json.load(open(f'{m}/{n}.json')); U = f'{ST}/ut'; W0, W1 = 2560, 3040
    a = np.fromfile(f'{UT}/hoyde2m.bin', '<u2'); assert a.size == 1280 * 1152, 'er alt utvidet'
    a = a.reshape(1152, 1280).astype(float); b = np.fromfile(f'{U}/hoyde2m.bin', '<u2').reshape(1152, 320).astype(float); o = 80                                     # 160 m overlapp
    t = np.clip((np.arange(o) - 40) / 30, 0, 1); n = np.hstack([a[:, :-o], a[:, -o:] * (1 - t) + b[:, :o] * t, b[:, o:]]); print('høyde, største avvik i overlappen', np.abs(a[:, -o:] - b[:, :o])[:, 20:-5].max() / 100, 'm'); n.round().astype('<u2').tofile(f'{UT}/hoyde2m.bin')
    for f in ('vei', 'flate'):
        a = np.array(Image.open(f'{UT}/{f}.webp').convert('RGB')).astype(float); b = np.array(Image.open(f'{U}/{f}.webp').convert('RGB')).astype(float); o = 256; t = np.clip((np.arange(o) - 150) / 60, 0, 1)[None, :, None]
        d = np.abs(a[:, -o:] - b[:, :o]); print(f, 'middelavvik i overlappen per kanal', d[:, 60:210].mean((0, 1)).round(2)); n = np.concatenate([a[:, :-o], a[:, -o:] * (1 - t) + b[:, :o] * t, b[:, o:]], 1).round().astype(np.uint8); print(n.shape); Image.fromarray(n).save(f'{UT}/{f}.webp', lossless=True, quality=60, method=3)
    g = J(UT, 'bygg'); m = J(U, 'bygg')
    for q in m:
        q['c'][0] = round(q['c'][0] + C, 2)
        for d in q['d']:
            for R in d['v']:
                for p in R: p[0] = round(p[0] + C, 2)
            for F in d['t']:
                for R in F:
                    for p in R: p[0] = round(p[0] + C, 2)
            for e in d.get('e', []):
                for p in e[:4]: p[0] = round(p[0] + C, 2)
    skriv(f'{UT}/bygg.json', g + m); print('bygg', len(g), '+', len(m))
    for n, k, r in (('lykter', 1262, 14), ('traer', 1275, 1), ('biler', 1262, 3)):
        g = J(UT, n); nr = [q for q in g if q[0] > k - 40]; m = [[round(q[0] + C, 1), *q[1:]] for q in J(U, n)]; m = [q for q in m if q[0] > k and (n != 'traer' or tynn(q)) and all(math.hypot(q[0] - p[0], q[1] - p[1]) > r for p in nr)]; skriv(f'{UT}/{n}.json', g + m); print(n, len(g), '+', len(m))
    g = J(UT, 'veier'); nk = lambda v: (v[0], v[1], *[round(c) for p in (v[3][0], v[3][-1]) for c in p]); har = {nk(v) for v in g}; m = [[v[0], v[1], v[2], [[round(x + C, 1), z] for x, z in v[3]]] for v in J(U, 'veier')]; m = [v for v in m if nk(v) not in har]; m = [v for v in m if any(abs(z) < 1300 and x < 2300 for x, z in v[3])]; skriv(f'{UT}/veier.json', g + m); print('veier', len(g), '+', len(m), sorted({v[0] for v in m if v[0]})[:30])
    g = J(UT, 'spor'); nk = lambda v: tuple(round(c) for p in (v[0], v[-1]) for c in p); har = {nk(v) for v in g}; m = [[[round(x + C, 1), z] for x, z in v] for v in J(U, 'spor')]; m = [v for v in m if nk(v) not in har]; skriv(f'{UT}/spor.json', g + m); print('spor', len(g), '+', len(m))
{'stripe': stripe, 'skjot': skjot}[sys.argv[1]](*sys.argv[2:4])
