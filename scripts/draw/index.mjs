// Draws every illustration and writes it to src/illustrations/*.svg.
// Run it with `pnpm draw` after changing a scene. Colours are CSS variables,
// so the drawings follow the theme in src/config/wedding.ts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dots, ink, place, rand, seed, spline, svg, wash, water } from './ink.mjs';

const INK = 'var(--ink)';
const PERSIMMON = 'var(--persimmon)';
const BUTTER = 'var(--butter)';
const SHEET = 'var(--sheet)';
const BLUSH = 'var(--blush)';
const line = (a, b, o) => ink([a, b], { step: 9, ...o });
const poly = (pts, o) => ink([...pts, pts[0]], { straight: true, wobble: 1.1, ...o });
const box = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h]
];

const PEAR = [
  [-13, -92],
  [13, -94],
  [29, -62],
  [39, -22],
  [65, 18],
  [75, 60],
  [52, 97],
  [6, 106],
  [-46, 98],
  [-74, 62],
  [-67, 16],
  [-41, -22],
  [-29, -62]
];

function pear(x, y, s = 1, deg = 0, o = {}) {
  const at = (pts) => place(pts, x, y, s, deg);
  const w = o.w ?? 2.8;
  let out = wash(at(PEAR), o.fill ?? BUTTER, { dx: 6 * s, dy: 5 * s });
  if (o.blush !== false)
    out += wash(
      at([
        [24, -30],
        [56, 14],
        [66, 58],
        [40, 90],
        [22, 60],
        [30, 20]
      ]),
      o.blush ?? PERSIMMON,
      { dx: 5 * s, dy: 4 * s }
    );
  out += ink(at(PEAR), { closed: true, w });
  out += ink(
    at([
      [-1, -90],
      [2, -112],
      [12, -134],
      [9, -142]
    ]),
    { w: w * 1.5 }
  );
  // Shading follows the fruit's belly on one side only.
  for (let i = 0; i < 6; i++) {
    const t = i * 13;
    out += ink(
      at([
        [-64 + i * 6, 34 + i * 9],
        [-52 + i * 7, 58 + t * 0.55],
        [-36 + i * 8, 78 + t * 0.32]
      ]),
      { w: w * 0.6, step: 9 }
    );
  }
  out += ink(
    at([
      [-20, -54],
      [-26, -24],
      [-44, 4]
    ]),
    { w: w * 0.6 }
  );
  out += dots(at(Array.from({ length: 11 }, () => [rand(-26, 34), rand(-10, 78)])), INK, 1.5 * Math.max(0.7, s));
  out += ink(
    at([
      [-8, 104],
      [0, 97],
      [10, 104]
    ]),
    { w: w * 0.9 }
  );
  return out;
}

function leaf(x, y, len, deg, solid = true) {
  const at = (pts) => place(pts, x, y, len / 100, deg);
  const shape = [
    [0, 0],
    [22, -20],
    [54, -25],
    [84, -12],
    [102, 2],
    [82, 12],
    [52, 20],
    [22, 14]
  ];
  let out = wash(at(shape), solid ? INK : BUTTER, { dx: solid ? 0 : 3, dy: solid ? 0 : 3, wobble: 0.8 });
  const c = solid ? BLUSH : INK;
  out += ink(
    at([
      [4, 0],
      [48, -4],
      [92, 1]
    ]),
    { w: 1.9, color: c }
  );
  for (const t of [26, 44, 62]) {
    out += ink(
      at([
        [t, -3],
        [t + 13, -14]
      ]),
      { w: 1.3, color: c }
    );
    out += ink(
      at([
        [t + 2, -2],
        [t + 14, 8]
      ]),
      { w: 1.3, color: c }
    );
  }
  if (!solid) out += ink(at(shape), { closed: true, w: 2 });
  return out;
}

const scenes = {};

// Pears on the bough: hangs over the invitation from the top right corner.
scenes['pear-branch'] = () => {
  seed(4);
  let b = '';
  const bough = [
    [700, 40],
    [600, 92],
    [486, 104],
    [372, 150],
    [250, 158],
    [120, 214]
  ];
  b += leaf(560, 96, 120, -128) + leaf(300, 156, 116, -118) + leaf(430, 122, 96, -70, false);
  b += ink(bough, { w: 13, wobble: 2.4 });
  b += ink(
    [
      [486, 104],
      [456, 170],
      [447, 226]
    ],
    { w: 6 }
  );
  b += ink(
    [
      [372, 150],
      [330, 90],
      [262, 60]
    ],
    { w: 6 }
  );
  b += ink(
    [
      [250, 158],
      [238, 206],
      [243, 244]
    ],
    { w: 5 }
  );
  b += ink(
    [
      [600, 92],
      [602, 150],
      [587, 204]
    ],
    { w: 6 }
  );
  b += ink(
    [
      [690, 52],
      [590, 101],
      [480, 113]
    ],
    { w: 1.4, color: BLUSH }
  );
  b += leaf(266, 62, 118, 196) + leaf(290, 74, 92, 250, false) + leaf(122, 212, 128, 158) + leaf(150, 204, 96, 96);
  b += pear(438, 350, 0.98, 4) + pear(594, 306, 0.8, -7, { blush: false }) + pear(222, 338, 0.76, 8);
  b += leaf(446, 210, 122, 28) + leaf(600, 176, 96, 46, false) + leaf(224, 224, 92, 152) + leaf(612, 170, 84, 150);
  return svg(720, 480, b);
};

