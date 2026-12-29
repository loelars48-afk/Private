"""Steg 1: OSM-veier + Kartverkets terreng -> avstandskart (SDF), høydekart og veigraf.
Bruk: python bygg_veier.py <rådatamappe> <utmappe>"""
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import linemerge
from osmlib import les
RA,UT=sys.argv[1:3]
W,H=2560,2304; N=4096; R=W/N; NH=round(H/R)            # meter, piksler, m/piksel
P,nt,ways=les(f'{RA}/osm.xml')
X0,Y1=-W/2,H/2                                          # nordvestre hjørne (øst, nord)
BR={'trunk':8.5,'trunk_link':5.5,'primary':8,'secondary':7.5,'tertiary':7,'unclassified':6.5,'residential':5.6,'living_street':5,'service':4,'track':3}
TR={'trunk':1,'trunk_link':.95,'primary':.95,'secondary':.85,'tertiary':.78,'unclassified':.65,'residential':.42,'living_street':.4,'service':.2,'track':.1}
def bredde(t):
    h=t['highway']; w=BR[h]
    if t.get('width'):
        try: return float(t['width'].split()[0])
        except ValueError: pass
    if t.get('oneway')=='yes' and h in('trunk','primary','tertiary','unclassified','residential'): w=min(w,5.2) if t.get('lanes')!='2' else 7.5
    if t.get('lanes') and h!='service':
        try: w=max(w,3.3*int(t['lanes'])+.6)
        except ValueError: pass
    if h=='service' and t.get('service')=='parking_aisle': w=5.5
    if h=='service' and t.get('service')=='driveway': w=3.2
    return w
def tun(t): return t.get('tunnel') in('yes','building_passage') and t.get('highway')!='residential'
bil=[]; gang=[]; plass=[]; park=[]; bro=[]; graf=[]
for t,p,i in ways:
    h=t.get('highway')
    if len(p)<2: continue
    if h in BR and not tun(t) and t.get('area')!='yes':
        w=bredde(t); o=(h,t.get('name',''),round(w,1),TR[h],LineString(p),t)
        if t.get('bridge') and h!='service' and i: bro.append(o)
        bil.append(o)
    elif h in('footway','cycleway','path','pedestrian') and not t.get('tunnel'):
        if (t.get('area')=='yes' or (h=='pedestrian' and p[0]==p[-1])) and len(p)>3: plass.append(Polygon(p))
        elif not t.get('bridge'): gang.append((1.6 if h in('cycleway','pedestrian') else 1.2 if h=='footway' else .7,LineString(p)))
    if t.get('amenity') in('parking','fuel') and len(p)>3 and p[0]==p[-1] and not t.get('building') and t.get('parking') not in('underground','multi-storey'): park.append(Polygon(p))
    if t.get('area:highway') and len(p)>3: plass.append(Polygon(p))
FAR=99.
def felt(linjer,rekke=14):
    """Analytisk avstand til linjer. Gir (avstand til senterlinje, kant-SDF, trafikk)."""
    C=np.full((NH,N),FAR,np.float32); S=np.full((NH,N),FAR,np.float32); T=np.zeros((NH,N),np.float32)
    for w,tr,l in linjer:
        co=np.array(l.coords); x0,y0=co.min(0)-rekke-w/2; x1,y1=co.max(0)+rekke+w/2
        a,b=max(0,int((x0-X0)/R)),min(N,int((x1-X0)/R)+1); c,d=max(0,int((Y1-y1)/R)),min(NH,int((Y1-y0)/R)+1)
        if a>=b or c>=d: continue
        D=np.full((d-c,b-a),FAR,np.float32)
        for (ax,ay),(bx,by) in zip(co[:-1],co[1:]):
            m=rekke+w/2
            i0,i1=max(a,int((min(ax,bx)-m-X0)/R)),min(b,int((max(ax,bx)+m-X0)/R)+1); j0,j1=max(c,int((Y1-max(ay,by)-m)/R)),min(d,int((Y1-min(ay,by)+m)/R)+1)
            if i0>=i1 or j0>=j1: continue
            px=X0+(np.arange(i0,i1)+.5)*R-ax; py=(Y1-(np.arange(j0,j1)+.5)*R-ay)[:,None]
            vx,vy=bx-ax,by-ay; L=vx*vx+vy*vy
            if L<1e-6: continue
            u=np.clip((px*vx+py*vy)/L,0,1); q=np.hypot(px-u*vx,py-u*vy).astype(np.float32)
            v=D[j0-c:j1-c,i0-a:i1-a]; np.minimum(v,q,out=v)
        e=D-w/2; s=S[c:d,a:b]; k=2.4
        h_=np.clip(.5+.5*(s-e)/k,0,1); ny=np.where((s<FAR-1)&(e<FAR-1),s*(1-h_)+e*h_-k*h_*(1-h_)*(s<6)*(e<6),np.minimum(s,e))
        t=T[c:d,a:b]; t[...]=np.where(e<s,tr,t); S[c:d,a:b]=ny; cc=C[c:d,a:b]; np.minimum(cc,D,out=cc)
    return C,S,T
def slaa(L,key):
    g={}
    for o in L: g.setdefault(key(o),[]).append(o)
    ut=[]
    for k,v in g.items():
        m=linemerge([o[4] for o in v]) if len(v)>1 else v[0][4]
        for l in (m.geoms if hasattr(m,'geoms') else [m]): ut.append((k,l))
    return ut
