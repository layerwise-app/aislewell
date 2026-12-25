import { Link } from '@tanstack/react-router';
import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';
import { Monogram } from '~/components/Site';
import type { HouseholdInput, SaveResult } from '~/server/households.server';
import type { SendOutcome } from '~/server/mail.server';
import type { GuestBook } from '~/lib/types';

/** Everything that changes something. The demo has none of these. */
export type DeskActions = {
  save: (household: HouseholdInput) => Promise<SaveResult>;
  remove: (id: string) => Promise<unknown>;
  replaceLink: (id: string) => Promise<{ token: string | null }>;
  importList: (text: string) => Promise<{ households: number; guests: number; error: string }>;
  invite: (ids: string[]) => Promise<SendOutcome[]>;
  remind: (ids: string[]) => Promise<SendOutcome[]>;
  /** Reads the guest book again after a change. */
  refresh: () => Promise<unknown>;
  signOut: () => Promise<unknown>;
};

type Desk = { book: GuestBook; actions?: DeskActions };
const DeskContext = createContext<Desk | null>(null);
export const useDesk = () => useContext(DeskContext)!;

export const paths = (actions?: DeskActions) =>
  actions
    ? ({ home: '/dashboard', guests: '/dashboard/guests', invitations: '/dashboard/invitations' } as const)
    : ({ home: '/demo', guests: '/demo/guests', invitations: '/demo/invitations' } as const);

export const demoNote = 'This is the demo, so nothing can be changed.';

/** The couple's side of the site, at /dashboard and, with sample guests, /demo. */
export function DeskShell({ book, actions, children }: Desk & { children: ReactNode }) {
  const to = paths(actions);
  return (
    <DeskContext value={{ book, actions }}>
      <a href='#content' className='btn skip-link'>
        Skip to the page
      </a>
      {actions ? null : (
        <p className='demo-bar'>
          The couple’s side, with sample guests. Look anywhere; nothing is saved.{' '}
          <Link to='/' className='link'>
            Back to the wedding site
          </Link>
        </p>
      )}
      <header className='desk-head'>
        <Monogram />
        <nav aria-label='Dashboard' className='desk-nav'>
          <Link to={to.home} activeOptions={{ exact: true }}>
            Overview
          </Link>
          <Link to={to.guests}>Guests</Link>
          <Link to={to.invitations}>Invitations</Link>
        </nav>
        <div className='desk-side'>
          <a href='https://layerwise.app' target='_blank' rel='noopener'>
            Powered by Layerwise
          </a>
          {actions ? (
            <button type='button' className='link' onClick={() => actions.signOut()}>
              Sign out
            </button>
          ) : null}
        </div>
      </header>
      <main id='content' tabIndex={-1} className='desk outline-none'>
        {children}
      </main>
    </DeskContext>
  );
}

/** A dialog that opens on mount. Escape and the backdrop close it. */
export function Panel({
  title,
  onClose,
  children,
  side = false
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  side?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector('h2')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={side ? 'panel is-side' : 'panel'}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className='panel-in'>
        <div className='panel-head'>
          <h2 className='h3 outline-none' tabIndex={-1}>
            {title}
          </h2>
          <button type='button' className='link' onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const downloadCsv = (name: string, text: string) => download(name, text, 'text/csv;charset=utf-8');