scenes.pear = () => {
  seed(11);
  return svg(200, 290, leaf(104, 40, 86, -14) + pear(94, 172, 0.98, -3));
};

scenes['pear-half'] = () => {
  seed(12);
  const at = (p) => place(p, 96, 172, 1, 4);
  let b = wash(at(PEAR), SHEET, { dx: 0, dy: 0 }) + ink(at(PEAR), { closed: true, w: 6, color: PERSIMMON });
  b += ink(at(PEAR.map(([x, y]) => [x * 0.93, y * 0.95])), { closed: true, w: 1.6 });
  b += ink(
    at([
      [0, -84],
      [2, -30],
      [0, 22]
    ]),
    { w: 1.8 }
  );
  b += wash(
    at([
      [0, 16],
      [20, 34],
      [22, 58],
      [2, 76],
      [-20, 58],
      [-18, 34]
    ]),
    BUTTER,
    { dx: 3, dy: 3 }
  );
  b += ink(
    at([
      [0, 16],
      [20, 34],
      [22, 58],
      [2, 76],
      [-20, 58],
      [-18, 34]
    ]),
    { closed: true, w: 1.9 }
  );
  for (const s of [-1, 1])
    b += wash(
      at([
        [s * 3, 36],
        [s * 11, 46],
        [s * 5, 62]
      ]),
      INK,
      { dx: 0, dy: 0, wobble: 0.4 }
    );
  b += ink(
    at([
      [0, -92],
      [6, -116],
      [16, -134]
    ]),
    { w: 4.4 }
  );
  return svg(200, 290, b);
};

function ferryBody() {
  let b = '';
  const hull = [
    [42, 176],
    [120, 186],
    [300, 188],
    [432, 176],
    [486, 158],
    [462, 226],
    [420, 244],
    [120, 246],
    [70, 232]
  ];
  b += wash(
    [
      [42, 176],
      [300, 188],
      [486, 158],
      [456, 232],
      [420, 244],
      [110, 246],
      [66, 228]
    ],
    PERSIMMON,
    { straight: true, dx: 5, dy: 4 }
  );
  b += ink(
    [
      [42, 176],
      [120, 187],
      [300, 189],
      [432, 177],
      [490, 156]
    ],
    { w: 3.4 }
  );
  b += ink([hull[4], [476, 196], [456, 230], [420, 245], [260, 249], [120, 247], [68, 230], [50, 200], [42, 176]], {
    w: 3.4
  });
  b += ink(
    [
      [60, 204],
      [200, 214],
      [380, 212],
      [472, 192]
    ],
    { w: 1.7, color: SHEET }
  );
  b += dots(
    [
      [126, 226],
      [170, 229],
      [214, 230],
      [258, 231],
      [302, 230],
      [346, 228]
    ],
    SHEET,
    4.4
  );
  // Wheelhouse
  b += wash(box(292, 70, 104, 108), SHEET, { straight: true, dx: 0, dy: 0 });
  b += poly(
    [
      [290, 70],
      [398, 66],
      [400, 178],
      [292, 182]
    ],
    { w: 2.8 }
  );
  b += wash(
    [
      [278, 58],
      [410, 52],
      [414, 68],
      [280, 74]
    ],
    INK,
    { straight: true, dx: 0, dy: 0 }
  );
  for (const x of [302, 336, 370]) {
    b += wash(box(x, 86, 24, 32), BUTTER, { straight: true, dx: 3, dy: 3 }) + poly(box(x, 86, 24, 32), { w: 2 });
  }
  b += poly(
    [
      [330, 180],
      [330, 132],
      [356, 131],
      [356, 180]
    ],
    { w: 2 }
  );
  // Cabin, funnel, rails, mast
  b += wash(box(150, 116, 142, 66), SHEET, { straight: true, dx: 0, dy: 0 });
  b += ink(
    [
      [150, 184],
      [149, 118],
      [292, 114]
    ],
    { straight: true, w: 2.6 }
  );
  for (const x of [166, 206, 246]) b += poly(box(x, 134, 26, 22), { w: 1.9 });
  b += wash(
    [
      [206, 62],
      [238, 60],
      [242, 116],
      [204, 117]
    ],
    BUTTER,
    { straight: true }
  );
  b += wash(
    [
      [205, 74],
      [239, 72],
      [240, 88],
      [205, 90]
    ],
    PERSIMMON,
    { straight: true, dx: 1, dy: 1 }
  );
  b += poly(
    [
      [206, 60],
      [238, 58],
      [243, 115],
      [203, 117]
    ],
    { w: 2.6 }
  );
  b += ink(
    [
      [64, 176],
      [66, 142],
      [148, 146]
    ],
    { straight: true, w: 2 }
  );
  for (const x of [84, 104, 126]) b += line([x, 144], [x, 182], { w: 1.6 });
  b += line([346, 60], [347, 6], { w: 2.8 });
  b +=
    wash(
      [
        [348, 8],
        [384, 17],
        [349, 28]
      ],
      PERSIMMON,
      { straight: true, dx: 1, dy: 1 }
    ) +
    ink(
      [
        [348, 7],
        [386, 17],
        [349, 29]
      ],
      { straight: true, w: 2 }
    );
  b += line([346, 12], [482, 156], { w: 1.2 }) + line([346, 12], [66, 142], { w: 1.2 });
  // Two people at the rail
  for (const [x, h] of [
    [96, 118],
    [118, 112]
  ]) {
    b +=
      dots([[x, h]], INK, 5.5) +
      ink(
        [
          [x, h + 8],
          [x - 2, h + 24],
          [x, h + 36]
        ],
        { w: 7 }
      );
  }
  b += ink(
    [
      [222, 50],
      [214, 34],
      [232, 22],
      [222, 6],
      [196, 0]
    ],
    { w: 2 }
  );
  return b;
}

