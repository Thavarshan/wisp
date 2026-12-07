import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';

import * as schema from '@wisp/database/schema';

let client: ReturnType<typeof postgres> | undefined;

/**
 * Returns the lazily initialized PostgreSQL database client.
 *
 * @throws Error when DATABASE_URL is not configured.
 */
export function getDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('The DATABASE_URL environment variable is not configured.');
  }

  client ??= postgres(databaseUrl, {
    max: 1,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
  });

  return drizzle(client, { schema });
}

/**
 * Reads required Wisp runtime values without exposing them to the client.
 *
 * @throws Error when an encryption key or base URL is missing.
 */
export function getRuntimeEnv() {
  const encryptionKey = process.env.WISP_ENCRYPTION_KEY_V1;
  if (!encryptionKey) {
    throw new Error(
      'The WISP_ENCRYPTION_KEY_V1 environment variable is not configured.',
    );
  }
  const baseUrl = process.env.WISP_BASE_URL;
  if (!baseUrl) {
    throw new Error(
      'The WISP_BASE_URL environment variable is not configured.',
    );
  }

  return { WISP_ENCRYPTION_KEY_V1: encryptionKey, WISP_BASE_URL: baseUrl };
}
