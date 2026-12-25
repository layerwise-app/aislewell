import { Link } from '@tanstack/react-router';
import { wedding } from '~/config/wedding';
import { deliveryProblem, kindNames } from '~/lib/delivery';
import { mainEvent } from '~/lib/events';
import {
  allRows,
  catererCsv,
  dietaryNotes,
  eventCounts,
  isComing,
  latestReplies,
  mealCounts,
  owesReply,
  undelivered
} from '~/lib/guestbook';
import { guestName, listNames } from '~/lib/names';
import { daysUntil, moment, monthDay, plainDate, repliesClosed, weekday } from '~/lib/time';
import type { HouseholdRecord } from '~/lib/types';
import { downloadCsv, paths, useDesk } from './desk';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function outcome(h: HouseholdRecord) {
  const yes = h.guests.filter(isComing).map((g) => g.first || guestName(g));
  if (!yes.length) return h.guests.length === 1 ? 'Can’t come' : 'None of them can come';
  return yes.length === h.guests.length && yes.length > 1
    ? yes.length === 2
      ? 'Both coming'
      : `All ${yes.length} coming`
    : `${listNames(yes)} coming`;
}

export function Overview() {
  const { book, actions } = useDesk();
  const to = paths(actions);
  if (!book.households.length) return <FirstStep />;

  const counts = eventCounts(book);
  const main = counts.find((c) => c.event.id === mainEvent.id)!;
  const owing = book.households.filter(owesReply).length;
  const { meals, undecided, total } = mealCounts(book);
  const notes = dietaryNotes(book);
  const lost = undelivered(book);
  const names = new Map(book.households.map((h) => [h.id, h.name]));
  const left = daysUntil(wedding.limits.replyDeadline, book.now);

  return (
    <>
      <div className='desk-title'>
        <h1 className='h2'>
          {main.yes ? `${main.yes} ${main.yes === 1 ? 'is' : 'are'} coming` : 'No yeses yet'}{' '}
          <em className='hot'>
            {main.yes ? 'on' : 'for'} {weekday(mainEvent.date)}
          </em>
        </h1>
        <p>
          {owing ? (
            <>
              {plural(owing, 'household')} still {owing === 1 ? 'owes' : 'owe'} you a reply.{' '}
              <Link to={to.invitations} search={{ show: 'owes' }} className='link'>
                See who
              </Link>
            </>
          ) : (
            'Every household has replied.'
          )}
          <br />
          {repliesClosed(book.now)
            ? `Replies closed on ${plainDate(wedding.limits.replyDeadline)}.`
            : `Replies close on ${plainDate(wedding.limits.replyDeadline)}, ${left ? `in ${plural(left, 'day')}` : 'today'}.`}
        </p>
      </div>

      {lost.length ? (
        <section className='desk-alert' aria-labelledby='lost'>
          <h2 id='lost' className='h3'>
            {plural(lost.length, 'email')} didn’t arrive
          </h2>
          <ul>
            {lost.slice(0, 8).map((e) => (
              <li key={e.id}>
                <strong>{kindNames[e.kind]}</strong> to{' '}
                {e.householdId && names.has(e.householdId) ? names.get(e.householdId) : 'a removed household'} ({e.to}),{' '}
                {moment(e.at)}. {deliveryProblem(e.code)}
                {e.householdId && names.has(e.householdId) ? (
                  <>
                    {' '}
                    <Link to={to.guests} search={{ household: e.householdId }} className='link'>
                      Open household
                    </Link>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
          {lost.length > 8 ? <p className='mt-2'>And {lost.length - 8} more on the Invitations page.</p> : null}
        </section>
      ) : null}

      <section aria-labelledby='events'>
        <h2 id='events' className='sr-only'>
          Answers by event
        </h2>
        <div className='tally'>
          {counts.map(({ event, invited, yes, no, waiting }) => (
            <div key={event.id} className='tally-row'>
              <div>
                <h3 className='h3'>{event.name}</h3>
                <p className='soft small'>
                  {weekday(event.date)}, {monthDay(event.date)}. {invited} invited
                </p>
              </div>
              <div className='tally-bar' aria-hidden='true'>
                <span className='is-yes' style={{ flexGrow: yes }} />
                <span className='is-no' style={{ flexGrow: no }} />
                <span className='is-waiting' style={{ flexGrow: waiting }} />
              </div>
              <dl>
                <div className='is-yes'>
                  <dd>{yes}</dd>
                  <dt>coming</dt>
                </div>
                <div className='is-no'>
                  <dd>{no}</dd>
                  <dt>can’t</dt>
                </div>
                <div className='is-waiting'>
                  <dd>{waiting}</dd>
                  <dt>waiting</dt>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>

      <div className='desk-columns'>
        <section aria-labelledby='meals'>
          <h2 id='meals' className='h3'>
            For the caterer
          </h2>
          <table className='sums'>
            <tbody>
              {meals.map(({ meal, count }) => (
                <tr key={meal.id}>
                  <th scope='row'>{meal.name}</th>
                  <td>{count}</td>
                </tr>
              ))}
              {undecided ? (
                <tr>
                  <th scope='row'>Not chosen yet</th>
                  <td>{undecided}</td>
                </tr>
              ) : null}
            </tbody>
            <tfoot>
              <tr>
                <th scope='row'>Dinners on {weekday(mainEvent.date)}</th>
                <td>{total}</td>
              </tr>
            </tfoot>
          </table>
          <button
            type='button'
            className='link mt-4'
            onClick={() => downloadCsv('caterer-sheet.csv', catererCsv(book))}
          >
            Download the caterer sheet
          </button>
        </section>

        <section aria-labelledby='notes'>
          <h2 id='notes' className='h3'>
            Notes for the kitchen
          </h2>
          {notes.length ? (
            <ul className='ledger'>
              {notes.map(({ household, guest }) => (
                <li key={guest.id}>
                  <Link to={to.guests} search={{ household: household.id }}>
                    {guestName(guest)}
                  </Link>
                  <span>{guest.dietary}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className='mt-4'>Nobody has asked for anything special so far.</p>
          )}
        </section>

        <section aria-labelledby='latest'>
          <h2 id='latest' className='h3'>
            Latest replies
          </h2>
          {allRows(book).length && latestReplies(book).length ? (
            <ul className='ledger is-wide'>
              {latestReplies(book).map((h) => (
                <li key={h.id}>
                  <Link to={to.guests} search={{ household: h.id }}>
                    {h.name}
                  </Link>
                  <span>
                    {outcome(h)}
                    <span className='soft small block'>{moment(h.repliedAt!)}</span>
                    {h.message ? <span className='ledger-quote'>“{h.message}”</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className='mt-4'>
              No replies yet.{' '}
              <Link to={to.invitations} className='link'>
                Send the invitations
              </Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}

function FirstStep() {
  const to = paths(useDesk().actions);
  return (
    <div className='first-step'>
      <h1 className='h2'>
        Start with <em className='hot'>your guest list</em>
      </h1>
      <p className='lead mt-6 max-w-[36rem]'>
        Everyone who shares an envelope goes in as one household. Each household gets its own private link, and one
        reply card for all of them.
      </p>
      <p className='mt-8 flex flex-wrap items-center gap-x-7 gap-y-4'>
        <Link to={to.guests} search={{ household: 'new' }} className='btn'>
          Add your first household
        </Link>
        <Link to={to.guests} search={{ import: true }} className='link'>
          Import a spreadsheet
        </Link>
      </p>
      <ol className='first-steps'>
        <li>Add your households</li>
        <li>Send each one its link, by email or printed as a QR code</li>
        <li>Watch the replies come in here</li>
      </ol>
    </div>
  );
}
