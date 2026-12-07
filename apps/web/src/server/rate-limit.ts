import { lt, sql } from 'drizzle-orm';

import { rateLimitBuckets } from '@wisp/database/schema';

import { hashToken } from './crypto';
import { AppError } from './errors';

import type { getDatabase } from './db';

/**
 * Enforces a fixed-window limit using a hashed client-and-scope key.
 *
 * @param db - The database connection storing rate-limit buckets.
 * @param scope - The operation-specific rate-limit scope.
 * @param clientAddress - The caller address used for bucketing.
 * @param limit - The maximum requests allowed in the current window.
 * @param windowSeconds - The duration of each fixed window in seconds.
 * @throws AppError when the request exceeds the configured limit.
 */
export async function enforceRateLimit(
  db: ReturnType<typeof getDatabase>,
  scope: string,
  clientAddress: string,
  limit: number,
  windowSeconds = 60,
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const bucketStart = Math.floor(now / windowSeconds) * windowSeconds;
  const key = await hashToken(`${scope}:${clientAddress}:${bucketStart}`);

  await db
    .delete(rateLimitBuckets)
    .where(lt(rateLimitBuckets.bucketStart, bucketStart - windowSeconds));

  const [bucket] = await db
    .insert(rateLimitBuckets)
    .values({ bucketKey: key, bucketStart, count: 1 })
    .onConflictDoUpdate({
      target: rateLimitBuckets.bucketKey,
      set: { count: sql`${rateLimitBuckets.count} + 1` },
    })
    .returning({ count: rateLimitBuckets.count });

  if (!bucket || bucket.count > limit) {
    throw new AppError(
      429,
      'rate_limited',
      'Too many requests. Try again shortly.',
    );
  }
}
