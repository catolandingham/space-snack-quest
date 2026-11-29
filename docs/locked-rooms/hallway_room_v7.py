"""Hallway v7 (Space Snack Quest), locked by Brian on 2026-11-28 (round 9, fix 59).

Brian: "Yes, the hallway looks good." and "since that's supposed to be a door down, it doesn't make sense that they
would get hidden behind it ... make that an opening rather than have the whole door visible, and only when you walk
up to the opening and try to enter, then the keypad's there ... similar to the other two openings, but there's a line
that closes it." He approved the mock (Snack Quest Chat, 2026-11-28).

Made from hallway_room.py's v6 (hallway-room-empty-v6.png, which stays as history), changing only the office door:
  - the door slab and the keypad beside it are gone (the game draws the keypad, only when he is at the opening);
  - a break in the front (bottom) wall where the door stood, cut like the two side openings (cut_left_doorway's
    language, turned to the bottom wall);
  - one thick near-black line a little inside the wall closes the opening (the game slides it aside when the door
    opens).
Edited from a copy of v6 because hallway_room.py needs fonts not on this Mac; the cut uses that script's numbers.

    python3 docs/locked-rooms/hallway_room_v7.py
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "hallway-room-empty-v6.png")
OUT_PATH = os.path.join(HERE, "hallway-room-empty-v7.png")

# hallway_room.py's numbers
OUT = (226, 229, 237)
DARK = (34, 36, 44)
FLOOR = (234, 229, 218)
L, T, R, B = 40, 60, 1240, 800
BW = 7
OFF_DOOR_W, OFF_DOOR_H = 130, 160
OFF_DOOR_CX = 640
KEY_W, KEY_GAP = 36, 18
X0 = OFF_DOOR_CX - OFF_DOOR_W // 2
X1 = X0 + OFF_DOOR_W
# the closing line: near-black, thick, a little inside the wall (the mock's line)
LINE = (22, 26, 40)
LINE_Y = B - BW - 14
LINE_W = 8


def draw_hallway_v7():
    im = Image.open(SRC).convert("RGB")
    d = ImageDraw.Draw(im)
    # the door slab and the keypad, gone (floor again)
    d.rectangle([X0 - 8, B - BW - 2 - OFF_DOOR_H - 8, X1 + KEY_GAP + KEY_W + 8, B - BW - 1], fill=FLOOR)
    # the break in the front wall (cut_left_doorway, turned to the bottom wall)
    d.rectangle([X0, B - BW - 1, X1, B + 2], fill=FLOOR)
    d.rectangle([X0, B + 3, X1, B + 12], fill=OUT)
    for x in (X0, X1):
        d.line([(x, B - BW - 1), (x, B + 1)], fill=DARK, width=4)
    # the line that closes it
    d.line([(X0, LINE_Y), (X1, LINE_Y)], fill=LINE, width=LINE_W)
    return im


if __name__ == "__main__":
    im = draw_hallway_v7()
    im.save(OUT_PATH)
    print("wrote", OUT_PATH, im.size)