scenes.ferry = () => {
  seed(21);
  return svg(
    540,
    310,
    `<g transform="translate(8 10)">${ferryBody()}</g>` + water(0, 540, 262, 4, { gap: 12 }),
    'Ink drawing of a small island ferry'
  );
};

scenes.boathouse = () => {
  seed(31);
  let b = wash(
    [
      [20, 330],
      [150, 300],
      [380, 296],
      [620, 316],
      [650, 440],
      [20, 440]
    ],
    BLUSH,
    { dx: 0, dy: 0 }
  );
  b +=
    ink(
      [
        [0, 250],
        [70, 226],
        [130, 236],
        [196, 214]
      ],
      { w: 2 }
    ) +
    ink(
      [
        [500, 220],
        [570, 200],
        [660, 222]
      ],
      { w: 2 }
    );
  for (let i = 0; i < 7; i++)
    b += line([510 + i * 20, 216 + (i % 2) * 5], [516 + i * 20, 194 - (i % 3) * 9], { w: 2.4 });
  // stilts
  for (const x of [196, 262, 330, 398, 466])
    b += ink(
      [
        [x, 296],
        [x + 1, 330],
        [x - 2, 362]
      ],
      { w: 6 }
    );
  b +=
    ink(
      [
        [196, 344],
        [262, 304]
      ],
      { w: 2 }
    ) +
    ink(
      [
        [398, 306],
        [466, 346]
      ],
      { w: 2 }
    );
  // walls
  const wall = [
    [186, 164],
    [332, 60],
    [478, 162],
    [478, 296],
    [186, 298]
  ];
  b += wash(wall, PERSIMMON, { straight: true, dx: 6, dy: 5 }) + poly(wall, { w: 3 });
  for (let x = 204; x < 474; x += 17) {
    const top = 164 - (1 - Math.abs(x - 332) / 146) * 100;
    b += line([x, top + 8], [x + rand(-1, 1), 293], { w: 1.4 });
  }
  b += ink(
    [
      [166, 180],
      [332, 50],
      [498, 176]
    ],
    { straight: true, w: 8 }
  );
  // open doors with light inside
  b +=
    wash(box(276, 178, 112, 118), BUTTER, { straight: true, dx: 0, dy: 0 }) + poly(box(276, 178, 112, 118), { w: 3 });
  b +=
    wash(box(234, 178, 42, 118), INK, { straight: true, dx: 0, dy: 0 }) +
    wash(box(388, 178, 42, 118), INK, { straight: true, dx: 0, dy: 0 });
  b +=
    ink(
      [
        [238, 182],
        [272, 292]
      ],
      { w: 1.6, color: BLUSH }
    ) +
    ink(
      [
        [392, 292],
        [426, 182]
      ],
      { w: 1.6, color: BLUSH }
    );
  b +=
    ink(
      [
        [286, 262],
        [378, 260]
      ],
      { w: 3 }
    ) +
    line([296, 262], [294, 294], { w: 2.2 }) +
    line([368, 262], [370, 294], { w: 2.2 });
  for (const [x, y] of [
    [304, 236],
    [332, 232],
    [358, 238]
  ])
    b +=
      dots([[x, y]], INK, 6) +
      ink(
        [
          [x, y + 8],
          [x, y + 24]
        ],
        { w: 9 }
      );
  b +=
    wash(
      [
        [318, 108],
        [346, 108],
        [346, 136],
        [318, 136]
      ],
      BUTTER,
      { straight: true, dx: 2, dy: 2 }
    ) +
    poly(box(318, 108, 28, 28), { w: 2.2 }) +
    line([332, 108], [332, 136], { w: 1.5 });
  // deck
  b +=
    ink(
      [
        [120, 298],
        [330, 301],
        [560, 296]
      ],
      { w: 6 }
    ) +
    ink(
      [
        [120, 310],
        [330, 313],
        [560, 308]
      ],
      { w: 2 }
    );
  // lantern strings
  for (const [x1, y1, x2, y2] of [
    [498, 178, 604, 150],
    [166, 182, 62, 156]
  ]) {
    const m = [(x1 + x2) / 2, Math.max(y1, y2) + 16];
    b += ink([[x1, y1], m, [x2, y2]], { w: 1.8 });
    for (const t of [0.22, 0.5, 0.78]) {
      const x = x1 + (x2 - x1) * t;
      const y = y1 * (1 - t) + y2 * t + 4 * t * (1 - t) * (m[1] - (y1 + y2) / 2) + 11;
      b +=
        wash(
          [
            [x - 8, y - 7],
            [x + 8, y - 7],
            [x + 9, y + 9],
            [x - 8, y + 9]
          ],
          BUTTER,
          { dx: 1, dy: 1 }
        ) +
        ink(
          [
            [x - 8, y - 8],
            [x + 8, y - 8],
            [x + 9, y + 9],
            [x - 8, y + 9]
          ],
          { closed: true, w: 1.8 }
        );
    }
    b += line([x2, y2 - 6], [x2 + 1, 298], { w: 4 });
  }
  // rowing boat
  b +=
    wash(
      [
        [508, 372],
        [560, 382],
        [628, 370],
        [606, 396],
        [530, 398]
      ],
      SHEET,
      { dx: 3, dy: 3 }
    ) +
    ink(
      [
        [504, 370],
        [560, 382],
        [632, 368],
        [608, 396],
        [532, 399]
      ],
      { closed: true, w: 2.6 }
    ) +
    line([540, 384], [596, 356], { w: 2.4 });
  b += water(10, 496, 356, 6, { gap: 14 }) + water(480, 650, 408, 2, { gap: 14 });
  return svg(660, 440, b, 'Ink drawing of a boathouse on stilts, lit from inside');
};

