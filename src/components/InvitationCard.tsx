import type { ReactNode } from 'react';
import { wedding } from '~/config/wedding';
import branch from '~/illustrations/pear-branch.svg?raw';
import { mainEvent } from '~/lib/events';
import { ferry } from '~/content/travel';
import { clock, longDate, plainDate } from '~/lib/time';
import { Drawing } from './Drawing';

const { couple, place, limits } = wedding;

/** The invitation itself. The envelope lifts a copy of it into this position. */
export function InvitationCard({
  household,
  actions,
  as: Heading = 'h1'
}: {
  household?: string;
  actions?: ReactNode;
  as?: 'h1' | 'div';
}) {
  return (
    <div className='invite'>
      <Drawing svg={branch} className='invite-branch' />
      <div className='invite-rule'>
        <p className='invite-to'>
          {household ? (
            <>
              For <em>{household}</em>
            </>
          ) : (
            'Together with their families'
          )}
        </p>
        <Heading className='invite-names'>
          <span>
            {couple.first.name} {couple.first.surname}
          </span>{' '}
          <em>
            <span className='amp'>&amp;</span> {couple.second.name} {couple.second.surname}
          </em>
        </Heading>
        <p className='invite-ask'>are getting married {place.line}, and would love you to be there.</p>
        <dl className='invite-facts'>
          <div>
            <dt>When</dt>
            <dd>
              {longDate(mainEvent.date)}
              <br />
              {clock(mainEvent.start)}
            </dd>
          </div>
          <div>
            <dt>Where</dt>
            <dd>
              {place.name}, {place.region}
              <br />
              By ferry from {ferry.from}
            </dd>
          </div>
          <div>
            <dt>Reply by</dt>
            <dd>{plainDate(limits.replyDeadline)}</dd>
          </div>
        </dl>
        {actions ? <div className='invite-actions'>{actions}</div> : null}
      </div>
    </div>
  );
}
