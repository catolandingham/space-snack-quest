"""DRAFT diner kitchen (Chapter 2). Not locked. Brian has not approved this picture.

Empty: no people, no tickets, no dirty dishes, no pot in the sink, no mop
(C2: Mops cleans with his beard), no chili (L4), no pancakes (decision 120).
Same canvas, frame, and palette as hallway_room.py / home_room.py.
Layout is R28: wash station and cook station apart, a smaller serving window
between them. The sink sits under that window (L13, "the window caught the sink").

Fixed things, and the Chapter 2 beat that needs each one:
  sink and dish area   wash1, Squatch washes; wash5, the greasy pot is brought here
  stove                Mops cooks the tickets (COOK · ticket)
  pot shelf            the pots live here; the one that gets washed is a prop
  serving window       glass over the sink. Gloop looks through it; the rail is empty
  door to the diner    left-wall cut. Mops goes out front; the cook runs out
  back door            a door on the back wall. Squatch sneaks in from the lot
  prep table           open floor between the stations
  bin                  lower left. The lower right stays clear: no mop (C2)

No words.
"""
import os

from PIL import Image, ImageDraw

from hallway_room import W, H, OUT, WALL, FLOOR, LINE, DARK, L, T, R, B, BW, KEYPAD_DOT
from home_room import WOOD, GRAY

CREAM = (255, 250, 240)
SHELF = (205, 187, 152)
SCREEN = (89, 101, 125)
NAVY = (43, 58, 103)
BASIN = (186, 198, 210)
BASIN_IN = (214, 224, 232)
STEEL = (168, 174, 186)

FLOOR_Y = 330
DOOR_Y0, DOOR_Y1 = 350, 455
HERE = os.path.dirname(os.path.abspath(__file__))
PNG = os.path.join(HERE, "kitchen-room-empty-v1.png")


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


def _frame(d):
    d.rounded_rectangle([L, T, R, B], radius=24, outline=DARK, width=BW)
    cut_left_doorway(d)


