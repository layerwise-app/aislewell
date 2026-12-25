import { createFileRoute } from '@tanstack/react-router';
import { Overview } from '~/components/desk/Overview';

export const Route = createFileRoute('/dashboard/')({ component: Overview });