function tree(x, y, s, o = {}) {
  let b = '';
  const at = (p) => place(p, x, y, s);
  const crown = [
    [-92, -120],
    [-70, -182],
    [-14, -214],
    [48, -202],
    [92, -156],
    [98, -104],
    [56, -72],
    [4, -80],
    [-52, -70]
  ];
  b += wash(at(crown), o.fill ?? BUTTER, { dx: 8, dy: 6 });
  b +=
    ink(
      at([
        [-8, 0],
        [-4, -40],
        [-12, -84],
        [-34, -130]
      ]),
      { w: 11 * s }
    ) +
    ink(
      at([
        [-6, -60],
        [22, -104],
        [40, -146]
      ]),
      { w: 7 * s }
    ) +
    ink(
      at([
        [-10, -88],
        [2, -130],
        [-6, -168]
      ]),
      { w: 5 * s }
    );
  const rim = spline(crown, true, 24);
  for (let i = 0; i < rim.length; i++) {
    const [rx, ry] = rim[i];
    const a = (Math.atan2(ry + 140, rx) * 180) / Math.PI;
    b += ink(
      at(
        place(
          [
            [-13, 5],
            [-3, -7],
            [9, -5],
            [14, 6]
          ],
          rx,
          ry,
          1,
          a + 90
        )
      ),
      { w: 2.4, step: 9 }
    );
  }
  for (let i = 0; i < 15; i++) {
    const a = rand(0, 6.28);
    const r = rand(12, 74);
    const [lx, ly] = at([[Math.cos(a) * r, -140 + Math.sin(a) * r * 0.72]])[0];
    b += wash(
      place(
        [
          [0, 0],
          [8, -6],
          [19, -3],
          [24, 1],
          [16, 6],
          [7, 5]
        ],
        lx,
        ly,
        s,
        rand(0, 360)
      ),
      INK,
      { dx: 0, dy: 0, wobble: 0.4 }
    );
  }
  for (const [px, py] of o.pears ?? [
    [-50, -112],
    [22, -96],
    [58, -128],
    [-16, -152]
  ]) {
    const small = [
      [-3, -12],
      [4, -12],
      [10, 4],
      [7, 13],
      [-6, 13],
      [-10, 4]
    ];
    b +=
      wash(at(place(small, px, py)), PERSIMMON, { dx: 1, dy: 1, wobble: 0.3 }) +
      ink(at(place(small, px, py)), { closed: true, w: 1.5, step: 5 });
  }
  return b;
}

scenes.orchard = () => {
  seed(41);
  let b = wash(
    [
      [0, 350],
      [200, 322],
      [480, 330],
      [800, 318],
      [800, 460],
      [0, 460]
    ],
    BLUSH,
    { dx: 0, dy: 0 }
  );
  b += ink(
    [
      [0, 306],
      [170, 286],
      [360, 296],
      [600, 280],
      [800, 298]
    ],
    { w: 1.8 }
  );
  b += tree(322, 316, 0.62) + tree(516, 312, 0.6, { fill: BLUSH });
  b += tree(130, 350, 1.12) + tree(676, 344, 1.12);
  // bunting
  b += ink(
    [
      [196, 176],
      [310, 224],
      [410, 232],
      [520, 222],
      [612, 168]
    ],
    { w: 1.8 }
  );
  spline(
    [
      [196, 176],
      [310, 224],
      [410, 232],
      [520, 222],
      [612, 168]
    ],
    false,
    34
  ).forEach(([x, y], i) => {
    if (i % 1 === 0)
      b += wash(
        [
          [x - 9, y + 1],
          [x + 9, y + 1],
          [x, y + 21]
        ],
        [PERSIMMON, INK, BUTTER][i % 3],
        { straight: true, dx: 0, dy: 0 }
      );
  });
  // the long table
  const cloth = [
    [236, 352],
    [566, 346],
    [596, 372],
    [596, 398],
    [212, 404],
    [210, 378]
  ];
  b +=
    wash(cloth, SHEET, { straight: true, dx: 0, dy: 0 }) +
    ink(
      [
        [236, 352],
        [566, 346],
        [597, 372],
        [210, 379],
        [236, 352]
      ],
      { straight: true, w: 2.6 }
    ) +
    ink(
      [
        [210, 379],
        [212, 405],
        [597, 399],
        [597, 372]
      ],
      { straight: true, w: 2.4 }
    );
  for (let x = 236; x < 590; x += 24) b += line([x, 382], [x + 1, 398], { w: 1.2, color: PERSIMMON });
  for (const x of [236, 400, 572]) b += line([x, 404], [x + 1, 430], { w: 4 });
  for (let i = 0; i < 6; i++) {
    const x = 266 + i * 56;
    b += ink(
      [
        [x, 362],
        [x + 9, 359],
        [x + 18, 362],
        [x + 9, 366]
      ],
      { closed: true, w: 1.6, step: 5 }
    );
  }
  for (const x of [322, 432, 520]) {
    b +=
      wash(
        [
          [x - 5, 330],
          [x + 5, 330],
          [x + 7, 360],
          [x - 7, 360]
        ],
        INK,
        { dx: 0, dy: 0 }
      ) + line([x, 332], [x, 318], { w: 3.6 });
  }
  for (const x of [250, 310, 370, 430, 490, 550])
    b +=
      ink(
        [
          [x, 442],
          [x, 412],
          [x + 30, 411],
          [x + 31, 441]
        ],
        { straight: true, w: 2.6 }
      ) + line([x, 424], [x + 30, 423], { w: 2 });
  for (let i = 0; i < 46; i++) {
    const [x, y] = [rand(10, 790), rand(372, 452)];
    if (x > 200 && x < 606) continue;
    b += line([x, y], [x + rand(-5, 5), y - rand(8, 16)], { w: 1.7 });
  }
  return svg(800, 460, b, 'Ink drawing of a long table laid between old pear trees');
};

