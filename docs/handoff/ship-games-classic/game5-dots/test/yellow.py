import sys,colorsys
from PIL import Image
for f in sys.argv[1:]:
    im=Image.open(f).convert('RGB'); px=im.load(); w,h=im.size; n=0
    for y in range(0,h,2):
        for x in range(0,w,2):
            r,g,b=px[x,y]; hh,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
            if 40<=hh*360<=70 and s>0.45 and v>0.6: n+=1
    print(f.split('/')[-1],'yellowish px:',n)
