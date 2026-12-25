import { createFileRoute } from '@tanstack/react-router';
import { Invitations, invitationSearch } from '~/components/desk/Invitations';

export const Route = createFileRoute('/dashboard/invitations')({
  validateSearch: invitationSearch,
  component: InvitationsPage
});

function InvitationsPage() {
  return <Invitations show={Route.useSearch().show} />;
}
