"""Steg 2: bygningsomriss (Overture/OSM) + laserdata -> vegger og takflater med riktig høyde og takform.
Bruk: python bygg_bygninger.py <rådatamappe> <utmappe>"""
import sys, json, pickle, math, warnings, collections, numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import split, transform, unary_union
from shapely.strtree import STRtree
from pyproj import Transformer
from concurrent.futures import ProcessPoolExecutor
warnings.filterwarnings('ignore')
RA,UT=sys.argv[1:3]; OX,OY=461572,7355040; W,H=2560,2304
D=np.load(f'{RA}/dom.npy'); T=np.load(f'{RA}/dtm.npy'); F=np.load(f'{RA}/felt.npz'); S=F['S']; Sg=np.minimum(F['Sg'],F['Sp']); RS=W/S.shape[1]
tr=Transformer.from_crs(4326,25833,always_xy=True)
def px(g):
    if g.is_empty: return None
    x0,y0,x1,y1=g.bounds; i0,i1=int(x0+W/2),int(x1+W/2)+1; j0,j1=int(H/2-y1),int(H/2-y0)+1
    i,j=np.meshgrid(np.arange(max(i0,0),min(i1+1,W)),np.arange(max(j0,0),min(j1+1,H)))
    if not i.size: return None
    x=i.ravel()-W/2+.5; y=H/2-j.ravel()-.5; m=shapely.contains_xy(g,x,y); return x[m],y[m],i.ravel()[m],j.ravel()[m]
def akse(g):
    c=np.array(g.minimum_rotated_rectangle.exterior.coords); e=np.diff(c,axis=0); k=np.argmax(np.hypot(*e.T)); a=math.atan2(e[k][1],e[k][0]); return a
def rob(r): return math.sqrt(np.mean(np.clip(np.abs(r),0,1.6)**2))
def lsq(A,z):
    w=np.ones(len(z))
    for _ in range(3):
        c=np.linalg.lstsq(A*w[:,None],z*w,rcond=None)[0]; w=1/np.sqrt(1+(np.abs(z-A@c)/.4)**2)
    return c
def tilpass(g,ang):
    q=None
    for b in(-.9,-.4,0):
        q=px(g.buffer(b))
        if q is not None and len(q[0])>=6: break
    if q is None or len(q[0])<3: return None
    x,y,i,j=q; z=D[j,i]
    m=float(np.median(z)); best=(rob(z-m),'flat',(m,)); rf=best[0]
    if len(z)>=8:
        for a in(ang,ang+math.pi/2):
            n=np.array([-math.sin(a),math.cos(a)]); v=x*n[0]+y*n[1]; lo,hi=v.min(),v.max()
            if hi-lo<2.5: continue
            for f in(.5,.4,.6,.32,.68):
                p=lo+(hi-lo)*f; c=lsq(np.stack([np.ones_like(v),-np.abs(v-p)],1),z)
                if not .12<c[1]<1.9: continue
                e=rob(z-(c[0]-c[1]*np.abs(v-p)))+(0 if f==.5 else .05)
                if e<best[0]-.06: best=(e,'sal',(float(c[0]),float(c[1]),float(n[0]),float(n[1]),float(p)))
        c=lsq(np.stack([np.ones_like(x),x-x.mean(),y-y.mean()],1),z); s=math.hypot(c[1],c[2])
        if .06<s<.8:
            e=rob(z-(c[0]+c[1]*(x-x.mean())+c[2]*(y-y.mean())))+.08
            if e<best[0]-.05: best=(e,'pult',(float(c[0]),float(c[1]),float(c[2]),float(x.mean()),float(y.mean())))
    if best[1]!='flat' and rf<.28: best=(rf,'flat',(m,))
    return best+(len(z),)
def kutt(g,ang):
    c=g.centroid; L=300; co=np.array(g.exterior.coords[:-1]); K=[]
    for a in(ang,ang+math.pi/2):
        d=np.array([math.cos(a),math.sin(a)]); n=np.array([-d[1],d[0]]); v=co@n; lo,hi=v.min(),v.max(); ks=set(np.round(lo+(hi-lo)*np.array([.2,.3,.4,.5,.6,.7,.8]),1))
        ks|={round(float(q),1) for q in v if lo+2.5<q<hi-2.5}
        for q in ks:
            if lo+2.5<q<hi-2.5: K.append((n,q,d))
    return K[:34]
