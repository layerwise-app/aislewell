import { createMiddleware, createServerFn } from '@tanstack/react-start';
import { getRequestHeaders, setResponseHeader, setResponseStatus } from '@tanstack/react-start/server';
import { z } from 'zod';
import { wedding } from '~/config/wedding';
import { isEmail } from '~/lib/names';
import { deleteHousehold, importGuestList, loadGuestBook, replaceLink, saveHousehold } from './households.server';
import { sendInvitations, sendReminders } from './mail.server';
import { getOwner } from './owner.server';

const { limits } = wedding;

/** Every function in this file uses this. It runs before the input is read. */
const ownerOnly = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  setResponseHeader('cache-control', 'private, no-store');
  const owner = await getOwner(getRequestHeaders());
  if (!owner) {
    setResponseStatus(403);
    throw new Error('Only the couple can do this.');
  }
  return next({ context: { owner } });
});

/** For the page guard: who is signed in, or null. Gives nothing else away. */
export const whoIsSignedIn = createServerFn({ method: 'GET' }).handler(() => getOwner(getRequestHeaders()));

export const getGuestBook = createServerFn({ method: 'GET' })
  .middleware([ownerOnly])
  .handler(() => loadGuestBook());

const short = z.string().max(80, 'Please keep names under 80 characters.');
const note = z.string().max(limits.noteLength, `Please keep notes under ${limits.noteLength} characters.`);
const id = z.string().min(1).max(64);
const household = z.object({
  id: id.nullable(),
  revision: z.number().int(),
  name: short,
  side: z.enum(['first', 'second', 'both']),
  email: z
    .string()
    .trim()
    .refine((v) => !v || isEmail(v), 'That email address doesn’t look right.'),
  song: note,
  message: note,
  guests: z
    .array(
      z.object({
        id: id.nullable(),
        first: short,
        last: short,
        child: z.boolean(),
        plusOne: z.boolean(),
        dietary: note,
        replies: z
          .array(
            z.object({
              eventId: z.string().max(40),
              answer: z.enum(['yes', 'no']).nullable(),
              meal: z.string().max(40).nullable()
            })
          )
          .max(20)
      })
    )
    .max(50)
});

export const saveHouseholdFn = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator((data: z.input<typeof household>) => data)
  .handler(async ({ data }) => {
    const checked = household.safeParse(data);
    return checked.success
      ? saveHousehold(checked.data)
      : { status: 'problem' as const, problem: checked.error.issues[0]?.message ?? 'Please check the form.' };
  });

export const deleteHouseholdFn = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await deleteHousehold(data.id);
    return { ok: true };
  });

export const replaceLinkFn = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator(z.object({ id }))
  .handler(async ({ data }) => ({ token: await replaceLink(data.id) }));

export const importGuestListFn = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator(z.object({ text: z.string().max(400_000) }))
  .handler(({ data }) => importGuestList(data.text));

// The dashboard sends these in groups, so one request never runs long.
const batch = z.object({ ids: z.array(id).min(1).max(5) });

export const sendInvitationsFn = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator(batch)
  .handler(({ data }) => sendInvitations(data.ids));

export const sendRemindersFn = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator(batch)
  .handler(({ data }) => sendReminders(data.ids));
