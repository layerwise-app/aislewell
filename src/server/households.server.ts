import { and, asc, desc, eq, gt, inArray, sql } from 'drizzle-orm';
import { type Side, wedding } from '~/config/wedding';
import { db } from '~/db';
import { emails, guests, households, lookups, replies } from '~/db/schema';
import { readGuestList } from '~/lib/csv';
import { events, mainEvent, mealById } from '~/lib/events';
import { nameKey } from '~/lib/names';
import { repliesClosed } from '~/lib/time';
import type { GuestBook, GuestRecord, HouseholdRecord, ReplyRecord } from '~/lib/types';
import { randomToken, sha256 } from './visitors.server';

const uuid = () => crypto.randomUUID();
export const newToken = randomToken;

// ---------------------------------------------------------------- reading

async function assemble(rows: (typeof households.$inferSelect)[], one?: string): Promise<HouseholdRecord[]> {
  const people = await (one
    ? db.select().from(guests).where(eq(guests.householdId, one)).orderBy(asc(guests.position))
    : db.select().from(guests).orderBy(asc(guests.position)));
  const answers = await (one
    ? db
        .select()
        .from(replies)
        .where(sql`${replies.guestId} in (select id from guests where household_id = ${one})`)
    : db.select().from(replies));
  const order = new Map(events.map((e, i) => [e.id, i]));
  const byGuest = Map.groupBy(
    answers.filter((r) => order.has(r.eventId)),
    (r) => r.guestId
  );
  const byHousehold = Map.groupBy(people, (g) => g.householdId);
  return rows.map((h) => ({
    id: h.id,
    name: h.name,
    side: h.side,
    email: h.email,
    token: h.token,
    song: h.song,
    message: h.message,
    repliedAt: h.repliedAt,
    revision: h.revision,
    guests: (byHousehold.get(h.id) ?? []).map((g): GuestRecord => ({
      id: g.id,
      first: g.first,
      last: g.last,
      child: g.child,
      plusOne: g.plusOne,
      dietary: g.dietary,
      replies: (byGuest.get(g.id) ?? [])
        .sort((a, b) => order.get(a.eventId)! - order.get(b.eventId)!)
        .map((r): ReplyRecord => ({ eventId: r.eventId, answer: r.answer ?? null, meal: r.meal }))
    }))
  }));
}

export async function loadGuestBook(now = Date.now()): Promise<GuestBook> {
  const rows = await db
    .select()
    .from(households)
    .orderBy(asc(sql`lower(${households.name})`));
  const log = await db.select().from(emails).orderBy(desc(emails.createdAt)).limit(2000);
  return {
    households: await assemble(rows),
    emails: log.map((e) => ({
      id: e.id,
      householdId: e.householdId,
      kind: e.kind,
      to: e.to,
      status: e.status,
      code: e.code,
      at: e.createdAt
    })),
    emailsToday: log.filter((e) => e.createdAt > now - 86_400_000 && e.code !== 'site_limit').length,
    now
  };
}

export async function householdById(id: string) {
  const rows = await db.select().from(households).where(eq(households.id, id));
  return (await assemble(rows, id))[0] ?? null;
}

export async function householdByToken(token: string) {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const rows = await db.select().from(households).where(eq(households.token, token));
  return rows[0] ? (await assemble(rows, rows[0].id))[0]! : null;
}

// ----------------------------------------------------------- name lookup

const LOOKUP_LASTS = 2 * 3_600_000;

/**
 * Finds the one household with a guest of exactly this full name. Nobody and
 * several people give the same answer, null.
 */
export async function lookUpName(
  first: string,
  last: string,
  now = Date.now()
): Promise<{ ticket: string; household: HouseholdRecord } | null> {
  const key = nameKey(`${first} ${last}`);
  const usable = nameKey(first) && nameKey(last) && key.length <= 170;
  const found = await db
    .select({ id: guests.householdId })
    .from(guests)
    .where(eq(guests.nameKey, usable ? key : '\u0000'))
    .limit(2);
  if (found.length !== 1) return null;
  const household = await householdById(found[0]!.id);
  if (!household) return null;
  const ticket = randomToken();
  await db.batch([
    db.delete(lookups).where(sql`${lookups.expiresAt} < ${now}`),
    db.insert(lookups).values({ id: await sha256(ticket), householdId: household.id, expiresAt: now + LOOKUP_LASTS })
  ]);
  return { ticket, household };
}

