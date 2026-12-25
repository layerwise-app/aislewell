import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ownerEmails, wedding } from '~/config/wedding';
import { toBlankInvitation } from '~/lib/invitation';
import { catererCsv, eventCounts, mealCounts, reminderState, undelivered } from '~/lib/guestbook';
import { deadlineInstant } from '~/lib/time';
import type { HouseholdRecord } from '~/lib/types';
import {
  deleteHousehold,
  householdByToken,
  importGuestList,
  loadGuestBook,
  lookUpName,
  replaceLink,
  type ReplyInput,
  saveHousehold,
  saveReply
} from '~/server/households.server';
import { sendInvitations, sendReminders, sendReplyEmails } from '~/server/mail.server';
import { allowTry } from '~/server/visitors.server';
import { inbox, mailServer, resetDatabase, rows } from './support/worker';

vi.mock('~/lib/site', () => ({
  siteUrl: (p: string) => `https://example.com${p}`,
  personalUrl: (t: string) => `https://example.com/i/${t}`
}));

const open = deadlineInstant() - 30 * 86_400_000;
const list = `Household,First name,Last name,Email,Side,Child,Events,Plus-ones
The Marlowe family,June,Marlowe,june@example.com,Both,no,all,1
The Marlowe family,Tobias,Marlowe,,Both,no,all,
The Marlowe family,Wren,Marlowe,,Both,yes,Wedding,
Zoë O’Neil,Zoë,O’Neil,zoe@example.com,Both,no,Wedding,
Sam Park,Sam,Park,,Both,no,all,
Sam Park the younger,Sam,Park,,Both,no,Wedding,`;

const get = async (name: string) => (await loadGuestBook()).households.find((h) => h.name === name)!;
const headers = (ip: string) => new Headers({ 'cf-connecting-ip': ip });

function replyFrom(h: HouseholdRecord, answer: 'yes' | 'no' = 'yes', extra: Partial<ReplyInput> = {}): ReplyInput {
  return {
    access: { token: h.token },
    submission: crypto.randomUUID(),
    guests: h.guests.map((g) => ({
      id: g.id,
      first: g.plusOne ? 'Robin' : g.first,
      last: g.plusOne ? 'Hale' : g.last,
      dietary: '',
      meal: 'plants',
      answers: Object.fromEntries(g.replies.map((r) => [r.eventId, answer]))
    })),
    song: '',
    message: '',
    email: '',
    ...extra
  };
}

beforeEach(async () => {
  resetDatabase();
  inbox.length = 0;
  mailServer.fail = null;
  expect(await importGuestList(list, open)).toMatchObject({ households: 4, guests: 7, error: '' });
});

describe('personal links', () => {
  it('are 128 random bits', () => {
    const tokens = rows('select token from households').map((r) => r.token);
    expect(new Set(tokens).size).toBe(4);
    for (const t of tokens) expect(t).toMatch(/^[0-9a-f]{32}$/);
  });

  it('open their own household and nothing else', async () => {
    const [marlowe, zoe] = [await get('The Marlowe family'), await get('Zoë O’Neil')];
    expect((await householdByToken(zoe.token))!.id).toBe(zoe.id);
    for (const bad of ['', '0'.repeat(32), zoe.id, `${marlowe.token} `, marlowe.token.slice(0, 31), "' or 1=1 --"])
      expect(await householdByToken(bad)).toBeNull();
  });

  it('cannot change another household', async () => {
    const [marlowe, zoe] = [await get('The Marlowe family'), await get('Zoë O’Neil')];
    const before = JSON.stringify(await get('The Marlowe family'));
    // Zoë's link with the Marlowes' guests, whole or mixed in with Zoë's own.
    expect(await saveReply({ ...replyFrom(marlowe), access: { token: zoe.token } }, open)).toMatchObject({
      status: 'invalid'
    });
    const mixed = replyFrom(zoe);
    mixed.guests.push(replyFrom(marlowe).guests[0]!);
    expect(await saveReply(mixed, open)).toMatchObject({ status: 'invalid' });
    expect(JSON.stringify(await get('The Marlowe family'))).toBe(before);
  });

  it('stop working once they are replaced', async () => {
    const h = await get('Zoë O’Neil');
    const found = (await lookUpName('Zoe', "O'Neil", open))!;
    const token = await replaceLink(h.id);
    expect(token).not.toBe(h.token);
    expect(await householdByToken(h.token)).toBeNull();
    expect(await saveReply(replyFrom(h), open)).toEqual({ status: 'gone' });
    expect(await saveReply(replyFrom(h, 'yes', { access: { ticket: found.ticket } }), open)).toEqual({
      status: 'gone'
    });
    expect(await saveReply(replyFrom({ ...h, token: token! }), open)).toMatchObject({ status: 'saved' });
  });
});