def del_opp(g,ang,dyp=0):
    b=tilpass(g,ang)
    if b is None: return []
    if b[0]<.55 or g.area<45 or dyp>=4: return [(g,b)]
    top=None
    for n,q,d in kutt(g,ang):
        l=LineString([n*q-d*6000,n*q+d*6000])
        try: G=[x for x in split(g,l).geoms if x.area>6]
        except Exception: continue
        if len(G)<2: continue
        fs=[tilpass(x,ang) for x in G]
        if any(f is None for f in fs): continue
        e=math.sqrt(sum(f[0]**2*f[3] for f in fs)/sum(f[3] for f in fs))+.03*len(G)
        if top is None or e<top[0]: top=(e,G)
    if top and top[0]<b[0]*.82: return [r for x in top[1] for r in del_opp(x,ang,dyp+1)]
    return [(g,b)]
def yf(k,p):
    if k=='flat': return lambda x,y:p[0]
    if k=='sal': return lambda x,y:p[0]-p[1]*abs(x*p[2]+y*p[3]-p[4])
    return lambda x,y:p[0]+p[1]*(x-p[3])+p[2]*(y-p[4])
def r2(v): return round(float(v),2)
def smp(A,x,y,r): 
    i=int((x+W/2)/r); j=int((H/2-y)/r); return float(A[j,i]) if 0<=i<A.shape[1] and 0<=j<A.shape[0] else 99.
def bygg(a):
    g,kl,et,navn=a; ang=akse(g); ut=[]
    q=[(x,y) for x,y in g.exterior.coords]; bz=[smp(T,x,y,1) for x,y in q]; b0=min(bz)-.4; gulv=float(np.median(bz))
    D_=del_opp(g,ang)
    for d,(e,k,p,n) in D_:
        f=yf(k,p); c=d.representative_point(); 
        if k=='flat' and p[0]-gulv<1.9: continue
        if k!='flat':                                    # rimelig gesims
            m=min(f(x,y) for x,y in d.exterior.coords)
            if m-gulv<1.6: 
                z=max(f(c.x,c.y),gulv+2.4); f0=f; lav=gulv+1.9; f=(lambda x,y,f0=f0,lav=lav:max(f0(x,y),lav))
        d2=d.simplify(.12)
        d=d2 if d2.is_valid and d2.geom_type=='Polygon' else d
        li=None
        if k=='sal': dx,dy=p[3],-p[2]; li=LineString([(p[2]*p[4]-dx*6000,p[3]*p[4]-dy*6000),(p[2]*p[4]+dx*6000,p[3]*p[4]+dy*6000)])
        vegger=[]
        for ring in [shapely.geometry.polygon.orient(d).exterior]+list(shapely.geometry.polygon.orient(d).interiors):
            co=list(ring.coords); R=[]
            for (ax,ay),(bx,by) in zip(co[:-1],co[1:]):
                R.append((ax,ay))
                if li is not None:
                    va=ax*p[2]+ay*p[3]-p[4]; vb=bx*p[2]+by*p[3]-p[4]
                    if va*vb<0 and abs(va)>.05 and abs(vb)>.05: t=va/(va-vb); R.append((ax+(bx-ax)*t,ay+(by-ay)*t))
            vegger.append([[r2(x),r2(-y),r2(f(x,y)+(.32 if k=='flat' else 0))] for x,y in R])
        o=d.buffer(.45 if k!='flat' and d.area<900 else .0,join_style=2) if k!='flat' else d
        if k!='flat' and len(D_)>1: o=d.buffer(.25,join_style=2)
        G=[o]
        if li is not None:
            try: G=[x for x in split(o,li).geoms if x.geom_type=='Polygon']
            except Exception: pass
        tak=[]
        for x in G:
            x=shapely.geometry.polygon.orient(x); tak.append([[[r2(u),r2(-v),r2(f(u,v))] for u,v in r.coords[:-1]] for r in [x.exterior]+list(x.interiors)])
        ut.append((d,k,vegger,tak,f,p))
    if not ut: return None
    Hm=max(p[0] for *_,p in ut)-gulv; A=g.area
    # stil: 0 trehus 1 blokk 2 forretning/kontor 3 industri/lager 4 garasje 5 kirke 6 skole/offentlig 7 bod
    st={'house':0,'detached':0,'semidetached_house':0,'terrace':0,'residential':0,'cabin':0,'farm':0,'apartments':1,'dormitory':1,'retail':2,'commercial':2,'office':2,'hotel':2,'supermarket':2,'kiosk':2,'warehouse':3,'industrial':3,'manufacture':3,'service':3,'hangar':3,'garage':4,'garages':4,'carport':4,'shed':4,'church':5,'religious':6,'school':6,'kindergarten':6,'civic':6,'public':6,'hospital':6,'government':6,'sports_centre':6,'sports_hall':6}.get(kl)
    if st is None: st=4 if A<55 and Hm<4.5 else 0 if A<260 and Hm<11 else 3 if A>900 else 1 if Hm>8 else 2
    if navn and 'kirke' in navn.lower(): st=5
    if st==0 and (Hm>12.5 or A>420): st=1
    if kl=='service' and A<60: st=4
    et=et or max(1,round((Hm-(1.2 if ut[0][1]!='flat' else 0))/(3.6 if st==2 else 3.0)))
    B=[]
    for d,k,v,t,f,p in ut:
        gate=[]
        for R in v:
            gt=[]
            for a_,b_ in zip(R,R[1:]+R[:1]):
                mx,my=(a_[0]+b_[0])/2,-(a_[1]+b_[1])/2; dx,dy=b_[0]-a_[0],-(b_[1]-a_[1]); L=math.hypot(dx,dy) or 1; nx,ny=dy/L,-dx/L
                m=99
                for s in(1.5,4,8): m=min(m,smp(S,mx+nx*s,my+ny*s,RS)+s,smp(Sg,mx+nx*s,my+ny*s,RS)+s+1)
                inne=smp(D-T if False else D,mx+nx*1.6,my+ny*1.6,1)-smp(T,mx+nx*1.6,my+ny*1.6,1)
                gt.append(round(min(m,99),1) if inne<2.2 else 99)
            gate.append(gt)
        ek=[]
        if k=='flat' and d.area>150:                     # ventilasjonsbokser o.l. på tak
            q=px(d.buffer(-1.5))
            if q is not None and len(q[0])>30:
                from scipy import ndimage as nd
                x,y,i,j=q; i0,j0=i.min(),j.min(); M=np.zeros((j.max()-j0+1,i.max()-i0+1),bool); zz=D[j,i]-p[0]; M[j-j0,i-i0]=(zz>.9)&(zz<7); lb,nl=nd.label(M)
                for q_ in range(1,min(nl,40)+1):
                    jj,ii=np.where(lb==q_)
                    if len(jj)<4: continue
                    hb=float(np.median(D[jj+j0,ii+i0]-p[0])); r=shapely.MultiPoint([(a+i0-W/2+.5,H/2-(b+j0)-.5) for a,b in zip(ii,jj)]).buffer(.4).minimum_rotated_rectangle
                    if r.area>600: continue
                    ek.append([[r2(a),r2(-b)] for a,b in shapely.geometry.polygon.orient(r).exterior.coords[:-1]]+[r2(hb)])
        B.append(dict(k={'flat':0,'sal':1,'pult':2}[k],v=v,t=t,g=gate,**({'e':ek} if ek else {})))
    c=g.centroid; return dict(s=st,n=int(et),b=r2(b0),g=r2(gulv),c=[r2(c.x),r2(-c.y)],a=round(A),d=B,**({'navn':navn} if navn else {}))
