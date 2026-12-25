import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { type FormEvent, useState } from 'react';
import { Drawing } from '~/components/Drawing';
import { Monogram } from '~/components/Site';
import postage from '~/illustrations/postage.svg?raw';
import { authClient } from '~/lib/auth-client';
import { isEmail } from '~/lib/names';
import { whoIsSignedIn } from '~/server/dashboard.functions';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/sign-in')({
  beforeLoad: async () => {
    if (await whoIsSignedIn()) throw redirect({ to: '/dashboard' });
  },
  head: () => seo({ title: 'Sign in', noindex: true }),
  component: SignIn
});

const slow = 'Too many tries. Please wait an hour and try again.';

function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<string | void>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      setError((await work()) ?? '');
    } catch {
      setError('We couldn’t reach the site. Check your connection and try again.');
    }
    setBusy(false);
  };
  const ask = (e?: FormEvent) => {
    e?.preventDefault();
    if (!isEmail(email.trim())) return setError('Please type your full email address.');
    void run(async () => {
      const { error: problem } = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim(),
        type: 'sign-in'
      });
      if (problem) return problem.status === 429 ? slow : 'The code couldn’t be sent. Please try again in a minute.';
      setCode('');
      setStep('code');
    });
  };
  const enter = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return setError('The code has six numbers.');
    void run(async () => {
      const { error: problem } = await authClient.signIn.emailOtp({ email: email.trim(), otp: code });
      if (problem)
        return problem.status === 429 ? slow : 'That code didn’t work. Check the numbers, or ask for a new one.';
      window.location.assign('/dashboard');
      // Keeps the button quiet until the dashboard arrives.
      await new Promise(() => {});
    });
  };

  return (
    <>
      <header className='masthead wrap'>
        <Monogram />
      </header>
      <main className='wrap sign-in'>
        <div>
          <h1 className='h2'>
            For <em className='hot'>the two of you</em>
          </h1>
          {step === 'email' ? (
            <form onSubmit={ask} noValidate className='mt-6'>
              <p>
                This is where you keep the guest list. Guests don’t need to sign in: their link is on the invitation.
              </p>
              <label className='field mt-7'>
                <span>Your email</span>
                <input
                  className='input'
                  type='email'
                  name='email'
                  autoComplete='email'
                  inputMode='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <p className='error min-h-[3.4rem] pt-3' role='alert'>
                {error}
              </p>
              <button type='submit' className='btn' disabled={busy}>
                {busy ? 'Sending…' : 'Email me a code'}
              </button>
            </form>
          ) : (
            <form onSubmit={enter} noValidate className='mt-6'>
              <p role='status'>
                If {email.trim()} belongs to this wedding, a six-digit code is on its way. It works for five minutes.
              </p>
              <label className='field mt-7'>
                <span>Code</span>
                <input
                  className='input code'
                  name='code'
                  autoComplete='one-time-code'
                  inputMode='numeric'
                  maxLength={6}
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                />
              </label>
              <p className='error min-h-[3.4rem] pt-3' role='alert'>
                {error}
              </p>
              <div className='flex flex-wrap items-center gap-x-6 gap-y-4'>
                <button type='submit' className='btn' disabled={busy}>
                  {busy ? 'One moment…' : 'Sign in'}
                </button>
                <button type='button' className='link' disabled={busy} onClick={() => ask()}>
                  Send another code
                </button>
                <button type='button' className='link' disabled={busy} onClick={() => (setStep('email'), setError(''))}>
                  Use another address
                </button>
              </div>
            </form>
          )}
          <p className='small soft mt-14'>
            <Link to='/rsvp' className='link'>
              I’m a guest
            </Link>
            <a href='https://layerwise.app' target='_blank' rel='noopener' className='ml-6'>
              Powered by Layerwise
            </a>
          </p>
        </div>
        <Drawing svg={postage} className='sign-in-art' />
      </main>
    </>
  );
}
