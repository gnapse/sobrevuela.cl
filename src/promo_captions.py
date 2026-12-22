"""Names and credits for the promo film: one transparent 1080p picture each, and the ffmpeg filter that fades them in and out. Run from promo.sh."""
import os,subprocess,sys
from PIL import Image,ImageDraw,ImageFilter,ImageFont
D='renders/promo'
def font(size,i):
  try:return ImageFont.truetype('/System/Library/Fonts/Avenir Next.ttc',size,index=i)
  except OSError:return ImageFont.load_default(size)
NAMES=[(1.2,4.2,'Estadio Nacional',''),(14.2,17.8,'La Moneda','with Torre Entel behind'),(20.6,23.8,'Cerro San Cristóbal','and Torre Telefónica'),(26.6,30.0,'Costanera Center',''),(41.6,45.2,'Bahá’í Temple',''),(46.2,60,'Santiago','')]
CREDIT="© OpenStreetMap contributors, Overture Maps Foundation (ODbL) · Google Open Buildings (CC BY 4.0) · Contains modified Copernicus Sentinel data 2025\nTerrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS\nby the European Union and ESA; all rights reserved"
def picture(f,name,sub,last):
  im=Image.new('RGBA',(1920,1080));sh=Image.new('RGBA',im.size,(6,12,22,0));T=[]
  if last:T=[((960,470),name,font(120,2),'mm'),((960,1000),CREDIT,font(17,5),'mm')]
  else:
    T=[((96,960),name,font(58,2),'ls')]
    if sub:T.append(((98,1000),sub,font(27,5),'ls'))
  for img,c in((sh,(6,12,22,235)),(im,(255,255,255,255))):
    d=ImageDraw.Draw(img)
    for p,t,fo,a in T:
      if '\n' in t:d.multiline_text(p,t,font=fo,fill=c,anchor=a,align='center',spacing=6)
      else:d.text(p,t,font=fo,fill=c,anchor=a)
  a=sh.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v:min(255,int(v*2)));sh=Image.new('RGBA',im.size,(6,12,22,255));sh.putalpha(a.point(lambda v:int(v*.75)))
  Image.alpha_composite(sh,im).save(f)
args=[];fl=['[0]scale=1920:1080:flags=lanczos,fade=in:d=0.8,fade=out:st=50.2:d=0.8[v0]']
for i,(a,b,n,s) in enumerate(NAMES,1):
  f=f'{D}/name{i}.png';picture(f,n,s,i==len(NAMES));args+=['-loop','1','-framerate','60','-i',f]
  fl.append(f'[{i}]format=rgba,fade=in:st={a}:d=0.6:alpha=1,fade=out:st={b-.6}:d=0.6:alpha=1[c{i}];[v{i-1}][c{i}]overlay=shortest=1:enable=\'between(t,{a},{b})\'[v{i}]')
fps=sys.argv[1]
subprocess.run(['ffmpeg','-v','error','-y','-framerate',fps,'-i',f'{D}/frames/%05d.jpg',*args,'-filter_complex',';'.join(fl)+f';[v{len(NAMES)}]format=yuv420p[o]','-map','[o]','-t','51','-c:v','libx264','-crf','18','-preset','medium','-movflags','+faststart',sys.argv[2]],check=True)
