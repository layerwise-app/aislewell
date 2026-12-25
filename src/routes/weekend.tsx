import { createFileRoute, Link } from '@tanstack/react-router';
import { CalendarLinks } from '~/components/CalendarLinks';
import { Drawing } from '~/components/Drawing';
import { Photo } from '~/components/Photo';
import { Page } from '~/components/Site';
import { Sky } from '~/components/Sky';
import { wedding } from '~/config/wedding';
import boathouse from '~/illustrations/boathouse.svg?raw';
import cove from '~/illustrations/cove.svg?raw';
import ferry from '~/illustrations/ferry.svg?raw';
import orchard from '~/illustrations/orchard.svg?raw';
import { events, mainEvent, placeById } from '~/lib/events';
import { clock, monthDay, weekday } from '~/lib/time';
import { seo } from '~/utils/seo';

const drawings = { boathouse, cove, ferry, orchard };

export const Route = createFileRoute('/weekend')({
  head: () =>
    seo({
      title: `The weekend, ${wedding.couple.first.name} & ${wedding.couple.second.name}`,
      description: `${events.map((e) => e.name).join(', ')}: times, places, what to wear and what to bring on ${wedding.place.name}.`,
      path: '/weekend',
      image: '/share/weekend.png',
      imageAlt: 'Ink drawing of a long table laid between pear trees'
    }),
  component: Weekend
});

function Weekend() {
  return (
    <Page className='flush'>
      <div className='wrap page-head'>
        <h1 className='h1'>
          One long day, <em className='hot'>in three parts</em>
        </h1>
        <div className='mt-8 grid gap-6 md:grid-cols-[minmax(0,34rem)_auto] md:items-end md:justify-between'>
          <p className='lead'>
            It starts at dusk on {weekday(events[0]!.date)} and ends with wet hair on {weekday(events.at(-1)!.date)}.
            Come for all of it, or for the parts on your card.
          </p>
          <CalendarLinks google={[mainEvent]} />
        </div>
      </div>
      <Sky kinds={events.map((e) => e.sky)}>
        {events.map((e) => {
          const place = placeById(e.place);
          return (
            <section key={e.id} id={e.id} data-program className='program' aria-labelledby={`${e.id}-title`}>
              <div className='program-rule'>
                <Drawing svg={drawings[e.drawing]} className='program-art' />
                <p className='program-day'>
                  {weekday(e.date)}, {monthDay(e.date)}
                </p>
                <h2 id={`${e.id}-title`} className='h2'>
                  {e.name}
                </h2>
                <p className='lead mt-4'>
                  <strong className='font-semibold'>
                    {clock(e.start)} to {clock(e.end)}
                  </strong>
                  <br />
                  <Link to='/travel' search={{ place: e.place }} hash='map' className='link'>
                    {place?.name}
                  </Link>
                  , {place?.walk} minutes’ walk from the ferry
                </p>
                <p className='mt-5'>{e.summary}</p>
                <ol className='program-times'>
                  {e.schedule.map((s) => (
                    <li key={s.time}>
                      <span>{clock(s.time)}</span>
                      <span>{s.what}</span>
                    </li>
                  ))}
                </ol>
                <dl className='program-notes'>
                  <div>
                    <dt>Wear</dt>
                    <dd>{e.wear}</dd>
                  </div>
                  <div>
                    <dt>Bring</dt>
                    <dd>{e.bring}</dd>
                  </div>
                </dl>
                <div className='program-photos'>
                  <Photo
                    name={e.photo}
                    sizes='(max-width: 52rem) 80vw, 24rem'
                    className={e.sky === 'dusk' ? 'plate-butter' : ''}
                  />
                  <Photo name={e.food} sizes='(max-width: 52rem) 50vw, 14rem' className='plate-ink plate-right' />
                </div>
              </div>
            </section>
          );
        })}
      </Sky>
      <section className='wrap weekend-end'>
        <h2 className='h2'>
          Then the <em className='hot'>boat home</em>
        </h2>
        <p className='mt-7 flex flex-wrap items-center gap-x-7 gap-y-4'>
          <Link to='/rsvp' className='btn'>
            RSVP
          </Link>
          <Link to='/travel' className='link'>
            Ferry times
          </Link>
        </p>
      </section>
    </Page>
  );
}
