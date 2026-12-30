"""Rydder snøen foran Mo kirke i flatekartet: fra porten til trappa ved hoveddøra, og stien til graven som brukes i begravelsen. Kjøres til slutt. Bruk: python bygg_kirkeplass.py <data>. Kan kjøres flere ganger."""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
UT=sys.argv[1]; A=np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); r=A.shape[1]/2560; im=Image.new('L',(A.shape[1],A.shape[0]))
for q in ([(31,320.0),(37,318.8),(42,317.2),(49,317.0),(49,326.5),(36,324.6),(31,323.8)],[(40.1,318.2),(42.6,318.2),(42.6,312.6),(44.3,312.3),(44.3,305.0),(38.4,305.0),(38.4,312.3),(40.1,312.6)]): ImageDraw.Draw(im).polygon([((x+1280)*r-.5,(z+1152)*r-.5) for x,z in q],fill=1)
m=np.array(im,bool); d=(nd.distance_transform_edt(~m)-nd.distance_transform_edt(m))/r; A[...,1]=np.minimum(A[...,1],np.clip(np.round((d/6*.5+.5)*255),0,255).astype(np.uint8)); Image.fromarray(A).save(f'{UT}/flate.webp',lossless=True,quality=60,method=4); print('ryddet',int(m.sum()/r/r),'m²')