scenes.cove = () => {
  seed(51);
  let b =
    wash(
      [
        [590, 90],
        [650, 106],
        [668, 160],
        [624, 200],
        [566, 188],
        [544, 132]
      ],
      BUTTER,
      { dx: 5, dy: 4 }
    ) +
    ink(
      [
        [590, 88],
        [650, 104],
        [668, 158],
        [624, 198],
        [566, 186],
        [544, 130]
      ],
      { closed: true, w: 2.4 }
    );
  b += ink(
    [
      [0, 190],
      [90, 158],
      [180, 172],
      [262, 148],
      [340, 186]
    ],
    { w: 2.6 }
  );
  b += wash(
    [
      [0, 194],
      [90, 162],
      [180, 176],
      [262, 152],
      [338, 190],
      [0, 206]
    ],
    INK,
    { dx: 0, dy: 0 }
  );
  b += ink(
    [
      [0, 208],
      [260, 204],
      [500, 208],
      [720, 204]
    ],
    { w: 2 }
  );
  // jetty
  const deck = [
    [0, 330],
    [356, 268],
    [398, 286],
    [0, 378]
  ];
  b +=
    wash(deck, SHEET, { straight: true, dx: 0, dy: 0 }) +
    ink(
      [
        [0, 330],
        [356, 268],
        [398, 286],
        [0, 378]
      ],
      { straight: true, w: 3 }
    );
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    b += line([356 * t, 330 - 62 * t], [398 * t, 378 - 92 * t], { w: 1.7 });
  }
  for (const [x, y] of [
    [60, 366],
    [190, 336],
    [316, 306],
    [394, 288]
  ])
    b += ink(
      [
        [x, y],
        [x + 1, y + 34],
        [x - 1, y + 58]
      ],
      { w: 6 }
    );
  // towel, coffee pot and cups
  b +=
    wash(
      [
        [150, 302],
        [226, 288],
        [238, 312],
        [160, 328]
      ],
      PERSIMMON,
      { straight: true, dx: 2, dy: 2 }
    ) +
    poly(
      [
        [150, 302],
        [226, 288],
        [238, 312],
        [160, 328]
      ],
      { w: 2.2 }
    ) +
    line([166, 304], [174, 322], { w: 2, color: SHEET }) +
    line([212, 296], [222, 312], { w: 2, color: SHEET });
  b +=
    wash(
      [
        [268, 250],
        [292, 248],
        [298, 284],
        [264, 286]
      ],
      INK,
      { straight: true, dx: 0, dy: 0 }
    ) +
    ink(
      [
        [294, 256],
        [310, 260],
        [298, 276]
      ],
      { w: 3 }
    ) +
    ink(
      [
        [266, 260],
        [252, 250]
      ],
      { w: 4 }
    ) +
    line([272, 246], [288, 245], { w: 4 }) +
    ink(
      [
        [278, 236],
        [272, 224],
        [284, 214],
        [278, 200]
      ],
      { w: 1.8 }
    );
  // swimmers
  for (const [x, y, c] of [
    [470, 262, PERSIMMON],
    [560, 292, BUTTER],
    [510, 330, INK]
  ]) {
    b +=
      wash(
        [
          [x - 13, y - 4],
          [x, y - 17],
          [x + 13, y - 4],
          [x + 9, y + 8],
          [x - 9, y + 8]
        ],
        c,
        { dx: 1, dy: 1 }
      ) +
      ink(
        [
          [x - 14, y - 3],
          [x, y - 17],
          [x + 14, y - 3],
          [x + 10, y + 9],
          [x - 10, y + 9]
        ],
        { closed: true, w: 2.2 }
      );
    b +=
      ink(
        [
          [x - 42, y + 12],
          [x - 14, y + 17],
          [x + 16, y + 16],
          [x + 44, y + 11]
        ],
        { w: 2.2 }
      ) +
      ink(
        [
          [x - 30, y + 23],
          [x, y + 27],
          [x + 32, y + 22]
        ],
        { w: 1.7 }
      );
    b += ink(
      [
        [x + 14, y + 6],
        [x + 30, y - 12],
        [x + 46, y + 2]
      ],
      { w: 4 }
    );
  }
  b +=
    water(420, 720, 226, 2, { gap: 14 }) + water(400, 720, 366, 3, { gap: 14 }) + water(10, 400, 400, 2, { gap: 14 });
  return svg(720, 430, b, 'Ink drawing of a jetty with a coffee pot, and three swimmers');
};