describe('finding an invitation by name', () => {
  it('ignores case, accents and spaces, and needs the full name', async () => {
    expect(await lookUpName('  ZOE ', "o'neil", open)).not.toBeNull();
    for (const [first, last] of [
      ['Zoë', ''],
      ['', 'O’Neil'],
      ['Zo', 'O’Neil'],
      ['Zoë', 'Neil'],
      ['%', '%'],
      ['June', 'O’Neil']
    ])
      expect(await lookUpName(first!, last!, open)).toBeNull();
  });

  it('answers the same for nobody and for several people', async () => {
    expect(await lookUpName('Sam', 'Park', open)).toBe(await lookUpName('Nobody', 'Here', open));
  });

  it('opens a blank card, without saved answers, addresses or notes', async () => {
    const h = await get('The Marlowe family');
    const reply = replyFrom(h, 'yes', { song: 'SECRET song', message: 'SECRET message', email: 'secret@example.com' });
    reply.guests[0]!.dietary = 'SECRET note';
    await saveReply(reply, open);
    const shown = JSON.stringify(toBlankInvitation((await lookUpName('June', 'Marlowe', open))!.household));
    expect(shown).not.toMatch(/secret|example\.com|plants|"yes"|Robin/i);
    expect(shown).not.toContain(h.token);
  });

  it('cannot change a reply that is already in', async () => {
    const h = await get('Zoë O’Neil');
    await saveReply(replyFrom(h), open);
    const { ticket } = (await lookUpName('Zoë', 'O’Neil', open))!;
    expect(await saveReply(replyFrom(h, 'no', { access: { ticket } }), open)).toEqual({ status: 'already' });
    expect((await get('Zoë O’Neil')).guests[0]!.replies[0]!.answer).toBe('yes');
  });

  it('keeps the address on file, and works for two hours', async () => {
    const h = await get('Zoë O’Neil');
    const late = (await lookUpName('Zoë', 'O’Neil', open))!;
    expect(await saveReply(replyFrom(h, 'yes', { access: { ticket: late.ticket } }), open + 2 * 3_600_000 + 1)).toEqual(
      { status: 'gone' }
    );
    const { ticket } = (await lookUpName('Zoë', 'O’Neil', open))!;
    await saveReply(replyFrom(h, 'yes', { access: { ticket }, email: 'stranger@example.com' }), open);
    expect((await get('Zoë O’Neil')).email).toBe('zoe@example.com');
  });

  it('stops after its limit, for each visitor, for an hour', async () => {
    const { lookupsPerHour: limit } = wedding.limits;
    const tries = await Promise.all(
      Array.from({ length: limit + 5 }, () => allowTry(headers('203.0.113.9'), 'lookup', limit, undefined, open))
    );
    expect(tries.filter(Boolean)).toHaveLength(limit);
    expect(await allowTry(headers('203.0.113.10'), 'lookup', limit, undefined, open)).toBe(true);
    expect(await allowTry(headers('203.0.113.9'), 'lookup', limit, undefined, open + 3_600_001)).toBe(true);
    expect(JSON.stringify(rows('select * from attempts'))).not.toContain('203.0.113');
  });
});

