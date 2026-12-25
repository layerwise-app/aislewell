import { type Row, sampleRows } from '~/content/sample-guests';
import { wedding } from '~/config/wedding';
import { weddingDay, weddingInstant } from './time';
import type { EmailRecord, GuestBook, HouseholdRecord } from './types';

const DAY = 86_400_000;
const codes = ['F', 'S', 'U'];

/** Turns the sample rows into the same shape the database gives. */
export function sampleBook(now: number): GuestBook {
  const emails: EmailRecord[] = [];
  const households = sampleRows.map((row: Row, i): HouseholdRecord => {
    const [name, side, email, eventCodes, days, guests, song = '', message = ''] = row;
    const id = `sample-${i + 1}`;
    // Minutes vary so the list doesn't look stamped out by a machine.
    const morning = days === null ? 0 : weddingInstant(weddingDay(now - (days + 1) * DAY), '08:00').getTime();
    const repliedAt = days === null ? null : morning + ((i * 97) % 780) * 60_000;
    const add = (
      kind: EmailRecord['kind'],
      at: number,
      status: EmailRecord['status'] = 'sent',
      code: string | null = null
    ) => emails.push({ id: `${id}-${kind}-${at}`, householdId: id, kind, to: email, status, code, at });
    if (email) {
      add('invitation', now - 45 * DAY + i * 41_000);
      if (repliedAt)
        add(
          'confirmation',
          repliedAt + 2000,
          name === 'The Lindgren family' ? 'failed' : 'sent',
          name === 'The Lindgren family' ? 'suppressed' : null
        );
      else if (i % 3 === 0) add('reminder', now - (i % 2 ? 2 : 9) * DAY);
    }
    return {
      id,
      name,
      side,
      email,
      // Every link in the demo opens the sample invitation.
      token: 'sample',
      song,
      message,
      repliedAt,
      revision: 0,
      guests: guests.map((line, g) => {
        const [who = '', answers = '', meal = '', dietary = ''] = line.split('|').map((s) => s.trim());
        const plain = who.replace(/^[*+]/, '');
        const cut = plain.lastIndexOf(' ');
        return {
          id: `${id}-${g + 1}`,
          first: cut > 0 ? plain.slice(0, cut) : plain,
          last: cut > 0 ? plain.slice(cut + 1) : '',
          child: who.startsWith('*'),
          plusOne: who.startsWith('+'),
          dietary,
          replies: [...eventCodes].map((code, e) => {
            const event = wedding.events[codes.indexOf(code)]!;
            const answer = answers[e] === 'y' ? 'yes' : answers[e] === 'n' ? 'no' : null;
            return { eventId: event.id, answer, meal: event.meal && answer === 'yes' ? meal || null : null } as const;
          })
        };
      })
    };
  });
  return { households, emails, emailsToday: 6, now };
}
