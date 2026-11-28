"""DRAFT gas-stop lot (Chapter 2). Not locked. Brian has not approved this picture.

Empty: no people, no ship, no hose pulled out to a ship, no tip jar, no mop.
Same canvas, frame, and palette as hallway_room.py / home_room.py.
Floor line and side-frame numbers match the hallway and the loading bay (330).

Fixed things, and the Chapter 2 beat that needs each one:
  fuel pump          g6, Mops gives the coins to Rusty at the pump
  diner front door   g1door, Mops walks to the diner door
  diner window       the front of the dining room, seen from the lot
  kitchen door       "back", Squatch sneaks in the kitchen door (the plainer door)
  parking pad        g6 BOARD ship; the ship itself is not in this picture
  crate by the pump  g1, Squatch hides behind the crate by the pump
  space sky          the lot is outdoors

Words on the sign and the pump are the words already painted by src/game/20-ch2.js.
No new lines.
"""
import math
import os
import random

from PIL import Image, ImageDraw

from hallway_room import (
    W, H, OUT, FLOOR, LINE, DARK, L, T, R, B, BW, NB, GOLD, KEYPAD_DOT,
)
from home_room import WOOD, WOODD, YEL, CRATE, CRATED, GRAY

# Numbers already used in home_room.py / hallway_room.py (not a new palette).
NAVY = (43, 58, 103)       # Moon Pie badge
RED = (229, 83, 61)        # calendar pin / STAY IN HERE
CREAM = (255, 250, 240)    # calendar paper
WHITE = (250, 250, 252)
SHELF = (205, 187, 152)    # desk top
SCREEN = (89, 101, 125)    # TV glass

FLOOR_Y = 330
HERE = os.path.dirname(os.path.abspath(__file__))
PNG = os.path.join(HERE, "gas-stop-lot-room-empty-v1.png")


def _lot(d):
    d.rounded_rectangle([L, T, R, B], radius=24, fill=FLOOR)
    d.rectangle([L + 4, T + 4, R - 4, FLOOR_Y], fill=NAVY)
    d.rounded_rectangle([L + 2, T + 2, R - 2, FLOOR_Y + 10], radius=22, fill=NAVY)
    d.rectangle([L + 2, FLOOR_Y - 20, R - 2, FLOOR_Y], fill=NAVY)
    d.line([(L + 4, FLOOR_Y), (R - 4, FLOOR_Y)], fill=LINE, width=4)


def _sky(d):
    random.seed(11)
    for _ in range(48):
        x = random.randint(L + 24, R - 24)
        y = random.randint(T + 18, FLOOR_Y - 28)
        r = random.choice((1, 2, 2, 3))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(235, 235, 245))


def _door(d, x0, y0, x1, y1, glass=False):
    d.rounded_rectangle([x0, y0, x1, y1], radius=6, fill=WOOD, outline=DARK, width=4)
    if glass:
        d.rounded_rectangle([x0 + 14, y0 + 14, x1 - 14, y0 + 62], radius=4,
                            fill=KEYPAD_DOT, outline=DARK, width=3)
    else:
        mid = (y0 + y1) // 2
        d.line([(x0 + 10, mid), (x1 - 10, mid)], fill=WOODD, width=3)
    knob_x = x1 - 16
    knob_y = (y0 + y1) // 2 + (10 if glass else 0)
    d.ellipse([knob_x - 5, knob_y - 5, knob_x + 5, knob_y + 5], fill=YEL, outline=DARK, width=2)


