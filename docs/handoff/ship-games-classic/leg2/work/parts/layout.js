    // Leg 2 (PROPOSED): the route board (a screen with the route in pictures), the fuel gauge, and a soup spill on the floor
    o.board = port ? { x: W * 0.405, y: s0 + sh * 0.06, w: W * 0.31, h: Math.max(60, sh * 0.42) } : { x: W * 0.848, y: H * 0.1, w: W * 0.135, h: H * 0.2 };
    o.gauge = { x: W * (port ? 0.76 : 0.855), y: s0 + sh * 0.1, w: W * (port ? 0.2 : 0.11), h: sh * 0.8 };
    o.bench = { x: W * 0.36, y: o.floorTop - sh * 0.05, w: W * 0.3, h: (o.floorBot - o.floorTop) * 0.22 };
