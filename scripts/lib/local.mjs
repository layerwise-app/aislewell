import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runnerImport } from 'vite';

/** Loads a TypeScript module from src/, following the project's `~` paths. */
export const load = async (file) =>
  (await runnerImport(file, { configFile: false, logLevel: 'error', resolve: { tsconfigPaths: true } })).module;

/** Opens the database the local preview uses. */
export async function openLocalDatabase() {
  const folder = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
  const file = existsSync(folder) && readdirSync(folder).find((n) => n.endsWith('.sqlite') && n !== 'metadata.sqlite');
  if (!file) throw new Error('No local database yet. Run `pnpm db:migrate` first.');
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(join(folder, file));
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
  return db;
}