# broer håndteres som egne dekker, men tas også med i flatekartet der terrenget bærer dem
over={'Tungtransportveien','Mobekkbrua'}
bk=[o for o in bil if not(o[5].get('bridge') and o[1] in over)]
mk=slaa(bk,lambda o:(o[2],o[3])); C,S,T=felt([(k[0],k[1],l) for k,l in mk])
print('bilveier',len(bil),'sammenslått',len(mk))
def poly(L,ut=0):
    im=Image.new('L',(N,NH)); d=ImageDraw.Draw(im)
    for p in L:
        p=p.buffer(ut)
        for g in (p.geoms if hasattr(p,'geoms') else [p]):
            if g.is_empty: continue
            d.polygon([((x-X0)/R-.5,(Y1-y)/R-.5) for x,y in g.exterior.coords],fill=1)
            for r in g.interiors: d.polygon([((x-X0)/R-.5,(Y1-y)/R-.5) for x,y in r.coords],fill=0)
    m=np.array(im,bool); return ((nd.distance_transform_edt(~m)-nd.distance_transform_edt(m))*R).astype(np.float32),m
Sp,_=poly(park); Spl,_=poly(plass)
_,Sg,_=felt([(2*w,0,l) for w,l in gang],8)
fort=[(k[0]+4.4,0,l) for k,l in slaa([o for o in bk if o[0] in('tertiary','unclassified','residential','living_street') and not o[5].get('sidewalk')=='no' and (o[0]=='tertiary' or -620<o[4].centroid.x<250 and -620<o[4].centroid.y<250)],lambda o:(o[2],))]
_,Sf,_=felt(fort,8); Sg=np.minimum(np.minimum(Sg,Spl),Sf)
np.savez(f'{RA}/felt.npz',S=S[::2,::2],Sp=Sp[::2,::2],Sg=Sg[::2,::2],T=T[::2,::2])
q=lambda a,m:np.clip(np.round((a/m*.5+.5)*255),0,255).astype(np.uint8)
A=np.stack([q(S,8),np.clip(C/12*255,0,255).astype(np.uint8),(nd.gaussian_filter(T,2)*255).astype(np.uint8)],-1)
Image.fromarray(A).save(f'{UT}/vei.webp',lossless=True,quality=60,method=3)
np.save(f'{RA}/Sg.npy',Sg); np.save(f'{RA}/Sp.npy',Sp)
# --- terreng ---
D=np.load(f'{RA}/dtm.npy'); DO=np.load(f'{RA}/dom.npy')
hav=nd.label(nd.gaussian_filter(D,1)<.42)[0]; stor=np.bincount(hav.ravel()); stor[0]=0; hv=np.isin(hav,np.where(stor>1500)[0])
s1=nd.zoom(S,(H/NH,W/N),order=1)[:H,:W]; vekt=nd.gaussian_filter((s1<1).astype(np.float32),1.5)
T1=nd.gaussian_filter(D,.7); T1=T1*(1-vekt)+nd.gaussian_filter(D,3)*vekt
dyp=nd.distance_transform_edt(hv); T1=np.where(hv,-np.minimum(dyp*.35,4),np.maximum(T1,.5))
T2=T1.reshape(H//2,2,W//2,2).mean((1,3)); u=np.clip(np.round((T2+10)*100),0,65535).astype(np.uint16)
def h16(a,n): a.astype('<u2').tofile(n)
h16(u,f'{UT}/hoyde2m.bin'); np.save(f'{RA}/T2.npy',T2)
for navn,sig in(('mellom',.6),('fjern',.6)):
    a=np.load(f'{RA}/{navn}.npy'); a=np.where(np.abs(a)>3000,0,a); hv2=a<.6; a=np.where(hv2,-np.minimum(nd.distance_transform_edt(hv2)*8,40),nd.gaussian_filter(a,sig)+.3)
    h16(np.clip(np.round((a+50)*20),0,65535).astype(np.uint16),f'{UT}/hoyde_{navn}.bin')
# --- broer: høydeprofil fra overflatemodellen (DOM) ---
def dom(x,y,k=1):
    i=int(x-X0);j=int(Y1-y); v=DO[max(j-k,0):j+k+1,max(i-k,0):i+k+1]; return float(np.median(v)) if v.size else 0
B=[]
for o in bro:
    if o[1] not in over: continue
    l=o[4]; n=max(2,int(l.length/4)); pk=[l.interpolate(l.length*i/n) for i in range(n+1)]; z=np.array([dom(p.x,p.y) for p in pk])
    if l.length>8: z=nd.median_filter(z,5,mode='nearest'); z=nd.gaussian_filter1d(z,1.5,mode='nearest')
    B.append(dict(navn=o[1],b=o[2]+1,p=[[round(p.x,2),round(-p.y,2),round(float(q)+.03,2)] for p,q in zip(pk,z)])); print('bro',o[1],z.round(1).tolist())
V=[[o[1],o[0],o[2],[[round(x,1),round(-y,1)] for x,y in o[4].simplify(.25).coords]] for o in bil]
SK=[[round(x,1),round(-y,1)] for t,p,i in ways if t.get('railway')=='rail' for x,y in p]
SP=[[[round(x,1),round(-y,1)] for x,y in LineString(p).simplify(.1).coords] for t,p,i in ways if t.get('railway')=='rail' and not t.get('tunnel') and len(p)>1]
def linjer(L): return '[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in L)+'\n]'
open(f'{UT}/veier.json','w').write(linjer(V)); open(f'{UT}/broer.json','w').write(linjer(B)); open(f'{UT}/spor.json','w').write(linjer(SP))
print('hav-andel',hv.mean().round(3),'spor',len(SP),'parkering',len(park),'plasser',len(plass))
