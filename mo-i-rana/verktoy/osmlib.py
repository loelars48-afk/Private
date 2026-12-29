import xml.etree.ElementTree as ET, numpy as np
from pyproj import Transformer
OX,OY=461572,7355040
def les(p):
    r=ET.parse(p).getroot(); t=Transformer.from_crs(4326,25833,always_xy=True)
    ids=[];ll=[];nt={}
    for n in r.findall('node'):
        ids.append(n.get('id')); ll.append((float(n.get('lon')),float(n.get('lat'))))
        g={x.get('k'):x.get('v') for x in n.findall('tag')}
        if g: nt[n.get('id')]=g
    ll=np.array(ll); X,Y=t.transform(ll[:,0],ll[:,1]); P={i:(x-OX,y-OY) for i,x,y in zip(ids,X,Y)}
    W=[({x.get('k'):x.get('v') for x in w.findall('tag')},[P[n.get('ref')] for n in w.findall('nd') if n.get('ref') in P],w.get('id')) for w in r.findall('way')]
    return P,nt,W
