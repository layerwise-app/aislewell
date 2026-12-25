import { events } from './events';
import { ownerSides, wedding } from './couple';
import { isEmail, nameKey } from './names';
import type { Side } from '~/config/wedding';

/**
 * One CSV cell. Spreadsheets run a cell that starts with = + - or @ (also
 * after spaces, tabs or full-width variants) as a formula, and guests write
 * some of these cells, so those get a leading apostrophe and stay text.
 */
export function csvCell(value: string): string {
  const safe =
    /^[\s\u0000-\u001f\u00a0\ufeff]*[=+\-@\uff1d\uff0b\uff0d\uff20]/.test(value) || /^[\t\r\n]/.test(value)
      ? `'${value}`
      : value;
  return /[",;\r\n\t]|^\s|\s$/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export const toCsv = (rows: string[][]) => `\ufeff${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}\r\n`;

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\ufeff/, '');
  const head = src.slice(0, src.search(/\r|\n|$/));
  const mark = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0]!;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') cell += src[++i];
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === mark) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      rows.push([...row, cell]);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

export type ImportHousehold = {
  name: string;
  side: Side;
  email: string;
  plusOnes: number;
  guests: { first: string; last: string; child: boolean; events: string[] }[];
};
export type ImportRow = { line: number; household: string; name: string; events: string; problems: string[] };
export type ImportPreview = { rows: ImportRow[]; households: ImportHousehold[]; error: string };

export const importColumns = ['Household', 'First name', 'Last name', 'Email', 'Side', 'Child', 'Events', 'Plus-ones'];

const aliases: Record<string, string> = {
  household: 'household',
  family: 'household',
  party: 'household',
  group: 'household',
  'first name': 'first',
  first: 'first',
  'given name': 'first',
  'last name': 'last',
  last: 'last',
  surname: 'last',
  'family name': 'last',
  email: 'email',
  'e-mail': 'email',
  'email address': 'email',
  side: 'side',
  child: 'child',
  children: 'child',
  events: 'events',
  event: 'events',
  'plus-ones': 'plus',
  'plus ones': 'plus',
  'plus one': 'plus',
  'plus-one': 'plus',
  plusones: 'plus'
};

/**
 * Reads a guest list, one guest per row. A household with any bad row is left
 * out whole, so nobody is imported with half their family missing.
 */
export function readGuestList(text: string, existing: { households: string[]; guests: number }): ImportPreview {
  const fail = (error: string): ImportPreview => ({ rows: [], households: [], error });
  if (text.length > 400_000) return fail('That file is too large. Split it and import it in parts.');
  const table = parseCsv(text)
    .map((cells, i) => ({ cells, line: i + 1 }))
    .filter(({ cells }) => cells.some((c) => c.trim()));
  if (!table.length) return fail('That file is empty.');
  const columns = table[0]!.cells.map((h) => aliases[h.trim().toLowerCase()] ?? '');
  const missing = [
    ['household', 'Household'],
    ['first', 'First name'],
    ['last', 'Last name']
  ].filter(([k]) => !columns.includes(k!));
  if (missing.length) return fail(`The first row needs these columns: ${missing.map(([, l]) => l).join(', ')}.`);
  if (table.length - 1 > wedding.limits.guests) return fail(`That file has more than ${wedding.limits.guests} guests.`);

  const taken = new Set(existing.households.map(nameKey));
  const groups = new Map<string, { data: ImportHousehold; rows: ImportRow[]; names: Set<string> }>();
  const rows: ImportRow[] = [];

  for (const { cells, line } of table.slice(1)) {
    const get = (key: string) => (columns.includes(key) ? (cells[columns.indexOf(key)] ?? '').trim() : '');
    const problems: string[] = [];
    const [household, first, last, email] = [get('household'), get('first'), get('last'), get('email')];
    if (!household) problems.push('No household');
    if (!first && !last) problems.push('No name');
    if ([household, first, last].some((v) => v.length > 80)) problems.push('Name is over 80 characters');
    if (email && !isEmail(email)) problems.push(`“${email}” isn’t an email address`);

    const sideText = nameKey(get('side'));
    const side = !sideText
      ? 'both'
      : (Object.keys(ownerSides) as Side[]).find((k) => nameKey(ownerSides[k]) === sideText);
    if (!side) problems.push(`Side should be ${Object.values(ownerSides).join(', ')}`);

    const childText = nameKey(get('child'));
    const child = ['yes', 'y', 'true', '1', 'x', 'child'].includes(childText);
    if (!child && childText && !['no', 'n', 'false', '0', 'adult'].includes(childText))
      problems.push('Child should be yes or no');

    const wanted = get('events')
      .split(/[;,/|+&]/)
      .map(nameKey)
      .filter(Boolean);
    const found = wanted.map((w) => events.find((e) => [e.id, e.name, e.short].some((n) => nameKey(n) === w))?.id);
    const chosen = !wanted.length || wanted.includes('all') ? events.map((e) => e.id) : found;
    const unknown = wanted.filter((w, i) => !found[i] && w !== 'all');
    if (unknown.length) problems.push(`No event called “${unknown.join('”, “')}”`);

    const plusText = get('plus');
    const plusOnes = plusText ? Number(plusText) : 0;
    if (!Number.isInteger(plusOnes) || plusOnes < 0 || plusOnes >= wedding.limits.guestsPerHousehold)
      problems.push('Plus-ones should be a whole number');

    const key = nameKey(household);
    if (household && taken.has(key)) problems.push('This household is already on your list');
    const row: ImportRow = {
      line,
      household,
      name: `${first} ${last}`.trim(),
      events: get('events') || 'All',
      problems
    };
    rows.push(row);
    if (!household) continue;
    const group = groups.get(key) ?? {
      data: { name: household, side: side ?? 'both', email: '', plusOnes: 0, guests: [] },
      rows: [],
      names: new Set<string>()
    };
    groups.set(key, group);
    const person = nameKey(row.name);
    if (person && group.names.has(person)) problems.push('Listed twice in this household');
    group.names.add(person);
    if (email && group.data.email && group.data.email !== email)
      problems.push('This household has two email addresses');
    group.data.email ||= email;
    group.data.plusOnes = Math.max(group.data.plusOnes, plusOnes || 0);
    group.data.guests.push({ first, last, child, events: chosen.filter((e): e is string => !!e) });
    group.rows.push(row);
    if (group.data.guests.length + group.data.plusOnes > wedding.limits.guestsPerHousehold)
      problems.push(`More than ${wedding.limits.guestsPerHousehold} people in this household`);
  }

  const households: ImportHousehold[] = [];
  let guests = existing.guests;
  for (const { data, rows: own } of groups.values()) {
    const size = data.guests.length + data.plusOnes;
    if (own.every((r) => !r.problems.length) && guests + size > wedding.limits.guests)
      own.forEach((r) => r.problems.push(`Goes over your limit of ${wedding.limits.guests} guests`));
    if (own.some((r) => r.problems.length)) {
      own
        .filter((r) => !r.problems.length)
        .forEach((r) => r.problems.push('Held back with the rest of this household'));
    } else {
      guests += size;
      households.push(data);
    }
  }
  return { rows, households, error: '' };
}
