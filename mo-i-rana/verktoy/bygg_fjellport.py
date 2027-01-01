"""Retter av plassen foran porten inn i fjellet ved Langneset, og rydder snøen der. Selve porten og knausen tegnes i js/fjellbygg.js.
Nasjonalbiblioteket ligger i virkeligheten cirka 130 m lenger sør, utenfor kartet i spillet.
Bruk: python bygg_fjellport.py <data>. Kjøres etter bygg_kai.py. Kan kjøres flere ganger."""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
UT = sys.argv[1]; W, H = 3040, 2304; C = (-916.7, 1104.5); T = (-.832, .555); N = (-.555, -.832); G = 10.35   # må være like som i js/fjellbygg.js
h = np.fromfile(f'{UT}/hoyde2m.bin', '<u2').reshape(H // 2, W // 2) / 100 - 10
z, x = np.mgrid[0:H // 2, 0:W // 2]; x = x * 2. + 1 - 1280; z = z * 2. + 1 - 1152; u = (x - C[0]) * T[0] + (z - C[1]) * T[1]; d = (x - C[0]) * N[0] + (z - C[1]) * N[1]
e = np.hypot(np.maximum(np.abs(u) - 9, 0), np.maximum(np.maximum(-6 - d, d - 9), 0)); k = np.clip(1 - e / 7, 0, 1); k = k * k * (3 - 2 * k); h2 = h + (G - h) * k
np.round((h2 + 10) * 100).clip(0, 65535).astype('<u2').tofile(f'{UT}/hoyde2m.bin'); print('endret', int((np.abs(h2 - h) > .01).sum()), 'ruter, mest', round(float(np.abs(h2 - h).max()), 2), 'm')
A = np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); r = A.shape[1] / W; im = Image.new('L', (A.shape[1], A.shape[0])); P = lambda u, d: (C[0] + T[0] * u + N[0] * d, C[1] + T[1] * u + N[1] * d)
ImageDraw.Draw(im).polygon([((a + 1280) * r - .5, (b + 1152) * r - .5) for a, b in [P(-5, -5), P(-5, 0), P(-10, 1), P(-10, 9), P(-7, 15), P(-7, 23), P(7, 23), P(7, 15), P(10, 9), P(10, 1), P(5, 0), P(5, -5)]], fill=1)
m = np.array(im, bool); e = (nd.distance_transform_edt(~m) - nd.distance_transform_edt(m)) / r
A[..., 1] = np.minimum(A[..., 1], np.clip(np.round((e / 6 * .5 + .5) * 255), 0, 255).astype(np.uint8)); Image.fromarray(A).save(f'{UT}/flate.webp', lossless=True, quality=60, method=4); print('ryddet', int(m.sum() / r / r), 'm²')