async function householdByTicket(ticket: string, now: number) {
  const [row] = await db
    .select({ id: lookups.householdId })
    .from(lookups)
    .where(and(eq(lookups.id, await sha256(ticket)), gt(lookups.expiresAt, now)));
  return row ? householdById(row.id) : null;
}

// ---------------------------------------------------------------- replies

export type ReplyInput = {
  access: { token: string } | { ticket: string };
  submission: string;
  guests: {
    id: string;
    first: string;
    last: string;
    dietary: string;
    meal: string | null;
    answers: Record<string, 'yes' | 'no'>;
  }[];
  song: string;
  message: string;
  email: string;
};

export type ReplyResult =
  | { status: 'saved'; household: HouseholdRecord; changed: boolean; repeat: boolean }
  | { status: 'closed' | 'gone' | 'already' }
  | { status: 'invalid'; problem: string };

/** Says what is wrong with a reply, or nothing. */
export function replyProblem(household: HouseholdRecord, input: ReplyInput): string | null {
  if (
    input.guests.length !== household.guests.length ||
    new Set(input.guests.map((g) => g.id)).size !== input.guests.length
  )
    return 'Please answer for everyone on the card.';
  for (const guest of household.guests) {
    const given = input.guests.find((g) => g.id === guest.id);
    if (!given) return 'Please answer for everyone on the card.';
    const invited = guest.replies.map((r) => r.eventId);
    const who = guest.first || given.first || 'your guest';
    if (
      Object.keys(given.answers).length !== invited.length ||
      invited.some((e) => !['yes', 'no'].includes(given.answers[e] ?? ''))
    )
      return `Please finish the answers for ${who}.`;
    if (given.answers[mainEvent.id] === 'yes') {
      const meal = mealById(given.meal);
      if (!meal || (meal.child && !guest.child)) return `Please choose a dinner for ${who}.`;
    }
    if (guest.plusOne && Object.values(given.answers).includes('yes') && !given.first.trim())
      return 'Please write in the name of the guest you’re bringing.';
  }
  return null;
}

export async function saveReply(input: ReplyInput, now = Date.now()): Promise<ReplyResult> {
  if (repliesClosed(now)) return { status: 'closed' };
  const byLink = 'token' in input.access;
  const before =
    'token' in input.access
      ? await householdByToken(input.access.token)
      : await householdByTicket(input.access.ticket, now);
  if (!before) return { status: 'gone' };
  const problem = replyProblem(before, input);
  if (problem) return { status: 'invalid', problem };

  const changes = input.guests.map((g) => {
    const guest = before.guests.find((x) => x.id === g.id)!;
    const coming = Object.values(g.answers).includes('yes');
    const name = guest.plusOne
      ? coming
        ? { first: g.first.trim(), last: g.last.trim() }
        : { first: '', last: '' }
      : { first: guest.first, last: guest.last };
    return { id: g.id, ...name, key: nameKey(`${name.first} ${name.last}`), dietary: coming ? g.dietary.trim() : '' };
  });
  const answers = input.guests.flatMap((g) =>
    Object.entries(g.answers).map(([event, answer]) => ({
      guest: g.id,
      event,
      answer,
      meal: event === mainEvent.id && answer === 'yes' ? g.meal : null
    }))
  );
  // Found by name: the address on file stays, and stays unmentioned.
  const email = byLink ? input.email.trim() || before.email : before.email || input.email.trim();

  // Checked again inside the transaction. The same card sent twice, a link
  // replaced a moment ago, or a second reply by name all change nothing.
  const allowed = byLink
    ? sql`h.id = ${before.id} and h.token = ${before.token} and coalesce(h.last_submission, '') <> ${input.submission}`
    : sql`h.id = ${before.id} and h.token = ${before.token} and h.replied_at is null`;
  const guard = sql`exists (select 1 from households h where ${allowed})`;
  const results = await db.batch([
    db.run(sql`update replies set answer = j.value ->> 'answer', meal = j.value ->> 'meal' from json_each(${JSON.stringify(answers)}) j
      where replies.guest_id = j.value ->> 'guest' and replies.event_id = j.value ->> 'event'
      and replies.guest_id in (select id from guests where household_id = ${before.id}) and ${guard}`),
    db.run(sql`update guests set first = j.value ->> 'first', last = j.value ->> 'last', name_key = j.value ->> 'key', dietary = j.value ->> 'dietary'
      from json_each(${JSON.stringify(changes)}) j where guests.id = j.value ->> 'id' and guests.household_id = ${before.id} and ${guard}`),
    db.all<{
      id: string;
    }>(sql`update households as h set song = ${input.song.trim()}, message = ${input.message.trim()}, email = ${email},
      replied_at = ${now}, last_submission = ${input.submission}, revision = h.revision + 1 where ${allowed} returning id`)
  ]);
  const after = await householdById(before.id);
  if (!after) return { status: 'gone' };
  if (results[2].length)
    return { status: 'saved', household: after, changed: before.repliedAt !== null, repeat: false };

  const [row] = await db
    .select({ last: households.lastSubmission, token: households.token })
    .from(households)
    .where(eq(households.id, before.id));
  if (row?.last === input.submission) return { status: 'saved', household: after, changed: false, repeat: true };
  return { status: row?.token !== before.token ? 'gone' : 'already' };
}

