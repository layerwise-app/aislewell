/**
 * Everything about this wedding. Change the values here and the whole site,
 * the emails, the calendar files and the share images follow. Longer writing
 * lives next door in `src/content/`, and photographs in `src/config/photos.ts`.
 *
 * Dates are `YYYY-MM-DD` and times are 24-hour `HH:MM`, always as a clock on
 * the wall at the wedding would show them, wherever the visitor is.
 */
import type { PhotoName } from './photos';

export type EventConfig = {
  /** Used in the database. Don't change it once replies have come in. */
  id: string;
  name: string;
  /** One word for tables and buttons. */
  short: string;
  date: string;
  start: string;
  end: string;
  /** A place in `src/content/places.ts`. */
  place: string;
  summary: string;
  schedule: { time: string; what: string }[];
  wear: string;
  bring: string;
  /** Guests who accept this event choose a meal. Use it for one event. */
  meal?: boolean;
  /** The sky behind this event on the weekend page. */
  sky: 'dusk' | 'afternoon' | 'morning';
  drawing: 'boathouse' | 'orchard' | 'cove' | 'ferry';
  photo: PhotoName;
  food: PhotoName;
};

export const wedding = {
  couple: {
    first: { name: 'Maya', surname: 'Okonjo' },
    second: { name: 'Elliot', surname: 'Strand' }
  },
  /** Where guests write when something isn't answered here. */
  contactEmail: 'hello@example.com',
  /** The day everything counts down to. */
  date: '2027-09-18',
  timeZone: 'America/New_York',
  place: {
    name: 'Fennel Island',
    region: 'Maine',
    country: 'US',
    line: 'in the old pear orchard on Fennel Island'
  },

  events: [
    {
      id: 'supper',
      name: 'Welcome supper',
      short: 'Supper',
      date: '2027-09-17',
      start: '18:00',
      end: '22:00',
      place: 'boathouse',
      summary:
        'Mussels, bread and too many candles, with the doors open to the water. Come straight off the boat. Nobody will be dressed up, and there will be one speech, which has been promised to be short.',
      schedule: [
        { time: '18:00', what: 'Doors open, cider and oysters on the deck' },
        { time: '19:00', what: 'Supper at the long tables' },
        { time: '20:30', what: 'Elliot’s uncle plays the accordion, by request or not' },
        { time: '22:00', what: 'Lanterns lit for the walk home' }
      ],
      wear: 'Whatever you travelled in, plus a warm layer. The doors stay open and the wind comes off the water.',
      bring: 'A flashlight for the path back, and an appetite.',
      sky: 'dusk',
      drawing: 'boathouse',
      photo: 'boathouse',
      food: 'food-mussels'
    },
    {
      id: 'ceremony',
      name: 'Ceremony and dinner',
      short: 'Wedding',
      date: '2027-09-18',
      start: '15:30',
      end: '23:30',
      place: 'orchard',
      summary:
        'We’ll be married under the oldest tree, then sit down at one long table between the rows while the light goes. Dancing afterwards in the packing barn.',
      schedule: [
        { time: '15:00', what: 'Find a seat, find a pear' },
        { time: '15:30', what: 'Ceremony under the Seckel tree' },
        { time: '16:15', what: 'Drinks among the trees' },
        { time: '17:45', what: 'Dinner at the long table' },
        { time: '20:30', what: 'Dancing in the packing barn' },
        { time: '23:30', what: 'Last song, then the late boat' }
      ],
      wear: 'Something you love and can dance in. The ground is grass, so choose flat shoes or a wide heel. Color is welcome.',
      bring: 'A wrap for after sunset, and a handkerchief if you are Elliot’s mother.',
      meal: true,
      sky: 'afternoon',
      drawing: 'orchard',
      photo: 'orchard-rows',
      food: 'food-tart'
    },
    {
      id: 'swim',
      name: 'Swim and breakfast',
      short: 'Swim',
      date: '2027-09-19',
      start: '09:00',
      end: '11:30',
      place: 'cove',
      summary:
        'A cold swim off the jetty for the brave, hot coffee for everybody else, and eggs on the grill until they run out. Leave when your boat does.',
      schedule: [
        { time: '09:00', what: 'First swimmers in, all together, on three' },
        { time: '09:30', what: 'Eggs, rolls and last night’s tart' },
        { time: '11:30', what: 'A slow walk to the noon boat' }
      ],
      wear: 'A swimsuit under something warm. Bare feet are fine on the jetty.',
      bring: 'A towel from your room. The water will be about 60°F, and we won’t pretend otherwise.',
      sky: 'morning',
      drawing: 'cove',
      photo: 'sheds',
      food: 'food-eggs'
    }
  ] satisfies EventConfig[] as EventConfig[],

  meals: [
    { id: 'fish', name: 'Hake', detail: 'with brown butter, leeks and new potatoes' },
    { id: 'meat', name: 'Slow-roast lamb', detail: 'with fennel and salted lemon' },
    { id: 'plants', name: 'Squash and white beans', detail: 'with walnut and sage. Vegan' },
    { id: 'child', name: 'Children’s plate', detail: 'buttered noodles, chicken, pear slices', child: true }
  ] as { id: string; name: string; detail: string; child?: boolean }[],

  limits: {
    guests: 500,
    guestsPerHousehold: 12,
    noteLength: 500,
    /** Replies close at the end of this day. */
    replyDeadline: '2027-07-16',
    /** Name searches per visitor per hour. */
    lookupsPerHour: 10,
    repliesPerHour: 30,
    /** App emails in any 24 hours. Your Layerwise plan may allow fewer. */
    emailsPerDay: 200,
    /** The fewest days between two reminders to the same household. */
    reminderGapDays: 5
  },

  switches: {
    /** The public, read-only sample dashboard at /demo. */
    demo: true,
    /** Asks search engines to leave the whole site out. */
    hideFromSearch: false,
    /** Emails the couple about each new or changed reply. */
    notifyCouple: true
  },

  theme: {
    colors: {
      /** Pale pink page. */
      paper: '#FADFD8',
      /** The lighter card stock laid on top of it. */
      sheet: '#FFF6F1',
      /** A deeper pink for shading and hover. */
      blush: '#F3BFB3',
      /** Bottle green: text, lines and dark panels. */
      ink: '#12402F',
      /** Softer green for secondary text. */
      moss: '#446154',
      /** Persimmon for large type and drawings. */
      persimmon: '#DE4B23',
      /** A darker persimmon that small text can use. */
      ember: '#AC310E',
      butter: '#F7D774'
    },
    /** Files are in `public/fonts/`. */
    fonts: {
      display: {
        family: 'Libre Caslon Condensed',
        fallback: 'Georgia, "Times New Roman", serif',
        file: 'libre-caslon-condensed',
        weights: '400 700'
      },
      text: {
        family: 'Libre Franklin',
        fallback: '"Helvetica Neue", Arial, sans-serif',
        file: 'libre-franklin',
        weights: '100 900'
      }
    }
  },

  /** What “See a sample invitation” opens. Nothing sent from it is saved. */
  sampleHousehold: {
    name: 'The Marlowe family',
    guests: [
      { first: 'June', last: 'Marlowe', events: ['supper', 'ceremony', 'swim'] },
      { first: 'Tobias', last: 'Marlowe', events: ['supper', 'ceremony', 'swim'] },
      { first: 'Wren', last: 'Marlowe', child: true, events: ['supper', 'ceremony', 'swim'] },
      { plusOne: true, events: ['ceremony'] }
    ] as { first?: string; last?: string; child?: boolean; plusOne?: boolean; events: string[] }[]
  }
};

/**
 * Who may open the dashboard. Sign-in codes go to these addresses and no
 * others. This list is only read on the server and is left out of the files
 * sent to browsers.
 */
export const ownerEmails = ['maya@example.com', 'elliot@example.com'];

export type MealId = string;
export type EventId = string;
export type Side = 'first' | 'second' | 'both';
