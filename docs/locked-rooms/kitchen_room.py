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
  serving window       Gloop looks in; the empty rail is the diner's rail, far side
  door to the diner    left-wall cut. Mops goes out front; the cook runs out
  back door            right-wall cut. The lot's plain kitchen door; beat "back"

No words.
"""
import os

from PIL import Image, ImageDraw

from hallway_room import W, H, OUT, WALL, FLOOR, LINE, DARK, L, T, R, B, BW
from home_room import WOOD, GRAY

CREAM = (255, 250, 240)
SHELF = (205, 187, 152)
SCREEN = (89, 101, 125)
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


def cut_right_doorway(d):
    d.rectangle([R - BW - 1, DOOR_Y0, R + 2, DOOR_Y1], fill=FLOOR)
    d.rectangle([R + 3, DOOR_Y0, R + 12, DOOR_Y1], fill=OUT)
    for y in (DOOR_Y0, DOOR_Y1):
        d.line([(R - BW, y), (R + 1, y)], fill=DARK, width=4)


def _frame(d):
    d.rounded_rectangle([L, T, R, B], radius=24, outline=DARK, width=BW)
    cut_left_doorway(d)
    cut_right_doorway(d)


def _window(d):
    """Smaller serving window (R28), over the sink. Empty rail on the far side."""
    x0, y0, x1, y1 = 300, 108, 600, 228
    d.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=(196, 188, 172), outline=DARK, width=5)
    # The diner's ticket rail, seen through the pass. Hooks hang down. No tickets.
    rail_y = y0 + 16
    d.rounded_rectangle([x0 + 36, rail_y, x1 - 36, rail_y + 10], radius=3, fill=WOOD, outline=DARK, width=3)
    for i in range(4):
        hx = x0 + 70 + i * 52
        d.line([(hx, rail_y + 10), (hx, rail_y + 26)], fill=DARK, width=3)
        d.arc([hx - 7, rail_y + 16, hx + 7, rail_y + 32], 0, 180, fill=DARK, width=3)
    d.rounded_rectangle([x0 - 8, y1 - 4, x1 + 8, y1 + 12], radius=4, fill=SHELF, outline=DARK, width=3)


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


def draw_kitchen(im=None):
    if im is None:
        im = Image.new("RGB", (W, H), OUT)
    d = ImageDraw.Draw(im)
    _walls(d)
    _window(d)
    _pot_shelf(d)
    _wash_counter(d)
    _stove(d)
    _frame(d)
    return im


if __name__ == "__main__":
    draw_kitchen().save(PNG)
    print("wrote", PNG)
