"""Lager tex/stoff.webp: ti fotograferte stoffer under hverandre, 512 x 512 hver. Venstre halvdel er høyden i veven, høyre halvdel er lys og mørke i stoffet.

Fotografiene er fra Poly Haven (polyhaven.com), CC0. Bruk: python3 -I bygg_stoff.py <mappe med <navn>_diff.jpg og <navn>_disp.jpg>
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
D = sys.argv[1]; UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tex', 'stoff.webp'); S = 512
# (navn, hvor stor del av bildet som brukes)
L = [('knitted_fleece', .5), ('cotton_jersey', .5), ('denim_fabric', .5, 455), ('poly_wool_herringbone', .5), ('caban', .6), ('bi_stretch', .5), ('fabric_leather_02', .5, 455), ('curly_teddy_natural', 1), ('terry_cloth', .5), ('denim_fabric_05', .5)]
def flis(H, C, d, x0=40):
    """Klipper ut et stykke som går opp i seg selv: finner lengden der mønsteret gjentar seg best, og toner kantene over i hverandre."""
    n = H.shape[0]
    if d == 1: return H, C
    H, C = np.roll(H, 40 - x0, 1), np.roll(C, 40 - x0, 1); N = []
    for ax in (1, 0):
        A = H if ax == 1 else H.T; A = A - gaussian_filter(A, 12); b = 28; f = A[:int(n * .7), 40:40 + b]; best = min(range(int(n * d * .85), int(n * d * 1.15)), key=lambda q: float(((A[:int(n * .7), 40 + q:40 + q + b] - f) ** 2).mean())); N.append(best)
    ut = []
    for A in (H, C):
        b = 28; A = A[40:40 + N[1] + b, 40:40 + N[0] + b].copy(); t = np.linspace(0, 1, b); A[:, :b] = A[:, :b] * t + A[:, -b:] * (1 - t); A = A[:, :-b]; A[:b] = A[:b] * t[:, None] + A[-b:] * (1 - t)[:, None]; ut.append(A[:-b])
    return ut
ark = Image.new('L', (S * 2, S * len(L)))
for i, (n, d, *x0) in enumerate(L):
    C = np.asarray(Image.open(f'{D}/{n}_diff.jpg').convert('L').resize((1024, 1024)), float); H = np.asarray(Image.open(f'{D}/{n}_disp.jpg').convert('L').resize((1024, 1024)), float); H, C = flis(H, C, d, *x0)
    def norm(a, k):   # fjerner store flekker og gir hvert stoff samme styrke
        stor = gaussian_filter(a, 90, mode='wrap'); a = a - stor * .85 - a.mean() * .15; a = np.asarray(Image.fromarray(a.astype('f4')).resize((S, S), Image.LANCZOS), float); a -= a.mean(); return np.clip(128 + a / max(1e-6, a.std()) * k, 0, 255).astype('u1')
    ark.paste(Image.fromarray(norm(H, 40)), (0, i * S)); ark.paste(Image.fromarray(norm(C, 40)), (S, i * S)); print(n, [a.shape for a in (H, C)])
ark.save(UT, quality=48, method=6); print(os.path.getsize(UT))
