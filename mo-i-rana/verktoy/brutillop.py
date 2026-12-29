"""Legger inn veifyllingen ved bruendene. Kartverkets terrengmodell mangler den der brua er fjernet; overflatemodellen har den.
Bruk: python brutillop.py <mappe med dom.npy> <data-mappe>. Kan kjøres flere ganger."""
import json, math, sys, numpy as np
RA, UT = sys.argv[1:3]; W, H = 2560, 2304; D = np.load(f'{RA}/dom.npy'); T = np.fromfile(f'{UT}/hoyde2m.bin', '<u2').reshape(H // 2, W // 2) / 100 - 10; T0 = T.copy()
V, B = json.load(open(f'{UT}/veier.json')), json.load(open(f'{UT}/broer.json')); LEN = 20
def dom(x, z): i, j = int(z + H / 2), int(x + W / 2); return float(np.median(D[i - 1:i + 2, j - 1:j + 2]))
def bil2(A, x, z): u, v = (x + W / 2) / 2 - .5, (z + H / 2) / 2 - .5; i, j = int(v), int(u); a, b = u - j, v - i; return (A[i, j] * (1 - a) + A[i, j + 1] * a) * (1 - b) + (A[i + 1, j] * (1 - a) + A[i + 1, j + 1] * a) * b
def gaa(p, L):
    ut, s = [], 0.
    for a, b in zip(p, p[1:]):
        l = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(l)); ut += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, s + l * k / n) for k in range(n)]; s += l
        if s > L: break
    return [q for q in ut if q[2] <= L]
for b in B:
    for e, q in ((b['p'][0], b['p'][1]), (b['p'][-1], b['p'][-2])):
        l = math.hypot(e[0] - q[0], e[1] - q[1]); d = ((e[0] - q[0]) / l, (e[1] - q[1]) / l); n = 0
        for v in V:
            for p in (v[3], v[3][::-1]):
                if math.hypot(p[0][0] - e[0], p[0][1] - e[1]) > .6 or len(p) < 2: continue
                s = math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) or 1
                if ((p[1][0] - p[0][0]) * d[0] + (p[1][1] - p[0][1]) * d[1]) / s < .3: continue
                g = gaa(p, LEN); y = np.array([dom(x, z) for x, z, _ in g]); t = np.array([bil2(T0, x, z) for x, z, _ in g]); m = np.array([q[2] for q in g])
                y = np.where(y - t > 4.6, t, y); y = np.minimum(y, np.maximum(e[2], t) + .05); y[0] = e[2] - .03; y = np.array([np.median(y[max(0, i - 2):i + 3]) for i in range(len(y))]); f = np.clip(1 - m / 5, 0, 1); y = y * (1 - f) + (e[2] - .03) * f   # biler på veien ut, mykt inn mot brudekket
                naa = np.nonzero((m > 1) & (y - t < .25))[0]; L = m[naa[0]] if len(naa) else LEN                       # der terrengmodellen er riktig igjen, slutter fyllingen
                w = np.clip((L + 1.5 - m) / 3, 0, 1); y = np.where(y > t, y * w + t * (1 - w), t); g = [(e[0] - d[0] * 1.5, e[1] - d[1] * 1.5, e[2] - .09)] + [(a[0], a[1], h) for a, h in zip(g, y)]; hw = v[2] / 2 + 1.6
                for x, z, h in g:
                    for i in range(int((z - 16 + H / 2) / 2), int((z + 16 + H / 2) / 2) + 1):
                        for j in range(int((x - 16 + W / 2) / 2), int((x + 16 + W / 2) / 2) + 1):
                            r = math.hypot((j + .5) * 2 - W / 2 - x, (i + .5) * 2 - H / 2 - z); T[i, j] = max(T[i, j], h - max(0, r - hw) / 1.5)
                n += 1
        print(b['navn'], [round(c, 1) for c in e], 'tilløp', n, 'gap før/etter', [round(bil2(A, e[0] + d[0] * .5, e[1] + d[1] * .5) - e[2], 2) for A in (T0, T)])
print('endrede ruter', int((np.abs(T - T0) > .01).sum()), 'største heving', round(float((T - T0).max()), 2)); np.round((T + 10) * 100).astype('<u2').tofile(f'{UT}/hoyde2m.bin')