def _window(d):
    """Glass window over the sink: the one Gloop looks through. Empty rail, no tickets."""
    x0, y0, x1, y1 = 200, 100, 500, 196
    d.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=KEYPAD_DOT, outline=DARK, width=5)
    d.line([((x0 + x1) // 2, y0 + 6), ((x0 + x1) // 2, y1 - 6)], fill=DARK, width=3)
    d.line([(x0 + 6, (y0 + y1) // 2), (x1 - 6, (y0 + y1) // 2)], fill=DARK, width=3)
    d.rounded_rectangle([x0 - 8, y1 - 4, x1 + 8, y1 + 12], radius=4, fill=SHELF, outline=DARK, width=3)
    rail_y = y1 + 16
    d.rounded_rectangle([x0 + 20, rail_y, x1 - 20, rail_y + 10], radius=3, fill=WOOD, outline=DARK, width=3)
    for i in range(4):
        hx = x0 + 52 + i * 58
        d.line([(hx, rail_y + 10), (hx, rail_y + 24)], fill=DARK, width=3)
        d.arc([hx - 7, rail_y + 14, hx + 7, rail_y + 30], 0, 180, fill=DARK, width=3)


def _back_door(d):
    """Door on the back wall. The small pane is the night lot. Squatch sneaks in here."""
    x0, x1 = 720, 852
    y1 = FLOOR_Y
    y0 = y1 - 172
    d.rounded_rectangle([x0, y0, x1, y1], radius=6, fill=WOOD, outline=DARK, width=4)
    d.rounded_rectangle([x0 + 30, y0 + 16, x1 - 30, y0 + 78], radius=4, fill=NAVY, outline=DARK, width=3)
    # Brass-brown, the same brown as the home crate legs. Not the yellow lamp colour.
    d.ellipse([x1 - 24, (y0 + y1) // 2 - 6, x1 - 12, (y0 + y1) // 2 + 6],
              fill=(201, 138, 58), outline=DARK, width=2)


def _wash_counter(d):
    x0, x1, top, bot = 168, 680, 300, 420
    d.rounded_rectangle([x0, top, x1, bot], radius=8, fill=SHELF, outline=DARK, width=4)
    d.rounded_rectangle([x0 - 10, top - 16, x1 + 10, top + 10], radius=6, fill=CREAM, outline=DARK, width=4)
    # Sink under the window.
    d.rounded_rectangle([250, top - 4, 430, top + 52], radius=10, fill=BASIN, outline=DARK, width=4)
    d.ellipse([276, top + 8, 404, top + 40], fill=BASIN_IN, outline=DARK, width=2)
    # Faucet, standing on the back rim of the basin.
    d.rounded_rectangle([326, top - 6, 354, top + 8], radius=3, fill=STEEL, outline=DARK, width=2)
    d.arc([312, top - 52, 368, top - 4], 200, 340, fill=DARK, width=4)
    d.line([(340, top - 8), (340, top + 8)], fill=DARK, width=4)
    # Empty dish area, to the right of the basin. No plates.
    d.rounded_rectangle([460, top - 2, 640, top + 48], radius=6, fill=BASIN_IN, outline=DARK, width=3)
    for i in range(7):
        x = 478 + i * 24
        d.line([(x, top + 4), (x, top + 40)], fill=STEEL, width=3)


def _stove(d):
    x0, y0, x1, y1 = 900, 248, 1140, 468
    d.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=SCREEN, outline=DARK, width=4)
    d.rounded_rectangle([x0 + 14, y0 + 14, x1 - 14, y0 + 116], radius=4, fill=(48, 52, 62), outline=DARK, width=3)
    for (cx, cy) in ((x0 + 70, y0 + 42), (x0 + 170, y0 + 42), (x0 + 70, y0 + 86), (x0 + 170, y0 + 86)):
        d.ellipse([cx - 16, cy - 13, cx + 16, cy + 13], outline=STEEL, width=3)
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=DARK)
    d.rounded_rectangle([x0 + 16, y0 + 134, x1 - 16, y1 - 14], radius=4, fill=(62, 68, 82), outline=DARK, width=3)
    d.rounded_rectangle([x0 + 90, y0 + 148, x1 - 90, y0 + 160], radius=2, fill=STEEL, outline=DARK, width=2)


def _pot(d, cx, shelf_y):
    d.rounded_rectangle([cx - 18, shelf_y - 40, cx + 18, shelf_y - 6], radius=5, fill=GRAY, outline=DARK, width=3)
    d.ellipse([cx - 20, shelf_y - 50, cx + 20, shelf_y - 34], fill=STEEL, outline=DARK, width=3)
    d.arc([cx - 8, shelf_y - 62, cx + 8, shelf_y - 46], 200, 340, fill=DARK, width=3)


def _pot_shelf(d):
    x0, y = 930, 168
    d.line([(x0 + 16, y), (x0 + 16, y + 18)], fill=DARK, width=3)
    d.line([(x0 + 164, y), (x0 + 164, y + 18)], fill=DARK, width=3)
    d.rounded_rectangle([x0, y, x0 + 180, y + 14], radius=3, fill=SHELF, outline=DARK, width=3)
    for cx in (x0 + 36, x0 + 90, x0 + 144):
        _pot(d, cx, y)


def _prep_table(d):
    """Empty work table on the open floor. Nothing on it."""
    x0, x1, top, bot = 430, 700, 560, 720
    d.line([(x0 + 18, top + 18), (x0 + 18, bot)], fill=DARK, width=4)
    d.line([(x1 - 18, top + 18), (x1 - 18, bot)], fill=DARK, width=4)
    d.line([(x0 + 18, bot), (x1 - 18, bot)], fill=DARK, width=4)
    d.rounded_rectangle([x0, top, x1, top + 22], radius=4, fill=SHELF, outline=DARK, width=4)


def _bin(d):
    x0, y0, x1, y1 = 108, 630, 196, 748
    d.polygon([(x0 + 10, y0), (x1 - 10, y0), (x1, y1), (x0, y1)], fill=GRAY)
    d.line([(x0 + 10, y0), (x1 - 10, y0), (x1, y1), (x0, y1), (x0 + 10, y0)], fill=DARK, width=4)
    d.rounded_rectangle([x0 + 2, y0 - 12, x1 - 2, y0 + 6], radius=3, fill=STEEL, outline=DARK, width=3)


def draw_kitchen(im=None):
    if im is None:
        im = Image.new("RGB", (W, H), OUT)
    d = ImageDraw.Draw(im)
    _walls(d)
    _window(d)
    _pot_shelf(d)
    _back_door(d)
    _wash_counter(d)
    _stove(d)
    _prep_table(d)
    _bin(d)
    # Lower right stays bare on purpose: that corner has no mop.
    _frame(d)
    return im


if __name__ == "__main__":
    draw_kitchen().save(PNG)
    print("wrote", PNG)
