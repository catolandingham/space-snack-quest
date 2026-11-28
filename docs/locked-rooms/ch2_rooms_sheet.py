"""Comparison sheet: Chapter 2 room drafts beside the locked hallway and home.

Not a locked picture. Writes ch2-rooms-sheet.png next to this file.
Run after the three room programs have written their PNGs.
"""
import os

from PIL import Image, ImageDraw

from hallway_room import OUT, DARK, NB

HERE = os.path.dirname(os.path.abspath(__file__))
SCALE = 0.5
GAP = 28
LABEL_H = 64
FOOT_H = 56
TITLE_H = 72

PANELS = (
    ("hallway-room-empty-v6.png", "Hallway", "locked"),
    ("home-room-empty-closed-v6.png", "Home", "locked"),
    ("gas-stop-lot-room-empty-v1.png", "Gas-stop lot", "draft"),
    ("diner-room-empty-v1.png", "Diner", "draft"),
    ("kitchen-room-empty-v1.png", "Kitchen", "draft"),
)


def build():
    thumbs = []
    for name, title, kind in PANELS:
        im = Image.open(os.path.join(HERE, name)).convert("RGB")
        tw, th = int(im.width * SCALE), int(im.height * SCALE)
        thumbs.append((im.resize((tw, th), Image.Resampling.LANCZOS), title, kind, tw, th))
    tw, th = thumbs[0][3], thumbs[0][4]
    width = GAP + len(thumbs) * (tw + GAP)
    height = TITLE_H + LABEL_H + th + FOOT_H
    sheet = Image.new("RGB", (width, height), OUT)
    d = ImageDraw.Draw(sheet)
    d.text((width // 2, 36), "Chapter 2 rooms, beside the locked hallway and home",
           font=NB(28), fill=DARK, anchor="mm")
    x = GAP
    top = TITLE_H + LABEL_H
    for im, title, kind, w, h in thumbs:
        d.text((x + w // 2, TITLE_H + 18), title, font=NB(22), fill=DARK, anchor="mm")
        d.text((x + w // 2, TITLE_H + 44), kind, font=NB(16), fill=(120, 116, 108), anchor="mm")
        sheet.paste(im, (x, top))
        d.rectangle([x, top, x + w - 1, top + h - 1], outline=DARK, width=3)
        x += w + GAP
    d.text((width // 2, height - 28),
           "Drafts are not locked. Nothing here is final until Brian says yes.",
           font=NB(18), fill=DARK, anchor="mm")
    out = os.path.join(HERE, "ch2-rooms-sheet.png")
    sheet.save(out)
    print("wrote", out, sheet.size)
    return out


if __name__ == "__main__":
    build()
