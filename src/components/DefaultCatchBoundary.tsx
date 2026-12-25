import { type ErrorComponentProps, Link, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { wedding } from '~/config/wedding';

export function DefaultCatchBoundary({ error }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);
  return (
    <main className='wrap page-head'>
      <h1 className='h1'>
        Something <em className='hot'>slipped</em>
      </h1>
      <p className='lead mt-8 max-w-[34rem]'>
        This page didn’t load. Try it again, and if it keeps happening, write to{' '}
        <a className='link' href={`mailto:${wedding.contactEmail}`}>
          {wedding.contactEmail}
        </a>
        .
      </p>
      <div className='mt-8 flex flex-wrap gap-4'>
        <button type='button' className='btn' onClick={() => router.invalidate()}>
          Try again
        </button>
        <Link to='/' className='btn btn-line'>
          Back to the invitation
        </Link>
      </div>
    </main>
  );
}
