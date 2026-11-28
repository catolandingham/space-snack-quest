"""DRAFT diner dining room (Chapter 2). Not locked. Brian has not approved this picture.

Empty: no people, no tip jar, no tickets on the rail, no soup, no postcard,
no mop. Same canvas, frame, and palette as hallway_room.py / home_room.py.
Floor line matches the hallway (330). Side exits are wall cuts, not door slabs.

Fixed things, and the Chapter 2 beat that needs each one:
  counter            g2 ask for work; g4 buy soup (BUY · soup 30)
  stools             the counter Blorp sits at (he is not drawn)
  ticket rail        Gloop hangs meal tickets here; the kitchen grabs through
                     the same pass. The rail is empty (tickets are props).
  tip-jar spot       g4 and g6d, Mops takes the jar. The circle is the spot.
  booths             asked for this room. The current game drawing has none.
  kitchen door       right-wall cut. g4, soup through the kitchen door.
  exit to the lot    left-wall cut. g6d, coins out the exit door.
  pass window        R28, the smaller serving window, this side of it.
  television         L7, the TV warning stays.
  wall picture       the flip-the-frame find. No words, no mop.

The only words are "GLOOP'S", already painted in src/game/20-ch2.js.
"""
import os

from PIL import Image, ImageDraw

from hallway_room import (
    W, H, OUT, WALL, FLOOR, LINE, DARK, L, T, R, B, BW, NB, GOLD,
)
from home_room import WOOD, WOODD

NAVY = (43, 58, 103)
RED = (229, 83, 61)
CREAM = (255, 250, 240)
WHITE = (250, 250, 252)
SHELF = (205, 187, 152)
SCREEN = (89, 101, 125)
STOOL = (201, 206, 216)
SEAT = (223, 228, 234)

FLOOR_Y = 330
DOOR_Y0, DOOR_Y1 = 350, 455
HERE = os.path.dirname(os.path.abspath(__file__))
PNG = os.path.join(HERE, "diner-room-empty-v1.png")


def _walls(d):
    d.rounded_rectangle([L, T, R, B], radius=24, fill=FLOOR)
    d.rectangle([L + 4, T + 4, R - 4, FLOOR_Y], fill=WALL)
    d.rounded_rectangle([L + 2, T + 2, R - 2, FLOOR_Y + 10], radius=22, fill=WALL)
    d.rectangle([L + 2, FLOOR_Y - 20, R - 2, FLOOR_Y], fill=WALL)
    d.line([(L + 4, FLOOR_Y), (R - 4, FLOOR_Y)], fill=LINE, width=4)


def cut_left_doorway(d):
    d.rectangle([L - 2, DOOR_Y0, L + BW + 1, DOOR_Y1], fill=FLOOR)
    d.rectangle([L - 12, DOOR_Y0, L - 1, DOOR_Y1], fill=OUT)
    for y in (DOOR_Y0, DOOR_Y1):
        d.line([(L - 1, y), (L + BW, y)], fill=DARK, width=4)


def cut_right_doorway(d):
    d.rectangle([R - BW - 1, DOOR_Y0, R + 2, DOOR_Y1], fill=FLOOR)
    d.rectangle([R + 3, DOOR_Y0, R + 12, DOOR_Y1], fill=OUT)
    for y in (DOOR_Y0, DOOR_Y1):
        d.line([(R - BW, y), (R + 1, y)], fill=DARK, width=4)


def _frame(d):
    d.rounded_rectangle([L, T, R, B], radius=24, outline=DARK, width=BW)
    cut_left_doorway(d)
    cut_right_doorway(d)


def _pass_window(d):
    x0, y0, x1, y1 = 430, 112, 750, 220
    d.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=(196, 188, 172), outline=DARK, width=5)
    d.rounded_rectangle([x0 - 8, y1 - 4, x1 + 8, y1 + 12], radius=4, fill=SHELF, outline=DARK, width=3)
    return x0, y0, x1, y1


def _rail(d, x0, x1, y):
    """Empty ticket rail on this side of the pass. No tickets."""
    d.rounded_rectangle([x0, y, x1, y + 10], radius=3, fill=WOODD, outline=DARK, width=3)
    span = x1 - x0
    for i in range(5):
        hx = x0 + span * (i + 1) // 6
        d.line([(hx, y + 10), (hx, y + 26)], fill=DARK, width=3)
        d.arc([hx - 7, y + 16, hx + 7, y + 32], 0, 180, fill=DARK, width=3)


