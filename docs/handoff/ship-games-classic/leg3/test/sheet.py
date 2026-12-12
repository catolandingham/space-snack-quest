# contact sheet of the phone (or ipad) screenshots, with a label under each
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
tag = sys.argv[1] if len(sys.argv) > 1 else "phone"
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 9
files = sorted(glob.glob(f"/workspace/ship-trip/leg3/shots/{tag}-*.png"))
th_w = 260 if tag == "phone" else 400
ims = []
for f in files:
    im = Image.open(f).convert("RGB"); r = th_w / im.width; ims.append((os.path.basename(f)[len(tag)+1:-4], im.resize((th_w, int(im.height * r)))))
th_h = max(i.height for _, i in ims) + 26
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (th_w + 8) + 8, rows * (th_h + 8) + 8), "#10152b")
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
except Exception: font = ImageFont.load_default()
for k, (name, im) in enumerate(ims):
    x = 8 + (k % cols) * (th_w + 8); y = 8 + (k // cols) * (th_h + 8)
    sheet.paste(im, (x, y)); d.text((x + 4, y + im.height + 4), name, fill="white", font=font)
out = f"/workspace/ship-trip/leg3/shots/contact-sheet-{tag}.png"
sheet.save(out); print(out, sheet.size)
