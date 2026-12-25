import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Drawing } from '~/components/Drawing';
import { ReplyCard } from '~/components/ReplyCard';
import { Page } from '~/components/Site';
import { wedding } from '~/config/wedding';
import postage from '~/illustrations/postage.svg?raw';
import { plainDate, repliesClosed } from '~/lib/time';
import { findInvitation, type FindResult } from '~/server/guest.functions';
import { seo } from '~/utils/seo';

const { contactEmail, limits } = wedding;

export const Route = createFileRoute('/rsvp')({
  loader: () => ({ closed: repliesClosed(Date.now()) }),
  head: () =>
    seo({
      title: `RSVP, ${wedding.couple.first.name} & ${wedding.couple.second.name}`,
      description: `Find your invitation by name and answer for everyone in your household. Please reply by ${plainDate(limits.replyDeadline)}.`,
      path: '/rsvp',
      image: '/share/rsvp.png',
      imageAlt: 'A reply card stamped “Yes, gladly”'
    }),
  component: Rsvp
});

function Rsvp() {
  const { closed } = Route.useLoaderData();
  const [result, setResult] = useState<FindResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [blank, setBlank] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState({ first: '', last: '', website: '' });
  const find = useServerFn(findInvitation);
  const card = useRef<HTMLDivElement>(null);
  const found = result?.status === 'found' ? result : null;

  useEffect(() => {
    if (!found) return;
    card.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [found]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const empty = name.first.trim() ? (name.last.trim() ? '' : 'last') : 'first';
    setBlank(!!empty);
    if (empty) {
      setResult(null);
      (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>(`[name=${empty}]`)?.focus();
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      setResult(await find({ data: name }));
    } catch {
      setResult(null);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (found)
    return (
      <Page>
        <div className='wrap reply-section' ref={card} tabIndex={-1}>
          <h1 className='sr-only'>Your reply card</h1>
          <ReplyCard invitation={found.invitation} access={{ kind: 'name', ticket: found.ticket }} closed={closed} />
        </div>
      </Page>
    );

  const shut = closed || result?.status === 'closed';
  return (
    <Page>
      <div className='wrap page-head find'>
        <div>
          <h1 className='h1'>
            {shut ? (
              <>
                Replies are <em className='hot'>closed</em>
              </>
            ) : (
              <>
                Will you <em className='hot'>come?</em>
              </>
            )}
          </h1>
          {shut ? (
            <div className='lead stack mt-8 max-w-[34rem]'>
              <p>The last day was {plainDate(limits.replyDeadline)}, and the numbers have gone to the kitchen.</p>
              <p>
                If something has changed, write to us at{' '}
                <a className='link' href={`mailto:${contactEmail}`}>
                  {contactEmail}
                </a>{' '}
                and we’ll see what we can do.
              </p>
            </div>
          ) : (
            <>
              <p className='lead mt-8 max-w-[34rem]'>
                Type your name the way it’s written on your invitation. One card answers for your whole household.
                Please reply by {plainDate(limits.replyDeadline)}.
              </p>
              <form className='find-form' onSubmit={submit} noValidate>
                <label className='field'>
                  <span>First name</span>
                  <input
                    className='input'
                    name='first'
                    required
                    maxLength={80}
                    autoComplete='given-name'
                    value={name.first}
                    onChange={(e) => setName({ ...name, first: e.target.value })}
                  />
                </label>
                <label className='field'>
                  <span>Last name</span>
                  <input
                    className='input'
                    name='last'
                    required
                    maxLength={80}
                    autoComplete='family-name'
                    value={name.last}
                    onChange={(e) => setName({ ...name, last: e.target.value })}
                  />
                </label>
                <div className='hp' aria-hidden='true'>
                  <label>
                    Leave this empty
                    <input
                      tabIndex={-1}
                      autoComplete='off'
                      value={name.website}
                      onChange={(e) => setName({ ...name, website: e.target.value })}
                    />
                  </label>
                </div>
                <button type='submit' className='btn' disabled={busy}>
                  {busy ? 'Looking…' : 'Find my invitation'}
                </button>
              </form>
              <div role='alert' className='find-message'>
                {blank ? <p className='error'>Please write both names, first and last.</p> : null}
                {result?.status === 'none' ? (
                  <p>
                    We couldn’t open a card with that name. Please try the personal link in your invitation, or write to{' '}
                    <a className='link' href={`mailto:${contactEmail}`}>
                      {contactEmail}
                    </a>{' '}
                    and we’ll sort it out.
                  </p>
                ) : null}
                {result?.status === 'slow' ? (
                  <p>
                    That’s all the tries we can allow for an hour. The personal link in your invitation works right
                    away.
                  </p>
                ) : null}
                {failed ? <p>We couldn’t reach the guest list. Check your connection and try again.</p> : null}
              </div>
            </>
          )}
          <p className='mt-6'>
            <Link to='/i/$token' params={{ token: 'sample' }} className='link'>
              See a sample invitation
            </Link>
          </p>
        </div>
        <Drawing svg={postage} className='find-art' />
      </div>
    </Page>
  );
}
