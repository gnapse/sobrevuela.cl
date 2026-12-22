"""City ground texture at 2 m: Sentinel-2 base, OSM streets, river and pools. Also drops trees that stand on them."""
import numpy as np,duckdb,json
from PIL import Image,ImageDraw,ImageFilter
from shapely import from_wkb,transform as sht
from pyproj import Transformer
from ground import G
Image.MAX_IMAGE_PIXELS=None
C=(350602,6301337);X0,X1,Y0,Y1=-13500,10500,-9500,6500;W,H=X1-X0,Y1-Y0
T=Transformer.from_crs(4326,32719,always_xy=True).transform
q=duckdb.connect();q.execute('load spatial')
def load(sql):
  r=q.execute(sql).fetchall();g=sht(from_wkb([bytes(x[-1]) for x in r]),lambda c:np.column_stack(T(c[:,0],c[:,1]))-np.array(C));return[(x[:-1],a) for x,a in zip(r,g) if a.bounds[2]>X0 and a.bounds[0]<X1 and a.bounds[3]>Y0 and a.bounds[1]<Y1]
px=lambda c:[(x-X0,Y1-y) for x,y in np.asarray(c)[:,:2]]
flat=lambda g:g.geoms if hasattr(g,'geoms') else[g]
x0,_,_,y1,r=G['near'];im=Image.open('data/scene/near.png');l=(X0+C[0]-x0)/r;t=(y1-C[1]-Y1)/r
base=im.crop((l,t,l+W/r,t+H/r)).resize((W,H),Image.BICUBIC)
rng=np.random.default_rng(2);n=Image.fromarray(rng.integers(108,148,(H//3,W//3),dtype='u1')).resize((W,H),Image.BICUBIC)
d=ImageDraw.Draw(base);mask=Image.new('L',(W,H));md=ImageDraw.Draw(mask)
for(c,name),g in load("select class,name,ST_AsWKB(geom) from 'data/overture/water.parquet'"):
  for p in flat(g):
    if p.geom_type=='Polygon':
      e=px(p.exterior.coords)
      if c=='river':d.line(e,(168,160,146),9);d.polygon(e,(96,95,88));md.polygon(e,255)
      else:d.polygon(e,(52,158,190) if c=='swimming_pool' else(66,92,96));md.polygon(e,255)
    elif p.geom_type=='LineString' and c in('river','canal'):
      if c=='canal':d.line(px(p.coords),(128,108,84),5)
WD=dict(motorway=15,trunk=14,primary=13,secondary=11,tertiary=9.5,residential=7.5,unclassified=7.5,living_street=6,unknown=5,service=4.5,pedestrian=5)
R=[(c,g) for(c,f),g in load("select class,flags,ST_AsWKB(geom) from 'data/overture/roads.parquet'") if not(f and 'is_tunnel' in f) and c in WD];R.sort(key=lambda a:WD[a[0]])
def draw(g,w,col,D=d):
  for p in flat(g):
    e=px(p.coords);D.line(e,col,int(round(w)),joint='curve')
for c,g in R:
  if c not in('service','motorway'):draw(g,WD[c]+5,(158,152,141))
for c,g in R:
  draw(g,WD[c],(120,110,98) if c=='pedestrian' else(66,67,72) if WD[c]>9 else(80,79,81))
  if WD[c]>7:draw(g,WD[c],255,md)
for c,g in R:
  if WD[c]>=11:draw(g,1,(168,166,158))
a=np.asarray(base.resize((W//2,H//2),Image.BOX)).astype('f4');k=np.asarray(n.resize((W//2,H//2),Image.BOX)).astype('f4')/128
a=(a*k[...,None]).clip(0,255);m=a.mean(2,keepdims=True);a=(m+(a-m)*1.15).clip(0,255)
Image.fromarray(a.astype('u1')).save('data/scene/city.jpg',quality=92)
M=np.asarray(mask);t=np.fromfile('data/scene/trees_all.bin','<f4').reshape(-1,4)
i=(Y1+t[:,2]).astype(int);j=(t[:,0]-X0).astype(int);ok=(i>=0)&(i<H)&(j>=0)&(j<W);bad=np.zeros(len(t),bool);bad[ok]=M[i[ok],j[ok]]>0
bad|=np.hypot(t[:,0]+2437,t[:,2]-966)<26          # the clearing round the San Cristobal statue
import landmarks;bad|=landmarks.bare(t[:,0],-t[:,2])
t=t[~bad];S=1500;key=np.floor(t[:,0]/S).astype(int)*1000+np.floor(t[:,2]/S).astype(int);o=np.argsort(key,kind='stable');t=t[o];key=key[o]
u,st,ct=np.unique(key,return_index=True,return_counts=True);t.tofile('data/scene/trees.bin')
json.dump(dict(city=[X0,X1,Y0,Y1],trees=[[int(a),int(b)] for a,b in zip(st,ct)]),open('data/scene/city.json','w'));print('roads',len(R),'trees',len(t),'tiles',len(u))