describe('replies', () => {
  it('are refused after the deadline', async () => {
    const h = await get('Zoë O’Neil');
    expect(await saveReply(replyFrom(h), deadlineInstant())).toEqual({ status: 'closed' });
    expect((await get('Zoë O’Neil')).repliedAt).toBeNull();
    expect(await saveReply(replyFrom(h), deadlineInstant() - 1)).toMatchObject({ status: 'saved' });
  });

  it('are saved once when Send is pressed twice', async () => {
    const input = replyFrom(await get('Zoë O’Neil'));
    const both = [await saveReply(input, open), await saveReply(input, open)];
    expect(both.map((r) => r.status === 'saved' && r.repeat)).toEqual([false, true]);
    expect((await get('Zoë O’Neil')).revision).toBe(1);
  });

  it('need an answer, a dinner and a name for everyone', async () => {
    const h = await get('The Marlowe family');
    const broken = (change: (r: ReplyInput) => void) => {
      const r = replyFrom(h);
      change(r);
      return saveReply(r, open);
    };
    const invalid = { status: 'invalid' };
    expect(await broken((r) => r.guests.pop())).toMatchObject(invalid);
    expect(await broken((r) => (r.guests[1] = r.guests[0]!))).toMatchObject(invalid);
    expect(await broken((r) => (r.guests[0]!.meal = null))).toMatchObject(invalid);
    expect(await broken((r) => (r.guests[0]!.meal = 'child'))).toMatchObject(invalid);
    expect(await broken((r) => (r.guests[2]!.answers.supper = 'yes'))).toMatchObject(invalid);
    expect(await broken((r) => (r.guests[3]!.first = ' '))).toMatchObject(invalid);
    expect((await get('The Marlowe family')).repliedAt).toBeNull();
  });

  it('cannot rename a printed guest', async () => {
    const r = replyFrom(await get('Zoë O’Neil'));
    r.guests[0]!.first = 'Somebody';
    await saveReply(r, open);
    expect((await get('Zoë O’Neil')).guests[0]!.first).toBe('Zoë');
  });

  it('add up in the dashboard and the caterer sheet', async () => {
    const h = await get('The Marlowe family');
    const r = replyFrom(h);
    r.guests[1]!.answers = Object.fromEntries(Object.keys(r.guests[1]!.answers).map((e) => [e, 'no']));
    r.guests[2]!.meal = 'child';
    r.guests[0]!.dietary = '=HYPERLINK("http://example.com")';
    await saveReply(r, open);
    const book = await loadGuestBook(open);
    expect(eventCounts(book).find((c) => c.event.id === 'ceremony')).toMatchObject({
      invited: 7,
      yes: 3,
      no: 1,
      waiting: 3
    });
    expect(mealCounts(book)).toMatchObject({ total: 3, undecided: 0 });
    const sheet = catererCsv(book).trim().split('\r\n');
    expect(sheet).toHaveLength(4);
    expect(sheet.join('\n')).toContain(`"'=HYPERLINK(""http://example.com"")"`);
    expect(sheet.join('\n')).not.toContain('Tobias');
  });
});

describe('the couple’s edits', () => {
  const edit = async (name: string) => {
    const h = await get(name);
    return {
      id: h.id,
      revision: h.revision,
      name: h.name,
      side: h.side,
      email: h.email,
      song: h.song,
      message: h.message,
      guests: h.guests
    };
  };

  it('do not overwrite a reply that arrived meanwhile', async () => {
    const draft = await edit('Zoë O’Neil');
    await saveReply(replyFrom(await get('Zoë O’Neil')), open);
    expect(await saveHousehold({ ...draft, name: 'Changed' }, open)).toMatchObject({ status: 'problem' });
    expect((await get('Zoë O’Neil')).guests[0]!.replies[0]!.answer).toBe('yes');
  });

  it('can answer for a household, and take the answer back', async () => {
    const answer = async (a: 'yes' | null) => {
      const d = await edit('Zoë O’Neil');
      d.guests = d.guests.map((g) => ({
        ...g,
        replies: g.replies.map((r) => ({ ...r, answer: a, meal: a && ('fish' as const) }))
      }));
      expect(await saveHousehold(d, open)).toMatchObject({ status: 'saved' });
      return get('Zoë O’Neil');
    };
    expect(await answer('yes')).toMatchObject({
      repliedAt: open,
      guests: [{ replies: [{ answer: 'yes', meal: 'fish' }] }]
    });
    expect(await answer(null)).toMatchObject({ repliedAt: null });
  });

  it('keep to the limits', async () => {
    const d = await edit('Zoë O’Neil');
    const extra = Array.from({ length: wedding.limits.guestsPerHousehold }, () => ({ ...d.guests[0]!, id: null }));
    expect(await saveHousehold({ ...d, guests: [...d.guests, ...extra] }, open)).toMatchObject({ status: 'problem' });
    expect(await saveHousehold({ ...d, guests: [] }, open)).toMatchObject({ status: 'problem' });
  });

  it('remove a household completely', async () => {
    const h = await get('The Marlowe family');
    await deleteHousehold(h.id);
    expect(rows('select count(*) as n from guests')[0]!.n).toBe(3);
    expect(
      rows('select count(*) as n from replies r left join guests g on g.id = r.guest_id where g.id is null')[0]!.n
    ).toBe(0);
    expect(await householdByToken(h.token)).toBeNull();
  });
});

