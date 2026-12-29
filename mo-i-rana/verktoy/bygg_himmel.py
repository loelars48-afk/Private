"""Lager blåtime-himmel fra et foto (Poly Haven HDRI, CC0). Bruk: python bygg_himmel.py inn.hdr ut.jpg"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
def les_hdr(f):
    b=open(f,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); h,w=[int(x) for x in b[i:j].split()[1::2]]; p=j+1; B=np.frombuffer(b,np.uint8); o=np.zeros((h//2+40,w,4),np.uint8)
    for y in range(h//2+40):
        p+=4
        for c in range(4):
            x=0
            while x<w:
                k=int(B[p]); p+=1
                if k>128: o[y,x:x+k-128,c]=B[p]; p+=1; x+=k-128
                else: o[y,x:x+k,c]=B[p:p+k]; p+=k; x+=k
    return o[...,:3].astype(np.float32)*np.ldexp(1.,o[...,3:].astype(int)-136).astype(np.float32)
a=les_hdr(sys.argv[1]); H=a.shape[0]-40; L=a@np.array([.2126,.7152,.0722],np.float32); 
sol=np.unravel_index(np.argmax(nd.gaussian_filter(np.minimum(L,8),30)[:H]),(H,a.shape[1])); print('sol',sol,a.shape)
a=np.roll(a,a.shape[1]//2-sol[1],1); L=np.roll(L,a.shape[1]//2-sol[1],1)
el=1-(np.arange(a.shape[0])+.5)/H; el=np.clip(el,0,1)[:,None]; az=(np.arange(a.shape[1])/a.shape[1]-.5)[None]*2
lav=nd.gaussian_filter(L,90,mode=('nearest','wrap')); det=np.clip(L/np.maximum(lav,1e-3),.45,1.9)**1.15     # bare skystrukturen
zen=np.array([.035,.075,.19]); mid=np.array([.10,.19,.40]); hor=np.array([.25,.36,.56]); glo=np.array([.95,.50,.30])
mix=lambda x,y,t:x*(1-t)+y*t; e=el[...,None]
base=mix(hor,mid,np.clip(e*3.2,0,1)**.8); base=mix(base,zen,np.clip((e-.18)/.75,0,1)**.8)
g=np.exp(-(az/.42)**2)*np.exp(-(el/.13)**1.3); base=base*(1-.55*g[...,None])+glo*g[...,None]*.62
sky=base*(1+(det[...,None]-1)*np.array([.75,.68,.58])*(1-.25*g[...,None]))
sky=np.clip(sky,0,1); u=np.where(sky<.0031308,sky*12.92,1.055*sky**(1/2.4)-.055)*255+np.random.default_rng(1).normal(0,.45,sky.shape)
Image.fromarray(np.clip(u,0,255).round().astype(np.uint8)[:H-62]).resize((4096,1024),Image.LANCZOS).save(sys.argv[2],quality=90,subsampling=0)
