import { lt, lte } from 'drizzle-orm';

import { rateLimitBuckets, secrets } from '@wisp/database/schema';

import type { getDatabase } from './db';

type Database = ReturnType<typeof getDatabase>;

/**
 * Deletes expired secrets and obsolete rate-limit buckets.
 *
 * @param db - The database connection to clean up.
 * @param now - The current Unix timestamp in seconds.
 */
export async function cleanupExpiredRecords(
  db: Database,
  now: number,
): Promise<void> {
  await db.delete(secrets).where(lte(secrets.expiresAt, now));
  await db
    .delete(rateLimitBuckets)
    .where(lt(rateLimitBuckets.bucketStart, now - 120));
}
