"""Pakker Poly Haven-teksturer (CC0). Bruk: python bygg_materialer.py <mappe med _diff/_nor_gl/_rough> <utmappe>"""
import sys, numpy as np
from PIL import Image
I,U=sys.argv[1:3]
# lag i fasadeatlas: 0 liggende panel, 1 stående panel, 2 rød teglstein, 3 mørk teglstein, 4 betong, 5 puss, 6 bølgeblikk, 7 platekledning
F=['wood_plank_wall','white_planks_clean','red_brick_03','brick_wall_10','concrete_wall_008','painted_plaster_wall','corrugated_iron','white_plaster_02']
o=lambda n,k,m,s:Image.open(f'{I}/{n}_{k}.jpg').convert(m).resize((s,s),Image.LANCZOS)
s=512
D=Image.new('RGB',(s*4,s*2)); N=Image.new('RGB',(s*4,s*2))
for i,n in enumerate(F):
    D.paste(o(n,'diff','RGB',s),(i%4*s,i//4*s)); q=np.array(o(n,'nor_gl','RGB',s)); q[...,2]=np.array(o(n,'rough','L',s)); N.paste(Image.fromarray(q),(i%4*s,i//4*s))
D.save(f'{U}/fasade.jpg',quality=88); N.save(f'{U}/fasade_n.jpg',quality=90,subsampling=0)
def pakk(n,ut,s=1024):
    q=np.array(o(n,'nor_gl','RGB',s)); q[...,2]=np.array(o(n,'rough','L',s)); Image.fromarray(q).save(f'{U}/{ut}_n.jpg',quality=88,subsampling=0); o(n,'diff','RGB',s).save(f'{U}/{ut}.jpg',quality=86)
pakk('asphalt_04','asfalt'); pakk('snow_02','sno'); pakk('rock_face_03','fjell',512)
