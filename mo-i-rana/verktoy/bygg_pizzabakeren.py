"""Retter kartdataene rundt Pizzabakeren etter et bilde av fasaden og laserhøydene. Kjøres til slutt, etter bygg_oppdrag.py.
Bruk: python bygg_pizzabakeren.py <data>. Kan kjøres flere ganger."""
import sys, json, math, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
UT=sys.argv[1]; J=lambda n:json.load(open(f'{UT}/{n}.json')); T=lambda d:json.dumps(d,ensure_ascii=False,separators=(',',':'))
def L(n,d): open(f'{UT}/{n}.json','w').write('[\n'+',\n'.join(map(T,d))+'\n]' if isinstance(d,list) else T(d))
X0,Z0=765.71,-545.25; e=np.array([779.88-X0,-550.33-Z0]); e/=np.hypot(*e); n=np.array([e[1],-e[0]])   # e: østover langs fasaden, n: ut mot nord
P=lambda u,w:[round(float(X0+e[0]*u+n[0]*w),2),round(float(Z0+e[1]*u+n[1]*w),2)]
# --- bygget: delen over inngangen har én etasje (laserdata: tak på 51,4 m mot 54,6 m) ---
B=J('bygg'); b=min(B,key=lambda q:math.hypot(q['c'][0]-782.46,q['c'][1]+538.31)); h=[54.66,51.40,51.55]; k=P(2.92,0)
if not b.get('egen'):
    o=[p[:2] for p in b['d'][0]['v'][0]]; lav=[p[:2] for p in b['d'][1]['v'][0]]; hj=[p for p in o if p not in ([765.71,-545.25],[771.59,-528.89])]; i=hj.index([779.88,-550.33]); hoved=hj[:i+1]+[k]+hj[i+1:]
    ut=[]; 
    for R,z in zip([hoved,[k,[765.71,-545.25],[771.59,-528.89],[774.33,-529.87]],lav],h): ut.append({'k':0,'v':[[p+[z] for p in R]],'t':[[[p+[round(z-.32,2)] for p in R]]],'g':[[99]*len(R)]})
    b['d']=ut; b['egen']=1; L('bygg',B)
# --- oppkjørt plass foran bygget, helt inn til trappa ---
A=np.array(Image.open(f'{UT}/flate.webp').convert('RGB')); r=A.shape[1]/2560; im=Image.new('L',(A.shape[1],A.shape[0]))
for q in ([(-3.6,1.2),(-.4,1.2),(-.4,-1),(22,-1),(22,13.5),(-4.2,13.5)],): ImageDraw.Draw(im).polygon([((x+1280)*r-.5,(z+1152)*r-.5) for x,z in (P(*c) for c in q)],fill=1)
m=np.array(im,bool); d=(nd.distance_transform_edt(~m)-nd.distance_transform_edt(m))/r; A[...,1]=np.minimum(A[...,1],np.clip(np.round((d/6*.5+.5)*255),0,255).astype(np.uint8)); Image.fromarray(A).save(f'{UT}/flate.webp',lossless=True,quality=60,method=4)
L('skilt',[s for s in J('skilt') if s[0]!='Pizzabakeren'])
o=J('oppdrag'); s=P(3.4,9.6); o['s']['pizza']=['Pizzabakeren',*s,round(math.atan2(-e[0],-e[1]),2),*P(2.5,1.6)]; L('oppdrag',o); print(o['s']['pizza'],[len(q['v'][0]) for q in b['d']])
