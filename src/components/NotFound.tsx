import { Link } from '@tanstack/react-router';
import pear from '~/illustrations/pear-half.svg?raw';
import { Drawing } from './Drawing';
import { Page } from './Site';

export function NotFound() {
  return (
    <Page>
      <div className='wrap page-head grid items-center gap-10 md:grid-cols-[1fr_16rem]'>
        <div>
          <h1 className='h1'>
            This page <em className='hot'>missed the boat</em>
          </h1>
          <p className='lead mt-8 max-w-[34rem]'>
            There’s nothing at this address. The invitation and everything about the weekend are still where you left
            them.
          </p>
          <Link to='/' className='btn mt-8'>
            Back to the invitation
          </Link>
        </div>
        <Drawing svg={pear} className='w-40 md:w-full' />
      </div>
    </Page>
  );
}
