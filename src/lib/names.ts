/** Folds case, accents and extra spaces, so `  ZOË  o’Neil` finds `Zoe O'Neil`. */
export const nameKey = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/ß/g, 'ss')
    .replace(/[øØ]/g, 'o')
    .replace(/[łŁ]/g, 'l')
    .replace(/[đĐ]/g, 'd')
    .replace(/[æÆ]/g, 'ae')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export const fullName = (g: { first: string; last: string }) => `${g.first} ${g.last}`.trim();
export const guestName = (g: { first: string; last: string; plusOne: boolean }) =>
  fullName(g) || (g.plusOne ? 'Guest' : 'Unnamed');

export function listNames(names: string[]): string {
  if (names.length < 3) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}
export const isEmail = (v: string) =>
  v.length <= 254 && /^[^\s@<>",;:\\()[\]]+@[^\s@<>",;:\\()[\]]+\.[a-z0-9-]{2,}$/i.test(v);
