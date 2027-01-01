"""Lager modell/menneske.bin (hode med åtte ansikter, øyne, øyevipper og hender) og tex/hud.webp (ansiktsmaling).

Grunnform: MakeHuman «hm08», lagt ut som CC0 (github.com/makehumancommunity/makehuman, LICENSE.ASSETS.md).
Masker for lepper, øyelokk, ører og negler: MPFB (github.com/makehumancommunity/mpfb2), også CC0.
Bruk: python3 -I bygg_menneske.py <mappe med base.obj, *.target og default_weights.mhw> <mappe med maskene>
"""
import json, os, struct, sys
import numpy as np
from PIL import Image, ImageFilter
D, M = sys.argv[1], sys.argv[2]; UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
V, VT, F, G = [], [], [], []; g = ''
for l in open(f'{D}/base.obj'):
    if l.startswith('v '): V.append([float(a) for a in l.split()[1:4]])
    elif l.startswith('vt '): VT.append([float(a) for a in l.split()[1:3]])
    elif l.startswith('g '): g = l[2:].strip()
    elif l.startswith('f '): F.append([tuple(int(q or 0) - 1 for q in a.split('/')[:2]) for a in l.split()[1:]]); G.append(g)
V, VT = np.array(V), np.array(VT); N = len(V); GR = {}
for f, g in zip(F, G): GR.setdefault(g, []).append(f)
ledd = lambda P, n: P[sorted({v for f in GR['joint-' + n] for v, _ in f})].mean(0)
def maal(n):
    d = np.zeros((N, 3))
    for l in open(f'{D}/{n}.target'):
        if l[0] != '#' and l.strip(): a = l.split(); d[int(a[0])] = [float(q) for q in a[1:4]]
    return d
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
RAS = {k: (maal(f'{k}-male-young'), maal(f'{k}-female-young')) for k in ('caucasian', 'african', 'asian')}
SMIL = maal('mouth-corner-puller'); LUKK = maal('eye-left-closure') + maal('eye-right-closure'); FORM = {k: maal('head-' + k) for k in ('round', 'oval', 'square', 'rectangular', 'fat-incr')}
# åtte ansikter: vekter for grunnformene, hvor kvinnelig, og hodeform
ANS = [({'caucasian': 1}, .15, {'square': .25}, .22), ({'caucasian': 1}, .95, {'oval': .35}, .34), ({'caucasian': .8, 'asian': .2}, .55, {'round': .55, 'fat-incr': .25}, .36), ({'caucasian': .45, 'asian': .55}, 1.0, {'round': .25}, .30),
       ({'asian': .85, 'caucasian': .15}, .10, {'rectangular': .25}, .20), ({'african': 1}, 1.0, {'oval': .30}, .34), ({'african': .7, 'caucasian': .3}, .22, {'square': .25}, .24), ({'african': .4, 'caucasian': .4, 'asian': .2}, .75, {'oval': .2}, .32)]
