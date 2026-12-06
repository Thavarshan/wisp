import { lt, lte } from 'drizzle-orm';

import { rateLimitBuckets, secrets } from '@wisp/database/schema';

type Database = ReturnType<typeof import('./db').getDatabase>;

export async function cleanupExpiredRecords(db: Database, now: number): Promise<void> {
  await db.delete(secrets).where(lte(secrets.expiresAt, now));
  await db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.bucketStart, now - 120));
}
