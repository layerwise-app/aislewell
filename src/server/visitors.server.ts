import { sql } from 'drizzle-orm';
import { db } from '~/db';
import { attempts, settings } from '~/db/schema';

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes as ArrayBuffer), (b) => b.toString(16).padStart(2, '0')).join('');

/** 128 random bits, written so they survive being copied out of an email. */
export function randomToken(): string {
  return hex(crypto.getRandomValues(new Uint8Array(16)));
}

export async function sha256(value: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

// A secret made once per site. Without it, a hash of an IP address could be
// undone by trying every address.
async function visitorSecret(): Promise<string> {
  await db.insert(settings).values({ key: 'visitor_secret', value: randomToken() }).onConflictDoNothing();
  const [row] = await db
    .select({ value: settings.value })
    .from(settings)
    .where(sql`${settings.key} = 'visitor_secret'`);
  return row!.value;
}

/** Cloudflare sets this header itself, so visitors can't choose it. */
function address(headers: Headers): string {
  const ip = headers.get('cf-connecting-ip') ?? 'local';
  // One home usually has a whole /64 of IPv6 addresses.
  return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
}

/**
 * Counts one try and says whether it is allowed: at most `limit` in any
 * `windowMs`. Counting and adding is one statement, so tries sent at the same
 * moment can't slip past.
 */
export async function allowTry(
  headers: Headers,
  name: string,
  limit: number,
  windowMs = 3_600_000,
  now = Date.now()
): Promise<boolean> {
  const key = await sha256(`${await visitorSecret()}:${name}:${address(headers)}`);
  await db.delete(attempts).where(sql`${attempts.at} < ${now - 86_400_000}`);
  const added = await db.all(sql`
    insert into attempts (key, at) select ${key}, ${now}
    where (select count(*) from attempts where key = ${key} and at > ${now - windowMs}) < ${limit}
    returning id`);
  return added.length === 1;
}
