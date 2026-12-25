/** `{deadline}` in an answer prints the reply deadline from the config. */
export type Question = { q: string; a: string; link?: { label: string; to: string } };

export const questions: Question[] = [
  {
    q: 'When do you need to know?',
    a: 'By {deadline}. The caterer comes over on the same small boat you will, so numbers matter. You can change your answers any time before then, using the link on your invitation or in your confirmation email.',
    link: { label: 'Reply now', to: '/rsvp' }
  },
  {
    q: 'My card only shows Saturday. Have I missed something?',
    a: 'No. The boathouse holds forty people if nobody breathes out, so Friday is family and those travelling farthest. Saturday is everyone.'
  },
  {
    q: 'May I bring someone?',
    a: 'If your card has a blank line on it, that line is for your guest. If it doesn’t, we’ve run out of chairs, and we’re sorry.'
  },
  {
    q: 'Are children welcome?',
    a: 'Very. Children’s names are on the card, and there is a children’s plate at dinner. The orchard is fenced on three sides and the sea is on the fourth, so please keep an eye on small ones.'
  },
  {
    q: 'What happens if it rains?',
    a: 'We move forty yards into the packing barn, which has a sound roof and smells of pears. If the ferry is cancelled, we’ll email everyone by 8:00 am and the lobster boats have offered to help.'
  },
  {
    q: 'I can’t eat certain things. Whom do I tell?',
    a: 'Tell the reply card. There is a line for each guest under the meal choices, and it goes straight to the kitchen. For anything serious, write to us as well.'
  },
  {
    q: 'Can I get around without walking much?',
    a: 'Yes. A cart meets every boat and runs between the landing, the inn and the orchard all weekend. The path to the orchard is firm gravel; the cove has twelve steps with a rail. Tell us what would help and we’ll arrange it.'
  },
  {
    q: 'Can I go home on Saturday night?',
    a: 'Yes. A late boat leaves the landing at 11:59 pm and reaches Tarrow Harbor at about 12:35 am. If you miss it, your name goes in the log.',
    link: { label: 'See the timetable', to: '/travel' }
  },
  {
    q: 'May I take photographs?',
    a: 'Please do, except during the ceremony. For those twenty-five minutes we’d like to see faces.'
  },
  {
    q: 'What would you like as a present?',
    a: 'For you to get on the boat. If you’d still like to give something, there is a short list.',
    link: { label: 'See the list', to: '/registry' }
  }
];
