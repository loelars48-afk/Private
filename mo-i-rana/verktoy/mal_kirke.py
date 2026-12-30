"""Maler de tre altermaleriene i Mo kirke til tex/kirke_malerier.webp. Bruk: python mal_kirke.py <ut.webp>
Maleriene er min egen, forenklede tolkning av motivene (Moses med tavlene, himmelfarten, evangelisten Johannes med ørnen). Ingen bildepiksler er kopiert.
Først legges former med drapert stoff, hud og skyer, så males alt over med penselstrøk som følger formene."""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
rng=np.random.default_rng(5); LYS=np.array([-.45,-.62,.64]); LYS/=np.linalg.norm(LYS)
def spline(P,n=14,lukket=True):
    P=np.array(P,float); N=len(P); ut=[]
    for i in range(N if lukket else N-1):
        a,b,c,d=[P[(i+k)%N] if lukket else P[min(N-1,max(0,i+k))] for k in (-1,0,1,2)]; t=np.linspace(0,1,n,endpoint=False)[:,None]
        ut.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t**2+(-a+3*b-3*c+d)*t**3))
    return np.concatenate(ut)
def stoy(h,w,skala,okt=4,strekk=(1,1)):
    s=np.zeros((h,w)); a=1
    for o in range(okt): k=max(1.2,skala/2**o); s+=a*nd.zoom(rng.normal(size=(int(h/k/strekk[1])+4,int(w/k/strekk[0])+4)),(k*strekk[1],k*strekk[0]),order=3)[:h,:w]; a*=.55
    return s/s.std()
