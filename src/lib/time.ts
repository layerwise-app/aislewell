import { wedding } from '~/config/wedding';

const zone = wedding.timeZone;

/** The instant at which clocks at the wedding show this date and time. */
export function weddingInstant(date: string, time = '00:00'): Date {
  const [y, mo, d] = date.split('-').map(Number) as [number, number, number];
  const [h, mi] = time.split(':').map(Number) as [number, number];
  const wanted = Date.UTC(y, mo - 1, d, h, mi);
  let guess = wanted;
  // Twice, because the first guess can land on the other side of a clock change.
  for (let i = 0; i < 2; i++) guess = wanted - offsetAt(guess);
  return new Date(guess);
}

function offsetAt(instant: number): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric'
    })
      .formatToParts(new Date(instant))
      .map((p) => [p.type, Number(p.value)])
  ) as Record<string, number>;
  const shown = Date.UTC(parts.year!, parts.month! - 1, parts.day!, parts.hour!, parts.minute!, parts.second!);
  return shown - Math.floor(instant / 1000) * 1000;
}

/** `2027-09-18` for an instant, on the wedding's calendar. */
export const weddingDay = (instant: number): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    instant
  );

export function daysUntil(date: string, now: number): number {
  return Math.round((Date.parse(date) - Date.parse(weddingDay(now))) / 86_400_000);
}

/** Replies close when the deadline day ends at the wedding. */
export const deadlineInstant = () => weddingInstant(wedding.limits.replyDeadline, '23:59').getTime() + 60_000;
export const repliesClosed = (now: number) => now >= deadlineInstant();

// Calendar dates are formatted in UTC so that no visitor's zone can move them.
const dateFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options });
  return (date: string) => format.format(Date.parse(date));
};
export const longDate = dateFormat({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
export const plainDate = dateFormat({ month: 'long', day: 'numeric', year: 'numeric' });
export const monthDay = dateFormat({ month: 'long', day: 'numeric' });
export const weekday = dateFormat({ weekday: 'long' });

export function clock(time: string): string {
  const [h, m] = time.split(':').map(Number) as [number, number];
  return `${h % 12 || 12}:${String(m).padStart(2, '0')}\u00a0${h < 12 ? 'am' : 'pm'}`;
}

/** A moment in the dashboard, like `Dec 3, 4:15 PM`, in the wedding's zone. */
export const moment = (at: number) =>
  new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(at);