OYE = np.array([.032, 1.650, .0835]); REF_C, REF_R = np.array([0, 1.674, -.009]), np.array([.0800, .0935, .1005])
# hvilke punkter som er med: hode og hals, øyne og vipper
H = [f for f in GR['body'] if all(V[v][1] > 5.25 and abs(V[v][0]) < 1.05 for v, _ in f)]
# tar bort flatene inne i munnen og nesen: de som ligger bak leppene og ikke er synlige
munn = [f for f in H if all(6.35 < V[v][1] < 6.95 and abs(V[v][0]) < .42 and V[v][2] < 1.22 and V[v][2] > .35 for v, _ in f)]; H = [f for f in H if f not in munn]
DEL = [(H, 0), (GR['helper-l-eye'] + GR['helper-r-eye'], 9), (GR['helper-l-eyelashes-1'] + GR['helper-l-eyelashes-2'] + GR['helper-r-eyelashes-1'] + GR['helper-r-eyelashes-2'], 10)]
bod = np.array(sorted({v for f in GR['body'] for v, _ in f}))
def tilpass(P):
    """Flytter hodet dit figuren i spillet har det: øynene i 1,65 m, og en skalle som alle frisyrer og hodeplagg passer til."""
    e = ledd(P, 'l-eye'); s = .1175 / (P[bod][:, 1].max() - e[1]); Q = (P - e * [0, 1, 1]) * s + OYE * [0, 1, 1]; x, y, z = Q.T
    k = Q[bod]; k = k[(k[:, 1] > 1.695) | ((k[:, 1] > 1.65) & (k[:, 2] < -.03))]; A = np.c_[k ** 2, 2 * k[:, 1:], np.ones(len(k))]   # skallen som ellipsoide, minste kvadrater
    c = np.linalg.lstsq(A[:, [0, 1, 2, 3, 4]], A[:, 5], rcond=None)[0]; cy, cz = -c[3] / c[1], -c[4] / c[2]; K = 1 + c[1] * cy * cy + c[2] * cz * cz; r = np.sqrt(K / c[:3]); C = np.array([0, cy, cz])
    kant = np.interp(z, [-.12, -.05, .0, .03, .07, .11], [1.585, 1.60, 1.665, 1.690, 1.712, 1.722]); w = ss(-.022, .030, y - kant)[:, None]; E = (Q - C) / r; E[:, 2] *= np.where(E[:, 2] > 0, 1.105, 1); E = E * REF_R + REF_C; Q = Q * (1 - w) + E * w
    Q[:, 2] += .024 * ss(1.575, 1.50, Q[:, 1]) * ss(.09, .03, Q[:, 2]); m = Q[:, 1] < 1.56; rr = np.hypot(Q[:, 0], Q[:, 2] + .012); gr = np.interp(Q[:, 1], [1.40, 1.50, 1.53, 1.56], [.048, .0575, .066, .095]); kk = np.where(m, np.minimum(1, gr / np.maximum(rr, 1e-6)), 1); kk = 1 - (1 - kk) * (1 - ss(.030, .055, Q[:, 2]) * ss(1.492, 1.512, Q[:, 1])); Q[:, 0] *= kk; Q[:, 2] = (Q[:, 2] + .012) * kk - .012; return Q, s, [round(float(a), 4) for a in (*r, cy, cz)]
POS, SK, OYNE = [], [], []
for ras, kv, form, sm in ANS:
    P = V + sum(w * (RAS[k][0] * (1 - kv) + RAS[k][1] * kv) for k, w in ras.items()) + sum(w * FORM[k] for k, w in form.items()) + SMIL * sm; Q, s, r = tilpass(P); POS.append(Q); SK.append(s); e = sorted({v for f in GR['helper-l-eye'] for v, _ in f}); c = (Q[e].min(0) + Q[e].max(0)) / 2; OYNE.append([*c, float((Q[e][:, 0].max() - Q[e][:, 0].min()) / 2)]); print('skalle', r, 'øye', np.round(OYNE[-1], 4), 'nese', Q[bod][(np.abs(Q[bod][:, 0]) < .02) & (Q[bod][:, 1] > 1.59)][:, 2].max().round(4))
KAN = np.mean(POS, 0)   # gjennomsnittsansiktet: maling og skjeggvekter regnes på dette
LX = lambda t: 1.55 * t - .55 * t * np.abs(t); UV = lambda P: np.stack([.5 + .5 * LX(np.arctan2(P[..., 0], P[..., 2] + .005) / np.pi), (P[..., 1] - 1.425) / .355], -1)
# --- flatene: trekanter med delte punkter, og en søm bak i nakken ---
idx, pkt, uv, typ = {}, [], [], []; TRI = []
def punkt(v, u, t, hm):
    k = (v, round(float(u[0]), 4), round(float(u[1]), 4), t)
    if k not in idx: idx[k] = len(pkt); pkt.append(v); uv.append(u); typ.append(t); HM.append(hm)
    return idx[k]
