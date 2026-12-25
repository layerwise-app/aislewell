import { createFileRoute } from '@tanstack/react-router';
import { auth } from '~/lib/auth';
import { allowTry } from '~/server/visitors.server';

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => auth.handler(request),
      POST: async ({ request }) => {
        // Codes and guesses share one allowance per visitor.
        if (new URL(request.url).pathname.includes('email-otp') && !(await allowTry(request.headers, 'sign-in', 20)))
          return Response.json({ message: 'Too many tries. Please wait an hour and try again.' }, { status: 429 });
        return auth.handler(request);
      }
    }
  }
});
