import { env } from 'cloudflare:workers';
import { eq, sql } from 'drizzle-orm';
import { ownerEmails, wedding } from '~/config/wedding';
import { db } from '~/db';
import { emails, households } from '~/db/schema';
import { repliesClosed } from '~/lib/time';
import { personalUrl, siteUrl } from '~/lib/site';
import type { EmailKind, HouseholdRecord } from '~/lib/types';
import { householdsByIds } from './households.server';
import { confirmationLetter, invitationLetter, noticeLetter, reminderLetter } from './letters.server';

const DAY = 86_400_000;

/**
 * Records the email, then sends it. Recording comes first and is one
 * statement, so the daily limit holds even when many are sent at once.
 * Never throws: whatever asked for the email has already been saved.
 */
async function deliver(
  kind: EmailKind,
  householdId: string | null,
  to: string,
  letter: { subject: string; html: string; text: string },
  now = Date.now()
) {
  const id = crypto.randomUUID();
  try {
    const claimed = await db.all(sql`
      insert into emails (id, household_id, kind, "to", status, created_at) select ${id}, ${householdId}, ${kind}, ${to}, 'pending', ${now}
      where (select count(*) from emails where created_at > ${now - DAY} and coalesce(code, '') <> 'site_limit') < ${wedding.limits.emailsPerDay} returning id`);
    if (!claimed.length) {
      await db
        .insert(emails)
        .values({ id, householdId, kind, to, status: 'failed', code: 'site_limit', createdAt: now });
      return { sent: false, code: 'site_limit' };
    }
    let code: string | null = null;
    try {
      const { error } = await env.EMAIL.send({ to, ...letter });
      code = error?.code ?? null;
    } catch {
      code = 'send_failed';
    }
    await db
      .update(emails)
      .set({ status: code ? 'failed' : 'sent', code })
      .where(eq(emails.id, id));
    if (code) console.warn(`[email] ${kind} ${id}: ${code}`);
    return { sent: !code, code };
  } catch (error) {
    console.error(`[email] ${kind} could not be recorded`, error);
    return { sent: false, code: 'send_failed' };
  }
}

/** After a reply is saved: a copy for the household, a notice for the couple. */
export async function sendReplyEmails(h: HouseholdRecord, changed: boolean) {
  const copy = h.email
    ? await deliver('confirmation', h.id, h.email, confirmationLetter(h, personalUrl(h.token)))
    : null;
  if (wedding.switches.notifyCouple)
    await Promise.all(
      ownerEmails.map((to) =>
        deliver('notice', h.id, to, noticeLetter(h, changed, siteUrl(`/dashboard/guests?household=${h.id}`)))
      )
    );
  return { copySent: copy?.sent ?? false };
}

export type SendOutcome = { id: string; name: string; sent: boolean; code: string | null };

export async function sendInvitations(ids: string[]): Promise<SendOutcome[]> {
  const out: SendOutcome[] = [];
  for (const h of await householdsByIds(ids)) {
    const result = h.email
      ? await deliver('invitation', h.id, h.email, invitationLetter(h, personalUrl(h.token)))
      : { sent: false, code: 'no_email' };
    out.push({ id: h.id, name: h.name, ...result });
  }
  return out;
}

export async function sendReminders(ids: string[], now = Date.now()): Promise<SendOutcome[]> {
  const out: SendOutcome[] = [];
  for (const h of await householdsByIds(ids)) {
    const skip = (code: string) => out.push({ id: h.id, name: h.name, sent: false, code });
    if (repliesClosed(now)) skip('closed');
    else if (h.repliedAt) skip('replied');
    else if (!h.email) skip('no_email');
    else {
      // Claiming the date first means two clicks, or both of you at once,
      // still send one reminder.
      const [previous] = await db
        .select({ at: households.lastRemindedAt })
        .from(households)
        .where(eq(households.id, h.id));
      const claimed =
        await db.all(sql`update households set last_reminded_at = ${now} where id = ${h.id} and replied_at is null and email <> ''
        and coalesce(last_reminded_at, 0) <= ${now - wedding.limits.reminderGapDays * DAY} returning id`);
      if (!claimed.length) {
        skip('too_soon');
        continue;
      }
      const result = await deliver('reminder', h.id, h.email, reminderLetter(h, personalUrl(h.token)), now);
      if (!result.sent)
        await db
          .update(households)
          .set({ lastRemindedAt: previous?.at ?? null })
          .where(eq(households.id, h.id));
      out.push({ id: h.id, name: h.name, ...result });
    }
  }
  return out;
}
