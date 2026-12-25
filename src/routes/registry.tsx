import { createFileRoute } from '@tanstack/react-router';
import { Drawing } from '~/components/Drawing';
import { Page } from '~/components/Site';
import { Photo } from '~/components/Photo';
import { wedding } from '~/config/wedding';
import { registry, registryIntro } from '~/content/registry';
import pear from '~/illustrations/pear.svg?raw';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/registry')({
  head: () =>
    seo({
      title: `Registry, ${wedding.couple.first.name} & ${wedding.couple.second.name}`,
      description:
        'Four small shops, if you’d like to give something: plates, a pear tree, tools with handles, and books.',
      path: '/registry',
      image: '/share/registry.png',
      imageAlt: 'Ink drawing of a single pear'
    }),
  component: Registry
});

function Registry() {
  return (
    <Page>
      <div className='wrap page-head registry-head'>
        <div>
          <h1 className='h1'>
            Just bring <em className='hot'>yourselves</em>
          </h1>
          <div className='lead stack mt-8 max-w-[34rem]'>
            {registryIntro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
        <Photo name='pears' sizes='(max-width: 52rem) 80vw, 26rem' className='plate-right' eager />
      </div>
      <ul className='wrap registry'>
        {registry.map((r) => (
          <li key={r.shop}>
            <h2 className='h2'>
              <em>{r.what}</em>
            </h2>
            <div>
              <p>{r.text}</p>
              <a className='link mt-3 inline-block' href={r.url} target='_blank' rel='noopener'>
                Visit {r.shop}
                <span className='sr-only'> (opens in a new tab)</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
      <Drawing svg={pear} className='registry-pear' />
    </Page>
  );
}
