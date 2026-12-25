"""Optional offline print-style proof; original Blender renders are preserved."""
from PIL import Image,ImageFilter
import numpy as np
from pathlib import Path
root=Path(__file__).resolve().parent
rng=np.random.default_rng(1851)
for p in root.glob('*-blender.png'):
 im=Image.open(p).convert('RGB')
 # Remove Cycles preview grain without blurring articulated edges.
 original=np.asarray(im,dtype=np.float32)/255
 smooth=np.asarray(im.filter(ImageFilter.GaussianBlur(.55)),dtype=np.float32)/255
 lum=smooth@np.array([.26,.62,.12],dtype=np.float32)
 low=np.asarray(Image.fromarray(np.uint8(np.clip(lum,0,1)*255)).filter(ImageFilter.GaussianBlur(1.4)),dtype=np.float32)/255
 # Ink edges and tonal hatching, modest enough to retain the material color.
 gx=np.abs(np.roll(lum,1,axis=1)-np.roll(lum,-1,axis=1));gy=np.abs(np.roll(lum,1,axis=0)-np.roll(lum,-1,axis=0))
 edge=np.clip((gx+gy-.025)*2.8,0,.48)
 h,w=lum.shape; y,x=np.mgrid[0:h,0:w]
 shade=np.clip((.66-low)*1.24,0,.46)
 hatch=(np.abs(np.mod(x+.55*y,5)-2.5)>1.85).astype(np.float32)*shade*.30
 cross=(np.abs(np.mod(x-.7*y,7)-3.5)>2.7).astype(np.float32)*np.clip((.37-low)*2,0,.39)*.23
 tone=np.clip((lum-.12)*1.32,0,1)
 dark=np.array([.10,.115,.13]);light=np.array([.94,.87,.74])
 paper=dark+(light-dark)*tone[...,None]
 chroma=smooth-lum[...,None]
 color=paper*.56+smooth*.44+chroma*.30
 color*=1-(edge+hatch+cross)[...,None]
 vignette=np.clip(((x-w*.5)/(w*.5))**2+((y-h*.45)/(h*.55))**2,0,1.8)
 color*=1-.12*vignette[...,None]
 color+=rng.normal(0,.010,(h,w,1))
 out=Image.fromarray(np.uint8(np.clip(color,0,1)*255))
 out.save(p.with_name(p.name.replace('-blender','-ink')),compress_level=3)
