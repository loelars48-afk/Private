"""Rydder snøen foran butikkvinduene i sørveggen på Amfi i flatekartet. Kjøres til slutt. Bruk: python bygg_butikkplass.py <data>. Kan kjøres flere ganger."""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
UT=sys.argv[1]; A=np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); r=A.shape[1]/2560; im=Image.new('L',(A.shape[1],A.shape[0]))
a,b=(-330.97,318.15),(-297.59,313.82); L=((b[0]-a[0])**2+(b[1]-a[1])**2)**.5; t=((b[0]-a[0])/L,(b[1]-a[1])/L); P=lambda u,d:(a[0]+t[0]*u-t[1]*d,a[1]+t[1]*u+t[0]*d)
ImageDraw.Draw(im).polygon([((x+1280)*r-.5,(z+1152)*r-.5) for x,z in (P(17,-.4),P(30.5,-.4),P(30.5,2.6),P(17,2.6))],fill=1)
m=np.array(im,bool); d=(nd.distance_transform_edt(~m)-nd.distance_transform_edt(m))/r; A[...,1]=np.minimum(A[...,1],np.clip(np.round((d/6*.5+.5)*255),0,255).astype(np.uint8)); Image.fromarray(A).save(f'{UT}/flate.webp',lossless=True,quality=60,method=4); print('ryddet',int(m.sum()/r/r),'m²')
