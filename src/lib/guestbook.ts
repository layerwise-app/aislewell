import { ownerSides, wedding } from '~/lib/couple';
import type { EmailKind, GuestBook, GuestRecord, HouseholdRecord } from './types';
import { events, mainEvent, mealById } from './events';
import { fullName, guestName } from './names';
import { toCsv } from './csv';
import { moment } from './time';

export type Row = { household: HouseholdRecord; guest: GuestRecord };

export const allRows = (book: GuestBook): Row[] =>
  book.households.flatMap((household) => household.guests.map((guest) => ({ household, guest })));

export const replyFor = (guest: GuestRecord, eventId: string) => guest.replies.find((r) => r.eventId === eventId);
export const isComing = (guest: GuestRecord) => guest.replies.some((r) => r.answer === 'yes');

export function eventCounts(book: GuestBook) {
  const rows = allRows(book);
  return events.map((event) => {
    const replies = rows.flatMap(({ guest }) => replyFor(guest, event.id) ?? []);
    const count = (a: 'yes' | 'no' | null) => replies.filter((r) => r.answer === a).length;
    return { event, invited: replies.length, yes: count('yes'), no: count('no'), waiting: count(null) };
  });
}

export function mealCounts(book: GuestBook) {
  const chosen = allRows(book).flatMap(({ guest }) => {
    const r = replyFor(guest, mainEvent.id);
    return r?.answer === 'yes' ? [r.meal] : [];
  });
  return {
    meals: wedding.meals.map((meal) => ({ meal, count: chosen.filter((m) => m === meal.id).length })),
    undecided: chosen.filter((m) => !m).length,
    total: chosen.length
  };
}

export const dietaryNotes = (book: GuestBook) => allRows(book).filter(({ guest }) => guest.dietary && isComing(guest));

export const latestReplies = (book: GuestBook, limit = 6) =>
  book.households
    .filter((h) => h.repliedAt)
    .sort((a, b) => b.repliedAt! - a.repliedAt!)
    .slice(0, limit);

export const owesReply = (h: HouseholdRecord) => h.repliedAt === null;

/** The newest email of a kind to a household. */
export const lastEmail = (book: GuestBook, householdId: string, kind?: EmailKind) =>
  book.emails.filter((e) => e.householdId === householdId && (!kind || e.kind === kind)).sort((a, b) => b.at - a.at)[0];

/** When this household can be reminded, or why it can't. */
export function reminderState(book: GuestBook, h: HouseholdRecord): { ok: true } | { ok: false; why: string } {
  if (h.repliedAt) return { ok: false, why: 'Has replied' };
  if (!h.email) return { ok: false, why: 'No email address' };
  const last = book.emails
    .filter((e) => e.householdId === h.id && e.kind === 'reminder' && e.status !== 'failed')
    .sort((a, b) => b.at - a.at)[0];
  const next = last ? last.at + wedding.limits.reminderGapDays * 86_400_000 : 0;
  return next > book.now
    ? { ok: false, why: `Reminded ${moment(last!.at)}. Next after ${moment(next)}` }
    : { ok: true };
}

/** A failed email stays on the list until a later one of its kind arrives. */
export const undelivered = (book: GuestBook) =>
  book.emails.filter(
    (e) =>
      e.status === 'failed' &&
      !book.emails.some(
        (o) =>
          o.status === 'sent' && o.kind === e.kind && o.householdId === e.householdId && o.to === e.to && o.at > e.at
      )
  );

const word = { yes: 'Yes', no: 'No' } as const;

export function guestsCsv(book: GuestBook): string {
  return toCsv([
    [
      'Household',
      'First name',
      'Last name',
      'Side',
      'Email',
      'Child',
      'Plus-one',
      ...events.map((e) => e.name),
      'Meal',
      'Dietary note',
      'Song',
      'Message',
      'Replied'
    ],
    ...allRows(book).map(({ household: h, guest: g }) => [
      h.name,
      g.first,
      g.last,
      ownerSides[h.side],
      h.email,
      g.child ? 'Yes' : '',
      g.plusOne ? 'Yes' : '',
      ...events.map((e) => {
        const r = replyFor(g, e.id);
        return r ? (r.answer ? word[r.answer] : 'Waiting') : 'Not invited';
      }),
      mealById(replyFor(g, mainEvent.id)?.meal ?? null)?.name ?? '',
      g.dietary,
      h.song,
      h.message,
      h.repliedAt ? moment(h.repliedAt) : ''
    ])
  ]);
}

/** Everyone who will eat something, sorted by meal so plates can be counted. */
export function catererCsv(book: GuestBook): string {
  const order = (g: GuestRecord) => wedding.meals.findIndex((m) => m.id === replyFor(g, mainEvent.id)?.meal) + 1 || 99;
  const rows = allRows(book)
    .filter(({ guest }) => isComing(guest))
    .sort((a, b) => order(a.guest) - order(b.guest) || guestName(a.guest).localeCompare(guestName(b.guest)));
  return toCsv([
    ['Meal', 'Guest', 'Household', 'Child', 'Dietary note', ...events.map((e) => e.name)],
    ...rows.map(({ household, guest }) => {
      const dinner = replyFor(guest, mainEvent.id);
      return [
        dinner?.answer === 'yes' ? (mealById(dinner.meal)?.name ?? 'Not chosen') : 'Not at dinner',
        fullName(guest) || `Guest of ${household.name}`,
        household.name,
        guest.child ? 'Yes' : '',
        guest.dietary,
        ...events.map((e) => (replyFor(guest, e.id)?.answer === 'yes' ? 'Yes' : ''))
      ];
    })
  ]);
}
