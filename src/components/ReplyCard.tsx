import { useServerFn } from '@tanstack/react-start';
import { type CSSProperties, type FormEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { wedding } from '~/config/wedding';
import pears from '~/illustrations/pear-half.svg?raw';
import slotNo from '~/illustrations/slot-no.svg?raw';
import slotYes from '~/illustrations/slot-yes.svg?raw';
import stampNo from '~/illustrations/stamp-no.svg?raw';
import stampYes from '~/illustrations/stamp-yes.svg?raw';
import { coupleNames, eventById, events, mainEvent, mealById, placeById } from '~/lib/events';
import type { Access, CardGuest, Invitation } from '~/lib/invitation';
import { listNames } from '~/lib/names';
import { clock, plainDate, weekday } from '~/lib/time';
import type { Answer } from '~/lib/types';
import { cardWording } from '~/lib/wording';
import { sendReply } from '~/server/guest.functions';
import { CalendarLinks } from './CalendarLinks';
import { Drawing } from './Drawing';

const { limits, contactEmail } = wedding;
const label = (g: CardGuest) => g.first || (g.plusOne ? 'Your guest' : g.last);
const answerOf = (g: CardGuest, eventId: string) => g.answers.find((a) => a.eventId === eventId)?.answer ?? null;
const coming = (g: CardGuest) => g.answers.some((a) => a.answer === 'yes');

type Step = 'card' | 'check' | 'sent';
const problems: Record<string, string> = {
  closed: `Replies closed on ${plainDate(limits.replyDeadline)}. Please write to ${contactEmail}.`,
  gone: 'This link has been replaced. Please use the newest one you were sent, or write to us.',
  already:
    'A reply is already in for this invitation. To change it, use your personal link or the link in your confirmation email.',
  slow: 'That’s a lot of tries in one hour. Please wait a little and send it again; your answers are still here.',
  offline: 'It didn’t go through. Check your connection and press Send again. Nothing you’ve written is lost.'
};

export function ReplyCard({ invitation, access, closed }: { invitation: Invitation; access: Access; closed: boolean }) {
  const [guests, setGuests] = useState(invitation.guests);
  const [song, setSong] = useState(invitation.song);
  const [message, setMessage] = useState(invitation.message);
  const [email, setEmail] = useState(invitation.email);
  const [step, setStep] = useState<Step>('card');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [copySent, setCopySent] = useState(false);
  const [website, setWebsite] = useState('');
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const uid = useId();
  // One card, one number. Pressing Send twice sends the same number twice, and
  // the second is ignored. Changing an answer makes it a new card.
  const submission = useRef('');
  const send = useServerFn(sendReply);

  useEffect(() => {
    if (!moved.current) return;
    top.current?.scrollIntoView({ block: 'start' });
    top.current?.focus({ preventScroll: true });
  }, [step]);
  const go = (next: Step) => {
    moved.current = true;
    setError('');
    setStep(next);
  };

  const wording = useMemo(
    () =>
      cardWording(
        guests.map((g) => ({
          name: g.plusOne && !g.first ? 'your guest' : label(g),
          open: g.plusOne && !g.first,
          answers: g.answers.map((a) => a.answer)
        }))
      ),
    [guests]
  );
  const change = (id: string, patch: Partial<CardGuest>) => {
    submission.current = '';
    setError('');
    setGuests((all) => all.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };
  const answer = (ids: string[], eventId: string, value: Answer) => {
    submission.current = '';
    setError('');
    setGuests((all) =>
      all.map((g) =>
        ids.includes(g.id)
          ? { ...g, answers: g.answers.map((a) => (a.eventId === eventId ? { ...a, answer: value } : a)) }
          : g
      )
    );
  };

  if (closed) return <ClosedCard invitation={invitation} showAnswers={access.kind === 'link'} />;
  if (access.kind === 'name' && invitation.replied) return <AlreadyCard invitation={invitation} />;

  const invitedEvents = events.filter((e) => guests.some((g) => g.answers.some((a) => a.eventId === e.id)));
  const eaters = guests.filter(coming);

  const missing = (): { text: string; id: string } | null => {
    for (const event of invitedEvents)
      for (const g of guests)
        if (g.answers.some((a) => a.eventId === event.id && a.answer === null))
          return {
            text: `${label(g)} still needs an answer for ${weekday(event.date)}.`,
            id: `${uid}${g.id}${event.id}yes`
          };
    for (const g of guests) {
      if (g.plusOne && coming(g) && !g.first.trim())
        return { text: 'Please write in the name of the guest you’re bringing.', id: `${uid}${g.id}first` };
      if (answerOf(g, mainEvent.id) === 'yes' && !g.meal)
        return {
          text: `Please choose a dinner for ${label(g)}.`,
          id: `${uid}${g.id}${wedding.meals.find((m) => !m.child || g.child)!.id}`
        };
    }
    return null;
  };

  const check = (e: FormEvent) => {
    e.preventDefault();
    const gap = missing();
    if (!gap) return go('check');
    setError(gap.text);
    document.getElementById(gap.id)?.focus();
  };

  const post = async () => {
    if (sending) return;
    if (access.kind === 'sample') return go('sent');
    setSending(true);
    setError('');
    submission.current ||= crypto.randomUUID();
    try {
      const result = await send({
        data: {
          access: access.kind === 'link' ? { token: access.token } : { ticket: access.ticket },
          submission: submission.current,
          guests: guests.map((g) => ({
            id: g.id,
            first: g.first,
            last: g.last,
            dietary: g.dietary,
            meal: g.meal,
            answers: Object.fromEntries(g.answers.map((a) => [a.eventId, a.answer!]))
          })),
          song,
          message,
          email,
          website
        }
      });
      if (result.status === 'saved') {
        setCopySent(result.copySent);
        go('sent');
      } else setError(result.status === 'invalid' ? result.problem : problems[result.status]!);
    } catch {
      setError(problems.offline!);
    } finally {
      setSending(false);
    }
  };

  const head = (
    <div className='reply-head'>
      <p>
        {access.kind === 'sample'
          ? 'A sample card. Try it; nothing is saved.'
          : `Reply card for ${invitation.household}`}
      </p>
      <p className={`reply-line tone-${wording.tone}`} key={step === 'sent' ? 'sent' : wording.line}>
        {wording.line}
      </p>
      <p className='reply-note'>{step === 'card' ? wording.note : null}</p>
    </div>
  );

  if (step === 'sent') {
    const going = events.filter((e) => guests.some((g) => answerOf(g, e.id) === 'yes'));
    return (
      <div className='reply' ref={top} tabIndex={-1}>
        <div className='reply-rule reply-sent'>
          <Drawing svg={pears} className='reply-sent-art' />
          <div>
            <p className='reply-line'>
              {access.kind === 'sample'
                ? 'That’s all there is to it.'
                : going.length
                  ? 'Thank you. It’s in the post.'
                  : 'Thank you for telling us.'}
            </p>
            <div className='stack mt-5'>
              {access.kind === 'sample' ? (
                <p>
                  This was the sample card, so nothing was sent. A real one goes straight to the couple’s guest list.
                </p>
              ) : (
                <>
                  <p>{going.length ? wording.line : 'We’ll miss you. We’ll save you a pear.'}</p>
                  <p>
                    {copySent
                      ? `A copy is on its way to you by email, with a link to change your answers until ${plainDate(limits.replyDeadline)}.`
                      : access.kind === 'link'
                        ? `Your reply is saved. Come back to this link any time before ${plainDate(limits.replyDeadline)} to change it.`
                        : `Your reply is saved. To change it, write to ${contactEmail}.`}
                  </p>
                </>
              )}
              {going.length ? <CalendarLinks list={going} /> : null}
              {access.kind !== 'name' ? (
                <button type='button' className='link' onClick={() => go('card')}>
                  Change an answer
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'check')
    return (
      <div className='reply' ref={top} tabIndex={-1} aria-label='Check your reply'>
        <div className='reply-rule'>
          {head}
          <h2 className='h3 mt-8'>Before you send it</h2>
          <dl className='reply-check'>
            {guests.map((g) => (
              <div key={g.id}>
                <dt>{g.plusOne && !coming(g) ? 'No extra guest' : `${label(g)} ${g.first ? g.last : ''}`}</dt>
                <dd>
                  <ul>
                    {g.answers.map((a) => (
                      <li key={a.eventId}>
                        {eventById(a.eventId)!.name}: <strong>{a.answer === 'yes' ? 'coming' : 'can’t come'}</strong>
                      </li>
                    ))}
                    {answerOf(g, mainEvent.id) === 'yes' ? <li>Dinner: {mealById(g.meal)?.name}</li> : null}
                    {coming(g) && g.dietary ? <li>Kitchen note: {g.dietary}</li> : null}
                  </ul>
                </dd>
              </div>
            ))}
            {song ? (
              <div>
                <dt>Song</dt>
                <dd>{song}</dd>
              </div>
            ) : null}
            {message ? (
              <div>
                <dt>Message</dt>
                <dd className='whitespace-pre-wrap'>{message}</dd>
              </div>
            ) : null}
            {email ? (
              <div>
                <dt>Copy to</dt>
                <dd>{email}</dd>
              </div>
            ) : null}
          </dl>
          <p className='error mt-6' role='alert'>
            {error}
          </p>
          <div className='mt-4 flex flex-wrap items-center gap-x-7 gap-y-4'>
            <button type='button' className='btn' onClick={post} disabled={sending}>
              {sending ? 'Sending…' : 'Send our reply'}
            </button>
            <button type='button' className='link min-h-11' onClick={() => go('card')} disabled={sending}>
              Go back and change something
            </button>
          </div>
        </div>
      </div>
    );

  return (
    <div className='reply' ref={top} tabIndex={-1}>
      <form className='reply-rule' onSubmit={check} noValidate>
        <div className='reply-top' aria-live='polite'>
          {head}
        </div>

        {invitedEvents.map((event) => {
          const invited = guests.filter((g) => g.answers.some((a) => a.eventId === event.id));
          const all = invited.length > 1 && invited.some((g) => answerOf(g, event.id) === null);
          return (
            <fieldset key={event.id} className='reply-event'>
              <legend>
                <span className='reply-event-name'>{event.name}</span>
                <span className='reply-event-when'>
                  {weekday(event.date)}, {clock(event.start)}, {placeById(event.place)?.name}
                </span>
              </legend>
              {all ? (
                <button
                  type='button'
                  className='reply-all link'
                  onClick={() =>
                    answer(
                      invited.map((g) => g.id),
                      event.id,
                      'yes'
                    )
                  }
                >
                  {invited.length === 2 ? 'Both of us are coming' : 'All of us are coming'}
                </button>
              ) : null}
              <ul>
                {invited.map((g, i) => {
                  const value = answerOf(g, event.id);
                  return (
                    <li
                      key={g.id}
                      className='reply-row'
                      style={{ '--tilt': `${[-4, 3, -2, 5, -5, 2][(i + event.id.length) % 6]}deg` } as CSSProperties}
                    >
                      <span className='reply-name' id={`${uid}${g.id}${event.id}`}>
                        {g.plusOne && !g.first ? (
                          <span className='reply-blank'>Your guest</span>
                        ) : (
                          `${g.first} ${g.last}`
                        )}
                      </span>
                      <span className='reply-answers' role='radiogroup' aria-labelledby={`${uid}${g.id}${event.id}`}>
                        {(['yes', 'no'] as const).map((option) => (
                          <label key={option} className={`reply-answer is-${option}`}>
                            <input
                              type='radio'
                              id={`${uid}${g.id}${event.id}${option}`}
                              name={`${uid}${g.id}${event.id}`}
                              checked={value === option}
                              onChange={() => answer([g.id], event.id, option)}
                            />
                            <Drawing svg={option === 'yes' ? slotYes : slotNo} className='reply-slot' />
                            <span className='reply-option'>{option === 'yes' ? 'Will be there' : 'Can’t come'}</span>
                            {value === option ? (
                              <span className='stamp' aria-hidden='true'>
                                <Drawing svg={option === 'yes' ? stampYes : stampNo} />
                                <span>{option === 'yes' ? 'Yes, gladly' : 'Sadly, no'}</span>
                              </span>
                            ) : null}
                          </label>
                        ))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}

        {eaters.length ? (
          <div className='reply-table'>
            <h2 className='h3'>
              At the <em className='hot'>table</em>
            </h2>
            {eaters.map((g) => {
              const dinner = answerOf(g, mainEvent.id) === 'yes';
              return (
                <div key={g.id} className='reply-plate'>
                  {g.plusOne ? (
                    <div className='grid gap-x-6 gap-y-3 sm:grid-cols-2'>
                      <label className='field'>
                        <span>Your guest’s first name</span>
                        <input
                          id={`${uid}${g.id}first`}
                          className='input'
                          value={g.first}
                          maxLength={80}
                          autoComplete='off'
                          onChange={(e) => change(g.id, { first: e.target.value })}
                        />
                      </label>
                      <label className='field'>
                        <span>Last name</span>
                        <input
                          className='input'
                          value={g.last}
                          maxLength={80}
                          autoComplete='off'
                          onChange={(e) => change(g.id, { last: e.target.value })}
                        />
                      </label>
                    </div>
                  ) : (
                    <h3 className='reply-name'>
                      {g.first} {g.last}
                    </h3>
                  )}
                  {dinner ? (
                    <fieldset className='mt-3'>
                      <legend className='label'>Dinner on {weekday(mainEvent.date)}</legend>
                      <div className='meals'>
                        {wedding.meals
                          .filter((m) => !m.child || g.child)
                          .map((m) => (
                            <label key={m.id} className='meal'>
                              <input
                                type='radio'
                                id={`${uid}${g.id}${m.id}`}
                                name={`${uid}${g.id}meal`}
                                checked={g.meal === m.id}
                                onChange={() => change(g.id, { meal: m.id })}
                              />
                              <span>
                                <strong>{m.name}</strong> {m.detail}
                              </span>
                            </label>
                          ))}
                      </div>
                    </fieldset>
                  ) : null}
                  <label className='field mt-4'>
                    <span>Anything the kitchen should know about {g.first || 'your guest'}?</span>
                    <input
                      className='input'
                      value={g.dietary}
                      maxLength={limits.noteLength}
                      placeholder='Allergies, or what they don’t eat'
                      onChange={(e) => change(g.id, { dietary: e.target.value })}
                    />
                  </label>
                </div>
              );
            })}
          </div>
        ) : null}

        <div className='reply-extras'>
          {eaters.length ? (
            <label className='field'>
              <span>One song that will get you dancing</span>
              <input
                className='input'
                value={song}
                maxLength={limits.noteLength}
                onChange={(e) => {
                  submission.current = '';
                  setSong(e.target.value);
                }}
              />
            </label>
          ) : null}
          <label className='field'>
            <span>A message for {coupleNames}</span>
            <textarea
              className='input'
              rows={3}
              value={message}
              maxLength={limits.noteLength}
              onChange={(e) => {
                submission.current = '';
                setMessage(e.target.value);
              }}
            />
          </label>
          {access.kind !== 'sample' ? (
            <label className='field'>
              <span>Email a copy to</span>
              <input
                className='input'
                type='email'
                inputMode='email'
                autoComplete='email'
                value={email}
                maxLength={254}
                onChange={(e) => {
                  submission.current = '';
                  setEmail(e.target.value);
                }}
                aria-describedby={`${uid}copy`}
              />
              <span id={`${uid}copy`} className='small soft mt-2 block' style={{ fontWeight: 400 }}>
                {access.kind === 'name'
                  ? 'The copy has a private link for changing your answers. If the couple already has an address for you, it goes there.'
                  : 'The copy has your private link, for changing your answers.'}
              </span>
            </label>
          ) : null}
          <div className='hp' aria-hidden='true'>
            <label>
              Leave this empty
              <input tabIndex={-1} autoComplete='off' value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>
        </div>

        <p className='error mt-7 min-h-[1.7rem]' role='alert'>
          {error}
        </p>
        <button type='submit' className='btn mt-2'>
          Check your reply
        </button>
      </form>
    </div>
  );
}

function ClosedCard({ invitation, showAnswers }: { invitation: Invitation; showAnswers: boolean }) {
  const yes = invitation.guests.filter(coming).map(label);
  return (
    <div className='reply'>
      <div className='reply-rule'>
        <p className='reply-line'>Replies are closed</p>
        <div className='stack mt-5 max-w-[34rem]'>
          <p>The last day was {plainDate(limits.replyDeadline)}, and the numbers have gone to the kitchen.</p>
          {showAnswers && invitation.replied ? (
            <p>
              {yes.length ? `We have you down as coming: ${listNames(yes)}.` : 'We have you down as not able to come.'}
            </p>
          ) : null}
          <p>
            If something has changed, write to us at{' '}
            <a className='link' href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>{' '}
            and we’ll see what we can do.
          </p>
        </div>
      </div>
    </div>
  );
}

function AlreadyCard({ invitation }: { invitation: Invitation }) {
  return (
    <div className='reply'>
      <div className='reply-rule'>
        <p className='reply-line'>We already have a reply</p>
        <div className='stack mt-5 max-w-[34rem]'>
          <p>Somebody has filled in the card for {invitation.household}. Thank you.</p>
          <p>
            To see it or change it, open your personal link, or the link in the email we sent when it arrived. That way
            only your household can.
          </p>
          <p>
            Can’t find either? Write to{' '}
            <a className='link' href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
