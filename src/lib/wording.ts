import type { Answer } from './types';
import { coupleNames } from './events';
import { listNames } from './names';

type Person = { name: string; answers: Answer[]; /** A place for a guest nobody has named. */ open?: boolean };
const count = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** What the reply card says at the top, given the answers so far. */
export function cardWording(everyone: Person[]): { line: string; note: string; tone: 'open' | 'yes' | 'mixed' | 'no' } {
  // Leaving a plus-one at home isn’t missing anybody.
  const people = everyone.filter((p) => !p.open || !p.answers.every((a) => a === 'no'));
  const blanks = people.flatMap((p) => p.answers).filter((a) => a === null).length;
  const total = people.reduce((n, p) => n + p.answers.length, 0);
  const coming = people.filter((p) => p.answers.includes('yes'));
  const missing = people.filter((p) => p.answers.length > 0 && p.answers.every((a) => a === 'no'));

  if (blanks === total) return { line: 'Will you come?', note: 'Tap an answer beside each name.', tone: 'open' };

  const left = blanks ? `${blanks} ${blanks === 1 ? 'answer' : 'answers'} to go.` : 'That’s everyone. Thank you.';
  if (blanks === 0 && coming.length === 0)
    return {
      line:
        people.length === 1 ? 'We’ll miss you.' : people.length === 2 ? 'We’ll miss you both.' : 'We’ll miss you all.',
      note: 'Thank you for telling us. We’ll save you a pear.',
      tone: 'no'
    };
  if (coming.length === 0)
    return { line: `We’ll miss ${listNames(missing.map((p) => p.name))}.`, note: left, tone: 'mixed' };

  const greeting = `${coupleNames} can’t wait to see `;
  if (blanks === 0 && coming.length === people.length) {
    const who =
      people.length === 1
        ? 'you'
        : people.length === 2
          ? 'you both'
          : `all ${count[people.length] ?? people.length} of you`;
    return { line: `${greeting}${who}.`, note: left, tone: 'yes' };
  }
  const line = `${greeting}${listNames(coming.map((p) => p.name))}`;
  return missing.length && blanks === 0
    ? { line: `${line}, and will miss ${listNames(missing.map((p) => p.name))}.`, note: left, tone: 'mixed' }
    : { line: `${line}.`, note: left, tone: 'mixed' };
}
