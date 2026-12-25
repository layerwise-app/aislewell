/// <reference types="vite/client" />
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { DefaultCatchBoundary } from '~/components/DefaultCatchBoundary';
import { NotFound } from '~/components/NotFound';
import { wedding } from '~/config/wedding';
import { site } from '~/lib/site';
import { fontPreloads, themeCss } from '~/lib/theme';
import { seo } from '~/utils/seo';
import appCss from '~/styles/app.css?url';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Site-wide defaults; each page's `seo()` overrides tags with the same name.
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: wedding.theme.colors.paper },
      ...(site.googleSiteVerification
        ? [{ name: 'google-site-verification', content: site.googleSiteVerification }]
        : []),
      ...seo({ title: site.name, description: site.description }).meta
    ],
    links: [
      ...fontPreloads.map((href) => ({
        rel: 'preload',
        href,
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous' as const
      })),
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', href: '/logo.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/site.webmanifest' }
    ]
  }),
  errorComponent: (props) => (
    <Document>
      <DefaultCatchBoundary {...props} />
    </Document>
  ),
  notFoundComponent: () => <NotFound />,
  component: () => (
    <Document>
      <Outlet />
    </Document>
  )
});

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang='en'>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
