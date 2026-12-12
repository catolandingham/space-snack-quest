# contact sheets: python3 test/sheet.py   (phone, ipad, land) -> shots/contact-sheet-*.png
import glob, sys, os
from PIL import Image, ImageDraw
cfg = {'phone': (6, 0.5), 'ipad': (4, 0.42), 'land': (4, 0.5)}
for tag, (cols, k) in cfg.items():
    fs = sorted(glob.glob(f'shots/{tag}-*.png'))
    if not fs: continue
    ims = [Image.open(f).convert('RGB') for f in fs]
    w, h = int(ims[0].width * k), int(ims[0].height * k)
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * w, rows * (h + 18)), (20, 24, 40))
    d = ImageDraw.Draw(sheet)
    for i, (f, im) in enumerate(zip(fs, ims)):
        x, y = (i % cols) * w, (i // cols) * (h + 18)
        d.text((x + 4, y + 3), os.path.basename(f)[:-4], fill=(255, 255, 255))
        sheet.paste(im.resize((w, h)), (x, y + 18))
    sheet.save(f'shots/contact-sheet-{tag}.png'); print(tag, sheet.size)
