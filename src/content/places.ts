import type { PhotoName } from '~/config/photos';

export type Place = {
  id: string;
  name: string;
  kind: 'arrive' | 'wedding' | 'stay';
  /** Position on the map drawing, which is 1000 wide and 760 tall. */
  at: [number, number];
  /** Minutes on foot from the ferry landing. */
  walk: number;
  directions: string;
  /** The path drawn from the landing: the points it passes through. */
  route: [number, number][];
};

const landing: [number, number] = [256, 418];

export const places: Place[] = [
  {
    id: 'landing',
    name: 'Ferry landing',
    kind: 'arrive',
    at: landing,
    walk: 0,
    directions:
      'You’re here as soon as you step off the boat. Leave heavy bags with the harbor office and the cart will bring them round.',
    route: []
  },
  {
    id: 'boathouse',
    name: 'The boathouse',
    kind: 'wedding',
    at: [400, 640],
    walk: 9,
    directions:
      'Turn right off the landing and keep the water on your right. It’s the red building on stilts at the end of the path.',
    route: [landing, [290, 500], [318, 576], [400, 640]]
  },
  {
    id: 'orchard',
    name: 'The pear orchard',
    kind: 'wedding',
    at: [636, 416],
    walk: 14,
    directions:
      'Take the lane straight up from the landing, past the inn, and through the white gate. Follow the bunting between the rows.',
    route: [landing, [340, 420], [430, 372], [530, 400], [636, 416]]
  },
  {
    id: 'cove',
    name: 'Swimming cove',
    kind: 'wedding',
    at: [806, 462],
    walk: 22,
    directions: 'Walk through the orchard, over the stile at the far wall, and downhill until your feet are wet.',
    route: [landing, [340, 420], [430, 372], [530, 400], [636, 432], [724, 486], [806, 462]]
  },
  {
    id: 'inn',
    name: 'The Kettle Inn',
    kind: 'stay',
    at: [352, 404],
    walk: 4,
    directions: 'Straight up the lane from the landing. The stone building on the left with the green doors.',
    route: [landing, [304, 420], [352, 404]]
  },
  {
    id: 'cabins',
    name: 'Net Shed Cabins',
    kind: 'stay',
    at: [352, 196],
    walk: 17,
    directions:
      'Turn left off the landing and follow the shore path north. The path climbs once and then drops to the painted cabins.',
    route: [landing, [284, 340], [276, 262], [352, 196]]
  },
  {
    id: 'saltgrass',
    name: 'Saltgrass House',
    kind: 'stay',
    at: [676, 596],
    walk: 20,
    directions:
      'Up the lane to the pond, then take the walled track to the right. It’s the low white house where the walls end.',
    route: [landing, [340, 430], [440, 500], [560, 516], [676, 596]]
  }
];

export type Stay = {
  place: string;
  photo: PhotoName;
  drawing: 'stay-inn' | 'stay-cabins' | 'stay-house';
  price: string;
  text: string;
  book: string;
  url: string;
};

export const stays: Stay[] = [
  {
    place: 'inn',
    photo: 'stay-inn',
    drawing: 'stay-inn',
    price: 'From $165 a night',
    text: 'Eleven rooms over the island’s only bar, run by the Quill family since 1952. Closest to the boat and best for anyone who would rather not carry a bag. Ask for the back if you go to bed early.',
    book: 'We’re holding eight rooms until June 1. Say “the pear wedding.”',
    url: 'https://example.com/kettle-inn'
  },
  {
    place: 'cabins',
    photo: 'stay-cabins',
    drawing: 'stay-cabins',
    price: 'From $120 a night',
    text: 'Six old net sheds, now with beds, stoves and a small kitchen each. Good for families and for people who like to hear the sea. Two of them sleep four.',
    book: 'Book direct and choose your color. The yellow one goes first.',
    url: 'https://example.com/net-shed-cabins'
  },
  {
    place: 'saltgrass',
    photo: 'stay-saltgrass',
    drawing: 'stay-house',
    price: 'From $210 a night',
    text: 'A quiet farmhouse among the marsh grass, with five rooms, deep baths and a breakfast people write home about. A longer walk, but Saturday’s late cart stops at the door.',
    book: 'Two-night minimum. All five rooms are held for us until May 15.',
    url: 'https://example.com/saltgrass-house'
  }
];
