import { Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { wedding } from '~/config/wedding';
import { deliveryProblem, kindNames } from '~/lib/delivery';
import { lastEmail, owesReply, reminderState, undelivered } from '~/lib/guestbook';
import { nameKey } from '~/lib/names';
import { moment, repliesClosed } from '~/lib/time';
import type { HouseholdRecord } from '~/lib/types';
import type { SendOutcome } from '~/server/mail.server';
import { demoNote, paths, useDesk } from './desk';
import { CopyLink, QrPanel } from './PersonalLink';

const views = { all: 'Everyone', new: 'Not invited yet', owes: 'Owes a reply', lost: 'Not delivered' } as const;
export type InvitationView = keyof typeof views;
export const invitationSearch = (s: Record<string, unknown>): { show?: InvitationView } =>
  typeof s.show === 'string' && s.show in views ? { show: s.show as InvitationView } : {};

export function Invitations({ show = 'all' }: { show?: InvitationView }) {
  const { book, actions } = useDesk();
  const to = paths(actions);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [qr, setQr] = useState<HouseholdRecord | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [results, setResults] = useState<{ kind: 'invitation' | 'reminder'; list: SendOutcome[] } | null>(null);

  const lost = useMemo(() => undelivered(book), [book]);
  const inView = (h: HouseholdRecord, view: InvitationView) =>
    view === 'new'
      ? lastEmail(book, h.id, 'invitation')?.status !== 'sent' && owesReply(h)
      : view === 'owes'
        ? owesReply(h)
        : view === 'lost'
          ? lost.some((e) => e.householdId === h.id)
          : true;
  const query = nameKey(text);
  const shown = book.households.filter((h) => inView(h, show) && nameKey(`${h.name} ${h.email}`).includes(query));
  const chosen = shown.filter((h) => picked.has(h.id));
  const closed = repliesClosed(book.now);
  const canInvite = chosen.filter((h) => h.email);
  const canRemind = closed ? [] : chosen.filter((h) => reminderState(book, h).ok);

  const toggle = (id: string) => {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  };

  // Five at a time, so a long list never runs into a request limit, and a
  // dropped connection leaves a clear record of who was emailed.
  const send = async (kind: 'invitation' | 'reminder', list: HouseholdRecord[]) => {
    setResults(null);
    if (!actions) return setError(demoNote);
    setError('');
    const out: SendOutcome[] = [];
    try {
      for (let i = 0; i < list.length; i += 5) {
        setBusy(`Sending ${Math.min(i + 5, list.length)} of ${list.length}…`);
        out.push(
          ...(await (kind === 'invitation' ? actions.invite : actions.remind)(list.slice(i, i + 5).map((h) => h.id)))
        );
      }
      setPicked(new Set());
    } catch {
      setError(`Sending stopped after ${out.length} of ${list.length}. The list below shows who was emailed.`);
    } finally {
      setResults({ kind, list: out });
      await actions.refresh().catch(() => {});
      setBusy('');
    }
  };
  const failed = results?.list.filter((r) => !r.sent) ?? [];
  const sent = results ? results.list.length - failed.length : 0;

  return (
    <>
      <div className='desk-title'>
        <h1 className='h2'>Invitations</h1>
        <p>
          Each household has its own private link. Copy it, print it as a QR code, or email it.
          <br />
          {book.emailsToday} of {wedding.limits.emailsPerDay} emails used in the last 24 hours.
        </p>
      </div>

      {book.households.length ? (
        <>
          <div className='filters'>
            <label className='field is-search'>
              <span>Search</span>
              <input
                className='input'
                type='search'
                value={text}
                placeholder='Household or email'
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <nav className='views' aria-label='Show'>
              {(Object.keys(views) as InvitationView[]).map((v) => (
                <Link
                  key={v}
                  to={to.invitations}
                  search={v === 'all' ? {} : { show: v }}
                  aria-current={v === show ? 'true' : undefined}
                  resetScroll={false}
                  activeOptions={{ exact: true }}
                >
                  {views[v]} <span>{book.households.filter((h) => inView(h, v)).length}</span>
                </Link>
              ))}
            </nav>
          </div>

          <div className='send-bar'>
            <p aria-live='polite'>
              {busy || (chosen.length ? `${chosen.length} selected` : 'Select households to email them.')}
            </p>
            <button
              type='button'
              className='btn btn-small'
              disabled={!canInvite.length || !!busy}
              onClick={() => send('invitation', canInvite)}
            >
              Email invitation{canInvite.length ? ` to ${canInvite.length}` : ''}
            </button>
            <button
              type='button'
              className='btn btn-small btn-line'
              disabled={!canRemind.length || !!busy}
              onClick={() => send('reminder', canRemind)}
            >
              Remind{canRemind.length ? ` ${canRemind.length}` : ''}
            </button>
          </div>
          {error ? (
            <p className='error mb-4' role='alert'>
              {error}
            </p>
          ) : null}
          {results?.list.length ? (
            <div className='send-results' role='status'>
              <p>
                <strong>
                  {sent} {sent === 1 ? results.kind : `${results.kind}s`} sent.
                </strong>
              </p>
              {failed.length ? (
                <ul>
                  {failed.map((f) => (
                    <li key={f.id}>
                      {f.name}: {deliveryProblem(f.code)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          {shown.length ? (
            <table className='grid-table invitations'>
              <thead>
                <tr>
                  <th scope='col'>
                    <label className='tick'>
                      <input
                        type='checkbox'
                        aria-label='Select every household shown'
                        checked={chosen.length === shown.length}
                        ref={(el) => {
                          if (el) el.indeterminate = chosen.length > 0 && chosen.length < shown.length;
                        }}
                        onChange={() =>
                          setPicked(chosen.length === shown.length ? new Set() : new Set(shown.map((h) => h.id)))
                        }
                      />
                    </label>
                  </th>
                  <th scope='col'>Household</th>
                  <th scope='col'>Reply</th>
                  <th scope='col'>Last email</th>
                  <th scope='col'>Reminder</th>
                  <th scope='col'>Link</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((h) => {
                  const last = lastEmail(book, h.id);
                  const remind = reminderState(book, h);
                  return (
                    <tr key={h.id} className={picked.has(h.id) ? 'is-picked' : ''}>
                      <td className='c-pick'>
                        <label className='tick'>
                          <input
                            type='checkbox'
                            checked={picked.has(h.id)}
                            onChange={() => toggle(h.id)}
                            aria-label={`Select ${h.name}`}
                          />
                        </label>
                      </td>
                      <td className='c-household'>
                        <Link to={to.guests} search={{ household: h.id }}>
                          {h.name}
                        </Link>
                        <span className='soft block small'>{h.email || 'No email address'}</span>
                      </td>
                      <td className='c-reply' data-label='Reply'>
                        {h.repliedAt ? (
                          <span className='mark is-yes'>{moment(h.repliedAt)}</span>
                        ) : (
                          <span className='mark is-waiting'>Waiting</span>
                        )}
                      </td>
                      <td className='c-last' data-label='Last email'>
                        {last ? (
                          <>
                            {kindNames[last.kind]}, {moment(last.at)}
                            {last.status === 'failed' ? (
                              <span className='error block small'>Not delivered. {deliveryProblem(last.code)}</span>
                            ) : null}
                          </>
                        ) : (
                          <span className='soft'>None yet</span>
                        )}
                      </td>
                      <td className='c-remind' data-label='Reminder'>
                        {remind.ok ? (
                          closed ? (
                            <span className='soft'>Replies are closed</span>
                          ) : (
                            'Can be sent'
                          )
                        ) : (
                          <span className='soft'>{remind.why}</span>
                        )}
                      </td>
                      <td className='c-link'>
                        <CopyLink household={h} short />
                        <button
                          type='button'
                          className='link'
                          onClick={() => setQr(h)}
                          aria-label={`QR code for ${h.name}`}
                        >
                          QR code
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className='desk-empty'>
              {show === 'lost' && !text
                ? 'Every email arrived.'
                : show === 'owes' && !text
                  ? 'Every household has replied.'
                  : 'No households to show here.'}
            </p>
          )}
        </>
      ) : (
        <div className='desk-empty'>
          <p className='h3'>Nobody to invite yet</p>
          <p className='mt-3'>
            <Link to={to.guests} search={{ household: 'new' }} className='link'>
              Add your first household
            </Link>{' '}
            and its link will appear here.
          </p>
        </div>
      )}
      {qr ? <QrPanel household={qr} onClose={() => setQr(null)} /> : null}
    </>
  );
}
