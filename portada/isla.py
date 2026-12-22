"""Picture for the Isla de Pascua panel: the island from straight above, on an even sea. python portada/isla.py out.png"""
import os,sys
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_TIMEOUT='40')
import numpy as np,rasterio
from rasterio.windows import from_bounds
from scipy import ndimage as N
from PIL import Image
U='/vsicurl/https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/S28/ESA_WorldCover_10m_2021_v200_S28W110_S2RGBNIR.tif'
W,H=1600,1800;px=1/12000*3.35;kx=1/np.cos(np.radians(27.12))# output pixel in degrees of latitude; 1 degree of longitude is shorter
with rasterio.open(U)as d:
    z=d.read(window=from_bounds(-109.47,-27.21,-109.2,-27.04,d.transform)).astype('f4')
h,w=z.shape[1:];lat,lon=-27.04-np.arange(h)/12000,-109.47+np.arange(w)/12000
land=N.binary_opening(z[3]>700,iterations=2);l,n=N.label(land);land=N.binary_fill_holes(l==1+np.argmax(N.sum(land,l,range(1,n+1))))
islets=(np.arange(h)[:,None]>h*.9)&(np.arange(w)<w*.1)&(z[3]>500)
near=np.clip(1-(N.distance_transform_edt(~(land|N.binary_dilation(islets,iterations=2)))-6)/45,0,1)# 1 on land and surf, 0 in open sea
near=near*near*(3-2*near)
# Output grid, centred on the island and a little above the middle
Y,X=np.mgrid[0:H,0:W];la=-27.122-(Y-H*.44)*px;lo=-109.342+(X-W/2)*px*kx
c=[(-27.04-la)*12000,(lo+109.47)*12000];inside=(c[0]>2)&(c[0]<h-3)&(c[1]>2)&(c[1]<w-3)
S=lambda a:N.map_coordinates(N.gaussian_filter(a,.9),c,order=1,mode='nearest')
rgb=np.stack([S(z[i])for i in range(3)],-1);a=(S(near)*inside)[...,None]
rgb=1-np.exp(-np.clip(rgb-[60,110,190],0,None)/[1050,1050,900]);g=rgb.mean(-1,keepdims=True);rgb=np.clip(g+(rgb-g)*1.35,0,1)**.8
r=np.hypot((X-W/2)/W,(Y-H*.44)/H)[...,None];sea=np.array([.055,.19,.33])*(1-.75*np.clip(r,0,1))+np.random.default_rng(1).normal(0,.004,(H,W,1))
Image.fromarray((np.clip(np.maximum(sea*(1-a)+rgb*a,sea*.85),0,1)*255).astype('u1')).save(sys.argv[1])
