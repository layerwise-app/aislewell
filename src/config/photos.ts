/**
 * Every photograph on the site. To use your own, save it as
 * `photos/<name>.jpg`, run `pnpm photos`, and rewrite its `alt` and `caption`
 * here. `ratio`, `focus` and `zoom` decide the crop: focus is the point to keep
 * in the middle, from [0, 0] (top left) to [1, 1] (bottom right).
 */
export type Photo = {
  ratio: [number, number];
  focus?: [number, number];
  zoom?: number;
  /** Prints in one ink instead of full colour. Good for old pictures. */
  mono?: boolean;
  /** Warms the light, for a picture taken nearer noon than the wedding. */
  late?: boolean;
  alt: string;
  caption?: string;
  credit: { by: string; source: string; url: string; license: string };
};

const nappy = (id: string) => ({
  by: 'Alyssa Sieb',
  source: 'Nappy',
  url: `https://nappy.co/photo/${id}`,
  license: 'CC0'
});
const burst = (by: string, slug: string) => ({
  by,
  source: 'Burst',
  url: `https://burst.shopify.com/photos/${slug}`,
  license: 'CC0'
});
const commons = (by: string, file: string, license: string) => ({
  by,
  source: 'Wikimedia Commons',
  url: `https://commons.wikimedia.org/wiki/File:${file}`,
  license
});

