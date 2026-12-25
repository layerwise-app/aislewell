export type RegistryLink = { shop: string; what: string; text: string; url: string };

export const registryIntro = [
  'We live above a customs house with one cupboard. We have what we need, and a present is not the price of a chair.',
  'If you’d like to give something all the same, these four are run by people we like. Each opens its own shop in a new tab.'
];

export const registry: RegistryLink[] = [
  {
    shop: 'Hollis & Fenn, Potters',
    what: 'Plates that match',
    text: 'Eight dinner plates in the speckled white, so that we can finally have more than three people to supper.',
    url: 'https://example.com/hollis-and-fenn'
  },
  {
    shop: 'The Long Orchard Nursery',
    what: 'A tree',
    text: 'Choose an old variety and they’ll graft it for planting in March. We’ll hang a tag with your name on it and write when it fruits.',
    url: 'https://example.com/long-orchard'
  },
  {
    shop: 'Brindle Bros. Ironmongers',
    what: 'Tools with handles',
    text: 'Pruning saws, a good kettle, and the ladder Elliot keeps describing. They wrap everything in brown paper, including the ladder.',
    url: 'https://example.com/brindle-bros'
  },
  {
    shop: 'Paper Lantern Books',
    what: 'Something to read in January',
    text: 'Pick a book you’ve loved and write in the front. The boat only runs twice a day in winter.',
    url: 'https://example.com/paper-lantern'
  }
];
