import { ownerEmails } from '~/config/wedding';
import { auth } from '~/lib/auth';

export const isOwner = (email: string) =>
  ownerEmails.some((o) => o.trim().toLowerCase() === email.trim().toLowerCase());

/** The signed-in owner, or null for everybody else. */
export async function getOwner(headers: Headers): Promise<{ email: string } | null> {
  const session = await auth.api.getSession({ headers });
  return session && session.user.emailVerified && isOwner(session.user.email) ? { email: session.user.email } : null;
}
