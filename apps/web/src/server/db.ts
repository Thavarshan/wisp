import { getCloudflareContext } from '@opennextjs/cloudflare';
import { drizzle } from 'drizzle-orm/d1';

import * as schema from '@wisp/database/schema';

export async function getDatabase() {
  const { env } = await getCloudflareContext({ async: true });

  if (!env.DB) {
    throw new Error('The Cloudflare D1 binding DB is not configured.');
  }

  return drizzle(env.DB, { schema });
}

export async function getRuntimeEnv() {
  const { env } = await getCloudflareContext({ async: true });

  if (!env.WISP_ENCRYPTION_KEY_V1) {
    throw new Error('The Worker secret WISP_ENCRYPTION_KEY_V1 is not configured.');
  }
  if (!env.WISP_BASE_URL) {
    throw new Error('The Worker variable WISP_BASE_URL is not configured.');
  }

  return env;
}
