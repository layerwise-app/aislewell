import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequestUrl } from '@tanstack/react-start/server';
import { wedding } from '~/config/wedding';
import { longDate, plainDate } from './time';

const { first, second } = wedding.couple;

type Site = {
  name: string;
  description: string;
  /**
   * The address search engines should index, like `https://mayaandelliot.com`.
   * Empty uses the address each visitor opened. Set it when a custom domain is
   * connected, so the layerwise.site address isn't indexed as a copy.
   */
  url: string;
  /** Default share image. `pnpm images` draws one for each page. */
  image: string;
  imageAlt: string;
  /** The `content` of Google Search Console's HTML tag, if it's used. */
  googleSiteVerification: string;
};

/** What search engines and link previews read about this site. */
export const site: Site = {
  name: `${first.name} & ${second.name}`,
  description: `${first.name} ${first.surname} and ${second.name} ${second.surname} are getting married on ${longDate(wedding.date)}, ${wedding.place.line}.`,
  url: '',
  image: '/share/home.png',
  imageAlt: `${first.name} & ${second.name}, ${plainDate(wedding.date)}, ${wedding.place.name}`,
  googleSiteVerification: ''
};

/** Public pages in `/sitemap.xml`. Add every page search engines should find. */
export const sitemapPaths: string[] = wedding.switches.hideFromSearch
  ? []
  : ['/', '/weekend', '/story', '/travel', '/questions', '/registry', '/rsvp'];

const requestOrigin = createIsomorphicFn()
  .server(() => getRequestUrl().origin)
  .client(() => window.location.origin);

/** Absolute URL for a path or a `public/` file on this site. */
export function siteUrl(path = '/'): string {
  return new URL(path, site.url || requestOrigin()).toString();
}

/** A household's private link. */
export const personalUrl = (token: string) => siteUrl(`/i/${token}`);