// ------------------------------------------------------- the couple's edits

export type HouseholdInput = {
  id: string | null;
  revision: number;
  name: string;
  side: Side;
  email: string;
  song: string;
  message: string;
  guests: {
    id: string | null;
    first: string;
    last: string;
    child: boolean;
    plusOne: boolean;
    dietary: string;
    replies: ReplyRecord[];
  }[];
};

export type SaveResult = { status: 'saved'; id: string } | { status: 'problem'; problem: string };
const problem = (text: string): SaveResult => ({ status: 'problem', problem: text });

export async function saveHousehold(input: HouseholdInput, now = Date.now()): Promise<SaveResult> {
  const { limits } = wedding;
  if (!input.name.trim()) return problem('Give the household a name, as you’d write it on the envelope.');
  if (!input.guests.length) return problem('Add at least one guest.');
  if (input.guests.length > limits.guestsPerHousehold)
    return problem(`A household can have up to ${limits.guestsPerHousehold} people.`);
  if (input.guests.some((g) => !g.plusOne && !g.first.trim() && !g.last.trim()))
    return problem('Every guest needs a name, except plus-ones.');
  if (input.guests.some((g) => !g.replies.length)) return problem('Invite each guest to at least one event.');

  const current = input.id ? await householdById(input.id) : null;
  if (input.id && !current) return problem('This household has been removed.');
  const [others] = await db
    .select({ n: sql<number>`count(*)` })
    .from(guests)
    .where(sql`${guests.householdId} <> ${input.id ?? ''}`);
  if ((others?.n ?? 0) + input.guests.length > limits.guests)
    return problem(`Your list is limited to ${limits.guests} guests.`);

  const id = input.id ?? uuid();
  const own = new Set(current?.guests.map((g) => g.id));
  const people = input.guests.map((g, position) => ({
    id: g.id && own.has(g.id) ? g.id : uuid(),
    first: g.first.trim(),
    last: g.last.trim(),
    key: nameKey(`${g.first} ${g.last}`),
    child: g.child ? 1 : 0,
    plus: g.plusOne ? 1 : 0,
    dietary: g.dietary.trim(),
    position,
    replies: g.replies.filter((r) => events.some((e) => e.id === r.eventId))
  }));
  const answers = people.flatMap((p) =>
    p.replies.map((r) => ({
      guest: p.id,
      event: r.eventId,
      answer: r.answer,
      meal: r.eventId === mainEvent.id && r.answer === 'yes' && mealById(r.meal) ? r.meal : null
    }))
  );
  // Answering everything for a household counts as their reply; clearing every
  // answer means they owe one again.
  const all = answers.every((a) => a.answer);
  const none = answers.every((a) => !a.answer);
  const repliedAt = none ? null : (current?.repliedAt ?? (all ? now : null));

  const edit = uuid();
  const guard = sql`exists (select 1 from households where id = ${id} and last_edit = ${edit})`;
  const data = JSON.stringify(people.map(({ replies: _, ...p }) => p));
  const [head] = await db.batch([
    current
      ? db.all(sql`update households set name = ${input.name.trim()}, side = ${input.side}, email = ${input.email.trim()}, song = ${input.song.trim()},
          message = ${input.message.trim()}, replied_at = ${repliedAt}, revision = revision + 1, last_edit = ${edit}
          where id = ${id} and revision = ${input.revision} returning id`)
      : db.all(sql`insert into households (id, name, side, email, token, song, message, replied_at, last_edit, created_at)
          values (${id}, ${input.name.trim()}, ${input.side}, ${input.email.trim()}, ${newToken()}, ${input.song.trim()}, ${input.message.trim()}, ${repliedAt}, ${edit}, ${now}) returning id`),
    db.run(
      sql`delete from guests where household_id = ${id} and id not in (select value ->> 'id' from json_each(${data})) and ${guard}`
    ),
    db.run(sql`insert into guests (id, household_id, first, last, name_key, child, plus_one, dietary, position)
      select j.value ->> 'id', ${id}, j.value ->> 'first', j.value ->> 'last', j.value ->> 'key', j.value ->> 'child', j.value ->> 'plus', j.value ->> 'dietary', j.value ->> 'position'
      from json_each(${data}) j where ${guard}
      on conflict (id) do update set first = excluded.first, last = excluded.last, name_key = excluded.name_key, child = excluded.child,
      plus_one = excluded.plus_one, dietary = excluded.dietary, position = excluded.position`),
    db.run(sql`delete from replies where guest_id in (select id from guests where household_id = ${id}) and ${guard}`),
    insertReplies(answers, guard)
  ]);
  return head.length
    ? { status: 'saved', id }
    : problem('This household changed while you had it open. Close it and open it again to see the latest.');
}

