"""Colour grading, sea and baked light. Shared by the fine tiles and the coarse layer."""
import numpy as np
from scipy import ndimage as ni
SUN=(296,27)                # compass direction and height of the sun, the same everywhere along the country
LIFT=1.6                    # height exaggeration, used for the light and written to index.json for the page
WHITE=1.35                  # brightest value an 8-bit pixel can hold
f4=np.float32
def srgb(x):x=np.clip(x,0,1);return np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-6)**(1/2.4)-.055)
def fill(c,ok):
    """Nearest good pixel for the holes, softened"""
    if ok.all():return c
    i=ni.distance_transform_edt(~ok,return_distances=False,return_indices=True);g=c[:,i[0],i[1]]
    w=(g.mean(0)+.02)**2;m=ni.gaussian_filter(w,4)     # brighter neighbours count more: most gaps are snow
    s=np.stack([ni.gaussian_filter(b*w,4)/m for b in g]);return np.where(ok,c,s)
def sea_mask(h,big):
    m=ni.binary_opening(np.abs(h)<.6,iterations=1);l,n=ni.label(m)
    if not n:return m
    return np.isin(l,1+np.flatnonzero(np.bincount(l.ravel())[1:]>big))&m
def light(h,dx,dy):
    """h in metres, dx metres per pixel for each row. Returns direct sun and sky light, 0 to 1"""
    h=ni.gaussian_filter(h,.7)*LIFT;mx=float(dx.mean());gy,gx=np.gradient(h);gx=gx/dx[:,None];gy=-gy/dy      # east and north slopes
    a,e=np.radians(SUN);sx,sy,sz=np.sin(a)*np.cos(e),np.cos(a)*np.cos(e),np.sin(e);n=np.sqrt(1+gx*gx+gy*gy)
    d=np.clip((-gx*sx-gy*sy+sz)/n,0,None)/sz
    # Cast shadows: walk towards the sun, with soft edges that widen with distance
    vis=np.ones_like(h);t=1.
    while t*dy*np.tan(e)<h.max()-h.min()+50 and t<h.shape[0]*.6:
        r=int(round(-np.cos(a)*t));c=int(round(np.sin(a)*t*dy/mx));s=np.full_like(h,-1e4);H,W=h.shape
        y0,y1=max(0,-r),min(H,H-r);x0,x1=max(0,-c),min(W,W-c)
        if y1>y0 and x1>x0:s[y0:y1,x0:x1]=h[y0+r:y1+r,x0+c:x1+c]
        L=t*dy;vis=np.minimum(vis,np.clip(.5+(h+L*np.tan(e)-s)/(L*.10+25),0,1));t=t*1.045+.7
    ao=1
    for s,w in((3,.30),(12,.40),(45,.35)):
        q=(ni.gaussian_filter(h,s,mode='nearest')-h)/(s*dy);ao=ao*(1-w*np.clip(q*2.2,-.25,1))
    return d*vis,np.clip(ao,.25,1.15)
def grade(c,h,dx,dy,big=4000,salt=False):
    """c: reflectance x 10000 with 0 for no data, h: metres. Returns linear colour"""
    ok=(c>0).all(0)&(c<20000).all(0);sea=sea_mask(h,big);hole=~ok&~sea;c=c.astype(f4)/1e4
    if hole.any():
        c=fill(c,ok|sea)
        # In the north the gaps are salt flats too bright for the source: paint flat gaps as salt
        gy,gx=np.gradient(ni.gaussian_filter(h,2));flat=np.clip(2-np.hypot(gx,gy)/dy*60,0,1)*ni.gaussian_filter(hole.astype(f4),1.2)*(salt if np.isscalar(salt)else np.asarray(salt)[:,None]);c=c*(1-flat)+flat*np.array([.60,.56,.50],f4)[:,None,None]
    # Less haze in the darks, more colour
    A=np.maximum(c-np.array([.010,.015,.019],f4)[:,None,None],.002);l=(A*np.array([.3,.55,.15],f4)[:,None,None]).sum(0);sat=1.22-.22*np.clip((l-.35)/.3,0,1);A=np.maximum(l+(A-l)*sat,.002)*(1+.55*np.exp(-l/.07))
    veg=np.clip((A[1]-A[0])/np.maximum(l,.01)*3+.35,0,1)*np.exp(-l/.12);A=A*np.stack([1-.16*veg,1+.02*veg,1+.10*veg])
    # Snow and salt: neutral white with some shape left
    w=np.clip((l-.42)/.35,0,1);A=A*(1-w)+w*np.minimum(A,.86)*np.array([.99,1.,1.02],f4)[:,None,None]
    s,ao=light(np.where(sea,0,h),dx,dy);s=s*.78+.22*np.minimum(s,1.)
    sun=np.array([1.,.90,.76],f4)[:,None,None]*1.16;sky=np.array([.30,.40,.58],f4)[:,None,None]*.72
    A=A*(1-.20*np.exp(-((l-.27)/.12)**2))          # deserts a little darker, so that they do not wash out
    out=A*1.75*(sun*s+sky*ao)
    # Lakes: perfectly flat in the height data. Dark ones get a blue floor, turquoise ones keep their colour
    flat=ni.binary_opening(ni.maximum_filter(h,3)-ni.minimum_filter(h,3)<.3,iterations=2)&~sea;q,n=ni.label(flat)
    if n:k=ni.gaussian_filter((np.isin(q,1+np.flatnonzero(np.bincount(q.ravel())[1:]>big/20))&flat).astype(f4),.8)*np.clip((.066-ni.gaussian_filter(l,2))/.022,0,1);blue=np.array([.005,.026,.055],f4)[:,None,None];out=out*(1-k)+k*np.maximum(c*np.array([.7,1.1,1.1],f4)[:,None,None]-np.array([.02,.022,.02],f4)[:,None,None],blue)
    if sea.any():
        # Sea: what the satellite saw near land, smoothed, then one deep blue offshore
        g=ok&sea;d=ni.distance_transform_edt(sea)*dy/1000;deep=np.array([.0045,.021,.052],f4)
        if g.any():
            m=ni.gaussian_filter(g.astype(f4),5);near=np.stack([ni.gaussian_filter(np.where(g,b,0).astype(f4),5)/np.maximum(m,1e-3)for b in c])-np.array([.026,.028,.024],f4)[:,None,None]
            near=np.clip(near,.002,.5)*np.array([.8,1.25,1.5],f4)[:,None,None];near=np.maximum(near,deep[:,None,None]);k=np.clip(m*3,0,1)*np.exp(-d/5)
        else:near=0;k=np.zeros_like(h,f4)
        water=near*k+deep[:,None,None]*(1-k);e=ni.gaussian_filter(sea.astype(f4),.6);e=np.where(sea,np.maximum(e,.5),0);out=out*(1-e)+water*e
    return out,sea
