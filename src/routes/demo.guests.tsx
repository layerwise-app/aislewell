import { createFileRoute } from '@tanstack/react-router';
import { Guests, guestSearch } from '~/components/desk/Guests';

export const Route = createFileRoute('/demo/guests')({
  validateSearch: guestSearch,
  component: GuestsPage
});

function GuestsPage() {
  return <Guests search={Route.useSearch()} />;
}