// The three places to stay.
const house = (x, y, w, h, roof, fill) => {
  let b = wash(
    [
      [x, y],
      [x + w / 2, y - roof],
      [x + w, y],
      [x + w, y + h],
      [x, y + h]
    ],
    fill,
    { straight: true, dx: 4, dy: 4 }
  );
  b += ink(
    [
      [x, y],
      [x, y + h],
      [x + w, y + h],
      [x + w, y]
    ],
    { straight: true, w: 2.6 }
  );
  return (
    b +
    ink(
      [
        [x - 12, y + 9],
        [x + w / 2, y - roof],
        [x + w + 12, y + 9]
      ],
      { straight: true, w: 6 }
    )
  );
};
const pane = (x, y, w = 18, h = 24, fill = BUTTER) =>
  wash(box(x, y, w, h), fill, { straight: true, dx: 2, dy: 2 }) +
  poly(box(x, y, w, h), { w: 1.8 }) +
  line([x + w / 2, y], [x + w / 2, y + h], { w: 1.2 });
const grass = (w, y) =>
  ink(
    [
      [4, y],
      [w * 0.3, y - 3],
      [w * 0.7, y + 2],
      [w - 4, y - 1]
    ],
    { w: 2.4 }
  );

scenes['stay-inn'] = () => {
  seed(61);
  let b = house(60, 84, 96, 92, 46, BLUSH) + wash(box(156, 96, 130, 80), SHEET, { straight: true, dx: 3, dy: 3 });
  b +=
    ink(
      [
        [156, 98],
        [288, 94],
        [290, 176]
      ],
      { straight: true, w: 2.6 }
    ) +
    ink(
      [
        [150, 98],
        [172, 62],
        [280, 60],
        [300, 96]
      ],
      { straight: true, w: 5 }
    );
  for (const x of [172, 212, 252]) b += pane(x, 108);
  b += pane(78, 98) + pane(118, 98) + wash(box(98, 138, 22, 38), INK, { straight: true, dx: 0, dy: 0 });
  b +=
    wash(box(240, 34, 16, 28), PERSIMMON, { straight: true }) +
    poly(box(240, 34, 16, 28), { w: 2 }) +
    ink(
      [
        [248, 28],
        [240, 16],
        [252, 6]
      ],
      { w: 1.8 }
    );
  b +=
    line([30, 178], [30, 104], { w: 4 }) +
    wash(box(12, 106, 36, 26), PERSIMMON, { straight: true, dx: 1, dy: 1 }) +
    poly(box(12, 106, 36, 26), { w: 2 }) +
    grass(320, 178);
  return svg(320, 200, b);
};
scenes['stay-cabins'] = () => {
  seed(62);
  let b = '';
  [
    [18, 112, BUTTER],
    [116, 100, PERSIMMON],
    [216, 112, BLUSH]
  ].forEach(([x, y, c]) => {
    b +=
      house(x, y, 78, 174 - y, 40, c) +
      pane(x + 12, y + 18, 18, 20, SHEET) +
      wash(box(x + 44, y + 16, 20, 158 - y), INK, { straight: true, dx: 0, dy: 0 });
  });
  b += ink(
    [
      [8, 46],
      [90, 64],
      [160, 40],
      [250, 62],
      [316, 44]
    ],
    { w: 1.6 }
  );
  for (const [x, y] of [
    [50, 60],
    [126, 58],
    [196, 56],
    [276, 64]
  ])
    b +=
      wash(
        [
          [x - 6, y],
          [x + 6, y],
          [x + 7, y + 13],
          [x - 6, y + 13]
        ],
        BUTTER,
        { dx: 1, dy: 1 }
      ) +
      ink(
        [
          [x - 6, y],
          [x + 6, y],
          [x + 7, y + 13],
          [x - 6, y + 13]
        ],
        { closed: true, w: 1.6, step: 5 }
      );
  return svg(320, 200, b + grass(320, 176));
};
scenes['stay-house'] = () => {
  seed(63);
  let b =
    wash(box(70, 82, 180, 94), SHEET, { straight: true, dx: 3, dy: 3 }) +
    ink(
      [
        [70, 82],
        [70, 176],
        [250, 176],
        [250, 82]
      ],
      { straight: true, w: 2.6 }
    );
  b += wash(
    [
      [52, 84],
      [92, 34],
      [228, 32],
      [270, 82]
    ],
    INK,
    { straight: true, dx: 0, dy: 0 }
  );
  for (const x of [84, 122, 178, 216]) b += pane(x, 94, 18, 22);
  for (const x of [84, 216]) b += pane(x, 134, 18, 26);
  b +=
    wash(box(144, 126, 32, 50), PERSIMMON, { straight: true, dx: 1, dy: 1 }) +
    poly(box(144, 126, 32, 50), { w: 2.2 }) +
    ink(
      [
        [132, 126],
        [160, 110],
        [188, 126]
      ],
      { straight: true, w: 4 }
    );
  for (let i = 0; i < 26; i++) {
    const x = i < 13 ? rand(4, 62) : rand(258, 316);
    b += ink(
      [
        [x, 178],
        [x + rand(-3, 3), 160],
        [x + rand(-12, 12), 178 - rand(24, 44)]
      ],
      { w: 1.8 }
    );
  }
  return svg(320, 200, b + grass(320, 178));
};

