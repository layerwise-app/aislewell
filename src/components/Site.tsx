import { Link } from '@tanstack/react-router';
import { type ReactNode, useRef } from 'react';
import { wedding } from '~/config/wedding';
import { cn } from '~/lib/utils';

const pages = [
  { to: '/weekend', label: 'Weekend' },
  { to: '/story', label: 'Story' },
  { to: '/travel', label: 'Travel' },
  { to: '/questions', label: 'Questions' },
  { to: '/registry', label: 'Registry' }
] as const;

const { first, second } = wedding.couple;

export function Monogram() {
  return (
    <Link to='/' className='monogram' aria-label={`${first.name} and ${second.name}, home`}>
      {first.name} <em className='hot'>&amp;</em> {second.name}
    </Link>
  );
}

function Masthead() {
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  return (
    <header className='masthead wrap'>
      <Monogram />
      <nav className='nav' aria-label='Pages'>
        {pages.map((page) => (
          <Link key={page.to} to={page.to}>
            {page.label}
          </Link>
        ))}
        <Link to='/rsvp' className='btn'>
          RSVP
        </Link>
      </nav>
      <button type='button' className='menu-button' aria-haspopup='dialog' onClick={() => menu.current?.showModal()}>
        Menu
      </button>
      <dialog ref={menu} className='menu' aria-label='Pages'>
        <div className='flex items-center justify-between'>
          <span className='monogram' aria-hidden='true'>
            {first.name} <em>&amp;</em> {second.name}
          </span>
          <button type='button' className='menu-button' onClick={close}>
            Close
          </button>
        </div>
        <ul className='mt-10'>
          {[...pages, { to: '/rsvp', label: 'RSVP' } as const].map((page) => (
            <li key={page.to}>
              <Link to={page.to} onClick={close}>
                {page.label}
              </Link>
            </li>
          ))}
        </ul>
      </dialog>
    </header>
  );
}

function Footer() {
  return (
    <footer className='footer'>
      <div className='wrap footer-grid'>
        <div className='small'>
          <p className='h3'>
            See you on the <em className='hot'>boat.</em>
          </p>
          <p className='mt-3'>
            Anything we haven’t answered? Write to{' '}
            <a className='link' href={`mailto:${wedding.contactEmail}`}>
              {wedding.contactEmail}
            </a>
          </p>
          {wedding.switches.demo ? (
            <p className='mt-1 soft'>
              Planning your own?{' '}
              <Link to='/demo' className='link'>
                See the couple’s side of this site
              </Link>
            </p>
          ) : null}
        </div>
        <a href='https://layerwise.app' target='_blank' rel='noopener' className='block w-fit'>
          <img
            src='https://layerwise.app/powered-by.png'
            alt='Powered by Layerwise'
            width={174}
            height={28}
            loading='lazy'
          />
        </a>
      </div>
    </footer>
  );
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <>
      <a href='#content' className='btn skip-link'>
        Skip to the page
      </a>
      <Masthead />
      <main id='content' tabIndex={-1} className={cn('outline-none', className)}>
        {children}
      </main>
      <Footer />
    </>
  );
}
