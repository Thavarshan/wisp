import { afterAll, afterEach, describe, expect, it } from 'vitest';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { eq } from 'drizzle-orm';

import * as schema from '@wisp/database/schema';
import { secrets } from '@wisp/database/schema';
import type { CreateSecretInput } from '@wisp/validation';

import { AppError } from '../../src/server/errors';
import {
  createSecret,
  getSecretMetadata,
  revealSecret,
  revokeSecret,
} from '../../src/server/secrets';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL must point to a dedicated PostgreSQL test database.',
  );
}

const client = postgres(databaseUrl, {
  max: 1,
  prepare: false,
});
const db = drizzle(client, { schema });
const encryptionKey = Buffer.alloc(32, 7).toString('base64');
const createdSecretIds: string[] = [];

const input: CreateSecretInput = {
  content: 'integration test secret',
  expiration: 'five_minutes',
};

async function createTestSecret() {
  const result = await createSecret(
    db,
    input,
    encryptionKey,
    'https://wisp.test',
  );
  createdSecretIds.push(result.secret_id);
  return result;
}

describe('secret persistence integration', () => {
  afterEach(async () => {
    for (const secretId of createdSecretIds.splice(0)) {
      await db.delete(secrets).where(eq(secrets.secretId, secretId));
    }
  });

  afterAll(async () => {
    await client.end();
  });

  it(
    'persists metadata, validates the token, and ' + 'consumes content once',
    async () => {
      const secret = await createTestSecret();

      await expect(
        getSecretMetadata(db, secret.secret_id),
      ).resolves.toMatchObject({
        secret_id: secret.secret_id,
        has_password: false,
      });
      await expect(
        revealSecret(db, secret.secret_id, 'f'.repeat(64), undefined, {
          v1: encryptionKey,
        }),
      ).rejects.toMatchObject({ status: 404 });

      await expect(
        revealSecret(
          db,
          secret.secret_id,
          secret.share_url.split('#')[1],
          undefined,
          {
            v1: encryptionKey,
          },
        ),
      ).resolves.toBe(input.content);
      await expect(
        revealSecret(
          db,
          secret.secret_id,
          secret.share_url.split('#')[1],
          undefined,
          {
            v1: encryptionKey,
          },
        ),
      ).rejects.toMatchObject({ status: 404 });
    },
  );

  it('allows at most one successful concurrent reveal', async () => {
    const secret = await createTestSecret();
    const accessToken = secret.share_url.split('#')[1];
    const results = await Promise.allSettled([
      revealSecret(db, secret.secret_id, accessToken, undefined, {
        v1: encryptionKey,
      }),
      revealSecret(db, secret.secret_id, accessToken, undefined, {
        v1: encryptionKey,
      }),
    ]);

    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.status === 'rejected'),
    ).toHaveLength(1);
  });

  it('requires the revocation token and removes a revoked secret', async () => {
    const secret = await createTestSecret();

    await expect(
      revokeSecret(db, secret.secret_id, 'f'.repeat(64)),
    ).rejects.toBeInstanceOf(AppError);
    await expect(
      revokeSecret(db, secret.secret_id, secret.revocation_token),
    ).resolves.toBeUndefined();
    await expect(getSecretMetadata(db, secret.secret_id)).rejects.toMatchObject(
      {
        status: 404,
      },
    );
  });
});
