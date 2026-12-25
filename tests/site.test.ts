import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { convertV4MiniflareOptions, Miniflare, Response as WorkerResponse } from 'miniflare';
import { toJSONAsync } from 'seroval';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ownerEmails, wedding } from '~/config/wedding';

// Runs the built site, the same files that get published, and talks to it the
// way a stranger with a terminal would. `pnpm test` builds it first.
const origin = 'https://aislewell.test';
const root = resolve('dist/server');
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(join(dir, f.name)) : f.name.endsWith('.js') ? [join(dir, f.name)] : []
  );
const source = files(root)
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');

type Fn = { id: string; name: string; file: string };
const functions: Fn[] = [
  ...source.matchAll(/createServerRpc\(\{\s*id: "(\w+)",\s*name: "(\w+)",\s*filename: "([^"]+)"/g)
].map(([, id, name, file]) => ({ id: id!, name: name!, file: file! }));
const dashboard = functions.filter((f) => f.file.endsWith('dashboard.functions.ts') && f.name !== 'whoIsSignedIn');

const inputs: Record<string, unknown> = {
  getGuestBook: undefined,
  saveHouseholdFn: {
    id: null,
    revision: 0,
    name: 'Intruder',
    side: 'both',
    email: '',
    song: '',
    message: '',
    guests: [
      {
        id: null,
        first: 'In',
        last: 'Truder',
        child: false,
        plusOne: false,
        dietary: '',
        replies: [{ eventId: 'ceremony', answer: null, meal: null }]
      }
    ]
  },
  deleteHouseholdFn: { id: 'h1' },
  replaceLinkFn: { id: 'h1' },
  importGuestListFn: { text: 'Household,First name,Last name\nIntruder,In,Truder' },
  sendInvitationsFn: { ids: ['h1'] },
  sendRemindersFn: { ids: ['h1'] }
};

let site: Miniflare;
let db: Awaited<ReturnType<Miniflare['getD1Database']>>;
const codes: { email: string; otp: string }[] = [];

const get = (path: string, headers: Record<string, string> = {}) =>
  site.dispatchFetch(origin + path, { headers, redirect: 'manual' });
async function call(fn: Fn, data: unknown, headers: Record<string, string> = {}) {
  const read = fn.name === 'getGuestBook';
  const payload = JSON.stringify(await toJSONAsync(data === undefined ? {} : { data }));
  return site.dispatchFetch(`${origin}/_serverFn/${fn.id}${read ? `?payload=${encodeURIComponent(payload)}` : ''}`, {
    method: read ? 'GET' : 'POST',
    headers: {
      'x-tsr-serverFn': 'true',
      accept: 'application/json',
      origin,
      'sec-fetch-site': 'same-origin',
      ...(read ? {} : { 'content-type': 'application/json' }),
      ...headers
    },
    ...(read ? {} : { body: payload })
  });
}
const post = (path: string, body: unknown, ip = '198.51.100.1') =>
  site.dispatchFetch(`${origin}/api/auth${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, 'cf-connecting-ip': ip },
    body: JSON.stringify(body)
  });

async function signIn(email: string) {
  await post('/email-otp/send-verification-otp', { email, type: 'sign-in' });
  const response = await post('/sign-in/email-otp', { email, otp: codes.at(-1)?.otp });
  return response.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
}

const tables = [
  'households',
  'guests',
  'replies',
  'emails',
  'lookups',
  'attempts',
  'settings',
  'user',
  'session',
  'account',
  'verification'
];
const everything = async () =>
  JSON.stringify(await Promise.all(tables.map(async (t) => (await db.prepare(`select * from "${t}"`).all()).results)));

beforeAll(async () => {
  site = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: 'site',
          modules: [join(root, 'index.js'), ...files(root).filter((f) => f !== join(root, 'index.js'))].map((path) => ({
            type: 'ESModule' as const,
            path
          })),
          modulesRoot: root,
          compatibilityDate: '2026-04-27',
          compatibilityFlags: ['nodejs_compat'],
          d1Databases: ['DB'],
          bindings: {
            BETTER_AUTH_URL: '',
            BETTER_AUTH_SECRET: 'only-for-this-test-0123456789abcdef',
            AUTH_EMAIL_URL: 'https://codes.test/'
          },
          serviceBindings: { EMAIL: { name: 'mail', entrypoint: 'ProjectEmail' }, STORAGE: 'mail' },
          outboundService: async (request: { json: () => Promise<unknown> }) => {
            codes.push((await request.json()) as (typeof codes)[number]);
            return new WorkerResponse('{}');
          }
        },
        {
          name: 'mail',
          modules: true,
          compatibilityDate: '2026-04-27',
          script: `import { WorkerEntrypoint } from 'cloudflare:workers';
          export class ProjectEmail extends WorkerEntrypoint { send() { return { data: { id: '1' }, error: null }; } }
          export default { fetch: () => new Response() };`
        }
      ]
    } as Parameters<typeof convertV4MiniflareOptions>[0])
  );
  db = await site.getD1Database('DB', 'site');
  for (const name of readdirSync('drizzle')
    .filter((n) => /^\d+_/.test(n))
    .sort())
    for (const statement of readFileSync(`drizzle/${name}/migration.sql`, 'utf8').split('--> statement-breakpoint'))
      await db.prepare(statement).run();
  await db.batch([
    db.prepare(
      `insert into households (id, name, side, email, token, created_at) values ('h1', 'The Private family', 'both', 'private@example.com', '${'ab'.repeat(16)}', 1)`
    ),
    db.prepare(
      `insert into guests (id, household_id, first, last, name_key) values ('g1', 'h1', 'Pat', 'Private', 'pat private')`
    ),
    db.prepare(`insert into replies (guest_id, event_id) values ('g1', 'ceremony')`)
  ]);
}, 30_000);
afterAll(() => site?.dispose());

describe('the dashboard', () => {
  it('has its functions listed here', () => {
    expect(dashboard.map((f) => f.name).sort()).toEqual(Object.keys(inputs).sort());
  });

  const refuses = async (headers: Record<string, string>) => {
    const before = await everything();
    for (const fn of dashboard) {
      const response = await call(fn, inputs[fn.name], headers);
      const text = await response.text();
      expect(response.status, fn.name).toBe(403);
      expect(text, fn.name).not.toMatch(/Private|private@|abab/);
    }
    for (const path of [
      '/dashboard',
      '/dashboard/guests',
      '/dashboard/guests?household=h1',
      '/dashboard/invitations'
    ]) {
      const response = await get(path, headers);
      expect([301, 302, 307], path).toContain(response.status);
      expect(response.headers.get('location'), path).toContain('/sign-in');
      expect(await response.text(), path).not.toMatch(/Private|private@|abab/);
    }
    expect(await everything()).toBe(before);
  };

  it('gives strangers nothing', () => refuses({}));

  it('works for an owner, and stops the moment they are no longer one', async () => {
    const cookie = await signIn(ownerEmails[0]!);
    const page = await get('/dashboard/guests', { cookie });
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('The Private family');
    expect(
      (
        await call(
          dashboard.find((f) => f.name === 'getGuestBook')!,
          undefined,
          { cookie }
        )
      ).status
    ).toBe(200);
    // The same valid session, now belonging to an address that isn't listed.
    await db.prepare(`update user set email = 'stranger@example.com', role = 'admin'`).run();
    await refuses({ cookie });
    await db.prepare('delete from session').run();
    await db.prepare('delete from user').run();
  });

  it('refuses requests sent from another site', async () => {
    const response = await call(dashboard[0]!, inputs[dashboard[0]!.name], {
      origin: 'https://evil.test',
      'sec-fetch-site': 'cross-site'
    });
    expect(response.status).toBe(403);
  });
});

describe('signing in', () => {
  it('sends codes only to the couple, and says the same to everyone', async () => {
    codes.length = 0;
    const answers = [];
    for (const email of [ownerEmails[0]!, 'stranger@example.com']) {
      const r = await post('/email-otp/send-verification-otp', { email, type: 'sign-in' }, '198.51.100.2');
      answers.push([r.status, await r.text()]);
    }
    expect(answers[0]).toEqual(answers[1]);
    expect(codes.map((c) => c.email)).toEqual([ownerEmails[0]]);
  });

  it('has no way to sign up', async () => {
    for (const path of ['/sign-up', '/sign-in/otp', '/forgot-password'])
      expect((await get(path)).status, path).toBe(404);
    const body = { email: 'stranger@example.com', password: 'long-enough-password', name: 'Stranger' };
    for (const path of ['/sign-up/email', '/sign-in/email'])
      expect((await post(path, body)).status, path).toBeGreaterThanOrEqual(400);
    expect(
      (await db.prepare(`select count(*) as n from user where email = 'stranger@example.com'`).first<{ n: number }>())!
        .n
    ).toBe(0);
  });

  it('keeps the owners’ addresses out of the browser', () => {
    const client = files(resolve('dist/client'))
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    for (const email of ownerEmails) expect(client).not.toContain(email);
  });
});

describe('the demo', () => {
  it('shows every screen without writing anything', async () => {
    const before = await everything();
    for (const path of [
      '/demo',
      '/demo/guests',
      '/demo/guests?household=sample-3',
      '/demo/guests?import=true',
      '/demo/invitations',
      '/demo/invitations?show=owes',
      '/i/sample'
    ]) {
      const response = await get(path);
      expect(response.status, path).toBe(200);
      const html = await response.text();
      expect(html, path).toContain('noindex');
      expect(html, path).not.toContain('Private');
    }
    expect(await everything()).toBe(before);
  });
});

describe('looking up a name', () => {
  it('stops after its limit', async () => {
    const find = functions.find((f) => f.name === 'findInvitation')!;
    const statuses: string[] = [];
    for (let i = 0; i <= wedding.limits.lookupsPerHour; i++) {
      const text = await (
        await call(find, { first: 'No', last: `Body ${i}`, website: '' }, { 'cf-connecting-ip': '203.0.113.7' })
      ).text();
      statuses.push(/"slow"/.test(text) ? 'slow' : /"none"/.test(text) ? 'none' : text);
    }
    expect(statuses).toEqual([...Array(wedding.limits.lookupsPerHour).fill('none'), 'slow']);
    // The right name gets no further once the limit is reached.
    expect(
      await (
        await call(find, { first: 'Pat', last: 'Private', website: '' }, { 'cf-connecting-ip': '203.0.113.7' })
      ).text()
    ).toMatch(/"slow"/);
  });
});

describe('public pages', () => {
  it('each have a title, a description and a share image of their own', async () => {
    const seen = new Set<string>();
    for (const path of ['/', '/weekend', '/story', '/travel', '/questions', '/registry', '/rsvp']) {
      const response = await get(path);
      expect(response.status, path).toBe(200);
      const html = await response.text();
      const pick = (pattern: RegExp) => html.match(pattern)?.[1] ?? '';
      const title = pick(/<title>([^<]+)/);
      const description = pick(/name="description" content="([^"]+)/);
      const image = pick(/property="og:image" content="https:\/\/aislewell\.test([^"]+)/);
      for (const value of [title, description, image]) {
        expect(value, path).toBeTruthy();
        expect(seen.has(value), `${path}: ${value}`).toBe(false);
        seen.add(value);
      }
      expect(existsSync(`public${image}`), image).toBe(true);
      expect(html.match(/<h1/g), path).toHaveLength(1);
      expect(html, path).toContain('https://layerwise.app/powered-by.png');
      expect(html.includes('content="noindex"'), path).toBe(wedding.switches.hideFromSearch);
    }
    expect(await (await get('/')).text()).toContain('"@type":"Event"');
  });

  it('hide private pages from search', async () => {
    for (const path of ['/i/sample', `/i/${'ab'.repeat(16)}`, '/sign-in', '/demo'])
      expect(await (await get(path)).text(), path).toContain('content="noindex"');
    const robots = await (await get('/robots.txt')).text();
    expect(robots).toContain('/dashboard');
    expect(await (await get('/sitemap.xml')).text()).not.toMatch(/dashboard|demo|sign-in|\/i\//);
  });
});