class Lerret:
    def __init__(s,w,h): s.w,s.h=w,h; s.A=np.zeros((h,w,3)); s.Y,s.X=np.mgrid[0:h,0:w].astype(float)
    def maske(s,P,rund=True,myk=1.0):
        im=Image.new('L',(s.w*2,s.h*2)); Q=spline(P) if rund else np.array(P,float); ImageDraw.Draw(im).polygon([tuple(q*2) for q in Q],fill=255); m=np.asarray(im.resize((s.w,s.h),Image.BILINEAR))/255.; return nd.gaussian_filter(m,myk)
    def legg(s,m,c): s.A=s.A*(1-m[...,None])+np.asarray(c)*m[...,None]
    def rund(s,m,hoyd,ekstra=0,k=1.0):
        d=nd.distance_transform_edt(m>.5); r=max(4,hoyd); z=np.sqrt(np.clip(1-(1-np.clip(d/r,0,1))**2,0,1))*r+ekstra; gy,gx=np.gradient(nd.gaussian_filter(z,1.2)); n=np.sqrt(gx**2+gy**2+1); return (-gx*LYS[0]-gy*LYS[1]+LYS[2])/n
    def stoff(s,P,farge,retn=1.57,folder=16,dybde=7,hoyd=40,buet=.4,rund=True):
        """Drapert stoff: folder løper i retningen retn (radianer), folder er avstanden mellom dem."""
        m=s.maske(P,rund); ys,xs=np.where(m>.3)
        if not len(ys): return
        y0,y1,x0,x1=max(0,ys.min()-4),min(s.h,ys.max()+5),max(0,xs.min()-4),min(s.w,xs.max()+5); X,Y=s.X[y0:y1,x0:x1],s.Y[y0:y1,x0:x1]; M=m[y0:y1,x0:x1]; h,w=M.shape
        u=(X*np.sin(retn)-Y*np.cos(retn))/folder; v=(X*np.cos(retn)+Y*np.sin(retn)); sk=stoy(h,w,max(20,folder*3),2); f=u+sk*.30+buet*np.sin(v/90)
        z=(np.abs(((f%1)-.5)*2)**1.4+.45*np.abs(((f*1.7+.3)%1-.5)*2)**2)*dybde*(1+.5*stoy(h,w,60,1)); L=s.rund(M,hoyd,z); t=np.clip(L,-.2,1); c=np.asarray(farge,float); t=t[...,None]
        ut=c*(.10+1.05*np.clip(t,0,1)**1.35)+np.clip(t-.72,0,1)*np.array([255,225,180])*.55*(c.mean()/120+.4)+np.clip(.25-t,0,1)*np.array([10,2,-4]); s.A[y0:y1,x0:x1]=s.A[y0:y1,x0:x1]*(1-M[...,None])+np.clip(ut,3,250)*M[...,None]
    def hud(s,P,farge=(214,160,120),hoyd=14,rund=True,m=None):
        m=s.maske(P,rund) if m is None else m; L=np.clip(s.rund(m,hoyd),0,1)[...,None]; c=np.asarray(farge,float); s.legg(m,0*c); s.A+=m[...,None]*(c*(.20+.95*L**1.2)+np.clip(L-.8,0,1)*150)
    def lem(s,P,r,farge=(214,160,120)):
        """Arm eller bein: linje med radius i hvert punkt."""
        Q=spline(P,10,False); R=np.interp(np.linspace(0,1,len(Q)),np.linspace(0,1,len(r)),r); im=Image.new('L',(s.w*2,s.h*2)); d=ImageDraw.Draw(im)
        for (x,y),q in zip(Q,R): d.ellipse([(x-q)*2,(y-q)*2,(x+q)*2,(y+q)*2],fill=255)
        s.hud(None,farge,max(r),m=nd.gaussian_filter(np.asarray(im.resize((s.w,s.h),Image.BILINEAR))/255.,.8))
    def hode(s,x,y,r,vend=0,haar=(48,28,18),skjegg=None,farge=(214,162,124),ned=0,slor=None):
        """vend: -1 venstre til 1 høyre. ned: bøyd hode."""
        e=lambda a,b,rx,ry,t=0:[(x+a*r+np.cos(q)*rx*r*np.cos(t)-np.sin(q)*ry*r*np.sin(t),y+b*r+np.cos(q)*rx*r*np.sin(t)+np.sin(q)*ry*r*np.cos(t)) for q in np.linspace(0,6.283,14,endpoint=False)]
        if slor: s.stoff(e(-.12*vend,.10,1.02,1.32),slor,1.3,r*.45,3,r*.8)
        else: s.stoff(e(-.16*vend,-.10,.92,1.06),haar,1.4,r*.22,2,r*.6)
        s.hud(e(.10*vend,.12+.05*ned,.66,.92,-.15*vend),farge,r*.75)
        if not slor: s.stoff(e(-.05*vend,-.66,.76,.40),haar,1.2,r*.2,2,r*.4)
        X=x+.22*vend*r; Y=y+.10*r
        for q in (-.27,.27): s.legg(s.maske(e(.22*vend+q,.02+.05*ned,.13,.065),True,.7)*.75,(52,28,20)); s.legg(s.maske(e(.22*vend+q,-.12,.17,.045),True,.7)*.5,(70,40,26))
        s.legg(s.maske(e(.32*vend+.02,.26,.07,.20),True,1)*.35,(120,70,48)); s.legg(s.maske(e(.24*vend,.56,.20,.05),True,.8)*.6,(122,48,40))
        if skjegg: s.stoff([(X-.52*r,Y+.30*r),(X-.16*r,Y+.38*r),(X+.18*r,Y+.38*r),(X+.50*r,Y+.28*r),(X+.40*r,Y+.92*r),(X,Y+1.28*r),(X-.40*r,Y+.92*r)],skjegg,1.5,r*.18,2,r*.45); s.legg(s.maske(e(.24*vend,.55,.17,.05),True,.8)*.6,(122,48,40))
    def mal(s,lag=((26,7000,.75),(13,26000,.8),(6,60000,.85),(3.2,60000,.8))):
        """Maler over med penselstrøk, grove først. Fine strøk legges der det skjer mest."""
        K=s.A.copy(); ut=nd.gaussian_filter(K,(9,9,0)); g=nd.gaussian_filter(K.mean(2),2.5); gy,gx=np.gradient(g); gy,gx=nd.gaussian_filter(gy,4),nd.gaussian_filter(gx,4); V=np.arctan2(gx,-gy)+.12*stoy(s.h,s.w,50,2); styr=np.hypot(gx,gy); kant=nd.gaussian_filter(np.abs(K-nd.gaussian_filter(K,(4,4,0))).mean(2),3)
        for b,n,a in lag:
            B=nd.gaussian_filter(K,(b*.35,b*.35,0)); im=Image.fromarray(np.clip(ut,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); y=rng.integers(0,s.h,n); x=rng.integers(0,s.w,n)
            if b<10: ok=kant[y,x]>rng.random(n)*np.percentile(kant,93 if b<5 else 80); y,x=y[ok],x[ok]
            for X,Y in zip(x,y):
                v=V[Y,X] if styr[Y,X]>.12 else .5+.8*np.sin(X/70+Y/110); L=b*(1.1+rng.random()*1.6)/2; c=B[Y,X]*(1+rng.normal()*.055)+rng.normal(size=3)*2.2; dx,dy=np.cos(v)*L,np.sin(v)*L; w=max(1,int(b*(.35+rng.random()*.35))); d.line([(X-dx,Y-dy),(X+dx*.2-dy*.12,Y+dy*.2+dx*.12),(X+dx,Y+dy)],fill=tuple(int(q) for q in np.clip(c,0,255)),width=w,joint='curve')
            N=np.asarray(im).astype(float); ut=ut*(1-a)+N*a
        ut=nd.gaussian_filter(ut,(.6,.6,0)); lys=1+.035*stoy(s.h,s.w,3,2)+.02*stoy(s.h,s.w,2,1,(6,1)); ut=ut*lys[...,None]; r=np.hypot((s.X/s.w-.5)*1.1,(s.Y/s.h-.47)*1.0); ut*=(1-.55*np.clip(r-.28,0,1)**1.2*2)[...,None]; g=ut.mean(2,keepdims=True); ut=g+(ut-g)*.74; ut=255*(np.clip(ut,0,255)/255)**1.12*np.array([1.0,.92,.78])+np.array([8,4,1]); return np.clip(ut,0,255).astype(np.uint8)
def skyer(L,y0,y1,lys,mork,m=1.0,sk=130):
    n=stoy(L.h,L.w,sk,5,(1.5,1)); z=nd.gaussian_filter(n,3)*26; gy,gx=np.gradient(z); t=np.clip(.5+(-gx*LYS[0]-gy*LYS[1])*.55,0,1); w=np.clip((n+.55)*1.1,0,1)*np.clip((L.Y-y0)/70,0,1)*np.clip((y1-L.Y)/80,0,1)*m; L.legg(w,np.asarray(mork)*(1-t[...,None])+np.asarray(lys)*t[...,None])
def himmelfart():
    L=Lerret(832,1280); R=np.hypot((L.X-414)/1.0,(L.Y-250)/1.05); t=np.clip(R/640,0,1)[...,None]; L.A[:]=np.array([232,206,140])*(1-t)**2.2+np.array([92,70,44])*2*t*(1-t)+np.array([40,31,24])*t**1.4
    skyer(L,150,720,(196,164,116),(70,54,40),.85); skyer(L,330,640,(214,186,140),(84,66,50),.7,80); g=np.exp(-(R/120)**2)[...,None]; L.A=L.A*(1-g*.8)+np.array([255,236,176])*g*.8
    # jorda
    n=stoy(1280,832,90,4,(2,1)); m=np.clip((L.Y-720-14*n)/60,0,1); L.legg(m,np.array([52,38,26])[None,None]*(1+.18*n[...,None]))
    # engler i skyene
    for x,y,v in ((165,362,1),(236,330,1),(700,290,-1),(640,322,-1)):
        L.stoff([(x-v*14,y-4),(x-v*78,y-52),(x-v*96,y-14),(x-v*60,y+26),(x-v*16,y+22)],(188,160,120),.4*v,12,4,14); L.hud([(x-20,y+6),(x+4,y-4),(x+26,y+10),(x+20,y+60),(x-6,y+82),(x-26,y+50)],(206,160,116),18); L.lem([(x+v*14,y+18),(x+v*44,y+8),(x+v*62,y-12)],[10,7,5],(206,160,116)); L.hode(x,y-16,23,v,(120,82,44),farge=(214,166,124))
    # Kristus
    L.stoff([(470,318),(560,300),(650,268),(668,300),(610,352),(560,404),(500,440),(470,400)],(206,190,164),.45,20,7,26); L.lem([(376,282),(318,270),(262,262),(214,240)],[21,17,13,8]); L.lem([(456,284),(520,322),(574,356),(622,368)],[21,17,13,8]); L.hud([(366,278),(414,266),(464,278),(458,340),(450,410),(446,450),(380,450),(374,400),(370,340)],(224,176,132),34)
    for P in ([(392,300),(412,306),(436,298)],[(414,320),(415,360),(414,420)],[(388,350),(412,358),(440,350)]): im=Image.new('L',(832,1280)); ImageDraw.Draw(im).line([tuple(q) for q in spline(P,8,False)],fill=255,width=5); L.legg(nd.gaussian_filter(np.asarray(im)/255.,3)*.40,(126,78,50))
    L.lem([(396,520),(402,580),(392,640)],[24,17,9],(210,158,116)); L.lem([(436,520),(446,590),(452,652)],[24,17,9],(206,154,112)); L.stoff([(360,416),(414,430),(468,412),(500,470),(492,540),(470,588),(430,566),(396,596),(368,540),(352,480)],(226,216,196),1.25,17,8,34); L.stoff([(464,420),(510,452),(528,520),(500,560),(476,500)],(218,206,184),1.1,13,7,18); L.hode(414,226,36,-.15,(74,42,22),(86,50,28),(226,176,134))
    # apostlene: bakerste rekke først
    K=lambda x,y,r,c,v=0,sk=None,h=(52,34,24),slor=None,b=2.3,H=170: (L.stoff([(x-r*b*.55,y+r*.8),(x+r*b*.55,y+r*.8),(x+r*b*1.02,y+r*2.6),(x+r*b*1.05,y+H),(x-r*b*1.05,y+H),(x-r*b*1.02,y+r*2.6)],c,1.57+v*.1,r*.55,7,r*1.2), L.hode(x,y,r,v,h,sk,slor=slor))
    for a in ((44,694,27,(70,62,48),1,(90,70,50)),(96,672,27,(108,52,34),1,(60,40,26)),(150,700,27,(74,78,62),1,None),(236,684,28,(96,70,44),1,(120,96,70)),(560,682,27,(88,54,34),-1,(70,48,30)),(622,668,28,(120,74,42),-1,(150,130,104)),(688,664,28,(66,64,72),-1,(64,42,26)),(752,676,28,(110,44,30),-1,(96,74,52)),(800,706,27,(78,66,44),-1,None)): K(*a[:4],a[4],a[5])
    K(60,790,29,(62,84,104),.8,None,(96,60,34),H=260); K(500,772,28,(104,60,40),-.7,(70,44,28),H=220)
    # Maria i blått
    L.stoff([(140,728),(196,716),(232,770),(246,900),(262,1040),(230,1130),(110,1120),(86,1010),(104,860)],(44,60,100),1.5,24,9,46); L.stoff([(150,740),(188,740),(206,860),(196,940),(156,940),(140,850)],(132,46,40),1.55,16,6,22); L.lem([(196,790),(236,782),(258,752)],[13,10,7]); L.hode(170,690,31,.6,slor=(60,76,112))
    # mann i rødt som knekker sammen, og en på kne i grønt og hvitt
    L.stoff([(262,840),(330,822),(384,880),(420,980),(400,1090),(300,1120),(232,1060),(236,930)],(136,44,30),1.2,26,10,50); L.hode(318,800,31,.5,(60,38,24),(66,42,26)); L.lem([(352,868),(392,836),(410,792)],[15,11,7])
    L.stoff([(90,1120),(200,1068),(340,1080),(450,1120),(480,1180),(330,1206),(170,1200),(84,1170)],(112,34,26),.15,24,9,40); L.lem([(420,1130),(486,1146),(540,1150)],[15,11,7],(196,140,102)); L.hode(100,1112,27,-.4,(70,48,30),(80,56,34),ned=1)
    L.stoff([(560,900),(640,868),(716,900),(752,1010),(770,1120),(650,1160),(530,1130),(500,1060),(530,980)],(206,196,170),1.15,27,10,54); L.stoff([(620,856),(690,846),(748,900),(756,1000),(700,1010),(650,940)],(58,86,56),1.2,20,8,36); L.hode(676,828,33,-.7,(66,40,24),(74,46,28)); L.lem([(600,930),(548,900),(512,852)],[16,12,7])
    L.stoff([(430,860),(486,836),(530,900),(536,1010),(470,1060),(410,1000)],(74,54,70),1.4,20,8,36); L.hode(462,822,29,-.3,(120,104,84),(132,116,94))
    return L.mal()
def moses():
    L=Lerret(416,1002); t=np.clip(L.Y/1002,0,1)[...,None]; L.A[:]=np.array([70,74,74])*(1-t)+np.array([48,36,26])*t; skyer(L,-80,330,(120,116,104),(40,42,44),.9,90)
    for P,c in (([(0,250),(70,180),(130,230),(200,150),(270,220),(416,170),(416,420),(0,420)],(62,66,66)),([(230,1002),(250,560),(300,360),(350,250),(416,190),(416,1002)],(72,54,38)),([(0,700),(120,650),(260,700),(416,640),(416,1002),(0,1002)],(62,46,30))): L.stoff(P,c,.9,40,14,60,rund=False)
    im=Image.new('L',(416,1002)); d=ImageDraw.Draw(im); d.line([(250,0),(262,40),(240,70),(272,110),(256,150)],fill=255,width=5); d.line([(262,40),(306,70),(300,96)],fill=200,width=3); e=np.asarray(im)/255.; L.A+=nd.gaussian_filter(e,14)[...,None]*np.array([500,470,340]); L.legg(np.clip(nd.gaussian_filter(e,1.2)*1.4,0,1),(250,240,200))
    L.lem([(158,880),(150,926),(128,944)],[16,13,8]); L.lem([(252,874),(262,914),(288,930)],[16,13,8]); L.stoff([(160,372),(212,356),(268,376),(292,470),(300,640),(312,800),(290,890),(216,906),(142,888),(130,760),(140,560)],(148,44,30),1.55,27,10,62); L.stoff([(232,366),(284,390),(316,480),(330,620),(300,700),(262,640),(236,540),(180,500),(150,470),(190,430)],(52,72,118),1.15,22,10,40); L.stoff([(150,400),(196,380),(206,460),(176,540),(140,520),(128,450)],(48,66,108),1.3,18,8,26)
    L.stoff([(60,330),(76,300),(100,300),(112,330),(116,520),(60,524)],(150,142,126),0,400,2,10,rund=False); L.stoff([(112,326),(128,296),(152,296),(164,326),(166,512),(114,518)],(166,158,140),0,400,2,10,rund=False)
    for x in (70,122):
        for j in range(7): L.legg(L.maske([(x,346+j*22),(x+34,345+j*22),(x+34-j%3*6,350+j*22),(x,351+j*22)],False,.7)*.6,(70,62,52))
    L.lem([(176,448),(150,500),(126,520)],[17,13,9]); L.lem([(262,430),(210,452),(160,420)],[17,13,9]); L.hode(214,306,40,-.5,(70,46,30),(104,76,50)); return L.mal(((22,3000,.75),(11,11000,.8),(5,30000,.85),(3,30000,.8)))
def johannes():
    L=Lerret(416,1002); t=np.clip(L.Y/420,0,1)[...,None]; L.A[:]=np.array([78,104,118])*(1-t)+np.array([206,160,104])*t; skyer(L,-60,330,(178,166,140),(84,94,98),.6,80); L.stoff([(180,330),(260,300),(330,316),(416,290),(416,460),(180,460)],(92,100,96),.2,40,8,30,rund=False)
    n=stoy(1002,416,70,4,(1.6,1)); L.legg(np.clip((L.Y-430-10*n)/40,0,1),np.array([58,46,30])[None,None]*(1+.2*n[...,None])); L.legg(np.clip((90-L.X+30*n)/40,0,1)*.95,np.array([34,30,22])[None,None]*(1+.25*n[...,None])); L.lem([(40,1002),(60,600),(46,300),(90,0)],[40,34,30,26],(66,48,32))
    for _ in range(420): x,y=rng.normal(70,90),rng.normal(70,90); q=rng.random(); L.legg(L.maske([(x-13,y),(x,y-8),(x+13,y),(x,y+8)],True,1)*.7,(30+50*q,40+44*q,24+20*q)) if -10<x<416 and y<330 else None
    # ørnen
    L.stoff([(210,196),(150,150),(60,120),(20,150),(80,190),(150,226),(206,232)],(60,46,36),.35,13,7,18); L.stoff([(224,190),(280,130),(360,100),(400,112),(350,168),(290,214),(236,232)],(72,56,42),-.45,13,7,18); L.stoff([(196,186),(226,170),(252,200),(246,262),(216,290),(196,246)],(82,64,46),1.4,12,5,20); L.hode(232,168,15,.9,(150,132,104),farge=(170,150,118)); L.legg(L.maske([(244,168),(262,174),(246,180)],False,.8),(196,140,50))
    # Johannes sitter med boka
    L.stoff([(40,960),(60,640),(150,600),(300,640),(360,760),(330,930),(200,990)],(58,44,30),.6,40,12,60); L.lem([(262,790),(290,862),(270,908)],[20,14,9]); L.lem([(190,850),(204,900),(180,932)],[20,14,9]); L.stoff([(104,474),(164,452),(214,480),(236,570),(220,660),(130,670),(92,580)],(56,92,60),1.4,21,8,44); L.stoff([(52,560),(110,520),(150,600),(230,630),(300,660),(322,740),(296,850),(236,880),(150,890),(84,800),(46,690)],(206,118,92),.95,30,12,66); L.stoff([(96,470),(130,462),(150,540),(140,640),(84,640),(66,560)],(198,110,86),1.4,20,9,28)
    L.stoff([(226,560),(300,520),(334,560),(262,612)],(222,210,176),0,400,2,8,rund=False); L.stoff([(222,566),(262,614),(262,628),(218,580)],(96,60,36),0,300,1,6,rund=False)
    for j in range(6): L.legg(L.maske([(246+j*11,566-j*7),(262+j*11,584-j*7),(260+j*11,586-j*7),(244+j*11,568-j*7)],False,.7)*.5,(90,74,56))
    L.lem([(204,520),(250,580),(284,566)],[17,13,8]); L.lem([(124,540),(180,610),(232,600)],[17,13,8]); L.hode(154,404,40,.5,(86,52,28),farge=(222,172,134),ned=-.3); return L.mal(((22,3000,.75),(11,11000,.8),(5,30000,.85),(3,30000,.8)))
if __name__=='__main__':
    im=Image.new('RGB',(1664,1280)); im.paste(Image.fromarray(himmelfart()),(0,0)); im.paste(Image.fromarray(moses()),(832,0)); im.paste(Image.fromarray(johannes()),(1248,0)); im.save(sys.argv[1],quality=86,method=6); print(im.size)
