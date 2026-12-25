import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { photos, photoWidths } from '~/config/photos';
import { wedding } from '~/config/wedding';
import { places, stays } from '~/content/places';
import { questions } from '~/content/questions';
import { registry } from '~/content/registry';
import { csvCell, importColumns, parseCsv, readGuestList, toCsv } from '~/lib/csv';
import { calendarFile, events, placeById } from '~/lib/events';
import { allRows, catererCsv, eventCounts, guestsCsv, mealCounts } from '~/lib/guestbook';
import { cardWording } from '~/lib/wording';
import { sampleBook } from '~/lib/sample';
import { daysUntil, deadlineInstant, weddingInstant } from '~/lib/time';

describe('CSV', () => {
  it('turns formulas into text, however they are hidden', () => {
    for (const bad of [
      '=1+1',
      '+1',
      '-1',
      '@SUM(A1)',
      ' =1',
      '\t=1',
      '\r=1',
      '\n=1',
      '\u00a0=1',
      '\ufeff=1',
      '＝1',
      '＋1',
      '－1',
      '＠a',
      '=cmd|"/C calc"!A0'
    ])
      expect(csvCell(bad).replace(/^"/, ''), JSON.stringify(bad)).toMatch(/^'/);
    for (const fine of ['June', 'O’Neil', 'a=b', '7 pm', 'x-ray']) expect(csvCell(fine)).toBe(fine);
  });

  it('protects every column a guest can write in', () => {
    const book = sampleBook(Date.now());
    const h = book.households[0]!;
    Object.assign(h, { name: '=A', song: '=B', message: '+C', email: '@D' });
    Object.assign(h.guests[0]!, { first: '-E', last: '=F', dietary: '=G' });
    for (const text of [guestsCsv(book), catererCsv(book)])
      for (const cell of parseCsv(text).flat()) expect(cell).not.toMatch(/^[=+\-@]/);
  });

  it('reads back what it writes', () => {
    const table = [
      ['a', 'b "c"'],
      ['d, e', 'f\ng'],
      ['', ' h ']
    ];
    expect(parseCsv(toCsv(table))).toEqual(table);
  });

  it('previews an import and holds back whole households with a bad row', () => {
    const line = (...cells: string[]) => cells.join(',');
    const text = [
      line(...importColumns),
      line('Good', 'Ada', 'Hill', 'ada@example.com', '', 'no', 'Supper; Wedding', '1'),
      line('Bad', 'Bo', 'Fox', 'not-an-address', '', '', '', ''),
      line('Bad', 'Cy', 'Fox', '', '', '', '', ''),
      line('', 'Di', 'Lee', '', '', '', '', ''),
      line('Known', 'Ed', 'Orr', '', '', '', '', ''),
      line('Odd', 'Fi', 'Ray', '', 'Neither', 'perhaps', 'Karaoke', 'many')
    ].join('\n');
    const { rows, households, error } = readGuestList(text, { households: ['KNOWN'], guests: 0 });
    expect(error).toBe('');
    expect(households).toMatchObject([{ name: 'Good', plusOnes: 1, guests: [{ events: ['supper', 'ceremony'] }] }]);
    expect(rows.map((r) => r.problems.length)).toEqual([0, 1, 1, 1, 1, 4]);
    expect(readGuestList('Name\nAda', { households: [], guests: 0 }).error).toContain('Household');
    expect(readGuestList(text, { households: [], guests: wedding.limits.guests }).households).toEqual([]);
  });
});

describe('sample guests', () => {
  const book = sampleBook(Date.UTC(2027, 3, 1));
  it('are 42 households with 96 guests, and add up', () => {
    expect(book.households).toHaveLength(42);
    expect(allRows(book)).toHaveLength(96);
    const main = eventCounts(book).find((c) => c.event.meal)!;
    expect(main.invited).toBe(96);
    expect(mealCounts(book)).toMatchObject({ total: main.yes, undecided: 0 });
    expect(mealCounts(book).meals.every((m) => m.count > 0)).toBe(true);
    expect(book.households.every((h) => !h.email || h.email.endsWith('@example.com'))).toBe(true);
  });
});

describe('content', () => {
  it('only points at things that exist', () => {
    for (const e of events) expect(placeById(e.place), e.id).toBeTruthy();
    for (const s of stays) expect(placeById(s.place), s.place).toBeTruthy();
    for (const name of Object.keys(photos))
      expect(
        photoWidths.some((w) => existsSync(`public/photos/${name}-${w}.webp`)),
        name
      ).toBe(true);
    for (const p of Object.values(photos))
      expect(p.alt.length > 10 && p.credit.by && p.credit.license && p.credit.url).toBeTruthy();
    expect([places.length, stays.length, questions.length, registry.length]).toEqual([7, 3, 10, 4]);
  });

  it('keeps wedding time, whatever the visitor’s clock says', () => {
    expect(weddingInstant('2027-09-18', '15:30').toISOString()).toBe('2027-09-18T19:30:00.000Z');
    expect(weddingInstant('2027-01-10', '12:00').toISOString()).toBe('2027-01-10T17:00:00.000Z');
    expect(new Date(deadlineInstant()).toISOString()).toBe('2027-07-17T04:00:00.000Z');
    expect(daysUntil('2027-09-18', Date.parse('2027-09-17T03:59:00Z'))).toBe(2);
    const file = calendarFile([...events], 'https://example.com');
    expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(file).toContain('20270918T193000Z');
    expect(file.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });

  it('has text colors with a contrast of at least 4.5 to 1', () => {
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const contrast = (a: string, b: string) => {
      const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
      return (x! + 0.05) / (y! + 0.05);
    };
    const c = wedding.theme.colors;
    for (const paper of [c.paper, c.sheet, c.butter, c.blush]) expect(contrast(c.ink, paper)).toBeGreaterThan(4.5);
    for (const paper of [c.paper, c.sheet]) {
      expect(contrast(c.ember, paper)).toBeGreaterThan(4.5);
      expect(contrast(c.moss, paper)).toBeGreaterThan(4.5);
      // Persimmon is only for large type, which needs 3 to 1.
      expect(contrast(c.persimmon, paper)).toBeGreaterThan(3);
    }
  });
});

describe('the reply card’s wording', () => {
  const say = (...people: [string, string, boolean?][]) =>
    cardWording(
      people.map(([name, answers, open]) => ({
        name,
        open,
        answers: [...answers].map((a) => (a === 'y' ? 'yes' : a === 'n' ? 'no' : null))
      }))
    ).line;
  it('follows the answers', () => {
    expect(say(['June', '--'], ['Tobias', '--'])).toBe('Will you come?');
    expect(say(['June', 'yy'], ['Tobias', 'yn'])).toBe('Maya and Elliot can’t wait to see you both.');
    expect(say(['June', 'yy'], ['Tobias', 'nn'])).toBe('Maya and Elliot can’t wait to see June, and will miss Tobias.');
    expect(say(['June', 'y'], ['your guest', 'n', true])).toBe('Maya and Elliot can’t wait to see you.');
    expect(say(['June', 'n'], ['Tobias', 'n'], ['your guest', 'n', true])).toBe('We’ll miss you both.');
  });
});
