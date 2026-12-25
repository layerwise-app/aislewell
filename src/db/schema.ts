import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import type { Side } from '../config/wedding';
import type { EmailKind } from '../lib/types';

// Better Auth tables. After adding an auth plugin, run
// `pnpm run auth:generate --yes`, copy only its new tables and columns from the
// generated `auth-schema.ts` into this section, then delete that file.

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
  image: text('image'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  role: text('role'),
  banned: integer('banned', { mode: 'boolean' }).default(false),
  banReason: text('ban_reason'),
  banExpires: integer('ban_expires', { mode: 'timestamp' })
});

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  impersonatedBy: text('impersonated_by')
});

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: integer('access_token_expires_at', {
    mode: 'timestamp'
  }),
  refreshTokenExpiresAt: integer('refresh_token_expires_at', {
    mode: 'timestamp'
  }),
  scope: text('scope'),
  password: text('password'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull()
});

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date())
});

// The guest list: household > guest > reply per event. Times are milliseconds
// since 1970. After a change, run `pnpm db:generate --name <what_changed>` and
// `pnpm db:migrate`.

export const households = sqliteTable(
  'households',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    side: text('side').$type<Side>().notNull().default('both'),
    email: text('email').notNull().default(''),
    // 128 random bits. Kept readable because the couple copies it any time.
    token: text('token').notNull(),
    song: text('song').notNull().default(''),
    message: text('message').notNull().default(''),
    repliedAt: integer('replied_at'),
    // The last reply card received, so pressing Send twice counts once.
    lastSubmission: text('last_submission'),
    lastRemindedAt: integer('last_reminded_at'),
    revision: integer('revision').notNull().default(0),
    lastEdit: text('last_edit'),
    createdAt: integer('created_at').notNull()
  },
  (t) => [uniqueIndex('households_token_idx').on(t.token)]
);

export const guests = sqliteTable(
  'guests',
  {
    id: text('id').primaryKey(),
    householdId: text('household_id')
      .notNull()
      .references(() => households.id, { onDelete: 'cascade' }),
    first: text('first').notNull().default(''),
    last: text('last').notNull().default(''),
    // The full name without case, accents or extra spaces, for lookups.
    nameKey: text('name_key').notNull().default(''),
    child: integer('child', { mode: 'boolean' }).notNull().default(false),
    plusOne: integer('plus_one', { mode: 'boolean' }).notNull().default(false),
    dietary: text('dietary').notNull().default(''),
    position: integer('position').notNull().default(0)
  },
  (t) => [index('guests_household_idx').on(t.householdId), index('guests_name_key_idx').on(t.nameKey)]
);

// A row exists for each event a guest is invited to; `answer` is null until
// they reply.
export const replies = sqliteTable(
  'replies',
  {
    guestId: text('guest_id')
      .notNull()
      .references(() => guests.id, { onDelete: 'cascade' }),
    eventId: text('event_id').notNull(),
    answer: text('answer').$type<'yes' | 'no'>(),
    meal: text('meal')
  },
  (t) => [primaryKey({ columns: [t.guestId, t.eventId] })]
);

export const emails = sqliteTable(
  'emails',
  {
    id: text('id').primaryKey(),
    householdId: text('household_id').references(() => households.id, {
      onDelete: 'set null'
    }),
    kind: text('kind').$type<EmailKind>().notNull(),
    to: text('to').notNull(),
    status: text('status').$type<'pending' | 'sent' | 'failed'>().notNull(),
    code: text('code'),
    createdAt: integer('created_at').notNull()
  },
  (t) => [index('emails_created_idx').on(t.createdAt), index('emails_household_idx').on(t.householdId)]
);

// A short pass to the reply card, given after finding an invitation by name.
export const lookups = sqliteTable('lookups', {
  id: text('id').primaryKey(),
  householdId: text('household_id')
    .notNull()
    .references(() => households.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at').notNull()
});

// Rate limits. `key` is a keyed hash of the visitor, never an IP address.
export const attempts = sqliteTable(
  'attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    key: text('key').notNull(),
    at: integer('at').notNull()
  },
  (t) => [index('attempts_key_idx').on(t.key, t.at)]
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull()
});