// The island is, more or less, a pear lying on its side.
scenes.island = () => {
  seed(71);
  const shore = [
    [322, 92],
    [392, 78],
    [452, 118],
    [492, 182],
    [566, 222],
    [668, 246],
    [762, 300],
    [830, 384],
    [806, 448],
    [838, 520],
    [772, 612],
    [648, 668],
    [530, 652],
    [452, 684],
    [352, 634],
    [282, 560],
    [236, 470],
    [262, 392],
    [250, 306],
    [286, 226],
    [268, 150]
  ];
  let b = '';
  for (const [s, w] of [
    [1.13, 1.2],
    [1.075, 1.5]
  ])
    b += ink(
      shore.map(([x, y]) => [540 + (x - 540) * s, 385 + (y - 385) * s]),
      { closed: true, w, wobble: 3, step: 14 }
    );
  b += wash(shore, SHEET, { dx: 7, dy: 6 }) + ink(shore, { closed: true, w: 3.6, wobble: 1.6 });
  // the orchard, in rows
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 5; c++) {
      const [x, y] = [560 + c * 34 + r * 9, 372 + r * 34 - c * 4];
      b +=
        wash(
          [
            [x - 11, y - 4],
            [x - 6, y - 15],
            [x + 7, y - 15],
            [x + 12, y - 3],
            [x, y + 3]
          ],
          (r + c) % 3 ? BUTTER : PERSIMMON,
          { dx: 2, dy: 2 }
        ) +
        ink(
          [
            [x - 11, y - 4],
            [x - 6, y - 15],
            [x + 7, y - 15],
            [x + 12, y - 3],
            [x, y + 3]
          ],
          { closed: true, w: 1.7, step: 6 }
        ) +
        line([x, y + 2], [x, y + 11], { w: 2.2 });
    }
  // pines in the north, a hill, a pond
  for (const [x, y] of [
    [330, 140],
    [352, 126],
    [376, 150],
    [400, 128],
    [304, 178],
    [432, 170],
    [430, 238],
    [462, 262],
    [494, 246],
    [700, 330],
    [728, 346],
    [752, 330]
  ])
    b +=
      ink(
        [
          [x - 9, y + 8],
          [x, y - 16],
          [x + 9, y + 8]
        ],
        { straight: true, w: 2.2 }
      ) +
      ink(
        [
          [x - 7, y - 1],
          [x, y - 8],
          [x + 7, y - 1]
        ],
        { straight: true, w: 1.6 }
      ) +
      line([x, y + 6], [x, y + 15], { w: 2.2 });
  b += ink(
    [
      [372, 330],
      [410, 292],
      [456, 290],
      [500, 328]
    ],
    { w: 2.2 }
  );
  for (let i = 0; i < 6; i++)
    b += line([424 + i * 11, 298 + Math.abs(i - 2) * 4], [430 + i * 13, 314 + Math.abs(i - 2) * 4], { w: 1.4 });
  const pond = [
    [520, 560],
    [560, 540],
    [606, 552],
    [600, 578],
    [548, 586]
  ];
  b +=
    wash(pond, BLUSH, { dx: 3, dy: 3 }) +
    ink(pond, { closed: true, w: 2 }) +
    ink(
      [
        [540, 564],
        [560, 561],
        [584, 565]
      ],
      { w: 1.4 }
    );
  for (let i = 0; i < 30; i++) {
    const [x, y] = [rand(320, 760), rand(300, 620)];
    if ((x > 540 && x < 740 && y < 460) || (x > 505 && y > 520 && x < 620)) continue;
    b += line([x, y], [x + 3, y - 8], { w: 1.4 }) + line([x + 5, y], [x + 9, y - 6], { w: 1.4 });
  }
  // sea, compass
  b +=
    water(20, 220, 90, 2, { gap: 18 }) +
    water(20, 200, 610, 3, { gap: 18 }) +
    water(640, 980, 120, 3, { gap: 18 }) +
    water(880, 990, 560, 3, { gap: 18 }) +
    water(600, 900, 726, 2, { gap: 14 });
  b +=
    wash(
      [
        [926, 204],
        [938, 252],
        [926, 300],
        [914, 252]
      ],
      PERSIMMON,
      { straight: true, dx: 0, dy: 0 }
    ) +
    poly(
      [
        [926, 204],
        [938, 252],
        [926, 300],
        [914, 252]
      ],
      { w: 2 }
    ) +
    line([884, 252], [968, 251], { w: 2 });
  return svg(1000, 760, b);
};

