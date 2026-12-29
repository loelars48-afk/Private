"""Lager tex/fjellfoto.webp av et ekte satellittbilde: Sentinel-2 (Copernicus), 14. april 2019, 10 m oppløsning. Åpne data, se LES-MEG.md.
Bruk: python bygg_satellitt.py <mappe med mellom.npy og fjern.npy> <tex-mappe>
Øvre halvdel er 10 × 10 km rundt byen (10 m per punkt), nedre halvdel er 41 × 41 km (40 m per punkt). Lagret som kvadratroten av refleksjonen.
Sollyset regnes bort med terrengets helning, så spillet kan sette sitt eget lys. Barmark i lavlandet males som snø; skog, berg og bebyggelse beholdes fra bildet."""
import sys, numpy as np, rasterio
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from scipy.ndimage import gaussian_filter as G, zoom
RA, UT = sys.argv[1:3]; OX, OY = 461572, 7355040; N = 1024
B = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/33/W/VP/2019/4/S2B_33WVP_20190414_0_L2A/'
HO, AZ = np.radians(33.17), np.radians(171)   # solhøyde fra bildets metadata; retningen er omtrentlig (opptak kl. 10.50 UTC)
def baand(b, H, res):
    with rasterio.open(B + b + '.tif') as r, WarpedVRT(r, crs='EPSG:25833', transform=from_origin(OX - H, OY + H, res, res), width=N, height=N, resampling=Resampling.average if res > 10 else Resampling.bilinear) as v: return v.read(1).astype(np.float32) / 1e4
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
ut = []
for navn, H, res in (('mellom', 5120, 10), ('fjern', 20480, 40)):
    h = np.load(f'{RA}/{navn}.npy').astype(np.float32); h[h < -50] = 0; assert h.shape == (N, N), h.shape
    with ThreadPoolExecutor(4) as e: R, Gr, Bl, I = e.map(lambda b: baand(b, H, res), ('B04', 'B03', 'B02', 'B08'))
    gy, gx = np.gradient(h, res); n = np.sqrt(1 + gx * gx + gy * gy); cosi = (-gx * np.sin(AZ) * np.cos(HO) + gy * np.cos(AZ) * np.cos(HO) + np.sin(HO)) / n   # rad 0 er nord
    k = (np.sin(HO) + .22) / (np.clip(cosi, 0, 1) + .22); C = np.stack([R, Gr, Bl], -1) * k[..., None]; lys = C.mean(-1); C = np.clip(C, lys[..., None] * .86, lys[..., None] * np.array([1.12, 1.07, 1.10]));   # himmellys i skyggen gir blåstikk
    ndvi = (I - R) / np.maximum(I + R, .02)
    # skog: grønn i nær-infrarødt. Mark uten snø i lavlandet: brun, middels lys og lite grønn
    skog = ss(.38, .62, ndvi) * ss(.34, .16, lys); bar = ss(230, 90, h) * ss(.42, .22, lys) * (1 - skog)
    snoF = np.array([.80, .84, .90]); struktur = np.clip(lys / np.maximum(G(lys, 6), .03), .45, 1.5)[..., None]
    D = C * (1 - bar[..., None]) + bar[..., None] * (snoF * (.60 + .26 * (struktur - .45)) + C * .22)
    D = np.clip(D, .015, .93); D[(h < .4) & (I < .06)] = (.70, .75, .82)   # sjøen tegnes for seg; lys strandkant hindrer mørke render
    ut.append(np.clip(np.sqrt(D) * 255 + .5, 0, 255).astype(np.uint8)); print(navn, 'skog %.0f %%, barmark malt som snø %.0f %%, middel %.2f' % (skog.mean() * 100, bar.mean() * 100, D.mean()))
im = Image.fromarray(np.concatenate(ut)); im.save(f'{UT}/fjellfoto.webp', quality=82, method=6)
