import { createFileRoute, Link } from '@tanstack/react-router';
import { Drawing } from '~/components/Drawing';
import { Photo } from '~/components/Photo';
import { Page } from '~/components/Site';
import { wedding } from '~/config/wedding';
import { story } from '~/content/story';
import half from '~/illustrations/pear-half.svg?raw';
import pear from '~/illustrations/pear.svg?raw';
import { coupleNames } from '~/lib/events';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/story')({
  head: () =>
    seo({
      title: `Our story, ${wedding.couple.first.name} & ${wedding.couple.second.name}`,
      description: `How ${coupleNames} met on ${wedding.place.name}: a missed ferry, 212 pear trees and a passenger log.`,
      path: '/story',
      image: '/share/story.png',
      imageAlt: 'Ink drawing of ripe pears on a branch'
    }),
  component: Story
});

function Story() {
  return (
    <Page>
      <div className='wrap page-head story-head'>
        <h1 className='h1'>
          Eleven out, <em className='hot'>ten back</em>
        </h1>
        <Drawing svg={pear} className='story-pear' />
      </div>
      {story.map((part, i) => (
        <section
          key={part.title}
          className={`wrap story-part ${i % 2 ? 'is-flipped' : ''} ${part.photos.length > 1 ? 'has-pair' : ''}`}
        >
          <div className='story-text'>
            <p className='story-when'>{part.when}</p>
            <h2 className='h2'>{part.title}</h2>
            <div className='stack mt-6'>
              {part.text.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <div className='story-photos'>
            {part.photos.map((name, n) => (
              <Photo
                key={name}
                name={name}
                sizes={part.photos.length > 1 ? '(max-width: 52rem) 70vw, 22rem' : '(max-width: 52rem) 88vw, 38rem'}
                className={['', 'plate-butter', 'plate-ink'][(i + n) % 3] + (n % 2 ? ' plate-right' : '')}
              />
            ))}
          </div>
        </section>
      ))}
      <section className='wrap story-end'>
        <Drawing svg={half} className='w-28 shrink-0 md:w-40' />
        <div>
          <h2 className='h2'>
            Come and see <em className='hot'>the other half</em>
          </h2>
          <Link to='/rsvp' className='btn mt-7'>
            RSVP
          </Link>
        </div>
      </section>
    </Page>
  );
}
