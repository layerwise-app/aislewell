import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Drawing } from '~/components/Drawing';
import { IslandMap } from '~/components/IslandMap';
import { Photo } from '~/components/Photo';
import { Page } from '~/components/Site';
import { wedding } from '~/config/wedding';
import { places, stays } from '~/content/places';
import { ferry, gettingThere, goodToKnow, type Sailing } from '~/content/travel';
import ferryArt from '~/illustrations/ferry.svg?raw';
import cabins from '~/illustrations/stay-cabins.svg?raw';
import house from '~/illustrations/stay-house.svg?raw';
import inn from '~/illustrations/stay-inn.svg?raw';
import { placeById } from '~/lib/events';
import { clock, monthDay } from '~/lib/time';
import { seo } from '~/utils/seo';

const drawings = { 'stay-inn': inn, 'stay-cabins': cabins, 'stay-house': house };

export const Route = createFileRoute('/travel')({
  validateSearch: (search: Record<string, unknown>): { place?: string } =>
    places.some((p) => p.id === search.place) ? { place: String(search.place) } : {},
  head: () =>
    seo({
      title: `Travel and stay, ${wedding.couple.first.name} & ${wedding.couple.second.name}`,
      description: `Ferry times from ${ferry.from} to ${wedding.place.name}, a map of the island, and three places to stay.`,
      path: '/travel',
      image: '/share/travel.png',
      imageAlt: 'Ink drawing of a small island ferry'
    }),
  component: Travel
});

function Travel() {
  const { place = 'orchard' } = Route.useSearch();
  const navigate = useNavigate({ from: '/travel' });
  const select = (id: string) => navigate({ search: { place: id }, replace: true, resetScroll: false, hash: '' });
  return (
    <Page>
      <div className='wrap page-head travel-head'>
        <div>
          <h1 className='h1'>
            Get to the <em className='hot'>boat</em>
          </h1>
          <p className='lead mt-8 max-w-[34rem]'>
            Everything after that is easy. {ferry.name[0]!.toUpperCase() + ferry.name.slice(1)} crosses from{' '}
            {ferry.from} in {ferry.crossing}, and you can walk anywhere on {wedding.place.name} in under half an hour.
          </p>
        </div>
        <Drawing svg={ferryArt} className='travel-ferry' />
      </div>

      <section className='wrap' aria-label='Getting there'>
        <dl className='ways'>
          {gettingThere.map((g) => (
            <div key={g.how}>
              <dt>{g.how}</dt>
              <dd>{g.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className='wrap ferry-times' id='ferry'>
        <div className='ferry-times-head'>
          <h2 className='h2'>
            Ferry <em className='hot'>times</em>
          </h2>
          <p className='max-w-[26rem]'>{ferry.fare} Pay on board. All times are island time.</p>
        </div>
        <div className='timetable'>
          {ferry.days.map((d) => (
            <table key={d.day}>
              <caption>
                {d.day} <span>{monthDay(d.date)}</span>
              </caption>
              <thead>
                <tr>
                  <th scope='col'>To the island</th>
                  <th scope='col'>To the mainland</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.max(d.out.length, d.back.length) }, (_, i) => (
                  <tr key={i}>
                    <td>{d.out[i] ? <Boat {...d.out[i]} /> : null}</td>
                    <td>{d.back[i] ? <Boat {...d.back[i]} /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </section>

      <section className='wrap travel-pair'>
        <Photo name='landing' sizes='(max-width: 52rem) 80vw, 30rem' className='plate-butter' />
        <Photo name='island-shore' sizes='(max-width: 52rem) 88vw, 40rem' className='plate-right' />
      </section>

      <section className='wrap map-section' id='map'>
        <h2 className='h2'>
          {wedding.place.name}, <em className='hot'>on foot</em>
        </h2>
        <IslandMap selected={place} onSelect={select} />
      </section>

      <section className='wrap stays' id='stay'>
        <h2 className='h2'>
          Three places <em className='hot'>to stay</em>
        </h2>
        {stays.map((s) => {
          const at = placeById(s.place)!;
          return (
            <article key={s.place} className='stay'>
              <Photo
                name={s.photo}
                sizes='(max-width: 52rem) 88vw, 32rem'
                className={s.drawing === 'stay-house' ? 'plate-butter' : s.drawing === 'stay-cabins' ? 'plate-ink' : ''}
              />
              <div>
                <Drawing svg={drawings[s.drawing]} className='stay-art' />
                <h3 className='h2 stay-name'>{at.name}</h3>
                <p className='mt-3'>
                  {s.price}. {at.walk} minutes’ walk from the ferry.
                </p>
                <p className='mt-4'>{s.text}</p>
                <p className='mt-4'>{s.book}</p>
                <p className='mt-5 flex flex-wrap gap-x-6 gap-y-2'>
                  <a className='link' href={s.url} target='_blank' rel='noopener'>
                    Book at {at.name}
                  </a>
                  <a
                    className='link'
                    href={`?place=${s.place}#map`}
                    onClick={(e) => {
                      e.preventDefault();
                      select(s.place);
                      document.getElementById('map')?.scrollIntoView();
                    }}
                  >
                    Show it on the map
                  </a>
                </p>
              </div>
            </article>
          );
        })}
      </section>

      <section className='wrap good-to-know'>
        <h2 className='h3'>Good to know</h2>
        <ul>
          {goodToKnow.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      </section>
    </Page>
  );
}

const Boat = ({ time, note }: Sailing) => (
  <>
    <strong>{clock(time)}</strong>
    {note ? <span>{note}</span> : null}
  </>
);
