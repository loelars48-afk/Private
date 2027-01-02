"""Klipper musikken og lydene til festen på Rana FK-huset.
python bygg_festlyd.py <ffmpeg> <mappe med MaltShopBop.mp3 og SockHop.mp3> <mappe med Gregor Quendels publikumslyder> <rot til spillet> <2-76408-C-22.wav>
Dansen: takt 54 og ut av Malt Shop Bop (146 slag i minuttet). Fila starter med 0,25 s stillhet, så første slag ligger på 0,250 s."""
import subprocess,sys,glob,os,numpy as np
from scipy import signal as sg
FF,LAAT,FOLK,ROT,KLAPP=sys.argv[1:6]; SR=44100
def les(f,k=2): return np.frombuffer(subprocess.run([FF,'-v','error','-i',f,'-ac',str(k),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float).reshape(-1,k)
def ut(a,fil,kb,db=None,topp=.89):
    if a.ndim==1: a=a[:,None]
    if db is not None: a=a/np.sqrt((a**2).mean())*10**(db/20)
    pk=np.abs(a).max()
    if pk>topp: a=np.tanh(a/topp*1.0)*topp/np.tanh(max(1,pk/topp))*1.0 if pk<topp*1.9 else a*topp/pk
    subprocess.run([FF,'-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(a.shape[1]),'-i','-','-map_metadata','-1','-b:a',kb,os.path.join(ROT,fil)],input=a.astype(np.float32).tobytes(),check=True)
    print(fil,round(len(a)/SR,3),'s',os.path.getsize(os.path.join(ROT,fil))//1024,'KB topp',round(float(np.abs(a).max()),2),'rms',round(20*np.log10(np.sqrt((a**2).mean())),1))
def ton(a,inn=0,ute=0):
    a=a.copy(); n=int(inn*SR); m=int(ute*SR)
    if n: a[:n]*=np.linspace(0,1,n)[:,None]
    if m: a[-m:]*=(np.linspace(1,0,m)**1.6)[:,None]
    return a
def lokke(a,x):
    n=int(x*SR); w=np.sin(np.linspace(0,np.pi/2,n))[:,None]; u=a[:-n].copy(); u[:n]=u[:n]*w+a[-n:]*w[::-1]; return u
k=lambda a,s,e: a[int(s*SR):int(e*SR)]
# --- dansen
M=les(LAAT+'/MaltShopBop.mp3'); T=60/146; s=.026+54*4*T-.004; d=ton(k(M,s,161.2),.003,2.5); ut(np.r_[np.zeros((int(.246*SR),2)),d],'musikk/dans.mp3','160k',-15.5)
# --- musikken på festen går i løkke: hele takter av Sock Hop (124 slag i minuttet)
H=les(LAAT+'/SockHop.mp3'); T2=60/124; ut(ton(k(H,.02,.026+80*4*T2+1.4),.003,1.4),'musikk/fest.mp3','128k',-17)
# --- det som høres ute gjennom veggen: bass og litt mellomtone, i løkke på åtte takter fra .2 s
a=k(H,.026+48*4*T2,.026+56*4*T2+.02).mean(1); L=int(round(32*T2*SR)); a=a[:L]; z=np.r_[a,a,a]; lp=lambda x,f,n: sg.sosfilt(sg.butter(n,f,'lp',fs=SR,output='sos'),x); z=lp(z,170,3)+.10*lp(sg.sosfilt(sg.butter(2,500,'hp',fs=SR,output='sos'),z),1400,2); a=z[L:2*L]; p=int(.2*SR); ut(np.r_[a[-p:],a,a[:p]],'lyd/fest_ute.mp3','80k',-15); print('løkke .2 –',round(.2+L/SR,4))
# --- gjestene
F=lambda n: les(glob.glob(FOLK+f'/**/*- {n:02d} -*.mp3',recursive=True)[0],1)
p7=F(10); b=lokke(k(p7,6,22),1.5); p=int(.2*SR); ut(np.r_[b[-p:],b,b[:p]],'lyd/prat.mp3','80k',-19); print('prat løkke .2 –',round(.2+len(b)/SR,3))
ut(ton(k(F(5),1.2,4.6),.05,1.6),'lyd/jubel1.mp3','80k',-17); ut(ton(k(F(4),.3,8.3),.05,3.2),'lyd/jubel2.mp3','96k',-16)
# --- taktklapp: ni ulike klapp av én person lagt oppå hverandre med små forskjeller, i tre utgaver à .6 s
C=les(KLAPP,1)[:,0]; C=sg.sosfilt(sg.butter(2,250,'hp',fs=SR,output='sos'),C); T0=[.24,.42,.61,.80,1.38,1.80,2.17,2.96]; E=[]
for t in T0:
    b=C[int((t-.05)*SR):int((t+.16)*SR)]; i=np.argmax(np.abs(b)>.35*np.abs(b).max()); b=b[max(0,i-60):i+int(.15*SR)]; E.append(b/np.abs(b).max()*np.linspace(1,0,len(b))**.7)
R=np.random.default_rng(5); K=np.zeros((int(1.8*SR),2))
for v in range(3):
    for j in range(9):
        b=E[R.integers(len(E))]; f=R.uniform(.82,1.2); b=np.interp(np.arange(0,len(b)-1,f),np.arange(len(b)),b); t=int((v*.6+.02+abs(R.normal(0,.011)))*SR); g=R.uniform(.35,1); pan=R.uniform(.15,.85); K[t:t+len(b),0]+=b*g*(1-pan); K[t:t+len(b),1]+=b*g*pan
ut(K,'lyd/klapp.mp3','96k',None,.8)