const insertReplies = (
  answers: { guest: string; event: string; answer: string | null; meal: string | null }[],
  guard = sql`true`
) =>
  db.run(sql`insert into replies (guest_id, event_id, answer, meal)
    select j.value ->> 'guest', j.value ->> 'event', j.value ->> 'answer', j.value ->> 'meal' from json_each(${JSON.stringify(answers)}) j where ${guard}`);

export async function deleteHousehold(id: string): Promise<void> {
  await db.batch([
    db.run(sql`delete from replies where guest_id in (select id from guests where household_id = ${id})`),
    db.delete(guests).where(eq(guests.householdId, id)),
    db.delete(lookups).where(eq(lookups.householdId, id)),
    db.update(emails).set({ householdId: null }).where(eq(emails.householdId, id)),
    db.delete(households).where(eq(households.id, id))
  ]);
}

/** Gives a household a new link. The old one, and any open search, stop working. */
export async function replaceLink(id: string): Promise<string | null> {
  const token = newToken();
  const [rows] = await db.batch([
    db.update(households).set({ token }).where(eq(households.id, id)).returning({ id: households.id }),
    db.delete(lookups).where(eq(lookups.householdId, id))
  ]);
  return rows.length ? token : null;
}

/** Reads the file again on the server, so the preview is never trusted. */
export async function importGuestList(text: string, now = Date.now()) {
  const names = await db.select({ name: households.name }).from(households);
  const [total] = await db.select({ n: sql<number>`count(*)` }).from(guests);
  const preview = readGuestList(text, { households: names.map((h) => h.name), guests: total?.n ?? 0 });
  if (preview.error || !preview.households.length)
    return { households: 0, guests: 0, error: preview.error || 'There are no households ready to import.' };

  const homes = preview.households.map((h) => ({ ...h, id: uuid(), token: newToken() }));
  const people = homes.flatMap((h) => {
    const invited = events.filter((e) => h.guests.some((g) => g.events.includes(e.id))).map((e) => e.id);
    const extra = Array.from({ length: h.plusOnes }, () => ({
      first: '',
      last: '',
      child: false,
      events: invited,
      plus: 1
    }));
    return [...h.guests.map((g) => ({ ...g, plus: 0 })), ...extra].map((g, position) => ({
      id: uuid(),
      household: h.id,
      first: g.first,
      last: g.last,
      key: nameKey(`${g.first} ${g.last}`),
      child: g.child ? 1 : 0,
      plus: g.plus,
      position,
      events: g.events
    }));
  });
  // Each list travels as one JSON value, so 500 guests are still three statements.
  await db.batch([
    db.run(sql`insert into households (id, name, side, email, token, created_at)
      select value ->> 'id', value ->> 'name', value ->> 'side', value ->> 'email', value ->> 'token', ${now} from json_each(${JSON.stringify(homes.map(({ guests: _, ...h }) => h))})`),
    db.run(sql`insert into guests (id, household_id, first, last, name_key, child, plus_one, position)
      select value ->> 'id', value ->> 'household', value ->> 'first', value ->> 'last', value ->> 'key', value ->> 'child', value ->> 'plus', value ->> 'position'
      from json_each(${JSON.stringify(people.map(({ events: _, ...p }) => p))})`),
    insertReplies(people.flatMap((p) => p.events.map((event) => ({ guest: p.id, event, answer: null, meal: null }))))
  ]);
  return { households: homes.length, guests: people.length, error: '' };
}

export const householdsByIds = (ids: string[]) =>
  db
    .select({
      id: households.id,
      name: households.name,
      email: households.email,
      token: households.token,
      repliedAt: households.repliedAt
    })
    .from(households)
    .where(inArray(households.id, ids));
