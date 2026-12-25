import { createServerFn } from '@tanstack/react-start';
import { getCookie, getRequestHeaders, setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import { wedding } from '~/config/wedding';
import { type Invitation, sampleInvitation, toBlankInvitation, toInvitation } from '~/lib/invitation';
import { isEmail } from '~/lib/names';
import { repliesClosed } from '~/lib/time';
import { householdByToken, lookUpName, saveReply } from './households.server';
import { sendReplyEmails } from './mail.server';
import { allowTry, sha256 } from './visitors.server';

const { limits } = wedding;
const note = z.string().max(limits.noteLength, `Please keep notes under ${limits.noteLength} characters.`);
const name = z.string().max(80, 'Please keep names under 80 characters.');

/** The cookie that remembers which envelopes this device has opened. */
export const envelopeCookie = 'aw_opened';

export const openInvitation = createServerFn({ method: 'GET' })
  .validator(z.object({ token: z.string().max(64) }))
  .handler(
    async ({
      data
    }): Promise<{ invitation: Invitation; envelope: string; opened: boolean; closed: boolean } | null> => {
      setResponseHeader('cache-control', 'private, no-store');
      const invitation =
        data.token === 'sample'
          ? sampleInvitation()
          : await householdByToken(data.token).then((h) => h && toInvitation(h));
      if (!invitation) return null;
      // A short hash, so the cookie doesn't hold the private link itself.
      const envelope = (await sha256(`envelope:${data.token}`)).slice(0, 10);
      return {
        invitation,
        envelope,
        opened: (getCookie(envelopeCookie) ?? '').split('.').includes(envelope),
        closed: repliesClosed(Date.now())
      };
    }
  );

export type FindResult =
  | { status: 'found'; ticket: string; invitation: Invitation }
  | { status: 'none' }
  | { status: 'slow' }
  | { status: 'closed' };

export const findInvitation = createServerFn({ method: 'POST' })
  .validator(z.object({ first: name, last: name, website: z.string().max(200) }))
  .handler(async ({ data }): Promise<FindResult> => {
    if (repliesClosed(Date.now())) return { status: 'closed' };
    if (!(await allowTry(getRequestHeaders(), 'lookup', limits.lookupsPerHour))) return { status: 'slow' };
    if (data.website) return { status: 'none' };
    const found = await lookUpName(data.first, data.last);
    return found
      ? { status: 'found', ticket: found.ticket, invitation: toBlankInvitation(found.household) }
      : { status: 'none' };
  });

const replyInput = z.object({
  access: z.union([z.object({ token: z.string().max(64) }), z.object({ ticket: z.string().max(64) })]),
  submission: z.string().min(8).max(64),
  guests: z
    .array(
      z.object({
        id: z.string().max(64),
        first: name,
        last: name,
        dietary: note,
        meal: z.string().max(40).nullable(),
        answers: z.record(z.string().max(40), z.enum(['yes', 'no']))
      })
    )
    .min(1)
    .max(limits.guestsPerHousehold),
  song: note,
  message: note,
  email: z
    .string()
    .trim()
    .max(254)
    .refine((v) => !v || isEmail(v), 'That email address doesn’t look right.'),
  website: z.string().max(200)
});

export type SendResult =
  | { status: 'saved'; copySent: boolean; repeat: boolean }
  | { status: 'closed' | 'gone' | 'already' | 'slow' }
  | { status: 'invalid'; problem: string };

export const sendReply = createServerFn({ method: 'POST' })
  .validator((data: z.input<typeof replyInput>) => data)
  .handler(async ({ data }): Promise<SendResult> => {
    const checked = replyInput.safeParse(data);
    if (!checked.success)
      return { status: 'invalid', problem: checked.error.issues[0]?.message ?? 'Please check the card.' };
    if (!(await allowTry(getRequestHeaders(), 'reply', limits.repliesPerHour))) return { status: 'slow' };
    // Bots that fill the hidden field are told all is well.
    if (checked.data.website) return { status: 'saved', copySent: false, repeat: false };
    const result = await saveReply(checked.data);
    if (result.status !== 'saved') return result;
    const { copySent } = result.repeat ? { copySent: false } : await sendReplyEmails(result.household, result.changed);
    return { status: 'saved', copySent, repeat: result.repeat };
  });
