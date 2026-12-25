import { createFileRoute } from '@tanstack/react-router';
import { calendarFile, events } from '~/lib/events';
import { siteUrl } from '~/lib/site';

// `/calendar.ics` has every event. `?events=ceremony,swim` has only those.
export const Route = createFileRoute('/calendar.ics')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const wanted = new URL(request.url).searchParams.get('events')?.split(',');
        const chosen = wanted ? events.filter((e) => wanted.includes(e.id)) : events;
        return new Response(calendarFile(chosen.length ? chosen : events, siteUrl('/weekend')), {
          headers: {
            'content-type': 'text/calendar; charset=utf-8',
            'content-disposition': 'attachment; filename="wedding.ics"'
          }
        });
      }
    }
  }
});
