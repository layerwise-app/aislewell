import { createFileRoute, Link } from '@tanstack/react-router';
import { Drawing } from '~/components/Drawing';
import { Page } from '~/components/Site';
import { wedding } from '~/config/wedding';
import { questions } from '~/content/questions';
import half from '~/illustrations/pear-half.svg?raw';
import { plainDate } from '~/lib/time';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/questions')({
  head: () =>
    seo({
      title: `Questions, ${wedding.couple.first.name} & ${wedding.couple.second.name}`,
      description: 'Children, plus-ones, rain, late boats, food and presents: answers before you need to ask.',
      path: '/questions',
      image: '/share/questions.png',
      imageAlt: 'Ink drawing of a halved pear'
    }),
  component: Questions
});

function Questions() {
  return (
    <Page>
      <div className='wrap page-head questions'>
        <div className='questions-head'>
          <h1 className='h1'>
            Ask us <em className='hot'>anything</em>
          </h1>
          <p className='lead mt-7'>
            If it isn’t here, write to{' '}
            <a className='link' href={`mailto:${wedding.contactEmail}`}>
              {wedding.contactEmail}
            </a>
            .
          </p>
          <Drawing svg={half} className='questions-art' />
        </div>
        <dl className='questions-list'>
          {questions.map((q) => (
            <div key={q.q}>
              <dt>{q.q}</dt>
              <dd>
                {q.a.replace('{deadline}', plainDate(wedding.limits.replyDeadline))}
                {q.link ? (
                  <>
                    {' '}
                    <Link to={q.link.to} className='link'>
                      {q.link.label}
                    </Link>
                  </>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Page>
  );
}
