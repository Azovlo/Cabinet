import fs from 'node:fs/promises';
import path from 'node:path';
import { buildSeed, DB_VERSION } from './seed';
import type { DB } from './types';

const DATA_DIR = process.env.CABINET_DATA_DIR ?? path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let cache: DB | null = null;
let cacheStamp = '';
let loading: Promise<DB> | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

/** File fingerprint: server actions and page renders run in separate module
 *  instances, so the in-memory cache must be invalidated when the file changes. */
async function stamp(): Promise<string> {
  try {
    const stat = await fs.stat(DB_FILE);
    return `${stat.mtimeMs}:${stat.size}`;
  } catch {
    return '';
  }
}

async function persist(db: DB) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmp, DB_FILE);
  cacheStamp = await stamp();
}

function normalize(db: DB): DB {
  return {
    ...db,
    version: DB_VERSION,
    services: db.services ?? [],
    appointments: db.appointments ?? [],
    tasks: db.tasks ?? [],
    documents: db.documents ?? [],
    interactions: db.interactions ?? [],
    transactions: (db.transactions ?? []).map((txn) => ({ ...txn, appointmentId: txn.appointmentId ?? null })),
    broadcasts: db.broadcasts ?? [],
    broadcastRecipients: db.broadcastRecipients ?? [],
    whatsapp: db.whatsapp ?? { signature: '', quietFrom: 21, quietTo: 9, throttleMs: 1500 },
    clients: (db.clients ?? []).map((client) => ({
      ...client,
      tags: client.tags ?? [],
      telegram: client.telegram ?? '',
      birthDate: client.birthDate ?? '',
      source: client.source ?? 'other',
      note: client.note ?? '',
      whatsappOptOut: client.whatsappOptOut ?? false,
    })),
  };
}

export async function readDb(): Promise<DB> {
  if (loading) return loading;

  const current = await stamp();
  if (cache && current && current === cacheStamp) return cache;

  const task = (async () => {
    try {
      if (!current) {
        const seeded = buildSeed();
        cache = seeded;
        await persist(seeded);
        return seeded;
      }
      const parsed = JSON.parse(await fs.readFile(DB_FILE, 'utf8')) as DB;
      if (parsed.version !== DB_VERSION) {
        // Schema changed: rebuild the demo store instead of migrating mock data.
        const seeded = buildSeed();
        cache = seeded;
        await persist(seeded);
        return seeded;
      }
      cache = normalize(parsed);
      cacheStamp = current;
      return cache;
    } finally {
      loading = null;
    }
  })();

  loading = task;
  return task;
}

/** Serialises mutations so concurrent server actions cannot clobber each other. */
export async function updateDb<T>(mutator: (db: DB) => T | Promise<T>): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = await readDb();
    const result = await mutator(db);
    await persist(db);
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export function newId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

export function nextDocumentNumber(db: DB, prefix: string) {
  const year = new Date().getFullYear();
  const marker = `${prefix}-${year}-`;
  const used = db.documents
    .map((doc) => (doc.number.startsWith(marker) ? Number(doc.number.slice(marker.length)) : 0))
    .filter((value) => Number.isFinite(value));
  const next = Math.max(0, ...used) + 1;
  return `${marker}${String(next).padStart(4, '0')}`;
}
