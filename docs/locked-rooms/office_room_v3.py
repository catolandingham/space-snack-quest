"""Manager's office v3: a PROPOSAL, waiting for Brian's yes (round 9, fix 55, 2026-11-28).

Brian: "I wonder if we could actually have like the desk be redone so that there's like an opening under the desk and
like he hides under the desk actually then. And then maybe the isFred bar Ness human becomes more of a nameplate on
the desk".

Made the way hall v2 was: by editing a copy of the locked office-room-empty-v2.png (the v2 script needs fonts not on
this Mac). Only the desk changes:
  - the "Isfred Bar Neshuman" banner on the desk front goes (painted over in the desk's own colour);
  - an open, dark knee-hole in the middle of the desk front, open to the floor, for him to hide in;
  - a small nameplate standing on the desk top, under the monitor, with his name.
Nothing else in the picture changes. Until Brian says yes, the game keeps v2 (escape-place.js OFFICE_V3 = false) and
this picture lives in docs/picture-candidates/. On his yes: move it into docs/locked-rooms/, add it to manifest.json and
README.md as locked v3 with his words and the date, and turn OFFICE_V3 on.

    python3 docs/locked-rooms/office_room_v3.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "office-room-empty-v2.png")
OUT = os.path.join(HERE, "..", "picture-candidates", "office-room-empty-v3.png")
CMP = os.path.join(HERE, "..", "picture-candidates", "office-v2-vs-v3.jpg")

DARK = (34, 36, 44)
DESK = (138, 147, 163)
PLATE = (43, 58, 103)
HOLE = (52, 56, 68)
FONT = "/Library/Fonts/Arial Rounded Bold.ttf"

# the v2 desk (office_room_v2.py _desk): centre 980, top 575, body 796..1164 by 583..715
CX, TOP = 980, 575
BODY = (796, 583, 1164, 715)
BANNER = (863, 629, 1097, 665)
# the knee-hole: game coordinates are these times 0.75 (escape-place.js OFFICE.knee)
KNEE = (900, 606, 1060, 715)
NAMEPLATE = (912, 566, 1048, 590)


def draw_office_v3():
    im = Image.open(SRC).convert("RGB")
    d = ImageDraw.Draw(im)
    # the banner, gone
    d.rectangle(BANNER, fill=DESK)
    # the knee-hole: dark, open to the floor, ink round its sides and top
    x0, y0, x1, y1 = KNEE
    d.rounded_rectangle((x0, y0, x1, y1 + 12), radius=10, fill=HOLE, outline=DARK, width=4)
    # (open at the bottom: the floor runs in under the desk)
    floor = im.getpixel((x0 + 20, y1 + 30))
    d.rectangle((x0 + 4, y1 - 1, x1 - 4, y1 + 16), fill=HOLE)
    d.rectangle((x0 - 2, y1 + 3, x1 + 2, y1 + 16), fill=floor)
    d.line((x0 + 2, y0 + 10, x0 + 2, y1 + 2), fill=DARK, width=4)
    d.line((x1 - 2, y0 + 10, x1 - 2, y1 + 2), fill=DARK, width=4)
    # a soft shadow inside the top edge
    d.rectangle((x0 + 4, y0 + 4, x1 - 4, y0 + 14), fill=(40, 43, 54))
    # the nameplate on the desk top, under the monitor
    d.rounded_rectangle(NAMEPLATE, radius=4, fill=PLATE, outline=DARK, width=2)
    f = ImageFont.truetype(FONT, 12)
    d.text(((NAMEPLATE[0] + NAMEPLATE[2]) / 2, (NAMEPLATE[1] + NAMEPLATE[3]) / 2), "Isfred Bar Neshuman", font=f, fill="white", anchor="mm")
    return im


if __name__ == "__main__":
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    im = draw_office_v3()
    im.save(OUT)
    old = Image.open(SRC).convert("RGB")
    w, h = old.size
    cmp = Image.new("RGB", (w * 2 + 40, h + 60), (240, 240, 240))
    cmp.paste(old, (0, 0))
    cmp.paste(im, (w + 40, 0))
    dd = ImageDraw.Draw(cmp)
    f = ImageFont.truetype(FONT, 26)
    dd.text((w // 2, h + 30), "LOCKED office-room-empty-v2", font=f, fill=DARK, anchor="mm")
    dd.text((w + 40 + w // 2, h + 30), "proposal office v3 (knee-hole, nameplate)", font=f, fill=DARK, anchor="mm")
    cmp.thumbnail((1600, 1600))
    cmp.save(CMP, quality=80)
    print("wrote", OUT, im.size)
