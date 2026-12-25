// Puts the sample households in the local preview's database, for trying the
// dashboard with real clicks. It only ever opens the file on this computer: a
// published site starts empty.
//
//   pnpm db:seed           add the sample guests to an empty list
//   pnpm db:seed --clear   remove every household, guest, reply and email record
import { randomBytes, randomUUID } from 'node:crypto';
import { load, openLocalDatabase } from './lib/local.mjs';

const db = await openLocalDatabase();
if (process.argv.includes('--clear')) {
  for (const table of ['replies', 'lookups', 'emails', 'guests', 'households', 'attempts'])
    db.exec(`delete from ${table}`);
  console.log('The local guest list is empty.');
} else if (db.prepare('select count(*) as n from households').get().n) {
  console.log('The local guest list already has households. Run `pnpm db:seed --clear` first to start again.');
  process.exitCode = 1;
} else {
  const { sampleBook } = await load('./src/lib/sample.ts');
  const { nameKey } = await load('./src/lib/names.ts');
  const now = Date.now();
  const book = sampleBook(now);
  const home = db.prepare(
    'insert into households (id, name, side, email, token, song, message, replied_at, last_reminded_at, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const person = db.prepare(
    'insert into guests (id, household_id, first, last, name_key, child, plus_one, dietary, position) values (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const reply = db.prepare('insert into replies (guest_id, event_id, answer, meal) values (?, ?, ?, ?)');
  const mail = db.prepare(
    'insert into emails (id, household_id, kind, "to", status, code, created_at) values (?, ?, ?, ?, ?, ?, ?)'
  );
  db.exec('begin');
  for (const h of book.households) {
    const reminded = book.emails.find((e) => e.householdId === h.id && e.kind === 'reminder')?.at ?? null;
    home.run(
      h.id,
      h.name,
      h.side,
      h.email,
      randomBytes(16).toString('hex'),
      h.song,
      h.message,
      h.repliedAt,
      reminded,
      now
    );
    h.guests.forEach((g, i) => {
      person.run(
        g.id,
        h.id,
        g.first,
        g.last,
        nameKey(`${g.first} ${g.last}`),
        Number(g.child),
        Number(g.plusOne),
        g.dietary,
        i
      );
      for (const r of g.replies) reply.run(g.id, r.eventId, r.answer, r.meal);
    });
  }
  for (const e of book.emails) mail.run(randomUUID(), e.householdId, e.kind, e.to, e.status, e.code, e.at);
  db.exec('commit');
  console.log(
    `Added ${book.households.length} households and ${book.households.reduce((n, h) => n + h.guests.length, 0)} guests to the local preview.`
  );
}
db.close();