HM = []
for FL, t in DEL:
    for f in FL:
        vs = [v for v, _ in f]; U = UV(KAN[vs]) if t == 0 else None
        if t == 0 and U[:, 0].max() - U[:, 0].min() > .5: U[:, 0] += U[:, 0] < .5
        if t == 9: m = 1 if KAN[vs][:, 0].mean() > 0 else -1; c = np.array(OYNE).mean(0); U = [((KAN[v] - c[:3] * [m, 1, 1]) / c[3])[:2] for v in vs]; bak = [(KAN[v][2] - c[2]) / c[3] for v in vs]; U = [(u if b > -.1 else u / max(1e-3, np.hypot(*u)) * 1.4) for u, b in zip(U, bak)]
        if t == 10: U = [(VT[u] - [0, .92]) * [1, 1] for _, u in f]
        q = [punkt(v, U[i], t, VT[f[i][1]]) for i, v in enumerate(vs)]; TRI += [(q[0], q[1], q[2])] + ([(q[0], q[2], q[3])] if len(q) > 3 else [])
pkt, uv, typ, TRI, HM = np.array(pkt), np.array(uv), np.array(typ), np.array(TRI), np.array(HM)
# vippene får u langs øyet og v ut fra lokket
for g in ('helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2'):
    vs = {v for f in GR[g] for v, _ in f}; k = np.array([t == 10 and p in vs for p, t in zip(pkt, typ)]); a = uv[k]; uv[k] = (a - a.min(0)) / (a.max(0) - a.min(0))
# en vippe er to lag; finner hvilken ende av v som sitter på lokket: den som er nærmest øyet
for side in (1, -1):
    for nede in (0, 1):
        g = f"helper-{'l' if side > 0 else 'r'}-eyelashes-{1 if nede else 2}"; vs = {v for f in GR[g] for v, _ in f}; k = np.array([t == 10 and p in vs for p, t in zip(pkt, typ)]); z = KAN[pkt[k]][:, 2]; v = uv[k][:, 1]
        if np.corrcoef(z, v)[0, 1] < 0: uv[k, 1] = 1 - uv[k, 1]
def normaler(P, T):
    n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for i in range(3): np.add.at(n, T[:, i], f)
    return n
def nv(Q):   # normaler per opprinnelig punkt, så sømmen ikke synes
    n = np.zeros((N, 3)); T = pkt[TRI]; f = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]])
    for i in range(3): np.add.at(n, T[:, i], f)
    n = n[pkt]; return n / np.maximum(1e-12, np.linalg.norm(n, axis=1))[:, None]
print('hode', len(pkt), 'punkter', len(TRI), 'trekanter', 'typer', np.bincount(typ)[[0, 9, 10]])
# --- maling: hvert punkt i bildet finner sin plass på gjennomsnittsansiktet ---
BW, BH = 2048, 1024; h = typ[TRI[:, 0]] == 0; T0 = TRI[h]; K = KAN[pkt]; kn = nv(KAN); dyb = np.full((BH, BW), -9.); px = np.zeros((BH, BW, 3)); ph = np.zeros((BH, BW, 2)); pn = np.zeros((BH, BW, 3))
# hulrom: punktet ligger lavere enn naboene
sm = K.copy(); sv = {p: [] for p in range(len(pkt))}
for a, b, c in T0:
    for i, j in ((a, b), (b, c), (c, a)): sv[i].append(j); sv[j].append(i)
