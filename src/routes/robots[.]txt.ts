import { createFileRoute } from '@tanstack/react-router';
import { wedding } from '~/config/wedding';
import { siteUrl } from '~/lib/site';

// Signed-in pages and the API stay out of search. Public pages that shouldn't
// show in results, like sign-in, use `seo({ noindex: true })` instead.
export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: () =>
        new Response(
          [
            'User-agent: *',
            // A hidden site stays crawlable so that search engines can read the
            // noindex tag on each page; blocking them here would hide the tag.
            'Disallow: /api/',
            ...(wedding.switches.hideFromSearch ? [] : ['Disallow: /dashboard']),
            '',
            `Sitemap: ${siteUrl('/sitemap.xml')}`,
            ''
          ].join('\n'),
          { headers: { 'content-type': 'text/plain; charset=utf-8' } }
        )
    }
  }
});