def _counter(d):
    x0, x1, top, bot = 250, 1000, 308, 392
    d.rounded_rectangle([x0, top, x1, bot], radius=8, fill=RED, outline=DARK, width=4)
    d.rounded_rectangle([x0 - 14, top - 18, x1 + 14, top + 12], radius=6, fill=CREAM, outline=DARK, width=4)
    # Tip-jar spot: a circle on the counter. Not the jar.
    cx, cy = 470, top - 4
    d.ellipse([cx - 20, cy - 14, cx + 20, cy + 14], outline=DARK, width=3)
    # Register. No coins.
    d.rounded_rectangle([860, top - 52, 940, top - 8], radius=4, fill=SCREEN, outline=DARK, width=3)
    d.rounded_rectangle([872, top - 44, 928, top - 22], radius=2, fill=(214, 220, 230), outline=DARK, width=2)
    return top


def _stool(d, cx, seat_y):
    """Backless counter stool, tucked under the counter. Foot ring so it is not a table."""
    foot = seat_y + 64
    d.line([(cx, seat_y + 6), (cx, foot)], fill=DARK, width=4)
    d.ellipse([cx - 16, seat_y + 28, cx + 16, seat_y + 40], outline=DARK, width=3)
    d.line([(cx - 22, foot), (cx + 22, foot)], fill=DARK, width=4)
    d.ellipse([cx - 26, seat_y - 10, cx + 26, seat_y + 12], fill=STOOL, outline=DARK, width=3)
    d.ellipse([cx - 16, seat_y - 6, cx + 16, seat_y + 6], fill=SEAT, outline=DARK, width=2)


def _booth(d, x, y, flip=False):
    """High-backed seat with a small table at its inner end. flip mirrors it."""
    back_w, seat_w, h = 52, 168, 190
    base = y + h
    if not flip:
        d.rounded_rectangle([x, y, x + back_w, base], radius=8, fill=WOOD, outline=DARK, width=4)
        d.rounded_rectangle([x + back_w - 6, y + 70, x + back_w + seat_w, base], radius=8,
                            fill=SEAT, outline=DARK, width=4)
        tx = x + back_w + seat_w - 8
        d.rounded_rectangle([tx, y + 88, tx + 58, y + 114], radius=4, fill=SHELF, outline=DARK, width=3)
        d.line([(tx + 29, y + 114), (tx + 29, base)], fill=DARK, width=4)
        d.line([(tx + 14, base), (tx + 44, base)], fill=DARK, width=4)
    else:
        d.rounded_rectangle([x + seat_w, y, x + seat_w + back_w, base], radius=8, fill=WOOD, outline=DARK, width=4)
        d.rounded_rectangle([x, y + 70, x + seat_w + 6, base], radius=8, fill=SEAT, outline=DARK, width=4)
        tx = x - 50
        d.rounded_rectangle([tx, y + 88, tx + 58, y + 114], radius=4, fill=SHELF, outline=DARK, width=3)
        d.line([(tx + 29, y + 114), (tx + 29, base)], fill=DARK, width=4)
        d.line([(tx + 14, base), (tx + 44, base)], fill=DARK, width=4)


def _tv(d):
    shelf_y = 236
    d.rounded_rectangle([1004, shelf_y, 1196, shelf_y + 16], radius=3, fill=SHELF, outline=DARK, width=3)
    d.rounded_rectangle([1030, 112, 1170, 230], radius=6, fill=DARK, outline=DARK, width=3)
    d.rounded_rectangle([1040, 122, 1160, 214], radius=3, fill=SCREEN)


def _frame_picture(d):
    """Wall picture: an orange sunset. No words and no mop (C2)."""
    x0, y0, x1, y1 = 150, 124, 250, 250
    d.rounded_rectangle([x0, y0, x1, y1], radius=4, fill=WOOD, outline=DARK, width=4)
    d.rounded_rectangle([x0 + 8, y0 + 8, x1 - 8, y1 - 8], radius=2, fill=CREAM, outline=DARK, width=2)
    horizon = y1 - 46
    d.rectangle([x0 + 12, horizon, x1 - 12, y1 - 12], fill=(201, 138, 58))
    cx = (x0 + x1) // 2
    d.ellipse([cx - 18, horizon - 30, cx + 18, horizon + 6], fill=(232, 150, 74), outline=DARK, width=2)


def draw_diner(im=None):
    if im is None:
        im = Image.new("RGB", (W, H), OUT)
    d = ImageDraw.Draw(im)
    _walls(d)
    d.text((590, 88), "GLOOP'S", font=NB(40), fill=GOLD, anchor="mm")
    _frame_picture(d)
    x0, _y0, x1, y1 = _pass_window(d)
    _rail(d, x0 + 16, x1 - 16, y1 + 16)
    _tv(d)
    _counter(d)
    for cx in (360, 600, 800):
        _stool(d, cx, 408)
    _booth(d, 96, 575, flip=False)
    _booth(d, 1004, 575, flip=True)
    _frame(d)
    return im


if __name__ == "__main__":
    draw_diner().save(PNG)
    print("wrote", PNG)