def _building(d):
    """Wide diner front, centered on the back wall, so the lot is not a bare sky."""
    x0, y0, x1, y1 = 150, 96, 1090, FLOOR_Y
    d.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=CREAM, outline=DARK, width=5)
    d.rounded_rectangle([x0 + 28, y0 + 16, x1 - 28, y0 + 74], radius=8, fill=NAVY, outline=DARK, width=4)
    d.text(((x0 + x1) // 2, y0 + 45), "GLOOP'S GAS & GRUB", font=NB(32), fill=GOLD, anchor="mm")
    # Plainer door: the kitchen's back door, seen from the lot (beat "back").
    _door(d, x0 + 40, y0 + 98, x0 + 168, y1, glass=False)
    # Front window.
    wx0, wy0, wx1, wy1 = x0 + 230, y0 + 98, x0 + 560, y1 - 18
    d.rounded_rectangle([wx0, wy0, wx1, wy1], radius=6, fill=KEYPAD_DOT, outline=DARK, width=4)
    d.line([((wx0 + wx1) // 2, wy0 + 4), ((wx0 + wx1) // 2, wy1 - 4)], fill=DARK, width=3)
    d.line([(wx0 + 4, (wy0 + wy1) // 2), (wx1 - 4, (wy0 + wy1) // 2)], fill=DARK, width=3)
    # Customer door, the one Mops walks to (g1door). Glass so it reads as the front.
    _door(d, x1 - 210, y0 + 90, x1 - 48, y1, glass=True)


def _crate(d, x0, y0, w, h):
    """Wood crate, the home-crate X, without a label. Not a window."""
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=6, fill=CRATE, outline=DARK, width=4)
    d.rounded_rectangle([x0 - 4, y0, x0 + w + 4, y0 + 12], radius=3, fill=CRATED, outline=DARK, width=3)
    for yy in (y0 + h // 2, y0 + 3 * h // 4):
        d.line([(x0 + 6, yy), (x0 + w - 6, yy)], fill=CRATED, width=3)
    d.line([(x0 + 10, y0 + 16), (x0 + w - 10, y0 + h - 8)], fill=(120, 80, 40), width=3)
    d.line([(x0 + 10, y0 + h - 8), (x0 + w - 10, y0 + 16)], fill=(120, 80, 40), width=3)


def _pump(d):
    """Face-on fuel pump. Hose stays on the pump (nobody is holding it)."""
    x0, y0, x1, y1 = 748, 470, 868, 700
    d.rounded_rectangle([x0 - 16, y1 - 18, x1 + 16, y1], radius=4, fill=SHELF, outline=DARK, width=4)
    d.rounded_rectangle([x0, y0, x1, y1 - 10], radius=10, fill=RED, outline=DARK, width=4)
    d.rounded_rectangle([x0 + 14, y0 + 18, x1 - 14, y0 + 78], radius=4, fill=WHITE, outline=DARK, width=3)
    d.text(((x0 + x1) // 2, y0 + 40), "GAS", font=NB(18), fill=RED, anchor="mm")
    d.text(((x0 + x1) // 2, y0 + 64), "COINS ONLY", font=NB(9), fill=DARK, anchor="mm")
    # Holstered hose and nozzle, on the pump's right side.
    d.arc([x1 - 20, y0 + 90, x1 + 36, y0 + 160], 280, 80, fill=DARK, width=5)
    d.rounded_rectangle([x1 + 8, y0 + 118, x1 + 28, y0 + 148], radius=3, fill=SCREEN, outline=DARK, width=3)
    d.ellipse([x0 + 46, y0 - 16, x0 + 74, y0 + 12], fill=SCREEN, outline=DARK, width=3)


def _paint_band(d, cx, cy, rx, ry, a0, a1, thick=6):
    """One worn strip of flat white paint along an ellipse. Angles in degrees."""
    steps = max(8, int(abs(a1 - a0) / 6))
    outer, inner = [], []
    for i in range(steps + 1):
        t = math.radians(a0 + (a1 - a0) * i / steps)
        c, s = math.cos(t), math.sin(t)
        outer.append((cx + (rx + thick) * c, cy + (ry + thick * 0.7) * s))
        inner.append((cx + (rx - thick) * c, cy + (ry - thick * 0.7) * s))
    d.polygon(outer + inner[::-1], fill=WHITE)
    d.line(outer, fill=DARK, width=2)
    d.line(inner, fill=DARK, width=2)
    d.line([outer[0], inner[0]], fill=DARK, width=2)
    d.line([outer[-1], inner[-1]], fill=DARK, width=2)


def _paint_bar(d, box):
    d.rectangle(box, fill=WHITE, outline=DARK, width=2)


def _pad(d):
    """Empty landing pad. White runway paint, a few gaps, two lamps. No ship."""
    x0, y0, x1, y1 = 960, 500, 1200, 740
    d.rounded_rectangle([x0, y0, x1, y1], radius=18, fill=(214, 210, 198), outline=DARK, width=4)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2 + 16
    # Ring in four pieces, with gaps where the paint has worn off.
    for a0, a1 in ((18, 74), (108, 168), (196, 246), (286, 348)):
        _paint_band(d, cx, cy, 66, 40, a0, a1)
    # Cross. The right arm and the lower arm are each missing a chip.
    _paint_bar(d, [cx - 5, cy - 38, cx + 5, cy - 16])
    _paint_bar(d, [cx - 5, cy + 16, cx + 5, cy + 26])
    _paint_bar(d, [cx - 5, cy + 34, cx + 5, cy + 40])
    _paint_bar(d, [cx - 64, cy - 5, cx - 18, cy + 5])
    _paint_bar(d, [cx + 18, cy - 5, cx + 36, cy + 5])
    _paint_bar(d, [cx + 46, cy - 5, cx + 64, cy + 5])
    # Center mark, white paint. The wear is the gaps in the ring and the cross.
    d.ellipse([cx - 11, cy - 8, cx + 11, cy + 8], fill=WHITE, outline=DARK, width=2)
    for x in (x0 + 32, x1 - 32):
        d.rounded_rectangle([x - 5, y0 + 22, x + 5, y0 + 52], radius=2, fill=GRAY, outline=DARK, width=2)
        d.ellipse([x - 11, y0 + 8, x + 11, y0 + 30], fill=WHITE, outline=DARK, width=3)


def _frame(d):
    d.rounded_rectangle([L, T, R, B], radius=24, outline=DARK, width=BW)


def draw_gas_stop_lot(im=None):
    if im is None:
        im = Image.new("RGB", (W, H), OUT)
    d = ImageDraw.Draw(im)
    _lot(d)
    _sky(d)
    _building(d)
    _crate(d, 600, 588, 124, 112)
    _pump(d)
    _pad(d)
    _frame(d)
    return im


if __name__ == "__main__":
    draw_gas_stop_lot().save(PNG)
    print("wrote", PNG)
