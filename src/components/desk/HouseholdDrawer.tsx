import { type FormEvent, useState } from 'react';
import { type EventId, type MealId, type Side, wedding } from '~/config/wedding';
import { ownerSides } from '~/lib/couple';
import { deliveryProblem, kindNames } from '~/lib/delivery';
import { events, mainEvent } from '~/lib/events';
import { guestName } from '~/lib/names';
import { moment } from '~/lib/time';
import type { Answer, GuestRecord, HouseholdRecord, ReplyRecord } from '~/lib/types';
import { demoNote, Panel, useDesk } from './desk';
import { CopyLink, QrPanel } from './PersonalLink';

type Draft = Omit<GuestRecord, 'id'> & { id: string | null; key: string };
let added = 0;
const blank = (last: string, plusOne: boolean, invited: EventId[]): Draft => ({
  id: null,
  key: `new-${added++}`,
  first: '',
  last,
  child: false,
  plusOne,
  dietary: '',
  replies: invited.map((eventId) => ({ eventId, answer: null, meal: null }))
});

export function HouseholdDrawer({ household, onClose }: { household: HouseholdRecord | null; onClose: () => void }) {
  const { book, actions } = useDesk();
  const everyEvent = events.map((e) => e.id as EventId);
  const [name, setName] = useState(household?.name ?? '');
  const [side, setSide] = useState<Side>(household?.side ?? 'both');
  const [email, setEmail] = useState(household?.email ?? '');
  const [song, setSong] = useState(household?.song ?? '');
  const [message, setMessage] = useState(household?.message ?? '');
  const [guests, setGuests] = useState<Draft[]>(
    household?.guests.map((g) => ({ ...g, key: g.id })) ?? [blank('', false, everyEvent)]
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<'' | 'delete' | 'replace'>('');
  const [replaced, setReplaced] = useState(false);
  const [qr, setQr] = useState(false);

  const change = (key: string, patch: Partial<Draft>) =>
    setGuests((all) => all.map((g) => (g.key === key ? { ...g, ...patch } : g)));
  const setReply = (g: Draft, eventId: EventId, value: string) => {
    const others: ReplyRecord[] = g.replies.filter((r) => r.eventId !== eventId);
    const old = g.replies.find((r) => r.eventId === eventId);
    const answer: Answer = value === 'yes' || value === 'no' ? value : null;
    const replies: ReplyRecord[] =
      value === 'none' ? others : [...others, { eventId, answer, meal: answer === 'yes' ? (old?.meal ?? null) : null }];
    change(g.key, { replies: everyEvent.flatMap((id) => replies.find((r) => r.eventId === id) ?? []) });
  };
  const add = (plusOne: boolean) => {
    const like = guests.at(-1);
    setGuests([
      ...guests,
      blank(plusOne ? '' : (like?.last ?? ''), plusOne, like?.replies.map((r) => r.eventId) ?? everyEvent)
    ]);
  };

  // Runs one change, then reads the guest book again so every screen agrees.
  const run = async (work: () => Promise<string | void>, close: boolean) => {
    if (!actions || busy) return;
    setBusy(true);
    setError('');
    try {
      const problem = await work();
      if (problem) return setError(problem);
      await actions.refresh();
      if (close) onClose();
    } catch {
      setError('That didn’t go through. Check your connection and try again.');
    } finally {
      setBusy(false);
      setAsking('');
    }
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!actions) return setError(demoNote);
    void run(async () => {
      const result = await actions.save({
        id: household?.id ?? null,
        revision: household?.revision ?? 0,
        name,
        side,
        email,
        song,
        message,
        guests: guests.map(({ key: _, ...g }) => g)
      });
      return result.status === 'problem' ? result.problem : undefined;
    }, true);
  };

  const mail = household
    ? book.emails.filter((e) => e.householdId === household.id && e.kind !== 'notice').sort((a, b) => b.at - a.at)
    : [];
  const full = guests.length >= wedding.limits.guestsPerHousehold;

  return (
    <Panel side title={household?.name ?? 'New household'} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <div className='drawer-fields'>
          <label className='field col-span-full'>
            <span>Name on the envelope</span>
            <input
              className='input'
              value={name}
              maxLength={80}
              placeholder='The Marlowe family'
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className='field'>
            <span>Email</span>
            <input
              className='input'
              type='email'
              value={email}
              maxLength={254}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className='field'>
            <span>Side of the family</span>
            <select className='input' value={side} onChange={(e) => setSide(e.target.value as Side)}>
              {Object.entries(ownerSides).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>

        {household ? (
          <section className='drawer-link' aria-label='Personal link'>
            <CopyLink household={household} />
            <button type='button' className='link' onClick={() => setQr(true)}>
              QR code
            </button>
            {asking === 'replace' ? (
              <span className='ask'>
                The old link and any printed QR code stop working.
                <button
                  type='button'
                  className='link'
                  disabled={busy}
                  onClick={() =>
                    actions
                      ? run(async () => {
                          await actions.replaceLink(household.id);
                          setReplaced(true);
                        }, false)
                      : setError(demoNote)
                  }
                >
                  Replace it
                </button>
                <button type='button' className='link' onClick={() => setAsking('')}>
                  Keep it
                </button>
              </span>
            ) : (
              <button type='button' className='link' onClick={() => setAsking('replace')}>
                Replace the link
              </button>
            )}
            {replaced ? <span role='status'>New link made. Send it to them.</span> : null}
          </section>
        ) : null}

        {guests.map((g, i) => (
          <fieldset key={g.key} className='drawer-guest'>
            <legend>
              {g.plusOne && !g.first
                ? 'Plus-one'
                : guestName({ ...g, plusOne: true }) === 'Guest'
                  ? `Guest ${i + 1}`
                  : guestName(g)}
            </legend>
            <div className='drawer-fields'>
              <label className='field'>
                <span>First name</span>
                <input
                  className='input'
                  value={g.first}
                  maxLength={80}
                  placeholder={g.plusOne ? 'They fill this in' : ''}
                  onChange={(e) => change(g.key, { first: e.target.value })}
                />
              </label>
              <label className='field'>
                <span>Last name</span>
                <input
                  className='input'
                  value={g.last}
                  maxLength={80}
                  onChange={(e) => change(g.key, { last: e.target.value })}
                />
              </label>
            </div>
            <div className='drawer-replies'>
              {events.map((e) => {
                const r = g.replies.find((x) => x.eventId === e.id);
                return (
                  <label key={e.id} className='field'>
                    <span>{e.short}</span>
                    <select
                      className='input'
                      value={r ? (r.answer ?? 'waiting') : 'none'}
                      onChange={(ev) => setReply(g, e.id as EventId, ev.target.value)}
                    >
                      <option value='none'>Not invited</option>
                      <option value='waiting'>Waiting</option>
                      <option value='yes'>Coming</option>
                      <option value='no'>Can’t come</option>
                    </select>
                  </label>
                );
              })}
            </div>
            <div className='drawer-fields'>
              {g.replies.some((r) => r.eventId === mainEvent.id && r.answer === 'yes') ? (
                <label className='field'>
                  <span>Dinner</span>
                  <select
                    className='input'
                    value={g.replies.find((r) => r.eventId === mainEvent.id)?.meal ?? ''}
                    onChange={(e) =>
                      change(g.key, {
                        replies: g.replies.map((r) =>
                          r.eventId === mainEvent.id ? { ...r, meal: (e.target.value || null) as MealId | null } : r
                        )
                      })
                    }
                  >
                    <option value=''>Not chosen yet</option>
                    {wedding.meals.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label className='field'>
                <span>Kitchen note</span>
                <input
                  className='input'
                  value={g.dietary}
                  maxLength={wedding.limits.noteLength}
                  onChange={(e) => change(g.key, { dietary: e.target.value })}
                />
              </label>
            </div>
            <div className='drawer-guest-end'>
              <label className='tick'>
                <input type='checkbox' checked={g.child} onChange={(e) => change(g.key, { child: e.target.checked })} />{' '}
                Child
              </label>
              {guests.length > 1 ? (
                <button type='button' className='link' onClick={() => setGuests(guests.filter((x) => x.key !== g.key))}>
                  Remove {g.first || (g.plusOne ? 'plus-one' : 'guest')}
                </button>
              ) : null}
            </div>
          </fieldset>
        ))}
        <p className='drawer-add'>
          <button type='button' className='link' disabled={full} onClick={() => add(false)}>
            Add a guest
          </button>
          <button type='button' className='link' disabled={full} onClick={() => add(true)}>
            Add a plus-one
          </button>
          {full ? <span className='soft'>That’s the most one household can have.</span> : null}
        </p>

        {household ? (
          <div className='drawer-fields'>
            <label className='field col-span-full'>
              <span>Song</span>
              <input
                className='input'
                value={song}
                maxLength={wedding.limits.noteLength}
                onChange={(e) => setSong(e.target.value)}
              />
            </label>
            <label className='field col-span-full'>
              <span>Message to you</span>
              <textarea
                className='input'
                rows={2}
                value={message}
                maxLength={wedding.limits.noteLength}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
          </div>
        ) : null}

        {household ? (
          <section className='drawer-mail'>
            <h3 className='label'>Emails</h3>
            {mail.length ? (
              <ul>
                {mail.map((e) => (
                  <li key={e.id} className={e.status === 'failed' ? 'is-failed' : ''}>
                    {kindNames[e.kind]}{' '}
                    {e.status === 'failed' ? 'not delivered' : e.status === 'pending' ? 'being sent' : 'sent'},{' '}
                    {moment(e.at)}
                    {e.status === 'failed' ? `. ${deliveryProblem(e.code)}` : ''}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Nothing sent yet.</p>
            )}
          </section>
        ) : null}

        <div className='drawer-end'>
          <p className='error' role='alert'>
            {error}
          </p>
          <button type='submit' className='btn btn-small' disabled={busy}>
            {busy ? 'Saving…' : household ? 'Save changes' : 'Add household'}
          </button>
          {household ? (
            asking === 'delete' ? (
              <span className='ask'>
                This removes them and their reply for good.
                <button
                  type='button'
                  className='link'
                  disabled={busy}
                  onClick={() =>
                    actions ? run(async () => void (await actions.remove(household.id)), true) : setError(demoNote)
                  }
                >
                  Remove household
                </button>
                <button type='button' className='link' onClick={() => setAsking('')}>
                  Keep them
                </button>
              </span>
            ) : (
              <button type='button' className='link' onClick={() => setAsking('delete')}>
                Remove household
              </button>
            )
          ) : null}
        </div>
      </form>
      {qr && household ? <QrPanel household={household} onClose={() => setQr(false)} /> : null}
    </Panel>
  );
}
