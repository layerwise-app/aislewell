import type { EventConfig } from '~/config/wedding';
import { events, googleCalendarUrl } from '~/lib/events';

/** An .ics file with every event given, and a Google Calendar link for each. */
export function CalendarLinks({ list = events, google = list }: { list?: EventConfig[]; google?: EventConfig[] }) {
  const query = list.length === events.length ? '' : `?events=${list.map((e) => e.id).join(',')}`;
  return (
    <ul className='flex flex-wrap gap-x-6 gap-y-2'>
      <li>
        <a className='link' href={`/calendar.ics${query}`} download='wedding.ics'>
          {list.length > 1 ? 'Add the weekend to your calendar' : 'Add it to your calendar'} (.ics)
        </a>
      </li>
      {google.map((e) => (
        <li key={e.id}>
          <a className='link' href={googleCalendarUrl(e)} target='_blank' rel='noopener'>
            {google.length > 1 ? `${e.short} in Google Calendar` : 'Add to Google Calendar'}
          </a>
        </li>
      ))}
    </ul>
  );
}
