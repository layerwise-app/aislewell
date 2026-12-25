import { createFileRoute, Outlet, redirect, useRouter } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMemo } from 'react';
import { type DeskActions, DeskShell } from '~/components/desk/desk';
import { signOut } from '~/lib/auth-client';
import {
  deleteHouseholdFn,
  getGuestBook,
  importGuestListFn,
  replaceLinkFn,
  saveHouseholdFn,
  sendInvitationsFn,
  sendRemindersFn,
  whoIsSignedIn
} from '~/server/dashboard.functions';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/dashboard')({
  // This only decides which page to show. Every server function checks again.
  beforeLoad: async ({ cause }) => {
    // Moving between dashboard screens, or opening a household, needs no wait.
    if (cause !== 'stay' && !(await whoIsSignedIn())) throw redirect({ to: '/sign-in' });
  },
  loader: async () => {
    try {
      return await getGuestBook();
    } catch (error) {
      // Signed out in another tab, perhaps.
      if (!(await whoIsSignedIn())) throw redirect({ to: '/sign-in' });
      throw error;
    }
  },
  head: () => seo({ title: 'Your guest list', noindex: true }),
  component: Dashboard
});

function Dashboard() {
  const book = Route.useLoaderData();
  const router = useRouter();
  const save = useServerFn(saveHouseholdFn);
  const remove = useServerFn(deleteHouseholdFn);
  const replaceLink = useServerFn(replaceLinkFn);
  const importList = useServerFn(importGuestListFn);
  const invite = useServerFn(sendInvitationsFn);
  const remind = useServerFn(sendRemindersFn);
  const actions = useMemo<DeskActions>(
    () => ({
      save: (data) => save({ data }),
      remove: (id) => remove({ data: { id } }),
      replaceLink: (id) => replaceLink({ data: { id } }),
      importList: (text) => importList({ data: { text } }),
      invite: (ids) => invite({ data: { ids } }),
      remind: (ids) => remind({ data: { ids } }),
      refresh: () => router.invalidate(),
      signOut: async () => {
        await signOut();
        window.location.assign('/');
      }
    }),
    [save, remove, replaceLink, importList, invite, remind, router]
  );
  return (
    <DeskShell book={book} actions={actions}>
      <Outlet />
    </DeskShell>
  );
}
