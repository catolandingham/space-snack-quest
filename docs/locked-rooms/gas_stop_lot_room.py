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
import os
import random

from PIL import Image, ImageDraw

from hallway_room import (
    W, H, OUT, FLOOR, LINE, DARK, L, T, R, B, BW, NB, GOLD, KEYPAD_DOT,
)
from home_room import WOOD, WOODD, YEL, CRATE, CRATED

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
    # One plain ring arc in the open sky, the same idea as the loading-bay window.
    d.arc([760, 36, 1160, 250], 200, 350, fill=(186, 198, 220), width=7)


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
    x0, y0, x1, y1 = 96, 118, 600, FLOOR_Y
    d.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=CREAM, outline=DARK, width=5)
    d.rounded_rectangle([116, 132, 580, 176], radius=8, fill=NAVY, outline=DARK, width=4)
    d.text((348, 154), "GLOOP'S GAS & GRUB", font=NB(22), fill=GOLD, anchor="mm")
    # Plainer door: the kitchen's back door, seen from the lot (beat "back").
    _door(d, 124, 196, 206, FLOOR_Y, glass=False)
    # Front window.
    d.rounded_rectangle([230, 196, 400, 308], radius=6, fill=KEYPAD_DOT, outline=DARK, width=4)
    d.line([(315, 200), (315, 304)], fill=DARK, width=3)
    d.line([(234, 252), (396, 252)], fill=DARK, width=3)
    # Customer door, the one Mops walks to (g1door). Glass so it reads as the front.
    _door(d, 440, 188, 556, FLOOR_Y, glass=True)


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


def _pad(d):
    """Empty parking space for one small ship. The ship is not drawn."""
    x0, y0, x1, y1 = 980, 500, 1200, 740
    d.rounded_rectangle([x0, y0, x1, y1], radius=12, fill=(220, 216, 206), outline=DARK, width=4)
    tick = 28
    for (xa, ya, xb, yb) in (
        (x0 + 10, y0 + 10, x0 + 10 + tick, y0 + 10),
        (x0 + 10, y0 + 10, x0 + 10, y0 + 10 + tick),
        (x1 - 10, y0 + 10, x1 - 10 - tick, y0 + 10),
        (x1 - 10, y0 + 10, x1 - 10, y0 + 10 + tick),
        (x0 + 10, y1 - 10, x0 + 10 + tick, y1 - 10),
        (x0 + 10, y1 - 10, x0 + 10, y1 - 10 - tick),
        (x1 - 10, y1 - 10, x1 - 10 - tick, y1 - 10),
        (x1 - 10, y1 - 10, x1 - 10, y1 - 10 - tick),
    ):
        d.line([(xa, ya), (xb, yb)], fill=DARK, width=3)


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