if __name__=='__main__':
    bb=box(-W/2+12,-H/2+12,W/2-12,H/2-12); J=[]
    for x in pickle.load(open(f'{RA}/building.pkl','rb')):
        g=shapely.from_wkb(x['geometry']); g=transform(lambda a,b:tr.transform(a,b),g); g=shapely.affinity.translate(g,-OX,-OY)
        for q in (g.geoms if g.geom_type=='MultiPolygon' else [g]):
            if q.area<9 or not bb.contains(q) or not q.is_valid: continue
            J.append((q,x.get('class') or x.get('subtype'),x.get('num_floors'),(x['names'] or {}).get('primary') if x.get('names') else None))
    with ProcessPoolExecutor() as e: U=[u for u in e.map(bygg,J,chunksize=20)]
    ok=[u for u in U if u]; open(f'{UT}/bygg.json','w').write('[\n'+',\n'.join(json.dumps(u,ensure_ascii=False,separators=(',',':')) for u in ok)+'\n]')
    pickle.dump([(j[0],u) for j,u in zip(J,U) if u],open(f'{RA}/bygg.pkl','wb'))
    print(len(J),'omriss ->',len(ok),'bygg; deler',sum(len(u['d']) for u in ok),'tak',collections.Counter(d['k'] for u in ok for d in u['d']),'stil',collections.Counter(u['s'] for u in ok),'takbokser',sum(len(d.get('e',[])) for u in ok for d in u['d']))
