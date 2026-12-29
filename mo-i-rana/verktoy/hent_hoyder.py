"""Henter høyderaster (float32, meter) fra Kartverkets WMS. Bruk, fra mappa over data/: python hent_hoyder.py dom|dtm|mellom|fjern"""
import tifffile, requests, io, numpy as np, sys, time
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
T0=int(sys.argv[2]) if len(sys.argv)>2 else 512
OX,OY=461572,7355040
S=requests.Session()
def tile(kind,x0,y0,x1,y1,w,h):
    p=dict(service='WMS',version='1.3.0',request='GetMap',layers=f'{kind.upper()}:None',styles='',crs='EPSG:25833',bbox=f'{x0},{y0},{x1},{y1}',width=w,height=h,format='image/tiff')
    for k in range(4):
        try:
            r=requests.get(f'https://wms.geonorge.no/skwms1/wms.hoyde-{kind}',params=p,timeout=40); a=tifffile.imread(io.BytesIO(r.content))
            assert a.dtype==np.float32 and a.shape==(h,w),(a.dtype,a.shape); return a
        except Exception as e: err=e; time.sleep(1+k)
    raise err
def grid(kind,x0,y0,W,H,res,T=T0):
    nx,ny=int(W/res),int(H/res); out=np.zeros((ny,nx),np.float32); J=[]
    for j in range(0,ny,T):
        for i in range(0,nx,T):
            w,h=min(T,nx-i),min(T,ny-j); J.append((i,j,w,h))
    def f(q):
        i,j,w,h=q; X=OX+x0+i*res; Y=OY+y0+H-j*res
        out[j:j+h,i:i+w]=tile(kind,X,Y-h*res,X+w*res,Y,w,h)
    with ThreadPoolExecutor(5) as e: list(e.map(f,J))
    return out  # rad 0 = nord
k=sys.argv[1]
if k in('dom','dtm'): a=grid(k,-1280,-1152,2560,2304,1)
elif k=='fjern': a=grid('dtm',-20480,-20480,40960,40960,40)
elif k=='mellom': a=grid('dtm',-5120,-5120,10240,10240,10)
np.save(f'data/{k}.npy',a); print(k,a.shape,np.nanmin(a),np.nanmax(a),'nodata',np.mean(a<-50))
