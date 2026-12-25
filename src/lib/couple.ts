import { type Side, wedding } from '~/config/wedding';

export { wedding };

/** What each side of the family is called in the dashboard. */
export const ownerSides: Record<Side, string> = {
  first: wedding.couple.first.name,
  second: wedding.couple.second.name,
  both: 'Both'
};
