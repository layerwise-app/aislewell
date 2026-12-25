import type { EventId, MealId, Side } from '~/config/wedding';

export type Answer = 'yes' | 'no' | null;

export type ReplyRecord = { eventId: EventId; answer: Answer; meal: MealId | null };

export type GuestRecord = {
  id: string;
  first: string;
  last: string;
  child: boolean;
  /** A place for someone the household brings. The name can be blank. */
  plusOne: boolean;
  dietary: string;
  /** One entry for each event this guest is invited to. */
  replies: ReplyRecord[];
};

export type EmailKind = 'invitation' | 'reminder' | 'confirmation' | 'notice';

export type EmailRecord = {
  id: string;
  householdId: string | null;
  kind: EmailKind;
  to: string;
  status: 'pending' | 'sent' | 'failed';
  code: string | null;
  at: number;
};

export type HouseholdRecord = {
  id: string;
  name: string;
  side: Side;
  email: string;
  /** The private part of the personal link. Never leaves the dashboard. */
  token: string;
  song: string;
  message: string;
  repliedAt: number | null;
  /** Goes up with every change, so two people can't overwrite each other. */
  revision: number;
  guests: GuestRecord[];
};

/** Everything the dashboard shows. /demo builds one from sample data. */
export type GuestBook = {
  households: HouseholdRecord[];
  emails: EmailRecord[];
  /** App emails counted in the last 24 hours. */
  emailsToday: number;
  now: number;
};