describe('email', () => {
  it('goes to the household and the couple after a reply, with the private link', async () => {
    const h = await get('Zoë O’Neil');
    const saved = await saveReply(replyFrom(h), open);
    expect(saved.status === 'saved' && (await sendReplyEmails(saved.household, false))).toEqual({ copySent: true });
    expect(inbox.map((m) => m.to)).toEqual(['zoe@example.com', ...ownerEmails]);
    expect(inbox[0]!.text).toContain(`/i/${h.token}`);
    expect(inbox[1]!.text + inbox[1]!.html).not.toContain(h.token);
  });

  it('can fail without losing the reply, and says why', async () => {
    mailServer.fail = 'suppressed';
    const saved = await saveReply(replyFrom(await get('Zoë O’Neil')), open);
    expect(saved.status === 'saved' && (await sendReplyEmails(saved.household, false))).toEqual({ copySent: false });
    const book = await loadGuestBook();
    expect(book.households.find((h) => h.name === 'Zoë O’Neil')!.repliedAt).toBe(open);
    expect(undelivered(book).map((e) => e.code)).toContain('suppressed');
  });

  it('reminds a household at most once in five days, even with two clicks', async () => {
    const h = await get('Zoë O’Neil');
    const day = 86_400_000;
    const both = await Promise.all([sendReminders([h.id], open), sendReminders([h.id], open)]);
    expect(
      both
        .flat()
        .map((r) => r.code)
        .sort()
    ).toEqual([null, 'too_soon'].sort());
    expect(await sendReminders([h.id], open + 5 * day - 1)).toMatchObject([{ sent: false, code: 'too_soon' }]);
    expect(reminderState(await loadGuestBook(open + day), h)).toMatchObject({ ok: false });
    expect(await sendReminders([h.id], open + 5 * day)).toMatchObject([{ sent: true }]);
    expect(inbox).toHaveLength(2);
  });

  it('skips households that replied or have no address, and allows a retry after a failure', async () => {
    const [zoe, sam, marlowe] = [await get('Zoë O’Neil'), await get('Sam Park'), await get('The Marlowe family')];
    await saveReply(replyFrom(zoe), open);
    expect((await sendReminders([zoe.id, sam.id], open)).map((r) => r.code).sort()).toEqual(['no_email', 'replied']);
    mailServer.fail = 'send_failed';
    expect(await sendReminders([marlowe.id], open)).toMatchObject([{ sent: false, code: 'send_failed' }]);
    mailServer.fail = null;
    expect(await sendReminders([marlowe.id], open)).toMatchObject([{ sent: true }]);
  });

  it('stops at the daily limit, counted in the database', async () => {
    const h = await get('Zoë O’Neil');
    const sends = Array.from({ length: wedding.limits.emailsPerDay + 3 }, () => sendInvitations([h.id]));
    const results = (await Promise.all(sends)).flat();
    expect(results.filter((r) => r.sent)).toHaveLength(wedding.limits.emailsPerDay);
    expect(results.filter((r) => r.code === 'site_limit')).toHaveLength(3);
    expect(inbox).toHaveLength(wedding.limits.emailsPerDay);
  });
});
