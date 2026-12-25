import { cn } from '~/lib/utils';

/**
 * One of the ink drawings in src/illustrations, imported with `?raw`. They sit
 * in the page itself so that they can use the theme's colours.
 */
export function Drawing({ svg, className }: { svg: string; className?: string }) {
  return <span className={cn('drawing', className)} dangerouslySetInnerHTML={{ __html: svg }} />;
}
