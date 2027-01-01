# Klipper toglydene fra opptakene på Wikimedia Commons: motor (løkke), vogner (løkke), horn og brems, og bilhornet.
# python bygg_toglyd.py <ffmpeg> <mappe med reagan.ogg, stopp.ogg og vw.ogg> <ut-mappe>
import subprocess,sys,numpy as np
from scipy import signal as sg
FF,INN,UT=sys.argv[1],sys.argv[2]+'/',sys.argv[3]+'/'; SR=44100
les=lambda f: np.frombuffer(subprocess.run([FF,'-v','error','-i',INN+f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
def jevn(a,tid=1.2):   # jevner ut nivået over tid, så løkka ikke pumper
    n=int(tid*SR); e=np.sqrt(sg.fftconvolve(np.pad(a**2,n,'reflect'),sg.windows.hann(2*n)/n,'same')[n:-n].clip(1e-12)); return a/e
def skjot(L,x):   # kryssblender biter med x sekunder overgang
    n=int(x*SR); w=np.sin(np.linspace(0,np.pi/2,n)); u=L[0].copy()
    for b in L[1:]: u[-n:]=u[-n:]*w[::-1]+b[:n]*w; u=np.r_[u,b[n:]]
    return u
def lokke(a,x):   # slutten går over i begynnelsen
    n=int(x*SR); w=np.sin(np.linspace(0,np.pi/2,n)); u=a[:-n].copy(); u[:n]=u[:n]*w+a[-n:]*w[::-1]; return u
hp=lambda a,f: sg.sosfiltfilt(sg.butter(4,f,'hp',fs=SR,output='sos'),a); lp=lambda a,f: sg.sosfiltfilt(sg.butter(4,f,'lp',fs=SR,output='sos'),a)
def ut(a,navn,db,kb='96k',pad=0):
    if pad: a=np.r_[a[-int(pad*SR):],a,a[:int(pad*SR)]]
    a=a/np.sqrt((a**2).mean())*10**(db/20); pk=np.abs(a).max(); a=np.tanh(a*1.05)/1.05 if pk>.9 else a
    subprocess.run([FF,'-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-map_metadata','-1','-b:a',kb,UT+navn],input=a.astype(np.float32).tobytes(),check=True); import os; print(navn,round(len(a)/SR,2),'s',os.path.getsize(UT+navn)//1024,'KB topp',round(float(np.abs(a).max()),2))
R=les('reagan.ogg'); k=lambda a,b: R[int(a*SR):int(b*SR)]
m=lokke(skjot([jevn(hp(k(28.6,37.2),45)),jevn(hp(k(41.6,46.9),45),.8)],1.2),1.2); ut(m,'tog_motor.mp3',-15,pad=.2); print('motor løkke .2 –',round(.2+len(m)/SR,3))
v=lokke(jevn(hp(k(59,82),70),1.5),1.5); ut(v,'tog_vogner.mp3',-17,pad=.2); print('vogner løkke .2 –',round(.2+len(v)/SR,3))
h=hp(hp(k(37.75,41.35),300),300); n=int(.03*SR); h[:n]*=np.linspace(0,1,n); n=int(.35*SR); h[-n:]*=np.linspace(1,0,n)**1.5; ut(h,'tog_horn.mp3',-13)
T=les('stopp.ogg'); b=hp(T[int(13*SR):int(33.5*SR)],60); n=int(1.5*SR); b[:n]*=np.linspace(0,1,n); b[-n:]*=np.linspace(1,0,n); ut(b,'tog_brems.mp3',-17)

H=les('vw.ogg')[int(4.34*SR):int(6.36*SR)]; H=hp(H,180); n=int(.01*SR); H[:n]*=np.linspace(0,1,n); n=int(.12*SR); H[-n:]*=np.linspace(1,0,n); ut(H,'horn.mp3',-14)