hul = np.array([((K[sv[i]].mean(0) - K[i]) @ kn[i]) if sv[i] else 0 for i in range(len(pkt))]); lk = np.array([np.linalg.norm(K[sv[i]] - K[i], axis=1).mean() if sv[i] else 1 for i in range(len(pkt))]); hul = np.clip(hul / lk, -.5, .5)
for _ in range(1): hul = np.array([(hul[i] + hul[sv[i]].mean()) / 2 if sv[i] else 0 for i in range(len(pkt))])
hb = np.zeros((BH, BW))
for t in T0:
    for sk in (0, -1):
        q = (uv[t] + [sk, 0]) * [BW, BH]; x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 1; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(BW - 1, x1), min(BH - 1, y1)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(d) < 1e-9: continue
        b = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (Y - q[0, 1])) / d; c = ((q[1, 0] - q[0, 0]) * (Y - q[0, 1]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / d; a = 1 - b - c; inn = (a > -.02) & (b > -.02) & (c > -.02)
        P = a[..., None] * K[t[0]] + b[..., None] * K[t[1]] + c[..., None] * K[t[2]]; r = np.hypot(P[..., 0], P[..., 2]); s = (slice(y0, y1), slice(x0, x1)); inn &= r > dyb[s]
        dyb[s] = np.where(inn, r, dyb[s]); px[s] = np.where(inn[..., None], P, px[s]); ph[s] = np.where(inn[..., None], a[..., None] * HM[t[0]] + b[..., None] * HM[t[1]] + c[..., None] * HM[t[2]], ph[s]); hb[s] = np.where(inn, a * hul[t[0]] + b * hul[t[1]] + c * hul[t[2]], hb[s])
dekk = dyb > 0; Y, X = np.meshgrid(np.arange(BH), np.arange(BW), indexing='ij')
def maske(n):
    a = np.asarray(Image.open(f'{M}/{n}.jpg').convert('L').filter(ImageFilter.GaussianBlur(1.2)), float) / 255; S = a.shape[0]; return np.where(dekk, a[np.clip(((1 - ph[..., 1]) * S).astype(int), 0, S - 1), np.clip((ph[..., 0] * S).astype(int), 0, S - 1)], 0)
rng = np.random.default_rng(7)
def stoy(s, sy=None):
    a = rng.normal(size=(BH // s + 3, BW // (sy or s) + 3)); i = Image.fromarray(a.astype('f4')).resize((BW, BH), Image.BICUBIC); a = np.asarray(i); return a / a.std()
x, y, z = np.abs(px[..., 0]), px[..., 1], px[..., 2]; sx = px[..., 0]; foran = ss(.02, .05, z); lepp, lokk, ore = maske('lips'), maske('eyelids'), maske('ears')
ly = y[(lepp > .5)]; ld = (lepp > .5); print('lepper y', np.percentile(ly, [1, 50, 99]).round(4), 'x', x[ld].max().round(4), 'z', z[ld].max().round(4), 'øyelokk y', np.percentile(y[lokk > .5], [1, 50, 99]).round(4)); LY = float(np.median(ly)); hake = float(y[(x < .01) & (z > .085)].min()); print('hake', hake)
g2 = lambda cx, cy, rx, ry, a=x: np.exp(-((a - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)
NY = float(y[(x < .006) & (z > z[(x < .01) & (y > 1.59) & (y < 1.64)].max() - .002)].mean()); print('nesetipp y', NY)
rod = .42 * g2(.046, LY + .030, .020, .017) * foran + .40 * g2(0, NY, .017, .012) * foran + .45 * ss(.3, .7, ore) + .20 * g2(0, hake + .012, .016, .010) * foran + .16 * g2(.031, 1.640, .018, .008) * foran + .055 * stoy(34) + .035 * stoy(9); rod = np.clip(rod + .10, 0, .78); lp = lepp * (.86 + .05 * stoy(3, 9)); G_ = np.maximum(rod * .5, .5 + .5 * np.clip(lp, 0, 1) * (lepp > .12)); G_ = np.where(lepp > .12, .25 * (1 - ss(.12, .6, lepp)) + (.5 + .5 * np.clip(lp, 0, 1)) * ss(.12, .6, lepp), rod * .5)
skygge = 1 - .9 * np.clip(hb, 0, .5) + .25 * np.clip(-hb, 0, .3); por = .020 * stoy(2) + .022 * stoy(4) + .018 * stoy(16) + .016 * stoy(60); skygge = skygge + por; skygge -= .10 * g2(.027, 1.6375, .016, .0045) * foran
skygge -= .30 * np.exp(-((y - LY - .0004) / .0010) ** 2) * ss(.028, .020, x) * (z > .08)       # skillet mellom leppene
fr = rng.random((BH, BW)) > .9992; fr = np.asarray(Image.fromarray((fr * 255).astype('u1')).filter(ImageFilter.GaussianBlur(1.6)), float); fr = np.clip(fr / 14, 0, 1) * foran * np.clip(g2(.03, 1.625, .035, .022) + g2(0, 1.628, .03, .016), 0, 1); skygge -= .09 * fr
# øyebryn: hårstrå langs en bue over øyet
bryn = np.zeros((BH * 2, BW * 2), 'f4'); from PIL import ImageDraw
im = Image.new('L', (BW * 2, BH * 2)); dr = ImageDraw.Draw(im)
def flate(xx, yy):    # fra (x,y) foran på ansiktet til bildet
    m = (np.abs(px[..., 0] - xx) < .0015) & (np.abs(y - yy) < .0015) & (z > .04)
    return None if not m.any() else (float(X[m].mean()) * 2, float(Y[m].mean()) * 2)
BUE = lambda t: (np.interp(t, [0, .15, .6, 1], [.0125, .0185, .0385, .0530]), np.interp(t, [0, .15, .35, .65, 1], [1.6655, 1.6672, 1.6700, 1.6712, 1.6635]))
LINJE = {s: [flate(s * BUE(t)[0], BUE(t)[1]) for t in np.linspace(0, 1, 40)] for s in (1, -1)}
for s in (1, -1):
    L = [p for p in LINJE[s] if p]
    for _ in range(620):
        t = rng.random() ** .9; i = t * (len(L) - 1); a = np.array(L[int(i)]); b = np.array(L[min(len(L) - 1, int(i) + 1)]); p = a + (b - a) * (i % 1); tyk = 17 * (1 - .68 * t) * (.55 + .45 * min(1, t * 9)); d = rng.normal() * .42; d = max(-1, min(1, d)); p = p + [0, d * tyk]; rt = np.array(L[min(len(L) - 1, int(i) + 3)]) - np.array(L[max(0, int(i) - 3)]); rt = rt / max(1e-6, np.hypot(*rt)); opp = .62 * (1 - min(1, t * 2.6)) - .42 * (d > 0) * min(1, t * 2); v = rt + np.array([0, opp]); v = v / np.hypot(*v); le = rng.uniform(15, 27) * (1 - .25 * t); m = p + v * le * .55 + [0, -.05 * le * (1 if d > 0 else -.4)]; e = p + v * le
        dr.line([tuple(p), tuple(m), tuple(e)], fill=int(rng.uniform(150, 255)), width=2)
bryn = np.asarray(im.filter(ImageFilter.GaussianBlur(1.1)).resize((BW, BH), Image.LANCZOS), float) / 255; my = np.asarray(im.filter(ImageFilter.GaussianBlur(13)).resize((BW, BH), Image.LANCZOS), float) / 255; B_ = np.clip(bryn * 1.05 + my * .62, 0, 1)
# skjegg: tetthet for stubb og helskjegg, bart og hake
kant = np.interp(x, [0, .024, .034, .050, .066, .080], [LY + .0165, LY + .012, LY + .004, LY + .016, 1.632, 1.655]); nede = np.interp(z, [-.02, .02, .06, .1, .13], [1.560, 1.535, 1.515, 1.508, 1.505]); sj = ss(.006, -.006, y - kant) * ss(-.012, .010, y - nede) * ss(-.022, .004, z) * (1 - ss(.35, .7, ore)); sj *= 1 - ss(.02, .25, lepp); ned = np.exp(-(x / .006) ** 2 - ((y - LY - .0135) / .003) ** 2); sj *= 1 - .5 * ned; sj *= 1 - .55 * ss(.010, .017, x) * ss(.030, .022, x) * ss(-.0135, -.011, y - LY) * ss(-.005, -.008, y - LY); bart = sj * ss(LY + .0018, LY + .0045, y) * ss(.040, .030, x)
stra = np.zeros((BH, BW)); im = Image.new('L', (BW, BH)); dr = ImageDraw.Draw(im); ii = np.argwhere(sj > .05)
for _ in range(26000): r, c = ii[rng.integers(len(ii))]; w = rng.normal() * .5 + (px[r, c, 0] > 0) * .5 - .25; l = rng.uniform(3, 8); dr.line([(c, r), (c + w * l, r - l)], fill=int(rng.uniform(90, 255)), width=1)   # v vokser oppover, håret peker ned
stra = np.asarray(im.filter(ImageFilter.GaussianBlur(.5)), float) / 255
fyll = lambda a, s=0: np.where(dekk, a, s)
ut = np.zeros((BH * 2, BW, 3)); ut[BH:] = np.stack([fyll(np.clip(skygge * .5, 0, 1), .5), fyll(np.clip(G_, 0, 1), .1), fyll(B_)], -1)[::-1]; ut[:BH] = np.stack([fyll(np.clip(sj, 0, 1)), fyll(np.clip(stra, 0, 1)), fyll(np.clip(ss(.3, .7, lokk), 0, 1))], -1)[::-1]
# utvider kanten så utjevning ikke henter tomt
I = Image.fromarray((np.clip(ut, 0, 1) * 255).astype('u1')); I.save(f'{UT}/tex/hud.webp', quality=86, method=6); I.save('/tmp/claude-0/s/656325777898/scratchpad/mesh/hud.png') if os.path.isdir('/tmp/claude-0/s/656325777898/scratchpad/mesh') else 0; print('hud.webp', os.path.getsize(f'{UT}/tex/hud.webp'))
# vekter på punktene: hvor mye skjegget bygger ut
def les(a, P): u = UV(P); i = np.clip((u[:, 1] * BH).astype(int), 0, BH - 1); j = np.clip((u[:, 0] * BW).astype(int) % BW, 0, BW - 1); return a[i, j]
bl = lambda a: np.asarray(Image.fromarray((a * 255).astype('u1')).filter(ImageFilter.GaussianBlur(7)), float) / 255
WS = np.where(typ == 0, les(bl(sj), K), 0) ; WB = np.where(typ == 0, les(bl(bart), K), 0); WL = np.where(typ == 0, les(bl(ss(.02, .3, lepp)), K), 0); WS *= 1 - .8 * WL
# --- hånda: rettes ut langs underarmen, fingrene krummes litt ---
P = V + RAS['caucasian'][0] * .5 + RAS['caucasian'][1] * .5; w = json.load(open(f'{D}/default_weights.mhw'))['weights']; HF = [f for f in GR['body'] if all(V[v][0] > 3.45 for v, _ in f)]; hv = sorted({v for f in HF for v, _ in f}); hi = {v: i for i, v in enumerate(hv)}
Q = P.copy(); J = {(f, k): ledd(P, f'l-finger-{f}-{k}') for f in range(1, 6) for k in range(1, 5)}; hl = ledd(P, 'l-hand'); al = ledd(P, 'l-elbow'); pn_ = np.cross(J[2, 1] - hl, J[5, 1] - hl); pn_ /= np.linalg.norm(pn_)
def rot(a, v): a = a / np.linalg.norm(a); c, s = np.cos(v), np.sin(v); x, y, z = a; return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s], [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])
# håndflaten: normalen som peker bort fra håndbaken, sjekket mot tommelen
tom = J[1, 4] - (J[2, 1] + J[5, 1]) / 2; flat = pn_ if pn_ @ (J[3, 4] - J[3, 1] - (J[3, 1] - hl) / np.linalg.norm(J[3, 1] - hl) * np.linalg.norm(J[3, 4] - J[3, 1])) > 0 else -pn_; print('tommel mot flaten', round(float(tom @ flat), 3))
BOY = {1: (4, 12, 16), 2: (13, 20, 13), 3: (18, 25, 16), 4: (23, 29, 18), 5: (28, 31, 20)}; A = {v: np.zeros(3) for v in hv}; W = {v: 0. for v in hv}
for f in range(1, 6):
    R_, t_ = np.eye(3), np.zeros(3); ret = J[f, 2] - J[f, 1]; ax = np.cross(ret, flat)
    if f == 1: ax = np.cross(J[1, 3] - J[1, 2], (J[3, 2] + J[3, 1]) / 2 - J[1, 3])
    for k in range(1, 4):
        r = rot(ax, np.radians(BOY[f][k - 1])); c = R_ @ J[f, k] + t_; r2 = R_ @ rot(ax, 0) if 0 else rot(R_ @ ax, np.radians(BOY[f][k - 1])); R_n = r2 @ R_; t_n = c - R_n @ J[f, k]; R_, t_ = R_n, t_n
        for v, q in w.get(f'finger{f}-{k}.L', []):
            if v in A: A[v] += q * (R_ @ P[v] + t_); W[v] += q
Q = np.array([A[v] + max(0, 1 - W[v]) * P[v] if W[v] <= 1 else A[v] / W[v] for v in hv])
ned = (hl - al) / np.linalg.norm(hl - al); ned = ned * .12 + (J[3, 1] - hl) / np.linalg.norm(J[3, 1] - hl) * .88; ned /= np.linalg.norm(ned); inn = flat - ned * (flat @ ned); inn /= np.linalg.norm(inn); fr_ = np.cross(inn, -ned)   # kroppens akser: -y = ned, -x = inn mot låret, +z = fram
B3 = np.stack([-inn, -ned, np.cross(-inn, -ned)]); HP = (Q - hl) @ B3.T * .1; tp = (J[1, 4] - hl) @ B3.T; print('tommelen peker fram:', round(float(tp[2]), 2), 'høyrehendt:', round(float(np.linalg.det(B3)), 2)); vr = np.radians(-16); c, s = np.cos(vr), np.sin(vr); HP = HP @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]).T; HP += [.2245, .868, .010]
HT = []; HU = {}; HP2, HU2, hx = [], [], {}
neg = np.asarray(Image.open(f'{M}/fingernails.jpg').convert('L').filter(ImageFilter.GaussianBlur(2)), float) / 255; nS = neg.shape[0]
for f in HF:
    q = []
    if max(HP[hi[v]][1] for v, _ in f) > .925: continue
    for v, t in f:
        if v not in hx: hx[v] = len(HP2); HP2.append(HP[hi[v]]); HU2.append([neg[min(nS - 1, int((1 - VT[t][1]) * nS)), min(nS - 1, int(VT[t][0] * nS))], 0])
        q.append(hx[v])
    HT += [(q[0], q[1], q[2])] + ([(q[0], q[2], q[3])] if len(q) > 3 else [])
HP2, HU2, HT = np.array(HP2), np.array(HU2), np.array(HT); hn = normaler(HP2, HT); hn /= np.maximum(1e-12, np.linalg.norm(hn, axis=1))[:, None]; nb = {i: set() for i in range(len(HP2))}
for a, b, c in HT: nb[a] |= {b, c}; nb[b] |= {a, c}; nb[c] |= {a, b}
k = np.array([((HP2[list(nb[i])].mean(0) - HP2[i]) @ hn[i]) / np.linalg.norm(HP2[list(nb[i])] - HP2[i], axis=1).mean() for i in range(len(HP2))]); HU2[:, 1] = np.clip(.5 + k, 0, 1); print('hånd', len(HP2), 'punkter', len(HT), 'trekanter', HP2.min(0).round(3), HP2.max(0).round(3), 'negler', int((HU2[:, 0] > .5).sum()))
# --- pakker ---
SKA = 1 / 16000; i16 = lambda a: np.clip(np.round(a / SKA), -32767, 32767).astype('<i2'); O = np.array([0, 1.6, 0]); biter, hode_ = [], {}
def legg(n, a): hode_[n] = [sum(map(len, biter)), a.size, a.dtype.str[1:]]; b = a.tobytes(); biter.append(b + b'\0' * (-len(b) % 4))
legg('tri', TRI.astype('<u2')); legg('uv', np.round(np.clip(uv, -2, 2) * 16000).astype('<i2')); legg('typ', typ.astype('u1')); legg('skj', np.round(np.c_[WS, WB] * 255).astype('u1')); legg('lukk', i16((LUKK * np.mean(SK))[pkt])); legg('pos', np.concatenate([i16(Q[pkt] - O) for Q in POS])); legg('nor', np.concatenate([np.round(nv(Q) * 127).astype('i1') for Q in POS])); legg('htri', HT.astype('<u2')); legg('hpos', i16(HP2 - [0, .8, 0])); legg('hnor', np.round(hn * 127).astype('i1')); legg('huv', np.round(HU2 * 255).astype('u1'))
j = json.dumps({'n': len(pkt), 'ans': len(ANS), 'ska': SKA, 'y0': 1.6, 'hy0': .8, 'oye': np.round(OYNE, 5).tolist(), 'd': hode_}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); os.makedirs(f'{UT}/modell', exist_ok=True); open(f'{UT}/modell/menneske.bin', 'wb').write(struct.pack('<I', len(j)) + j + b''.join(biter)); print('menneske.bin', os.path.getsize(f'{UT}/modell/menneske.bin'))