export const photos = {
  'couple-ivy': {
    ratio: [4, 5],
    focus: [0.39, 0.5],
    alt: 'Maya in an ochre sweater laughing while Elliot, in a cream cable knit, kisses her temple beside an ivy-covered wall',
    caption: 'The old friary at Tarrow Harbor, the November he proposed.',
    credit: nappy('Akon5hHeox22VM0KcS-Gc')
  },
  'couple-walk': {
    ratio: [4, 5],
    focus: [0.52, 0.72],
    zoom: 1.35,
    alt: 'Maya and Elliot holding hands and looking at each other as they cross a cobbled yard in front of ivy',
    caption: 'Late for the 4:15 boat, and not very sorry.',
    credit: nappy('3DE166KZxs-u0fc5EPEBN')
  },
  'couple-embrace': {
    ratio: [3, 2],
    alt: 'Elliot with his arms around Maya from behind, bright autumn leaves blurred behind them',
    caption: 'October, two years after the missed boat.',
    credit: nappy('id8wIl-sOr4Ti7GrOiOR3')
  },
  'couple-steps': {
    ratio: [4, 5],
    focus: [0.5, 0.48],
    alt: 'Maya resting her chin on her hand and looking at the camera while Elliot sits behind her, looking down at her',
    caption: 'Maya, unconvinced by a joke.',
    credit: nappy('KzIRLDitGhbsV3dYYyXuy')
  },
  'couple-laugh': {
    ratio: [4, 5],
    focus: [0.5, 0.6],
    alt: 'Elliot smiling at the camera from the steps while Maya looks up at him',
    caption: 'Elliot, who made the joke.',
    credit: nappy('DaFYsz4-zicV-C-lMed2_')
  },
  'couple-doorway': {
    ratio: [2, 3],
    alt: 'Maya and Elliot leaning close together in a dark stone doorway, lit from one side',
    caption: 'Waiting out the rain.',
    credit: nappy('3o69tSmrx3mGZ_8Hg3-Vu')
  },
  'couple-smile': {
    ratio: [3, 2],
    alt: 'Maya smiling over Elliot’s shoulder with her hand on his arm, his back to the camera',
    caption: 'The day after she said yes.',
    credit: nappy('1syCb3iMEJw0RiqDVAJcn')
  },
  'harbor-dusk': {
    ratio: [21, 9],
    focus: [0.55, 0.68],
    alt: 'A small working boat at anchor on pink water at dusk, with dark pines on the shore behind',
    caption: 'Fennel Sound, about ten minutes after sunset.',
    credit: burst('Justin Pauley', 'sunset-over-fishing-village')
  },
  'island-shore': {
    ratio: [3, 2],
    alt: 'Bare gray rock and low grass around an inlet, with small red houses and a lighthouse on the hill',
    caption: 'The north shore. The lighthouse still works; the keeper retired.',
    credit: burst('David Lekeš', 'red-and-white-fishing-village')
  },
  landing: {
    ratio: [4, 3],
    alt: 'Yellow lobster traps and coils of rope stacked on a wooden wharf under a gray sky',
    caption: 'The landing. Mind the ropes.',
    credit: burst('Jp Valery', 'fishing-wharf-lobster-traps-and-loader')
  },
  'ferry-1949': {
    ratio: [4, 3],
    focus: [0.5, 0.52],
    mono: true,
    alt: 'An old photograph of a small passenger ferry passing between rocky, pine-covered islands',
    caption: 'The ferry in 1949. The engine is new; the timetable is not.',
    credit: commons('Sture David Lundström', 'Kusttrafik_Turisten_1949.jpg', 'CC0')
  },
  boathouse: {
    ratio: [3, 2],
    alt: 'A red wooden boathouse with an arched white door, standing on a stone pier over still, dark water',
    caption: 'The boathouse, waiting for Friday.',
    credit: commons('W.carter', 'Holma_Boat_Club_by_the_light_of_the_moon.jpg', 'CC0')
  },
  'orchard-rows': {
    ratio: [3, 2],
    focus: [0.717, 0.7165],
    zoom: 1.765,
    late: true,
    alt: 'A row of old pear trees heavy with yellow fruit, standing in long golden grass',
    caption: 'The orchard in September. The oldest tree is on the left.',
    credit: commons('Alexkom000', '2026-07-19_Pear_orchards_in_Bombarral.jpg', 'CC BY 4.0')
  },
  'orchard-tree': {
    ratio: [3, 2],
    focus: [0.2, 0.645],
    zoom: 2.5,
    late: true,
    alt: 'Dozens of ripe yellow pears hanging among the dark leaves of two old pear trees',
    caption: 'Number 209, or possibly 208.',
    credit: commons('Alexkom000', '2026-07-19_Pear_orchards_in_Bombarral.jpg', 'CC BY 4.0')
  },
  pears: {
    ratio: [5, 4],
    alt: 'Two ripe pears with pink cheeks hanging among dark green leaves',
    caption: 'They will be ripe that week. We checked.',
    credit: commons('Hugh Nelson', '500px_photo_%2855877858%29.jpeg', 'CC BY 3.0')
  },
  sheds: {
    ratio: [3, 2],
    focus: [0.6, 0.5],
    alt: 'Red wooden boat sheds with small decks beside the water, a white rowing boat tied up in front',
    caption: 'Down at the cove, where the coffee will be.',
    credit: commons('David Castor', 'Sj%C3%B6bodar_i_Barsta_11_juli_2024.jpg', 'CC0')
  },
  'food-mussels': {
    ratio: [1, 1],
    focus: [0.617, 0.635],
    zoom: 1.36,
    alt: 'A white plate of mussels and clams over tomato spaghetti with parsley',
    caption: 'Friday: mussels from the sound, and a lot of bread.',
    credit: burst('Michele Krozser', 'shellfish-pasta-pizza-and-italian-food')
  },
  'food-tart': {
    ratio: [1, 1],
    focus: [0.42, 0.52],
    alt: 'A round pear tart with caramelized slices fanned from the center',
    caption: 'Saturday: pear tart, from the trees you are sitting under.',
    credit: commons('Stacy', 'Roasted_pear_creme_brulee_tart_from_above.jpg', 'CC BY 2.0')
  },
  'food-eggs': {
    ratio: [1, 1],
    focus: [0.5, 0.5],
    alt: 'Brown, blue and cream-colored eggs in a woven basket',
    caption: 'Sunday: eggs from the Quills’ hens, any way you like.',
    credit: burst('Sheila Pedraza Burk', 'colorful-bunch-of-fresh-organic-eggs-in-burlap')
  },
  'stay-inn': {
    ratio: [4, 3],
    alt: 'A pale stone building with tall windows and a double door painted bottle green',
    credit: burst('Shopify Photos', 'grey-brick-building-with-green-door')
  },
  'stay-cabins': {
    ratio: [4, 3],
    focus: [0.5, 0.46],
    zoom: 1.15,
    alt: 'A row of small painted cabins, black, red, yellow and gray, at the edge of green water',
    credit: commons('Kurth Brekke', 'Boat_Houses_-_panoramio_%281%29.jpg', 'CC BY 3.0')
  },
  'stay-saltgrass': {
    ratio: [4, 3],
    focus: [0.55, 0.5],
    alt: 'A narrow lane between dry stone walls leading to a low white house',
    credit: burst('Fernanda Publio', 'stone-walls-beside-gravel-road-and-rural-buildings')
  }
} satisfies Record<string, Photo>;

export type PhotoName = keyof typeof photos;

/** Widths written by `pnpm photos` and offered to the browser. */
export const photoWidths = [480, 800, 1200, 1800];
