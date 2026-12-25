import { env } from 'cloudflare:workers';
import { APIError, betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin } from 'better-auth/plugins';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { tanstackStartCookies } from 'better-auth/tanstack-start';
import { ownerEmails } from '~/config/wedding';
import { db } from '~/db';
import * as schema from '~/db/schema';
import { sendAuthEmail } from '~/lib/auth-email';

const isOwner = (email: string) => ownerEmails.some((o) => o.trim().toLowerCase() === email.trim().toLowerCase());

// Only the couple signs in, with a code sent to an address in `ownerEmails`.
// There are no passwords and no way to sign up.
export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL || undefined,
  secret: env.BETTER_AUTH_SECRET || undefined,
  advanced: {
    defaultCookieAttributes: {
      sameSite: 'none',
      secure: true,
      partitioned: true
    },
    // Sessions would otherwise keep raw IP addresses. Requests for codes are
    // limited in src/routes/api/auth/$.ts instead.
    ipAddress: { disableIpTracking: true }
  },
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  emailAndPassword: { enabled: false },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!isOwner(user.email)) throw new APIError('FORBIDDEN', { message: 'Sign-up is closed' });
        }
      }
    }
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 3,
      async sendVerificationOTP({ email, otp, type }) {
        // Everyone gets the same response, so the form doesn't say who is
        // listed, but codes only go to the couple.
        if (!isOwner(email)) return;
        await sendAuthEmail({
          email,
          otp,
          type: type === 'change-email' ? 'email-verification' : type
        });
      }
    }),
    admin(),
    // Must be the last plugin so it can attach Set-Cookie to responses.
    tanstackStartCookies()
  ]
});
