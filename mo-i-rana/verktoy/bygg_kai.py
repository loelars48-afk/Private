"""Retter opp kaikanten på Toraneskaia i høydekartet og rydder snøen på kaia og på stållageret i industriparken.
Laserdataene glir over ti meter ned i vannet fordi kaia er vertikal og vannet mangler. Kaifronten er en rett linje her; selve betongen tegnes i js/kai.js.
Bruk: python bygg_kai.py <data>. Kjøres etter bygg_kirkeplass.py. Kan kjøres flere ganger."""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
UT = sys.argv[1]; W, H = 3040, 2304; G = 3.25
T = np.fromfile(f'{UT}/hoyde2m.bin', '<u2').reshape(H // 2, W // 2) / 100 - 10
z, x = np.mgrid[0:H // 2, 0:W // 2]; x = x * 2. + 1 - 1280; z = z * 2. + 1 - 1152
AX, AZ = -853.6, -200.; L = np.hypot(.4, 1); d = ((x - AX) - .4 * (z - AZ)) / L   # meter innenfor kaifronten
gl = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
m = (z > -301) & (z < -171) & (d > -14) & (d < 16); ende = gl(-301, -295, z) * (1 - gl(-177, -171, z))
ny = np.where(d >= 1.2, G + (T - G) * gl(9, 16, d), np.minimum(T, -3.5 + 0 * d)); T = np.where(m, np.where(d >= 1.2, T + (ny - T) * ende, np.where(ende > .5, ny, T)), T)
np.round((T + 10) * 100).clip(0, 65535).astype('<u2').tofile(f'{UT}/hoyde2m.bin')
A = np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); r = A.shape[1] / W; im = Image.new('L', (A.shape[1], A.shape[0])); F = lambda z, d=0: (AX + .4 * (z - AZ) + d * L, z)
KAI = [F(-262, 0), F(-176, 0), (-826, -176), (-829, -197), (-846, -203), (-848, -231), (-846, -243), (-853, -249), (-862, -262)]
LAGER = [(1262, 326), (1276, 300), (1283, 280), (1297, 280), (1297, 318), (1290, 346), (1284, 362), (1262, 362)]
TETT = [(-742, -237.5), (-846, -237.5), (-846, -231), (-742, -230)]
for q in (KAI, LAGER): ImageDraw.Draw(im).polygon([((a + 1280) * r - .5, (b + 1152) * r - .5) for a, b in q], fill=1)
m = np.array(im, bool); e = (nd.distance_transform_edt(~m) - nd.distance_transform_edt(m)) / r
A[..., 1] = np.minimum(A[..., 1], np.clip(np.round((e / 6 * .5 + .5) * 255), 0, 255).astype(np.uint8)); Image.fromarray(A).save(f'{UT}/flate.webp', lossless=True, quality=60, method=4); print('ryddet', int(m.sum() / r / r), 'm²')
