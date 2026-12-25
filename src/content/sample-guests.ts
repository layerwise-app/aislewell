/**
 * The sample guest list, used by /demo and by `pnpm db:seed` on your own
 * computer. A published site never reads it into its database.
 *
 * Each household is: name, side, email, events, days since they replied (or
 * null), guests, and optionally a song and a message. Events are F (Friday
 * supper), S (Saturday) and U (Sunday). A guest line reads
 *   name | answers, in the order of the events | meal | dietary note
 * where `*` marks a child, `+` a plus-one, and `-` no answer yet.
 */
export type Row = [
  name: string,
  side: 'first' | 'second' | 'both',
  email: string,
  events: string,
  repliedDaysAgo: number | null,
  guests: string[],
  song?: string,
  message?: string
];

export const sampleRows: Row[] = [
  [
    'Ngozi and Chidi Okonjo',
    'first',
    'ngozi@example.com',
    'FSU',
    41,
    ['Ngozi Okonjo | yyy | fish', 'Chidi Okonjo | yyn | meat'],
    'Sweet Mother, and I will be watching who dances',
    'We have been ready since 1991. Call me about the hats.'
  ],
  [
    'The Strand family',
    'second',
    'ingrid.strand@example.com',
    'FSU',
    40,
    ['Ingrid Strand | yyy | plants', 'Per Strand | yyy | fish | Low salt, doctor’s orders'],
    'Anything with an accordion',
    'Your father has bought a new suit. Please act surprised.'
  ],
  [
    'Adaeze Okonjo and Marcus Bell',
    'first',
    'adaeze@example.com',
    'FSU',
    38,
    [
      'Adaeze Okonjo | yyy | meat',
      'Marcus Bell | yyy | meat',
      '*Ife Bell | yyy | child',
      '*Kelechi Bell | yyy | child | Allergic to peanuts, carries an EpiPen'
    ],
    'Before I Let Go'
  ],
  [
    'Henrik Strand',
    'second',
    'henrik@example.com',
    'FSU',
    37,
    ['Henrik Strand | yyn | meat', '+Paula Reyes | yyn | fish'],
    '',
    'I will keep the speech under four minutes. Probably.'
  ],
  [
    'The Quill family',
    'both',
    'quills@example.com',
    'FSU',
    36,
    ['Bernadette Quill | yyy | fish', 'Tom Quill | yyy | meat', 'Rosie Quill | yyy | plants | Vegan'],
    '',
    'The inn is ready. So is the cider.'
  ],
  [
    'Uncle Lars Strand',
    'second',
    'lars@example.com',
    'FSU',
    35,
    ['Lars Strand | yyy | fish'],
    'I have my own, thank you'
  ],
  [
    'Folasade and Dele Adeyemi',
    'first',
    'sade.adeyemi@example.com',
    'FSU',
    34,
    [
      'Folasade Adeyemi | yyy | fish | No shellfish. It is a real allergy, not a preference',
      'Dele Adeyemi | yyy | meat'
    ],
    'September, obviously'
  ],
  [
    'Priya Raman and Jonah Weiss',
    'first',
    'priya.raman@example.com',
    'FSU',
    33,
    ['Priya Raman | yyy | plants | Vegetarian, eggs are fine', 'Jonah Weiss | yyy | fish'],
    'This Must Be the Place'
  ],
  [
    'The Halloran family',
    'second',
    'dhalloran@example.com',
    'S',
    31,
    [
      'Declan Halloran | y | meat',
      'Siobhan Halloran | y | fish',
      '*Orla Halloran | y | child',
      '*Finn Halloran | y | child',
      '*Maeve Halloran | y | child | No dairy'
    ],
    'Come On Eileen. Siobhan will deny it'
  ],
  [
    'Beatrix Lund',
    'second',
    'beatrix.lund@example.com',
    'FSU',
    30,
    ['Beatrix Lund | nyy | plants', '+Noor Haddad | nyy | plants | Halal or vegetarian']
  ],
  [
    'Emeka Okonjo',
    'first',
    'emeka@example.com',
    'FSU',
    29,
    ['Emeka Okonjo | yyy | meat', '+Lucía Ferrer | yyy | fish'],
    'Water No Get Enemy',
    'Tell Elliot I am bringing the good speakers.'
  ],
  [
    'Walter and June Pettibone',
    'both',
    'pettibones@example.com',
    'S',
    28,
    ['Walter Pettibone | n', 'June Pettibone | n'],
    '',
    'Walter’s knee says no to the boat. We will raise a glass at half past three.'
  ],
  [
    'The Nakamura family',
    'first',
    'aiko.nakamura@example.com',
    'S',
    27,
    ['Aiko Nakamura | y | fish', 'Ren Nakamura | y | fish', '*Hana Nakamura | y | child'],
    'Plastic Love'
  ],
  [
    'Gideon Marsh',
    'second',
    'gideon@example.com',
    'FSU',
    26,
    ['Gideon Marsh | yyn | meat', '+Alma Reed | yyn | plants'],
    'Harvest Moon',
    'I still have your bowline diagram, Maya.'
  ],
  [
    'Simone Baptiste and Kit Darrow',
    'first',
    'simone.b@example.com',
    'FSU',
    25,
    ['Simone Baptiste | yyy | plants | Coeliac. Strictly no gluten', 'Kit Darrow | yyy | meat'],
    'I Wanna Dance with Somebody'
  ],
  [
    'Captain Ruth Abbott',
    'both',
    'ruth.abbott@example.com',
    'FSU',
    24,
    ['Ruth Abbott | nyn | fish'],
    '',
    'I can stay until the late boat, since I am driving it.'
  ],
  [
    'Oluwaseun and Grace Bakare',
    'first',
    'bakares@example.com',
    'S',
    23,
    ['Oluwaseun Bakare | y | meat', 'Grace Bakare | y | fish']
  ],
  [
    'Astrid Strand and Milo Fenwick',
    'second',
    'astrid@example.com',
    'FSU',
    22,
    [
      'Astrid Strand | yyy | fish | Pregnant: no raw fish or soft cheese',
      'Milo Fenwick | yyy | meat',
      '*Otto Fenwick | yyy | child'
    ],
    'Dancing Queen, for Mormor'
  ],
  [
    'The Castellanos family',
    'first',
    'rcastellanos@example.com',
    'S',
    21,
    [
      'Rafael Castellanos | y | meat',
      'Inés Castellanos | y | plants',
      '*Mateo Castellanos | y | child',
      '*Luz Castellanos | y | child'
    ],
    'Suavemente'
  ],
  [
    'Dr. Helen Osei',
    'first',
    'helen.osei@example.com',
    'S',
    20,
    ['Helen Osei | n'],
    '',
    'I’m on call that weekend. All my love, and please save me a pear.'
  ],
  [
    'Theo Vance and Will Ackerman',
    'second',
    'theo.vance@example.com',
    'FSU',
    18,
    ['Theo Vance | yyn | fish', 'Will Ackerman | yyn | plants | No mushrooms, please'],
    'Heroes'
  ],
  [
    'Margit and Olav Strand',
    'second',
    'margit@example.com',
    'FSU',
    17,
    ['Margit Strand | nyn | fish', 'Olav Strand | nnn'],
    'A waltz, if they know one'
  ],
  [
    'The Brightwater Ferry crew',
    'both',
    'crew@example.com',
    'S',
    15,
    ['Jo Tanner | y | meat', 'Sam Okafor | y | fish', 'Dot Lindqvist | n'],
    '',
    'Dot is minding the boat.'
  ],
  [
    'Zainab Yusuf',
    'first',
    'zainab@example.com',
    'FSU',
    13,
    ['Zainab Yusuf | nyy | fish | Halal', '+ | nnn'],
    'Essence'
  ],
  [
    'Caleb and Ruthie Stone',
    'second',
    'cstone@example.com',
    'S',
    12,
    ['Caleb Stone | y | meat', 'Ruthie Stone | y | plants', '*Ezra Stone | y | child']
  ],
  [
    'Amara Nwosu',
    'first',
    'amara.nwosu@example.com',
    'FSU',
    10,
    ['Amara Nwosu | yyy | plants', '+Ben Castle | yyy | meat'],
    'Love on Top'
  ],
  [
    'The Lindgren family',
    'second',
    'lindgren@example.com',
    'S',
    8,
    ['Karin Lindgren | n', 'Anders Lindgren | n', '*Elsa Lindgren | n'],
    '',
    'New baby due the same week. Bad planning by us.'
  ],
  [
    'Iris Whitcombe',
    'both',
    'iris.w@example.com',
    'S',
    5,
    ['Iris Whitcombe | y | fish | Uses a wheelchair, needs the cart from the landing']
  ],
  [
    'Rosalind Achebe',
    'first',
    'rosalind@example.com',
    'FSU',
    3,
    ['Rosalind Achebe | yyy | meat', '+Hugh Merriman | nyy | fish'],
    'Golden'
  ],
  [
    'Dominic and Tess Farrow',
    'second',
    'farrows@example.com',
    'S',
    1,
    ['Dominic Farrow | y | meat', 'Tess Farrow | n'],
    '',
    'Tess has a school reunion she can’t escape. I’ll dance for two.'
  ],

  ['Chinwe Okonjo', 'first', 'chinwe@example.com', 'FSU', null, ['Chinwe Okonjo | ---', '+ | ---']],
  [
    'The Aldridge family',
    'second',
    'aldridges@example.com',
    'S',
    null,
    ['Peter Aldridge | -', 'Nell Aldridge | -', '*Jasper Aldridge | -', '*Poppy Aldridge | -']
  ],
  ['Tunde Balogun', 'first', 'tunde.balogun@example.com', 'S', null, ['Tunde Balogun | -', '+ | -']],
  ['Freya and Jens Dahl', 'second', 'dahls@example.com', 'FSU', null, ['Freya Dahl | ---', 'Jens Dahl | ---']],
  ['Professor Ines Calloway', 'first', 'icalloway@example.com', 'S', null, ['Ines Calloway | -', '+ | -']],
  [
    'The Mbeki-Shaw family',
    'first',
    'mbekishaw@example.com',
    'S',
    null,
    ['Thandi Mbeki-Shaw | -', 'Rob Shaw | -', '*Leila Mbeki-Shaw | -']
  ],
  ['Old Mr. Sorensen', 'both', '', 'S', null, ['Arne Sorensen | -']],
  ['Cleo Fontaine', 'first', 'cleo.fontaine@example.com', 'S', null, ['Cleo Fontaine | -', '+ | -']],
  ['Magnus Strand', 'second', 'magnus@example.com', 'FSU', null, ['Magnus Strand | ---', '+ | ---']],
  ['Harriet and Bo Winslow', 'second', '', 'S', null, ['Harriet Winslow | -', 'Bo Winslow | -', '*Teddy Winslow | -']],
  ['Efua Mensah', 'first', 'efua.mensah@example.com', 'S', null, ['Efua Mensah | -', '+ | -']],
  ['Nils Aberg and Dana Cole', 'second', 'nils.aberg@example.com', 'S', null, ['Nils Aberg | -', 'Dana Cole | -']]
];
