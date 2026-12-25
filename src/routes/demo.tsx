import { createFileRoute, notFound, Outlet } from '@tanstack/react-router';
import { DeskShell } from '~/components/desk/desk';
import { wedding } from '~/config/wedding';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/demo')({
  // Built from src/content/sample-guests.ts. The demo has no server functions
  // and never opens the database.
  loader: async () => {
    if (!wedding.switches.demo) throw notFound();
    const { sampleBook } = await import('~/lib/sample');
    return sampleBook(Date.now());
  },
  staleTime: Infinity,
  head: () => seo({ title: 'The couple’s side, with sample guests', noindex: true }),
  component: Demo
});

function Demo() {
  return (
    <DeskShell book={Route.useLoaderData()}>
      <Outlet />
    </DeskShell>
  );
}
