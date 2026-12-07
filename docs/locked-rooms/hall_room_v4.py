"""Party hall v4: a cabinet door on the lower front of the snack bar.

Brian approved this permanent change (2026-12-05): a hanging cabinet door on the lower
front of the snack bar, the secret way Squatch ducks into the maintenance tunnels.
The locked hall is a picture, not a redraw. hall_room.py cannot run here (it needs
sprite files that are not in this repo), and v3 was itself an edit of v2. This script
edits a copy of the locked hall-room-empty-v3.png. Only the grey front face of the
snack bar changes. v3 stays in this folder as history.

    python3 docs/locked-rooms/hall_room_v4.py

Writes docs/locked-rooms/hall-room-empty-v4.png and a close-up comparison
docs/picture-candidates/hall-v3-vs-v4.jpg.
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "hall-room-empty-v3.png")
OUT = os.path.join(HERE, "hall-room-empty-v4.png")
CMP = os.path.join(HERE, "..", "picture-candidates", "hall-v3-vs-v4.jpg")

# The room's ink, and the snack bar's own grey (the front face under the white counter lip).
DARK = (34, 36, 44)
GREY = (150, 150, 160)
# A lighter grey in the same family, so the door reads as a panel on that face. Not yellow.
PANEL = (188, 190, 198)
# The door, picture pixels, inclusive. It sits inside the grey front face (measured on v3:
# grey fill about x 1088-1229, y 758-781), clear of the bar's own outline, the snacks,
# the tin, and the stools. The box the test allows to change is this rect, grown by 1
# for the stroke.
DOOR = (1134, 761, 1206, 778)
# A short dark handle on the door's right side. No words, no yellow.
HANDLE = (1188, 766, 1194, 774)


def _near(p, c, tol=8):
    return all(abs(p[i] - c[i]) <= tol for i in range(3))


def _yellow(p):
    r, g, b = p[:3]
    return r > 200 and g > 150 and b < 120


def draw_hall_v4():
    im = Image.open(SRC).convert("RGB")
    old = im.copy()
    # The door may cover only the bar's own grey. Anything else means the box has drifted.
    for y in range(DOOR[1] - 1, DOOR[3] + 2):
        for x in range(DOOR[0] - 1, DOOR[2] + 2):
            p = old.getpixel((x, y))
            if not _near(p, GREY):
                raise SystemExit(f"refusing to paint {p} at {(x, y)}; expected the bar's grey")
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(DOOR, radius=3, fill=PANEL, outline=DARK, width=2)
    d.rounded_rectangle(HANDLE, radius=2, fill=DARK)
    # Nothing outside the door's stroke may change, and nothing new may be yellow.
    box = (DOOR[0] - 1, DOOR[1] - 1, DOOR[2] + 1, DOOR[3] + 1)
    changed = 0
    for y in range(im.height):
        for x in range(im.width):
            a, b = old.getpixel((x, y)), im.getpixel((x, y))
            if a == b:
                continue
            changed += 1
            if not (box[0] <= x <= box[2] and box[1] <= y <= box[3]):
                raise SystemExit(f"pixel changed outside the door at {(x, y)}")
            if _yellow(b):
                raise SystemExit(f"yellow pixel at {(x, y)}: {b}")
    if changed < 200:
        raise SystemExit(f"the door barely changed the picture ({changed} pixels)")
    return im, old, changed, box


if __name__ == "__main__":
    os.makedirs(os.path.dirname(CMP), exist_ok=True)
    im, old, changed, box = draw_hall_v4()
    im.save(OUT)
    # Close-up of the snack bar, v3 beside v4, for the picture check.
    crop = (1020, 620, 1270, 820)
    w, h = crop[2] - crop[0], crop[3] - crop[1]
    scale = 3
    cmp = Image.new("RGB", (w * scale * 2 + 24, h * scale + 8), (255, 255, 255))
    for i, src in enumerate((old, im)):
        piece = src.crop(crop).resize((w * scale, h * scale), Image.NEAREST)
        cmp.paste(piece, (8 + i * (w * scale + 8), 4))
    cmp.save(CMP, quality=90)
    print("wrote", OUT, im.size, "changed", changed, "box", box)
