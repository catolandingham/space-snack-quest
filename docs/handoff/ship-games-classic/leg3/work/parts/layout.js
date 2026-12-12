    // Leg 3 (PROPOSED): Zip's star map on the wall, a pretzel barrel against the back wall, a rover asleep on the floor
    o.board = port ? { x: W * 0.405, y: s0 + sh * 0.06, w: W * 0.31, h: Math.max(60, sh * 0.42) } : { x: W * 0.848, y: H * 0.1, w: W * 0.135, h: H * 0.2 };
    { const bw = port ? W * 0.19 : W * 0.095, bh = bw * 1.25; o.barrel = { x: W * (port ? 0.775 : 0.865), y: o.floorTop + 4 - bh, w: bw, h: bh }; }
    o.bench = { x: W * 0.36, y: o.floorTop - sh * 0.05, w: W * 0.3, h: (o.floorBot - o.floorTop) * 0.22 };
