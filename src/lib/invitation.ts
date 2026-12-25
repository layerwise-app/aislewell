import { wedding } from '~/config/wedding';
import { events } from './events';
import type { Answer, HouseholdRecord } from './types';

export type CardGuest = {
  id: string;
  first: string;
  last: string;
  child: boolean;
  plusOne: boolean;
  dietary: string;
  meal: string | null;
  answers: { eventId: string; answer: Answer }[];
};

/** What a guest's browser is given: their own household, and nothing else. */
export type Invitation = {
  household: string;
  guests: CardGuest[];
  song: string;
  message: string;
  email: string;
  replied: boolean;
};

export type Access = { kind: 'link'; token: string } | { kind: 'name'; ticket: string } | { kind: 'sample' };

export const toInvitation = (h: HouseholdRecord): Invitation => ({
  household: h.name,
  guests: h.guests.map((g) => ({
    id: g.id,
    first: g.first,
    last: g.last,
    child: g.child,
    plusOne: g.plusOne,
    dietary: g.dietary,
    meal: g.replies.find((r) => r.meal)?.meal ?? null,
    answers: g.replies.map((r) => ({ eventId: r.eventId, answer: r.answer }))
  })),
  song: h.song,
  message: h.message,
  email: h.email,
  replied: h.repliedAt !== null
});

/**
 * The card for someone who only knows a name: who and which events, with every
 * earlier answer, note, address and written-in guest name left out.
 */
export const toBlankInvitation = (h: HouseholdRecord): Invitation => ({
  household: h.name,
  guests: h.guests.map((g) => ({
    id: g.id,
    first: g.plusOne ? '' : g.first,
    last: g.plusOne ? '' : g.last,
    child: g.child,
    plusOne: g.plusOne,
    dietary: '',
    meal: null,
    answers: g.replies.map((r) => ({ eventId: r.eventId, answer: null }))
  })),
  song: '',
  message: '',
  email: '',
  replied: h.repliedAt !== null
});

export const sampleInvitation = (): Invitation => ({
  household: wedding.sampleHousehold.name,
  guests: wedding.sampleHousehold.guests.map((g, i) => ({
    id: `sample-${i + 1}`,
    first: g.first ?? '',
    last: g.last ?? '',
    child: g.child ?? false,
    plusOne: g.plusOne ?? false,
    dietary: '',
    meal: null,
    answers: events.filter((e) => g.events.includes(e.id)).map((e) => ({ eventId: e.id, answer: null }))
  })),
  song: '',
  message: '',
  email: '',
  replied: false
});
