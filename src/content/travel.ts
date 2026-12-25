/** Getting there, and the ferry timetable. */
export const ferry = {
  name: 'the Pipkin',
  from: 'Tarrow Harbor',
  to: 'Fennel Island',
  crossing: '35 minutes',
  fare: '$14 return. Children under 10 travel free, and so do dogs.',
  /** Clock times on the island. `note` prints beside the boat. */
  days: [
    {
      day: 'Friday',
      date: '2027-09-17',
      out: [
        { time: '10:00' },
        { time: '12:30' },
        { time: '15:00', note: 'The quiet one' },
        { time: '16:45', note: 'Lands in time for supper' }
      ],
      back: [{ time: '11:00' }, { time: '13:30' }, { time: '16:00' }, { time: '22:30', note: 'After supper' }]
    },
    {
      day: 'Saturday',
      date: '2027-09-18',
      out: [{ time: '09:00' }, { time: '11:30' }, { time: '13:45', note: 'Last boat before the ceremony' }],
      back: [{ time: '10:00' }, { time: '12:30' }, { time: '23:59', note: 'The late boat, just for us' }]
    },
    {
      day: 'Sunday',
      date: '2027-09-19',
      out: [{ time: '08:15', note: 'Swimmers' }, { time: '10:30' }],
      back: [{ time: '12:00' }, { time: '14:00' }, { time: '16:15', note: 'The 4:15, more or less' }]
    }
  ] as { day: string; date: string; out: Sailing[]; back: Sailing[] }[]
};

export type Sailing = { time: string; note?: string };

export const gettingThere = [
  {
    how: 'By car',
    text: 'Tarrow Harbor is two and a half hours north of Portland. Park in the field behind the harbor office, where a space is $8 a day. Cars don’t cross; the island has four, and they all know each other.'
  },
  {
    how: 'By train and bus',
    text: 'Take the train to Portland, then the coast bus from the same station to Tarrow Harbor. The 11:20 bus on Friday meets the 4:45 boat.'
  },
  {
    how: 'By air',
    text: 'Fly to Portland. We’re running one minibus from the airport on Friday at 12:30 pm. Leave a note on your reply card if you’d like a seat.'
  }
];

export const goodToKnow = [
  'Aim for the boat before the one you need. The sound can be rough in September and the captain, for once, will be off duty.',
  'There is one shop. It takes cards, but the honesty stall by the orchard gate only takes coins.',
  'Phones work at the landing and on the hill. The inn has Wi-Fi.'
];