// Rough edges for the rubber stamps, the postage stamp and the postmark.
const oval = (rx, ry, n = 22) =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * rx, Math.sin((i / n) * 6.2832) * ry]);
scenes['stamp-yes'] = () => {
  seed(81);
  return svg(
    200,
    76,
    ink(
      oval(95, 34).map(([x, y]) => [x + 100, y + 38]),
      { closed: true, w: 4, color: 'currentColor', wobble: 1 }
    ) +
      ink(
        oval(88, 27.5).map(([x, y]) => [x + 100, y + 38]),
        { closed: true, w: 1.6, color: 'currentColor' }
      )
  );
};
scenes['stamp-no'] = () => {
  seed(82);
  return svg(
    200,
    76,
    poly(box(6, 8, 188, 60), { w: 3.6, color: 'currentColor' }) +
      poly(box(12, 14, 176, 48), { w: 1.4, color: 'currentColor' })
  );
};
// The same two shapes printed thin on the reply card, waiting for a stamp.
scenes['slot-yes'] = () => {
  seed(81);
  return svg(
    200,
    76,
    ink(
      oval(95, 34).map(([x, y]) => [x + 100, y + 38]),
      { closed: true, w: 1.8, color: 'currentColor', wobble: 1 }
    )
  );
};
scenes['slot-no'] = () => {
  seed(82);
  return svg(200, 76, poly(box(6, 8, 188, 60), { w: 1.8, color: 'currentColor' }));
};
scenes.postmark = () => {
  seed(83);
  let b =
    ink(
      oval(56, 56, 26).map(([x, y]) => [x + 64, y + 64]),
      { closed: true, w: 3 }
    ) +
    ink(
      oval(40, 40, 22).map(([x, y]) => [x + 64, y + 64]),
      { closed: true, w: 1.8 }
    );
  for (const y of [38, 54, 70, 86])
    b += ink(
      [
        [124, y],
        [150, y - 7],
        [176, y + 5],
        [204, y - 6],
        [236, y + 3]
      ],
      { w: 2.8 }
    );
  return svg(240, 128, b);
};
scenes.postage = () => {
  seed(84);
  let edge = '';
  const [W, H, r] = [120, 150, 5];
  let d = `M0 0`;
  for (let i = 0; i < W / 10; i++) d += `h2.5a2.5 2.5 0 0 0 5 0h2.5`;
  for (let i = 0; i < H / 10; i++) d += `v2.5a2.5 2.5 0 0 0 0 5v2.5`;
  for (let i = 0; i < W / 10; i++) d += `h-2.5a2.5 2.5 0 0 0 -5 0h-2.5`;
  for (let i = 0; i < H / 10; i++) d += `v-2.5a2.5 2.5 0 0 0 0 -5v-2.5`;
  edge += `<path fill="${SHEET}" d="${d}Z"/>`;
  edge +=
    wash(box(11, 11, W - 22, H - 22), BUTTER, { straight: true, dx: 0, dy: 0 }) +
    poly(box(10, 10, W - 20, H - 20), { w: 1.6 });
  return svg(
    W,
    H,
    edge + leaf(62, 40, 34, -12) + pear(58, 84, 0.42, -4, { fill: PERSIMMON, blush: false, w: 2.2 }) + `<!--${r}-->`
  );
};
// The envelope's lining: a small repeat.
scenes.lining = () => {
  seed(85);
  const small = (x, y, d) => pear(x, y, 0.23, d, { w: 1.9, blush: false, fill: PERSIMMON });
  return svg(120, 120, small(32, 38, -14) + small(92, 90, 16) + leaf(76, 30, 28, 30) + leaf(18, 92, 28, -24));
};
// Shorelines for the weekend page; each is 1600 wide and stretches.
scenes['hill-far'] = () =>
  svg(
    1600,
    220,
    (seed(91),
    wash(
      [
        [-20, 130],
        [180, 84],
        [420, 110],
        [640, 46],
        [860, 92],
        [1080, 60],
        [1330, 112],
        [1620, 70],
        [1620, 260],
        [-20, 260]
      ],
      'currentColor',
      { dx: 0, dy: 0 }
    ))
  );
scenes['hill-near'] = () => {
  seed(92);
  let b = wash(
    [
      [-20, 150],
      [150, 118],
      [360, 150],
      [600, 128],
      [820, 162],
      [1100, 120],
      [1360, 156],
      [1620, 116],
      [1620, 260],
      [-20, 260]
    ],
    'currentColor',
    { dx: 0, dy: 0 }
  );
  for (const [x, y] of [
    [90, 126],
    [120, 122],
    [152, 118],
    [186, 122],
    [1060, 124],
    [1096, 120],
    [1130, 122],
    [1540, 128],
    [1576, 122]
  ])
    b += wash(
      [
        [x - 14, y + 14],
        [x - 2, y - rand(30, 52)],
        [x + 12, y + 14]
      ],
      'currentColor',
      { straight: true, dx: 0, dy: 0 }
    );
  return svg(1600, 220, b);
};

scenes.waves = () => {
  seed(93);
  return svg(1600, 150, water(0, 1600, 14, 6, { gap: 24, w: 2.4, color: 'currentColor' }));
};

mkdirSync('src/illustrations', { recursive: true });
let total = 0;
for (const [name, draw] of Object.entries(scenes)) {
  const out = draw().replace(/<!--.*?-->/g, '');
  total += out.length;
  writeFileSync(`src/illustrations/${name}.svg`, out);
  console.log(name.padEnd(14), `${(out.length / 1024).toFixed(1)} KB`);
}
console.log('total', (total / 1024).toFixed(0), 'KB');
