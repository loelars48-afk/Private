"""Tre veibruer som manglet, og som derfor ble dype groper i veien: Svenskveien og E6 (Revelåga bru) over Tverråga, og Tungtransportveien over Terminalveien.
Dekket får høyde fra laserdataene (overflatemodellen). Bruk: python bygg_bruer.py <data> <rådata med dom.npy>. Kjøres etter bygg_tog.py. Kan kjøres flere ganger."""
import sys, json, math, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
UT, RA = sys.argv[1:3]; W, H = 3040, 2304; L = lambda n: json.load(open(f'{UT}/{n}.json'))
def linjer(n, a): open(f'{UT}/{n}.json', 'w').write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in a) + '\n]')
h = np.fromfile(f'{UT}/hoyde2m.bin', '<u2').reshape(H // 2, W // 2) / 100 - 10; DOM = np.load(f'{RA}/dom.npy'); X, Z = np.arange(W // 2) * 2. + 1 - 1280, np.arange(H // 2) * 2. + 1 - 1152
naer = lambda x, z: float(nd.map_coordinates(h, [[(z + 1151) / 2], [(x + 1279) / 2]], order=1, mode='nearest')[0]); dom = lambda x, z: float(np.median(DOM[int(z + 1152) - 1:int(z + 1152) + 2, int(x + 1280) - 1:int(x + 1280) + 2])) if 0 < x + 1280 < DOM.shape[1] - 2 else -99.
def jevn(P, d): P = np.array(P, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.linspace(0, s[-1], int(round(s[-1] / d)) + 1); return np.c_[[np.interp(t, s, q) for q in P.T]].T
def form(P, halv, opp=1.2, ned=.67, R=16, kun=0):   # bakken formes etter en linje med høyde: kun=1 bare fylling, kun=-1 bare skjæring
    global h
    lo, hi = np.full(h.shape, -1e3), np.full(h.shape, 1e3)
    for px, pz, y in jevn(P, 1.5):
        i, j = np.searchsorted(X, [px - R, px + R]), np.searchsorted(Z, [pz - R, pz + R]); s = np.s_[j[0]:j[1], i[0]:i[1]]; d = np.maximum(0, np.hypot(X[i[0]:i[1]][None] - px, Z[j[0]:j[1]][:, None] - pz) - halv); hi[s] = np.minimum(hi[s], np.where(d < R - halv, y + d * opp, 1e3)); lo[s] = np.maximum(lo[s], np.where(d < R - halv, y - d * ned, -1e3))
    n = np.maximum(h, lo) if kun > 0 else np.minimum(h, hi) if kun < 0 else np.clip(h, lo, np.maximum(lo, hi)); print('  bakken opp', round(float((n - h).max()), 2), 'ned', round(float((h - n).max()), 2)); h = n
# landkaret ved rundkjøringen, der veien falt utfor før brua begynte, og Terminalveien under brua
form([(1298, -786.5, 7.5), (1305.5, -781.2, 7.45)], 3.4, kun=1); form([(1305.5, -799, 7.6), (1313.2, -788.2, 7.45)], 4.6, kun=1); form([(1342.5, -763.6, 7.0), (1347, -762.4, 7.1)], 9.6, kun=1, R=22); form([(-619, 825.6, 5.5), (-614.9, 823.1, 5.3), (-602.5, 815.6, 5.2), (-598, 813, 5.1)], 3.2, kun=-1, opp=1.35)
NYE = (('Svenskveien bru', 8.4, 1, [(1170.5, -381), (1178, -380.9), (1218.7, -382.8), (1224, -383.5)]), ('Revelåga bru', 19, 1, [(1307.2, -786.6), (1317, -777.4), (1327, -771), (1342.5, -763.6)]), ('Tungtransportveien bru', 7.8, 0, [(-621.5, 804.6), (-607, 820.9), (-599, 831.3)]))
broer = [b for b in L('broer') if b['navn'] not in [n[0] for n in NYE]]; vei = Image.open(f'{UT}/vei.webp').convert('RGB'); VA = np.array(vei); fl = np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); r1, r2 = VA.shape[1] / W, fl.shape[1] / W
def flekk(A, r, poly): im = Image.new('L', (A.shape[1], A.shape[0])); ImageDraw.Draw(im).polygon([((u + 1280) * r - .5, (v + 1152) * r - .5) for u, v in poly], fill=1); return np.array(im, bool)
trær, lykter = L('traer'), L('lykter')
# bruene fra kartet slutter noen steder der skråningen allerede har begynt: forleng dekket til bakken er like høy
for b in broer:
    if b['navn'] not in ('Tungtransportveien', 'Mobekkbrua'): continue
    for ende in (0, -1):
        while True:
            a, c = b['p'][ende], b['p'][1 if ende == 0 else -2]; d = math.dist(a[:2], c[:2]); t = [(a[k] - c[k]) / d for k in (0, 1)]; lav = [s for s in np.arange(.5, 9, .5) if naer(a[0] + t[0] * s, a[1] + t[1] * s) < a[2] - .3]
            if not lav or max(lav) > 8: break
            s = max(lav) + 1; ny = [round(a[0] + t[0] * s, 2), round(a[1] + t[1] * s, 2), 0]; ny[2] = round(naer(*ny[:2]) + .07, 2); print(b['navn'], 'forlenget', s, 'm fra', a, 'til', ny)
            if ende == 0: b['p'].insert(0, ny)
            else: b['p'].append(ny)
            break
for navn, bred, elv, pkt in NYE:
    pk = jevn(pkt, 2.2); n = len(pk) - 1; e0, e1 = naer(*pk[0]), naer(*pk[-1]); w = np.linspace(0, 1, n + 1); D = np.array([dom(*q) for q in pk]); rett = e0 + (e1 - e0) * w; hy = nd.gaussian_filter1d(nd.median_filter(np.clip(D, rett, rett + 1.2), 7, mode='nearest'), 2, mode='nearest'); hy = rett + (hy - rett) * np.clip(np.minimum(w, 1 - w) * 5, 0, 1); hy[0], hy[-1] = e0 + .04, e1 + .04
    broer.append(dict(navn=navn, b=bred, p=[[round(float(q[0]), 2), round(float(q[1]), 2), round(float(o) + .03, 2)] for q, o in zip(pk, hy)])); g = np.array([naer(*q) for q in pk]); print(navn, 'dekke', hy.round(1).tolist(), '\n  laser', D.round(1).tolist(), '\n  bakke', g.round(1).tolist())
    t = np.gradient(pk, axis=0); t /= np.hypot(*t.T)[:, None]; u = np.c_[-t[:, 1], t[:, 0]]
    for o in (-bred / 2 + .4, bred / 2 - .4): print('  bakke ved kanten', o, 'i endene', round(naer(*(pk[0] + u[0] * o)), 2), round(naer(*(pk[-1] + u[-1] * o)), 2), 'dekke', round(hy[0], 2), round(hy[-1], 2))
    inne = np.where(g < hy - 1.25)[0]
    if elv: q = pk[inne[0]:inne[-1] + 1]; v = u[inne[0]:inne[-1] + 1]; poly = [*(q + v * (bred / 2 + 1)), *(q - v * (bred / 2 + 1))[::-1]]; m = flekk(VA, r1, poly); VA[m] = (255, 255, 0); m = flekk(fl, r2, poly); fl[m, 0] = 255; fl[m, 1] = 255
    inni = lambda q: np.hypot(pk[:, 0] - q[0], pk[:, 1] - q[1]).min() < bred / 2 + 1.6; f = [q for q in trær if not inni(q)]; l = [q for q in lykter if inni(q)]; print('  trær fjernet', len(trær) - len(f), 'lykter på eller ved brua', l); trær = f
linjer('traer', trær); np.round((h + 10) * 100).clip(0, 65535).astype('<u2').tofile(f'{UT}/hoyde2m.bin'); Image.fromarray(VA).save(f'{UT}/vei.webp', lossless=True, quality=60, method=4); Image.fromarray(fl).save(f'{UT}/flate.webp', lossless=True, quality=60, method=4); linjer('broer', broer)
# trafikken må vite hvilke veier som går over en bru, så bilene settes oppå den
txt = open(f'{UT}/trafikk.json').read(); T = json.loads(txt); nl = txt.endswith('\n'); assert json.dumps(T, ensure_ascii=False, separators=(',', ':')) + '\n' * nl == txt
def langs(q, r, b):   # hvor mange punkter av veien som ligger på brua og går samme vei som den. En vei som går under, krysser på tvers
    P = np.array(b['p'])[:, :2]; R = np.gradient(P, axis=0); n = 0
    for a, t in zip(q, r): d = np.hypot(*(P - a).T); i = int(d.argmin()); n += d[i] < b['b'] / 2 and abs(t @ R[i]) > .8 * np.hypot(*t) * np.hypot(*R[i])
    return n
for i, e in enumerate(T['k']):
    q = jevn(e[7], 2); r = np.gradient(q, axis=0) if len(q) > 1 else q * 0; treff = [b['navn'] for b in broer if b['navn'] != 'Plattform' and langs(q, r, b) > 2]
    if treff and not e[6]: e[6] = 1; print('vei', i, e[:7], 'går over', treff)
open(f'{UT}/trafikk.json', 'w').write(json.dumps(T, ensure_ascii=False, separators=(',', ':')) + '\n' * nl)
