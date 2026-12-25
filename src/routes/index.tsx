import { createFileRoute, Link } from '@tanstack/react-router';
import { CalendarLinks } from '~/components/CalendarLinks';
import { Drawing } from '~/components/Drawing';
import { InvitationCard } from '~/components/InvitationCard';
import { Photo } from '~/components/Photo';
import { Page } from '~/components/Site';
import { wedding } from '~/config/wedding';
import { ferry } from '~/content/travel';
import ferryArt from '~/illustrations/ferry.svg?raw';
import pear from '~/illustrations/pear.svg?raw';
import { events, mainEvent, placeById } from '~/lib/events';
import { site, siteUrl } from '~/lib/site';
import { clock, daysUntil, plainDate, repliesClosed, weddingInstant, weekday } from '~/lib/time';
import { seo } from '~/utils/seo';

const { couple, place, limits } = wedding;

export const Route = createFileRoute('/')({
  // Counted once on the server, so the number is in the page as it arrives.
  loader: () => ({ days: daysUntil(wedding.date, Date.now()), closed: repliesClosed(Date.now()) }),
  head: () =>
    seo({
      title: `${couple.first.name} ${couple.first.surname} & ${couple.second.name} ${couple.second.surname}, ${plainDate(wedding.date)}`,
      description: site.description,
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: `The wedding of ${couple.first.name} ${couple.first.surname} and ${couple.second.name} ${couple.second.surname}`,
        description: mainEvent.summary,
        startDate: weddingInstant(mainEvent.date, mainEvent.start).toISOString(),
        endDate: weddingInstant(mainEvent.date, mainEvent.end).toISOString(),
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        image: siteUrl(site.image),
        url: siteUrl('/'),
        location: {
          '@type': 'Place',
          name: `${placeById(mainEvent.place)?.name}, ${place.name}`,
          address: {
            '@type': 'PostalAddress',
            addressLocality: place.name,
            addressRegion: place.region,
            addressCountry: place.country
          }
        },
        organizer: [couple.first, couple.second].map((p) => ({ '@type': 'Person', name: `${p.name} ${p.surname}` }))
      }
    }),
  component: Home
});

function Home() {
  const { days, closed } = Route.useLoaderData();
  return (
    <Page>
      <section className='hero wrap'>
        <InvitationCard
          actions={
            <>
              <Link to='/rsvp' className='btn'>
                {closed ? 'Replies are closed' : 'Find your invitation'}
              </Link>
              <Link to='/weekend' className='link'>
                See the weekend
              </Link>
            </>
          }
        />
      </section>

      <section className='days wrap' aria-label='Countdown'>
        {days > 0 ? (
          <p className='days-count'>
            <strong>{days}</strong>
            <span>
              {days === 1 ? 'day' : 'days'}
              <br />
              to go
            </span>
          </p>
        ) : (
          <p className='days-count days-word'>
            <strong>{days === 0 ? 'Today' : 'Married'}</strong>
          </p>
        )}
        <div className='days-side'>
          <p className='lead'>
            {closed
              ? `Replies closed on ${plainDate(limits.replyDeadline)}. If something has changed, write to us and we’ll do our best.`
              : `Please reply by ${plainDate(limits.replyDeadline)}. The island’s kitchen is small and the boat that supplies it is smaller.`}
          </p>
          <div className='mt-5'>
            <CalendarLinks google={[mainEvent]} />
          </div>
        </div>
      </section>

      <section className='lead-story wrap'>
        <Photo name='couple-ivy' sizes='(max-width: 52rem) 88vw, 36rem' className='plate-butter' />
        <div className='lead-story-text'>
          <h2 className='h2'>
            She missed the last boat. <em className='hot'>He wrote it down.</em>
          </h2>
          <p className='lead mt-7'>
            Maya came to count pear trees. Elliot was the deckhand with one passenger too few. It took eleven minutes, a
            bag of very hard pears and four winters to get here.
          </p>
          <Link to='/story' className='link mt-6 inline-block'>
            Read the whole story
          </Link>
          <Drawing svg={pear} className='lead-story-pear' />
        </div>
      </section>

      <section className='band'>
        <Photo name='harbor-dusk' sizes='100vw' className='plate-ink' />
      </section>

      <section className='wrap lead-weekend'>
        <div className='lead-weekend-head'>
          <h2 className='h2'>
            One wedding, <em className='hot'>three days</em>
          </h2>
          <Link to='/weekend' className='link'>
            What to wear and bring
          </Link>
        </div>
        <ol className='days-list'>
          {events.map((e) => (
            <li key={e.id}>
              <p className='days-list-day'>{weekday(e.date)}</p>
              <div>
                <h3 className='h3'>{e.name}</h3>
                <p className='mt-1'>
                  {placeById(e.place)?.name}, from {clock(e.start)}
                </p>
              </div>
              <Photo
                name={e.photo}
                sizes='(max-width: 52rem) 88vw, 20rem'
                caption={false}
                className={`plate-right ${e.sky === 'afternoon' ? 'plate-butter' : e.sky === 'dusk' ? 'plate-ink' : ''}`}
              />
            </li>
          ))}
        </ol>
      </section>

      <section className='lead-travel'>
        <div className='wrap lead-travel-grid'>
          <div>
            <h2 className='h2'>
              There’s one way in, and <em>it floats</em>
            </h2>
            <p className='lead mt-7'>
              {ferry.name[0]!.toUpperCase() + ferry.name.slice(1)} leaves {ferry.from} and takes {ferry.crossing}. For
              Saturday’s ceremony, be on the {clock(ferry.days[1]!.out.at(-1)!.time)} boat at the latest.
            </p>
            <p className='mt-6 flex flex-wrap gap-x-6 gap-y-2'>
              <Link to='/travel' className='link'>
                Ferry times and the island map
              </Link>
              <Link to='/travel' hash='stay' className='link'>
                Where to stay
              </Link>
            </p>
          </div>
          <Photo name='ferry-1949' sizes='(max-width: 52rem) 88vw, 34rem' className='plate-right' />
        </div>
        <Drawing svg={ferryArt} className='lead-travel-ferry' />
      </section>

      <section className='wrap last-call'>
        <Photo name='food-tart' sizes='(max-width: 52rem) 60vw, 22rem' className='plate-ink' />
        <div>
          <h2 className='h2'>
            Save us a dance, and <em className='hot'>tell us what you’ll eat</em>
          </h2>
          <p className='lead mt-6 max-w-[34rem]'>
            One card answers for everyone in your household. It takes about a minute.
          </p>
          <div className='mt-8 flex flex-wrap items-center gap-x-7 gap-y-4'>
            <Link to='/rsvp' className='btn'>
              {closed ? 'Replies are closed' : 'RSVP'}
            </Link>
            <Link to='/i/$token' params={{ token: 'sample' }} className='link'>
              See a sample invitation
            </Link>
          </div>
        </div>
      </section>
    </Page>
  );
}
