import { Link, useNavigate } from '@tanstack/react-router';
import { useDeferredValue, useMemo, useState } from 'react';
import type { Side } from '~/config/wedding';
import { ownerSides } from '~/lib/couple';
import { events, mainEvent, mealById } from '~/lib/events';
import { allRows, catererCsv, guestsCsv, replyFor } from '~/lib/guestbook';
import { guestName, nameKey } from '~/lib/names';
import { downloadCsv, paths, useDesk } from './desk';
import { HouseholdDrawer } from './HouseholdDrawer';
import { ImportPanel } from './ImportPanel';

export type GuestSearch = { household?: string; import?: boolean };
export const guestSearch = (s: Record<string, unknown>): GuestSearch => ({
  ...(typeof s.household === 'string' ? { household: s.household } : {}),
  ...(s.import ? { import: true } : {})
});

const answers = { yes: 'Coming', no: 'Can’t come', waiting: 'Waiting' } as const;
type AnswerFilter = keyof typeof answers | '';

export function Guests({ search }: { search: GuestSearch }) {
  const { book, actions } = useDesk();
  const to = paths(actions);
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [event, setEvent] = useState('');
  const [answer, setAnswer] = useState<AnswerFilter>('');
  const [side, setSide] = useState<Side | ''>('');
  const query = nameKey(useDeferredValue(text));

  const rows = useMemo(() => {
    const matches = (value: 'yes' | 'no' | null) => !answer || (value ?? 'waiting') === answer;
    return allRows(book).filter(({ household, guest }) => {
      if (side && household.side !== side) return false;
      if (
        event
          ? !replyFor(guest, event) || !matches(replyFor(guest, event)!.answer)
          : !guest.replies.some((r) => matches(r.answer))
      )
        return false;
      return (
        !query || nameKey(`${guestName(guest)} ${household.name} ${household.email} ${guest.dietary}`).includes(query)
      );
    });
  }, [book, query, event, answer, side]);

  const open = (next: GuestSearch) => navigate({ to: to.guests, search: next, resetScroll: false });
  const filtered = !!(text || event || answer || side);
  const editing = search.household === 'new' ? null : book.households.find((h) => h.id === search.household);

  return (
    <>
      <div className='desk-title'>
        <h1 className='h2'>Guests</h1>
        <div className='desk-actions'>
          <Link to={to.guests} search={{ household: 'new' }} className='btn btn-small'>
            Add a household
          </Link>
          <Link to={to.guests} search={{ import: true }} className='btn btn-small btn-line'>
            Import a CSV
          </Link>
          {book.households.length ? (
            <>
              <button type='button' className='link' onClick={() => downloadCsv('guests.csv', guestsCsv(book))}>
                Export guests
              </button>
              <button type='button' className='link' onClick={() => downloadCsv('caterer-sheet.csv', catererCsv(book))}>
                Caterer sheet
              </button>
            </>
          ) : null}
        </div>
      </div>

      {book.households.length ? (
        <>
          <div className='filters' role='search'>
            <label className='field is-search'>
              <span>Search</span>
              <input
                className='input'
                type='search'
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder='Name, household or note'
              />
            </label>
            <label className='field'>
              <span>Event</span>
              <select className='input' value={event} onChange={(e) => setEvent(e.target.value)}>
                <option value=''>Any event</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
            <label className='field'>
              <span>Answer</span>
              <select className='input' value={answer} onChange={(e) => setAnswer(e.target.value as AnswerFilter)}>
                <option value=''>Any answer</option>
                {Object.entries(answers).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className='field'>
              <span>Side</span>
              <select className='input' value={side} onChange={(e) => setSide(e.target.value as Side | '')}>
                <option value=''>Everyone</option>
                {Object.entries(ownerSides).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className='small filters-count' aria-live='polite'>
            {rows.length} {rows.length === 1 ? 'guest' : 'guests'} in {new Set(rows.map((r) => r.household.id)).size}{' '}
            households
            {filtered ? (
              <button
                type='button'
                className='link ml-4'
                onClick={() => {
                  setText('');
                  setEvent('');
                  setAnswer('');
                  setSide('');
                }}
              >
                Clear filters
              </button>
            ) : null}
          </p>
          {rows.length ? (
            <table className='grid-table guests'>
              <thead>
                <tr>
                  <th scope='col'>Household</th>
                  <th scope='col'>Guest</th>
                  {events.map((e) => (
                    <th scope='col' key={e.id}>
                      {e.short}
                    </th>
                  ))}
                  <th scope='col'>Dinner</th>
                  <th scope='col'>Kitchen note</th>
                  <th scope='col'>Side</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ household, guest }, i) => {
                  const first = rows[i - 1]?.household.id !== household.id;
                  return (
                    <tr
                      key={guest.id}
                      className={first ? 'is-first' : ''}
                      onClick={() => open({ household: household.id })}
                    >
                      <td className='c-household'>
                        {first ? (
                          <Link
                            to={to.guests}
                            search={{ household: household.id }}
                            resetScroll={false}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {household.name}
                          </Link>
                        ) : (
                          <span className='sr-only'>{household.name}</span>
                        )}
                      </td>
                      <td className='c-guest'>
                        {guestName(guest)}
                        {guest.child ? (
                          <span className='soft'> child</span>
                        ) : guest.plusOne ? (
                          <span className='soft'> plus-one</span>
                        ) : null}
                      </td>
                      {events.map((e) => {
                        const r = replyFor(guest, e.id);
                        return (
                          <td key={e.id} className='c-answer' data-label={e.short}>
                            {r ? (
                              <span className={`mark is-${r.answer ?? 'waiting'}`}>
                                {r.answer === 'yes' ? 'Yes' : r.answer === 'no' ? 'No' : 'Waiting'}
                              </span>
                            ) : (
                              <span className='mark is-none' title='Not invited'>
                                –<span className='sr-only'>Not invited</span>
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className='c-meal'>{mealById(replyFor(guest, mainEvent.id)?.meal ?? null)?.name}</td>
                      <td className='c-note'>{guest.dietary}</td>
                      <td className='c-side'>{ownerSides[household.side]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className='desk-empty'>Nobody matches that. Try fewer filters, or part of a name.</p>
          )}
        </>
      ) : (
        <div className='desk-empty'>
          <p className='h3'>No guests yet</p>
          <p className='mt-3 max-w-[34rem]'>
            Add a household by hand, or import a spreadsheet with one row for each guest. You’ll see every row before
            anything is saved.
          </p>
        </div>
      )}

      {search.household && (editing || search.household === 'new') ? (
        <HouseholdDrawer
          key={`${search.household}${editing?.revision}`}
          household={editing ?? null}
          onClose={() => open({})}
        />
      ) : null}
      {search.import ? <ImportPanel onClose={() => open({})} /> : null}
    </>
  );
}
