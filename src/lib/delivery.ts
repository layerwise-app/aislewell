import { wedding } from '~/config/wedding';
import type { EmailKind } from './types';

export const kindNames: Record<EmailKind, string> = {
  invitation: 'Invitation',
  reminder: 'Reminder',
  confirmation: 'Reply confirmation',
  notice: 'Notice to you'
};

const reasons: Record<string, string> = {
  invalid_message: 'The email service refused the message.',
  not_published: 'Email starts working once this site is published.',
  paused: 'Email is paused for this site. The Email page in Layerwise says why.',
  unsubscribed: 'They unsubscribed from this site’s emails. Send their link another way.',
  suppressed: 'That address can’t receive email. Ask them for another one.',
  recipient_limit_reached: 'That address already had 20 emails today. Try tomorrow.',
  daily_limit_reached: 'Your plan’s emails for today are used up. Try tomorrow.',
  team_daily_limit_reached: 'Your team’s emails for today are used up. Try tomorrow.',
  site_limit: `This site sends at most ${wedding.limits.emailsPerDay} emails a day. Try tomorrow.`,
  send_failed: 'The email service didn’t answer. Try again in a few minutes.',
  no_email: 'There is no email address for this household.',
  replied: 'They have already replied.',
  closed: 'Replies are closed.',
  too_soon: `They had a reminder in the last ${wedding.limits.reminderGapDays} days.`
};

/** Why an email didn't arrive, and what to do about it. */
export const deliveryProblem = (code: string | null) => reasons[code ?? ''] ?? 'It wasn’t delivered. Try again later.';
