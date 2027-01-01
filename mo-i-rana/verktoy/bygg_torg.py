"""Rydder snøen på den delen av Nytorget der isskulpturen settes ned, og kanten mellom gata og torget. Kjøres etter bygg_kai.py.
Bruk: python bygg_torg.py <data>. Kan kjøres flere ganger."""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
UT = sys.argv[1]; W = 3040; A = np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); r = A.shape[1] / W; im = Image.new('L', (A.shape[1], A.shape[0]))
TORG = [(-171, 199.5), (-178, 200.5), (-187, 200.0), (-189, 202), (-188.4, 206.8), (-186, 208.2), (-171, 210)]
ImageDraw.Draw(im).polygon([((a + 1280) * r - .5, (b + 1152) * r - .5) for a, b in TORG], fill=1)
m = np.array(im, bool); e = (nd.distance_transform_edt(~m) - nd.distance_transform_edt(m)) / r
A[..., 1] = np.minimum(A[..., 1], np.clip(np.round((e / 6 * .5 + .5) * 255), 0, 255).astype(np.uint8)); Image.fromarray(A).save(f'{UT}/flate.webp', lossless=True, quality=60, method=4); print('ryddet', int(m.sum() / r / r), 'm²')
