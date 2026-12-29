"""Lager treatlas (farge+alfa og normaler) med 8 vinkler per tre. Gran fra Poly Haven-skann (CC0), bjørk prosedyrisk.
Bruk: python bygg_traer.py <mappe med fir_pos/nor/uv.bin> <utmappe>"""
import sys, math, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
RA,UT=sys.argv[1:3]; CW,CH=256,512; rng=np.random.default_rng(3)
from concurrent.futures import ProcessPoolExecutor
def ferdig(rgb,nor,al,ss):
    """Nedskaler med alfavekting og fyll farge utover kantene så mipmaps ikke blir mørke."""
    h,w=al.shape; f=lambda a:a.reshape(h//ss,ss,w//ss,ss,-1).mean((1,3)); a=f(al[...,None]); c=f(rgb*al[...,None])/np.maximum(a,1e-4); n=f(nor*al[...,None])/np.maximum(a,1e-4)
    m=a[...,0]<.02; i=nd.distance_transform_edt(m,return_distances=False,return_indices=True); return c[tuple(i)],n[tuple(i)],a[...,0]
def gran(slank):
    P=np.fromfile(f'{RA}/fir_pos.bin','<f4').reshape(-1,3); N=np.fromfile(f'{RA}/fir_nor.bin','<f4').reshape(-1,3); U=np.fromfile(f'{RA}/fir_uv.bin','<f4').reshape(-1,2)
    tx=np.asarray(Image.open(f'{RA}/textures/fir_twig_diff.jpg').convert('RGB'),np.float32)/255; H=tx.shape[0]; c=tx[(U[:,1]%1*(H-1)).astype(int),(U[:,0]%1*(H-1)).astype(int)]**2.2
    P=P.copy(); P[:,0]-=P[:,0].mean(); P[:,2]-=P[:,2].mean(); topp=P[:,1].max(); P[:,1]=(P[:,1]-5.2)/(topp-5.2)*topp                                # dra kronen ned mot bakken
    sp=np.clip((topp-P[:,1])/(topp*.3),.03,1)**.75; P[:,0]*=sp; P[:,2]*=sp
    v=.09; q=np.floor((P-P.min(0))/v).astype(int); S=q.max(0)+3; key=q[:,0]*S[1]*S[2]+q[:,1]*S[2]+q[:,2]; occ=np.zeros(S.prod(),bool); occ[key]=True
    fri=(~occ[key+S[2]]).astype(np.float32)*.6+(~occ[key+2*S[2]]).astype(np.float32)*.4
    lump=nd.zoom(rng.random((14,40,14)),(8,8,8),order=1); k=np.minimum((P-P.min(0))/np.ptp(P,0)*(np.array(lump.shape)-1),np.array(lump.shape)-1).astype(int); lp=lump[k[:,0],k[:,1],k[:,2]]
    r=np.hypot(P[:,0],P[:,2]); R=np.interp(P[:,1],np.linspace(0,topp,60),[np.percentile(r[(P[:,1]>=a)&(P[:,1]<a+topp/60)],92) if ((P[:,1]>=a)&(P[:,1]<a+topp/60)).any() else .1 for a in np.linspace(0,topp,60)]); ytre=np.clip(r/np.maximum(R,.05),0,1.2)
    snø=np.clip(fri*(.5+.5*np.clip(N[:,1],0,1))*(.35+1.3*lp)*(.35+.8*ytre)*2.1-.14,0,1)[:,None]
    ao=(.25+.75*np.clip(ytre,0,1)**1.4)[:,None]; c=c*.55*ao*np.array([.8,1,.9]); c=c*(1-snø)+np.array([.86,.9,.96])*(.72+.28*ao)*snø
    ut=np.stack([P[:,0],np.full(len(P),0),P[:,2]],1)/np.maximum(r,.1)[:,None]; N=N*.35+ut*.55+np.array([0,.45,0]); N[:,1]+=snø[:,0]*.5; N/=np.linalg.norm(N,axis=1,keepdims=True)
    ss=2; W,Hh=CW*ss,CH*ss; hoy=topp*1.03; bred=hoy/2/slank; F=[]
    for a in range(8):
        t=a*math.pi/4; ca,sa=math.cos(t),math.sin(t); x=P[:,0]*ca-P[:,2]*sa; z=P[:,0]*sa+P[:,2]*ca; o=np.argsort(z); i=((x/bred+.5)*W).astype(int); j=((1-P[:,1]/hoy)*Hh).astype(int); ok=(i>=0)&(i<W)&(j>=0)&(j<Hh); o=o[ok[o]]
        rgb=np.zeros((Hh,W,3),np.float32); nr=np.zeros((Hh,W,3),np.float32); al=np.zeros((Hh,W),np.float32); b=int((.5)*W); th=max(2,int(.13/bred*W))
        yy=np.arange(Hh)
        for yk in yy: 
            tb=max(1,int(th*yk/Hh)); rgb[yk,b-tb:b+tb]=[.035,.028,.024]; nr[yk,b-tb:b+tb]=[0,0,1]; al[yk,b-tb:b+tb]=1
        nx=N[:,0]*ca-N[:,2]*sa; nz=N[:,0]*sa+N[:,2]*ca; rgb[j[o],i[o]]=c[o]; nr[j[o],i[o]]=np.stack([nx,N[:,1],nz],1)[o]; al[j[o],i[o]]=1
        F.append(ferdig(rgb,nr,al,ss))
    return F
def bjork(seed,bred_f):
    g=np.random.default_rng(seed); L=[]
    def gren(p,d,l,r,niv):
        n=max(2,int(l/(.22 if niv==0 else .35))) if niv<3 else 3; q=np.array(p,float); d=np.array(d,float)
        for s in range(n):
            d=d+g.normal(0,.09+.05*niv,3)+np.array([0,.05 if niv<2 else -.07*(niv-1),0]); d/=np.linalg.norm(d); q2=q+d*l/n; r2=r*(1-.55*(s+1)/n); L.append((q.copy(),q2.copy(),r*(1-.55*s/n),r2,niv)); f=(s+1)/n
            if niv<4:
                ant=(2 if niv==0 else int(g.random()<.8)+int(g.random()<.35)) if (niv>0 or (f>.24 and s%2)) else 0
                for _ in range(ant):
                    u=g.normal(0,1,3); u-=u@d*d; u/=np.linalg.norm(u); v=math.radians(g.uniform(20,46)); dd=d*math.cos(v)+u*math.sin(v); ll=l*(g.uniform(.24,.38) if niv==0 else g.uniform(.38,.62))*(1.15-.65*f if niv==0 else 1); 
                    if ll>.12: gren(q2,dd,ll,max(r2*.55,.006),niv+1)
            q=q2
    gren((0,0,0),(0,1,0),9.2,.115,0); A=np.array([(*a,*b,r,s,n) for a,b,r,s,n in L]); st=A[A[:,8]==0]; hy=st[:,4]; o_=np.argsort(hy)
    for i,j in((0,1),(3,4)):
        for k,q in((0,3),(2,5)): A[:,i+k]-=.85*np.interp(A[:,j],hy[o_],st[o_,q])
    hoy=A[:,[1,4]].max()*1.03; bred=hoy/2/bred_f; ss=3; W,H=CW*ss,CH*ss; F=[]; print('bjørk',len(A),'greiner, høyde',round(hoy,1))
    for a in range(8):
        t=a*math.pi/4; ca,sa=math.cos(t),math.sin(t); im=Image.new('RGB',(W,H)); al=Image.new('L',(W,H)); nm=Image.new('RGB',(W,H),(128,160,230)); d,da,dn=ImageDraw.Draw(im),ImageDraw.Draw(al),ImageDraw.Draw(nm); z=A[:,0]*sa+A[:,2]*ca
        for e in A[np.argsort(z)]:
            x0,x1=e[0]*ca-e[2]*sa,e[3]*ca-e[5]*sa; p=[((x0/bred+.5)*W,(1-e[1]/hoy)*H),((x1/bred+.5)*W,(1-e[4]/hoy)*H)]; w=e[6]*2/bred*W; n=int(e[8]); frost=g.uniform(0,1)
            col=(150,146,140) if n<=1 and e[6]>.03 and g.random()>.16 else (52,46,44) if n==0 else tuple(int(v) for v in (np.array([62,50,46])*(1-frost*.75*(n>1))+np.array([205,212,224])*frost*.75*(n>1)))
            iw=max(1,int(round(w))); d.line(p,fill=col,width=iw); da.line(p,fill=255 if w>.8 else int(90+165*w/.8),width=iw); m=(p[0][0]/W-.5)*2; dn.line(p,fill=(int(128+90*m),int(128+60*(1-p[0][1]/H)),225),width=iw)
        rgb=(np.asarray(im,np.float32)/255)**2.2; f=ferdig(rgb,np.asarray(nm,np.float32)/127.5-1,np.asarray(al,np.float32)/255,ss); F.append((f[0],f[1],np.clip(f[2]*1.9,0,1)))
    return F
def jobb(o): return (gran if o[0]=='g' else bjork)(*o[1:])
with ProcessPoolExecutor(4) as e: rader=list(e.map(jobb,[('g',1.0),('g',1.45),('b',11,1.0),('b',23,1.12)]))
C=np.zeros((CH*4,CW*8,4),np.uint8); M=np.zeros((CH*4,CW*8,3),np.uint8)
for r,F in enumerate(rader):
    for k,(c,n,a) in enumerate(F):
        s=slice(r*CH,(r+1)*CH),slice(k*CW,(k+1)*CW); C[s]=np.concatenate([np.clip(c,0,1)**(1/2.2)*255,a[...,None]*255],-1).round(); M[s]=np.clip(n*127.5+127.5,0,255).round()
Image.fromarray(C).save(f'{UT}/traer.webp',quality=88,method=4,exact=True); Image.fromarray(M).save(f'{UT}/traer_n.webp',quality=82,method=4)
bg=Image.new('RGBA',(CW*8,CH*4),(70,90,130,255)); bg.alpha_composite(Image.fromarray(C)); bg.convert('RGB').save(f'{RA}/traer_test.jpg')
