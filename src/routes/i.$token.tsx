import { createFileRoute, Link } from '@tanstack/react-router';
import { Envelope } from '~/components/Envelope';
import { InvitationCard } from '~/components/InvitationCard';
import { ReplyCard } from '~/components/ReplyCard';
import { Page } from '~/components/Site';
import { wedding } from '~/config/wedding';
import type { Access } from '~/lib/invitation';
import { coupleNames } from '~/lib/events';
import { openInvitation } from '~/server/guest.functions';
import { seo } from '~/utils/seo';

/** A household's private link. `/i/sample` is the one anybody can try. */
export const Route = createFileRoute('/i/$token')({
  loader: ({ params }) => openInvitation({ data: { token: params.token } }),
  staleTime: 0,
  gcTime: 0,
  headers: () => ({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' }),
  head: ({ loaderData }) =>
    seo({
      title: loaderData ? `An invitation for ${loaderData.invitation.household}` : 'Invitation',
      description: `${coupleNames} would love you to be there.`,
      noindex: true
    }),
  component: InvitationPage
});

function InvitationPage() {
  const data = Route.useLoaderData();
  const { token } = Route.useParams();
  if (!data) return <ReplacedLink />;
  const { invitation, envelope, opened, closed } = data;
  const access: Access = token === 'sample' ? { kind: 'sample' } : { kind: 'link', token };
  const card = (as: 'h1' | 'div') => (
    <InvitationCard
      as={as}
      household={invitation.household}
      actions={
        <>
          <a href='#reply' className='btn'>
            {closed ? 'Replies are closed' : invitation.replied ? 'See your reply' : 'Fill in your reply card'}
          </a>
          <Link to='/weekend' className='link'>
            See the weekend
          </Link>
        </>
      }
    />
  );
  return (
    <>
      <div id='invitation-page'>
        <Page>
          <section className='hero wrap'>
            <div id='hero-card' tabIndex={-1} className='outline-none'>
              {card('h1')}
            </div>
          </section>
          <section id='reply' className='wrap reply-section' aria-label='Reply card'>
            {/* A new key when the link changes, so one card never keeps another's answers. */}
            <ReplyCard key={token} invitation={invitation} access={access} closed={closed} />
          </section>
        </Page>
      </div>
      {opened ? null : (
        <Envelope
          key={token}
          household={invitation.household}
          envelope={envelope}
          card={card('div')}
          target='#hero-card'
        />
      )}
    </>
  );
}

function ReplacedLink() {
  return (
    <Page>
      <div className='wrap page-head'>
        <h1 className='h1'>
          This link has <em className='hot'>been replaced</em>
        </h1>
        <div className='lead stack mt-8 max-w-[36rem]'>
          <p>Please look for a newer email from us, or find your invitation by name.</p>
          <p>
            Still stuck? Write to{' '}
            <a className='link' href={`mailto:${wedding.contactEmail}`}>
              {wedding.contactEmail}
            </a>
            .
          </p>
        </div>
        <Link to='/rsvp' className='btn mt-8'>
          Find your invitation
        </Link>
      </div>
    </Page>
  );
}
