import { places } from '~/content/places';
import { type EventConfig, wedding } from '~/config/wedding';
import { weddingInstant } from './time';

export const events = wedding.events;
export const eventById = (id: string) => events.find((e) => e.id === id);
export const placeById = (id: string) => places.find((p) => p.id === id);
export const mainEvent = events.find((e) => e.meal) ?? events[0]!;
export const mealById = (id: string | null) => wedding.meals.find((m) => m.id === id);
export const coupleNames = `${wedding.couple.first.name} and ${wedding.couple.second.name}`;

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const escapeIcs = (v: string) => v.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
// Calendar files wrap long lines at 75 bytes and continue with a space.
const fold = (line: string) => {
  const out: string[] = [];
  let rest = line;
  while (new TextEncoder().encode(rest).length > 73) {
    let n = 73;
    while (new TextEncoder().encode(rest.slice(0, n)).length > 73) n--;
    out.push(rest.slice(0, n));
    rest = ` ${rest.slice(n)}`;
  }
  return [...out, rest].join('\r\n');
};
const where = (e: EventConfig) =>
  [placeById(e.place)?.name, wedding.place.name, wedding.place.region].filter(Boolean).join(', ');
const title = (e: EventConfig) => `${e.name}: ${coupleNames}`;

export function calendarFile(list: EventConfig[], url: string): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Aislewell//Wedding//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...list.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.id}-${e.date}@aislewell`,
      `DTSTAMP:${stamp(weddingInstant('2026-01-01'))}`,
      `DTSTART:${stamp(weddingInstant(e.date, e.start))}`,
      `DTEND:${stamp(weddingInstant(e.date, e.end))}`,
      `SUMMARY:${escapeIcs(title(e))}`,
      `LOCATION:${escapeIcs(where(e))}`,
      `DESCRIPTION:${escapeIcs(`${e.wear}\n${url}`)}`,
      'END:VEVENT'
    ]),
    'END:VCALENDAR',
    ''
  ]
    .map(fold)
    .join('\r\n');
}

export function googleCalendarUrl(e: EventConfig): string {
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: title(e),
    dates: `${stamp(weddingInstant(e.date, e.start))}/${stamp(weddingInstant(e.date, e.end))}`,
    ctz: wedding.timeZone,
    location: where(e),
    details: e.wear
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}
