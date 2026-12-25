import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';

// Stands in for `cloudflare:workers` in tests: D1's interface over a fresh
// SQLite database in memory, and an inbox in place of the email service.
let sqlite: DatabaseSync;

export function resetDatabase() {
  sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');
  for (const name of readdirSync('drizzle')
    .filter((n) => /^\d+_/.test(n))
    .sort())
    sqlite.exec(readFileSync(`drizzle/${name}/migration.sql`, 'utf8').replaceAll('--> statement-breakpoint', ''));
}
export const rows = (sql: string, ...values: SQLInputValue[]) =>
  sqlite.prepare(sql).all(...values) as Record<string, any>[];

class Statement {
  constructor(
    private sql: string,
    private values: SQLInputValue[] = []
  ) {}
  bind(...values: unknown[]) {
    return new Statement(
      this.sql,
      values.map((v) => (typeof v === 'boolean' ? Number(v) : (v as SQLInputValue)))
    );
  }
  private query() {
    return sqlite.prepare(this.sql);
  }
  async all() {
    return { success: true, meta: {}, results: this.query().all(...this.values) };
  }
  run() {
    return this.all();
  }
  async raw() {
    const q = this.query();
    q.setReturnArrays(true);
    return q.all(...this.values);
  }
}

type Sent = { to: string; subject: string; html: string; text: string };
export const inbox: Sent[] = [];
export const mailServer: { fail: string | null } = { fail: null };

export const env = {
  DB: {
    prepare: (sql: string) => new Statement(sql),
    async batch(list: Statement[]) {
      sqlite.exec('begin');
      try {
        const out = [];
        for (const s of list) out.push(await s.all());
        sqlite.exec('commit');
        return out;
      } catch (error) {
        sqlite.exec('rollback');
        throw error;
      }
    }
  },
  EMAIL: {
    async send(message: Sent) {
      if (mailServer.fail) return { data: null, error: { code: mailServer.fail, message: 'No' } };
      inbox.push(message);
      return { data: { id: String(inbox.length) }, error: null };
    }
  }
};
