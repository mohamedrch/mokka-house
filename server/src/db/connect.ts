import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

type Embedded = { stop: (opts?: { doCleanup?: boolean }) => Promise<boolean> };
let embedded: Embedded | null = null;

/**
 * Connects to MongoDB.
 * - Uses MONGODB_URI when provided (required in production).
 * - In development, falls back to an embedded MongoDB persisted on disk
 *   (server/.data/db) so the project runs without a separate Mongo install.
 */
export async function connectDatabase(uri = env.MONGODB_URI): Promise<string> {
  mongoose.set('strictQuery', true);
  let target = uri;

  if (!target) {
    if (env.isProd) throw new Error('MONGODB_URI is required in production.');
    const embeddedUri = `mongodb://127.0.0.1:${env.EMBEDDED_DB_PORT}/mokka-house`;

    // Re-use an embedded instance that is already running (e.g. dev server + seed script).
    try {
      await mongoose.connect(embeddedUri, { serverSelectionTimeoutMS: 1200 });
      console.log(`[db] connected to running embedded MongoDB on :${env.EMBEDDED_DB_PORT}`);
      return embeddedUri;
    } catch {
      await mongoose.disconnect().catch(() => undefined);
    }

    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.resolve(env.EMBEDDED_DB_PATH);
    fs.mkdirSync(dbPath, { recursive: true });
    console.log('[db] MONGODB_URI not set — starting embedded MongoDB (first run downloads the binary)…');
    const server = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', port: env.EMBEDDED_DB_PORT },
    });
    embedded = server;
    target = server.getUri('mokka-house');
    console.log(`[db] embedded MongoDB running, data stored in ${dbPath}`);
  }

  await mongoose.connect(target, { serverSelectionTimeoutMS: 10_000 });
  return target;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (embedded) {
    await embedded.stop({ doCleanup: false });
    embedded = null;
  }
}
