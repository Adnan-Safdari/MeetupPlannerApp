import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { createHash } from "crypto";
import { Pool } from "pg";
import type { MeetEvent, Participant } from "./types";

/**
 * Tiny storage layer.
 * - DATABASE_URL set -> Postgres (e.g. Neon). One table, each event stored as JSONB.
 * - otherwise        -> a JSON file in ./.data (local dev only).
 */

/** What we store. `secretHash` never leaves the server. */
export type StoredParticipant = Participant & { secretHash: string };
export type StoredEvent = Omit<MeetEvent, "participants"> & { participants: StoredParticipant[] };

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const hashSecret = (s: string) => createHash("sha256").update(s).digest("hex");

/** Strip secrets before sending to a browser (explicit allow-list so nothing server-only can leak). */
export function toPublic(ev: StoredEvent): MeetEvent {
  return {
    ...ev,
    participants: ev.participants.map(({ id, name, days, updatedAt }) => ({ id, name, days, updatedAt })),
  };
}

// ---------- Postgres ----------

const url = process.env.DATABASE_URL;
let pool: Pool | null = null;
let ready: Promise<unknown> | null = null;

async function pg() {
  if (!pool) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url!);
    pool = new Pool({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false }, max: 5 });
    ready = pool.query(
      "CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, data JSONB NOT NULL, created_at TIMESTAMPTZ DEFAULT now())"
    );
  }
  await ready;
  return pool;
}

// ---------- JSON file (dev) ----------

const FILE = path.join(process.cwd(), ".data", "events.json");
let fileLock: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<Record<string, StoredEvent>> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}

/** Serialize file writes so concurrent requests don't clobber each other. */
function withFile<T>(fn: (all: Record<string, StoredEvent>) => T | Promise<T>): Promise<T> {
  const run = fileLock.then(async () => {
    const all = await readFile();
    const out = await fn(all);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(all, null, 2));
    return out;
  });
  fileLock = run.catch(() => {});
  return run;
}

// ---------- API ----------

export async function getEvent(id: string): Promise<StoredEvent | null> {
  if (url) {
    const r = await (await pg()).query("SELECT data FROM events WHERE id = $1", [id]);
    return r.rows[0]?.data ?? null;
  }
  return (await readFile())[id] ?? null;
}

export async function createEvent(ev: StoredEvent) {
  if (url) {
    await (await pg()).query("INSERT INTO events (id, data) VALUES ($1, $2)", [ev.id, ev]);
    return;
  }
  await withFile((all) => {
    all[ev.id] = ev;
  });
}

/**
 * Atomic read-modify-write so two friends saving at once don't clobber each other.
 * `fn` may throw an HttpError to abort without saving.
 */
export async function updateEvent(id: string, fn: (ev: StoredEvent) => StoredEvent): Promise<StoredEvent | null> {
  if (url) {
    const client = await (await pg()).connect();
    try {
      await client.query("BEGIN");
      const r = await client.query("SELECT data FROM events WHERE id = $1 FOR UPDATE", [id]);
      if (!r.rows[0]) {
        await client.query("ROLLBACK");
        return null;
      }
      const next = fn(r.rows[0].data);
      await client.query("UPDATE events SET data = $2 WHERE id = $1", [id, next]);
      await client.query("COMMIT");
      return next;
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  }
  return withFile((all) => {
    if (!all[id]) return null;
    all[id] = fn(all[id]);
    return all[id];
  });
}
