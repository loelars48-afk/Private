"""Steg 3: himmelsynlighet, trær, gatelys, parkerte biler, skilt og fjerne lys.
Bruk: python bygg_detaljer.py <rådatamappe> <utmappe>"""
import sys, json, pickle, math, numpy as np, shapely, collections
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree
from osmlib import les
RA,UT=sys.argv[1:3]; W,H=2560,2304; rng=np.random.default_rng(7)
D=np.load(f'{RA}/dom.npy'); T=np.load(f'{RA}/dtm.npy'); h=np.clip(D-T,0,60); F=np.load(f'{RA}/felt.npz'); S=F['S']; RS=W/S.shape[1]
S1=nd.zoom(S,(H/S.shape[0],W/S.shape[1]),order=1)[:H,:W]; P1=nd.zoom(F['Sp'],(H/S.shape[0],W/S.shape[1]),order=1)[:H,:W]; G1=nd.zoom(F['Sg'],(H/S.shape[0],W/S.shape[1]),order=1)[:H,:W]
BY=pickle.load(open(f'{RA}/bygg.pkl','rb')); im=Image.new('L',(W,H)); d=ImageDraw.Draw(im)
for g,u in BY: d.polygon([(x+W/2-.5,H/2-y-.5) for x,y in g.exterior.coords],fill=1)
hus=np.array(im,bool); ds=nd.distance_transform_edt(~hus)
xy=lambda i,j:(round(float(i-W/2+.5),1),round(float(j-H/2+.5),1))   # øst, sør (= three.js z)
def skriv(n,L): open(f'{UT}/{n}','w').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in L)+'\n]')
# --- himmelsynlighet (sky view factor) med hus som tette og trær som halvtette ---
Z=np.where(hus,D,T+(D-T)*.0); Zt=np.where((h>2.5)&(ds>1.5),D,T); z=Z[::2,::2]; zt=Zt[::2,::2]; g0=T.reshape(H//2,2,W//2,2).mean((1,3))
def sv(zz,g):
    s=np.zeros_like(g)
    for k in range(16):
        a=k*math.pi/8; m=np.zeros_like(g)
        for r in(1,2,3,4.5,6.5,9,13,18,26,38):
            m=np.maximum(m,(nd.shift(zz,(r*math.sin(a),r*math.cos(a)),order=0,mode='nearest')-g-.3)/(r*2))
        s+=1/(1+m*m)
    return s/16
s=sv(z,g0)*.75+sv(np.maximum(z,zt),g0)*.25
B=np.stack([np.clip(np.load(f'{RA}/Sg.npy')/6*127.5+127.5,0,255),np.clip(np.load(f'{RA}/Sp.npy')/6*127.5+127.5,0,255),nd.zoom(np.clip(nd.gaussian_filter(s,.8),0,1),np.load(f'{RA}/Sg.npy').shape/np.array(s.shape),order=1)*255],-1).round().astype(np.uint8)
Image.fromarray(B).save(f'{UT}/flate.webp',lossless=True,quality=60,method=3)
# --- lyktestolper: smale høye punkter i laserdata nær vei, supplert der det mangler ---
op=nd.grey_opening(h,(3,3)); sp=(h>4.2)&(h<13)&(h-op>3.2)&(h==nd.maximum_filter(h,5))&(ds>1.5)&(S1<7)&(S1>.2); jj,ii=np.where(sp)
ekte=[(*xy(i,j),float(min(h[j,i],10))) for i,j in zip(ii,jj)]
veier=json.load(open(f'{UT}/veier.json')); L=[]; X=[]
def naer(x,z,r): return any(abs(a[0]-x)<r and abs(a[1]-z)<r and math.hypot(a[0]-x,a[1]-z)<r for a in X)
tre=STRtree([LineString([(a,b) for a,b in v[3]]) for v in veier])
for x,z_,hh in ekte:
    if naer(x,z_,9): continue
    k=tre.nearest(Point(x,z_)); v=veier[k]; l=tre.geometries[k]; q=l.interpolate(l.project(Point(x,z_))); a=math.atan2(q.y-z_,q.x-x); X.append((x,z_)); L.append([x,z_,round(max(hh,5.5),1),round(a,2),{'trunk':2,'trunk_link':2,'tertiary':1}.get(v[1],0)])
n0=len(L); avst={'trunk':38,'trunk_link':38,'tertiary':32,'unclassified':36,'residential':34,'living_street':30,'service':60}
for v in veier:
    a=avst.get(v[1]); l=LineString(v[3])
    if not a or (v[1]=='service' and l.length<70): continue
    side=1 if len(v[0])%2 else -1; s_=a*.4
    while s_<l.length:
        p=l.interpolate(s_); q=l.interpolate(min(s_+.5,l.length)); q0=l.interpolate(max(s_-.5,0)); dx,dy=q.x-q0.x,q.y-q0.y; m=math.hypot(dx,dy) or 1
        for sd in(side,-side):
            x=p.x-dy/m*sd*(v[2]/2+1.1); z_=p.y+dx/m*sd*(v[2]/2+1.1); i,j=int(x+W/2),int(z_+H/2)
            if 8<i<W-8 and 8<j<H-8 and ds[j,i]>1.2 and S1[j,i]>.5 and T[j,i]>.6 and not naer(x,z_,a*.72):
                X.append((x,z_)); L.append([round(x,1),round(z_,1),{'trunk':10,'trunk_link':9,'tertiary':8}.get(v[1],6.2),round(math.atan2(p.y-z_,p.x-x),2),{'trunk':2,'trunk_link':2,'tertiary':1}.get(v[1],0)]); break
        s_+=a
skriv('lykter.json',L)
# --- trær ---
sm=nd.gaussian_filter(np.where(ds>1.2,h,0),.8); f=np.where(sm>9,7,np.where(sm>5,5,3)); mx=np.where(f==7,nd.maximum_filter(sm,7),np.where(f==5,nd.maximum_filter(sm,5),nd.maximum_filter(sm,3)))
t=(sm==mx)&(sm>2.2)&(h>2.8)&(h<30)&(ds>1.8)&(S1>1.0)&(P1>.3)&(op>1.6); jj,ii=np.where(t); tett=nd.uniform_filter((h>3).astype(float),41); ut=[]
for i,j in zip(ii,jj):
    if not(4<i<W-4 and 4<j<H-4): continue
    hh=float(max(h[j,i],sm[j,i])); k=h[max(j-2,0):j+3,max(i-2,0):i+3]; spiss=hh-float(np.median(k)); gran=(spiss>hh*.33 and hh>6) or (tett[j,i]>.45 and rng.random()<.5) or rng.random()<.1
    if tett[j,i]>.6 and rng.random()<.3: continue
    ut.append([*xy(i,j),round(hh*1.04,1),int(gran)])
skriv('traer.json',ut)
# --- parkerte biler (objekter på bilstørrelse utenfor kjørebanen) ---
m=(h>1.05)&(h<2.6)&(ds>1.6)&(S1>.6)&((P1<1)|(S1<9)); lb,n=nd.label(m); C=[]
for q,sl in enumerate(nd.find_objects(lb),1):
    j,i=np.where(lb[sl]==q)
    if not 4<=len(j)<=12: continue
    j=j+sl[0].start;i=i+sl[1].start; c=np.cov(np.stack([i,j]).astype(float)+rng.normal(0,.05,(2,len(i)))); w,v=np.linalg.eigh(c)
    if w[1]<.9 or w[1]>3 or w[0]>.75 or P1[int(j.mean()),int(i.mean())]>1: continue
    C.append([*xy(i.mean(),j.mean()),round(math.atan2(v[1,1],v[0,1]),2)])
for t,p,i in les(f'{RA}/osm.xml')[2]:
    if t.get('amenity')!='parking' or t.get('building') or t.get('parking') in('underground','multi-storey') or len(p)<4 or p[0]!=p[-1]: continue
    g=shapely.Polygon(p)
    if not g.is_valid or g.area<150: continue
    q=np.array(g.minimum_rotated_rectangle.exterior.coords)[:4]; e=q[1]-q[0]; f=q[3]-q[0]
    if np.hypot(*e)<np.hypot(*f): e,f=f,e
    Le,Lf=np.hypot(*e),np.hypot(*f); e/=Le; f/=Lf; fyll=rng.uniform(.18,.5); rad=[2.9]
    while rad[-1]+16<Lf: rad+=[rad[-1]+11.2,rad[-1]+16.2]
    if Lf>17 and Lf-rad[-1]>8: rad.append(Lf-2.9)
    for r in rad:
        for a in np.arange(2,Le-1.5,2.75):
            c=q[0]+e*a+f*r; i_,j_=int(c[0]+W/2),int(H/2-c[1])
            if rng.random()>fyll or not(9<i_<W-9 and 9<j_<H-9) or not g.contains(Point(c).buffer(1.5)) or ds[j_,i_]<3 or S1[j_,i_]<1.2 or any(math.hypot(b[0]-c[0],b[1]+c[1])<2.6 for b in C) or naer(c[0],-c[1],2.2): continue
            C.append([round(float(c[0]+f[0]*rng.normal(0,.2)),1),round(float(-c[1]-f[1]*rng.normal(0,.2)),1),round(float(math.atan2(-f[1],f[0])+(math.pi if rng.random()<.3 else 0)+rng.normal(0,.02)),2)])
skriv('biler.json',C)
# --- skilt fra stedsregisteret (Overture Places) på nærmeste forretningsfasade mot gate ---
from pyproj import Transformer
tr=Transformer.from_crs(4326,25833,always_xy=True); bg=STRtree([g for g,u in BY]); brukt=collections.defaultdict(list); K=[]
SJ={'food_and_beverage_store','restaurant','cafe','casual_eatery','bar','hotel','fashion_and_apparel_store','hardware_home_and_garden_store','electronics_store','department_store','shopping_mall','pharmacy_and_drug_store','bank_or_credit_union','gas_station','auto_dealer','sporting_goods_store','toys_and_games_store','discount_store','movie_theater','books_music_and_video_store','arts_crafts_and_hobby_store','personal_care_and_beauty_store','gym','bakery','museum','art_gallery','library','shopping','convenience_store','music_venue','eating_and_drinking','specialty_store','supermarket','grocery_store'}
stk=[]
for x in pickle.load(open(f'{RA}/place.pkl','rb')):
    nv=x['names']['primary'] if x.get('names') else None
    if not nv or x['confidence']<.8 or x.get('operating_status')=='permanently_closed' or x.get('basic_category') not in SJ or len(nv)>26: continue
    p=shapely.from_wkb(x['geometry']); X_,Y_=tr.transform(p.x,p.y); stk.append((-x['confidence'],nv.replace(' Mo i Rana','').replace(' Mo I Rana','').replace(' AS','').replace(' As','').strip(),X_-461572,Y_-7355040))
sett=set()
for _,nv,x,y in sorted(stk):
    if nv.lower() in sett: continue
    p=Point(x,y); kand=[]
    for k in bg.query(p.buffer(35)):
        g,u=BY[k]
        if u['s'] in(0,4,5) or u['a']<90: continue
        for dl,dd in enumerate(u['d']):
            for rk,(R,Gt) in enumerate(zip(dd['v'],dd['g'])):
                for e,(a,b,gt) in enumerate(zip(R,R[1:]+R[:1],Gt)):
                    Lg=math.hypot(b[0]-a[0],b[1]-a[1])
                    if gt>18 or Lg<4 or min(a[2],b[2])-u['g']<3: continue
                    kand.append((LineString([a[:2],b[:2]]).distance(Point(x,-y))+gt*.6+(0 if g.distance(p)<3 else 15),k,dl,rk,e,a,b,Lg,u))
    if not kand: continue
    kand.sort(key=lambda q:q[0]); wd=min(max(len(nv)*.42+.6,2.2),9)
    for _,k,dl,rk,e,a,b,Lg,u in kand[:6]:
        o=brukt[(k,dl,rk,e)]; w=min(wd,Lg-.8); t_=LineString([a[:2],b[:2]]).project(Point(x,-y)); ok=None
        for off in sorted(np.arange(w/2+.4,Lg-w/2-.3,.7),key=lambda q:abs(q-t_)):
            if all(abs(off-c)>(w+q)/2+.5 for c,q in o): ok=float(off); break
        if ok is None: continue
        o.append((ok,w)); tt=ok/Lg; topp=min(a[2],b[2]); yy=min(u['g']+3.75,topp-.6)
        K.append([nv,round(a[0]+(b[0]-a[0])*tt,2),round(a[1]+(b[1]-a[1])*tt,2),round(yy,2),round(math.atan2(b[1]-a[1],b[0]-a[0]),3),round(w,2)]); sett.add(nv.lower()); break
skriv('skilt.json',K)
try:
    v=np.load(f'{RA}/vidbygg.npy'); X_,Y_=tr.transform(v[:,0],v[:,1]); X_=X_-461572; Y_=Y_-7355040; m=(np.abs(X_)>W/2)|(np.abs(Y_)>H/2); q=np.stack([X_,-Y_],1)[m]; q=q[np.hypot(*q.T)<12000]; q=q[rng.random(len(q))<.55]
    np.round(q).astype('<i2').tofile(f'{UT}/fjernlys.bin'); print('fjernlys',len(q))
except FileNotFoundError: print('uten fjernlys')
print('lykter',len(L),'hvorav fra laser',n0,'| trær',len(ut),'gran',sum(q[3] for q in ut),'| biler',len(C),'| skilt',len(K),[k[0] for k in K][:25],'| svf',s.min().round(2),s.mean().round(2))
