import { and, eq, gt } from 'drizzle-orm';

import { secrets } from '@wisp/database/schema';
import { type CreateSecretInput, expirationOptions } from '@wisp/validation';

import {
  constantTimeEqual,
  decryptContent,
  encryptContent,
  generateToken,
  hashToken,
  hashPassword,
  verifyPassword,
} from './crypto';
import { AppError } from './errors';

type Database = Awaited<ReturnType<typeof import('./db').getDatabase>>;

const KEY_VERSION = 'v1';
const secretIdPattern = /^[0-9a-f]{64}$/;

function findExpiration(value: string) {
  return expirationOptions.find((option) => option.value === value);
}

export async function createSecret(
  db: Database,
  input: CreateSecretInput,
  encryptionKey: string,
  baseUrl: string,
) {
  const expiration = findExpiration(input.expiration);
  if (!expiration) {
    throw new AppError(400, 'invalid_expiration', 'Choose a valid expiration option.');
  }

  const accessToken = generateToken();
  const revocationToken = generateToken();
  const secretId = await hashToken(accessToken);
  const revocationTokenHash = await hashToken(revocationToken);
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + expiration.seconds;
  const encrypted = await encryptContent(input.content, encryptionKey, secretId, KEY_VERSION);
  const passwordHash = input.password ? await hashPassword(input.password) : null;

  await db.insert(secrets).values({
    secretId,
    revocationTokenHash,
    ciphertext: Buffer.from(encrypted.ciphertext),
    nonce: Buffer.from(encrypted.nonce),
    keyVersion: KEY_VERSION,
    passwordHash,
    createdAt: now,
    expiresAt,
  });

  return {
    secret_id: secretId,
    revocation_token: revocationToken,
    share_url: `${baseUrl.replace(/\/$/, '')}/secrets/${secretId}#${accessToken}`,
    expires_at: new Date(expiresAt * 1000).toISOString(),
    expiration: { value: expiration.value, label: expiration.label },
  };
}

export async function getSecretMetadata(db: Database, secretId: string) {
  if (!secretIdPattern.test(secretId)) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }

  const [secret] = await db
    .select({
      hasPassword: secrets.passwordHash,
      expiresAt: secrets.expiresAt,
    })
    .from(secrets)
    .where(eq(secrets.secretId, secretId))
    .limit(1);

  if (!secret) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }
  if (secret.expiresAt <= Math.floor(Date.now() / 1000)) {
    throw new AppError(410, 'secret_expired', 'This secret has expired.');
  }

  return {
    secret_id: secretId,
    has_password: Boolean(secret.hasPassword),
    expires_at: new Date(secret.expiresAt * 1000).toISOString(),
  };
}

export async function revealSecret(
  db: Database,
  secretId: string,
  accessToken: string | undefined,
  password: string | null | undefined,
  encryptionKeys: Readonly<Record<string, string>>,
) {
  if (!secretIdPattern.test(secretId) || !accessToken) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }

  const accessTokenHash = await hashToken(accessToken);
  if (!constantTimeEqual(secretId, accessTokenHash)) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }

  const [secret] = await db.select().from(secrets).where(eq(secrets.secretId, secretId)).limit(1);

  if (!secret) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }
  if (secret.expiresAt <= Math.floor(Date.now() / 1000)) {
    throw new AppError(410, 'secret_expired', 'This secret has expired.');
  }
  if (
    secret.passwordHash &&
    (!password || !(await verifyPassword(password, secret.passwordHash)))
  ) {
    throw new AppError(400, 'incorrect_password', 'The provided password is incorrect.', {
      password: ['The provided password is incorrect.'],
    });
  }

  const [consumed] = await db
    .delete(secrets)
    .where(
      and(eq(secrets.secretId, secretId), gt(secrets.expiresAt, Math.floor(Date.now() / 1000))),
    )
    .returning();

  if (!consumed) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }

  const encryptionKey = encryptionKeys[consumed.keyVersion];
  if (!encryptionKey) {
    throw new Error(`No encryption key is configured for version ${consumed.keyVersion}.`);
  }

  return decryptContent(
    consumed.ciphertext,
    consumed.nonce,
    encryptionKey,
    consumed.secretId,
    consumed.keyVersion,
  );
}

export async function revokeSecret(db: Database, secretId: string, revocationToken: string) {
  if (!secretIdPattern.test(secretId)) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }

  const presentedHash = await hashToken(revocationToken);
  const [secret] = await db
    .select({ revocationTokenHash: secrets.revocationTokenHash })
    .from(secrets)
    .where(eq(secrets.secretId, secretId))
    .limit(1);

  if (!secret || !constantTimeEqual(secret.revocationTokenHash, presentedHash)) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }

  const [revoked] = await db
    .delete(secrets)
    .where(and(eq(secrets.secretId, secretId), eq(secrets.revocationTokenHash, presentedHash)))
    .returning({ secretId: secrets.secretId });

  if (!revoked) {
    throw new AppError(404, 'secret_unavailable', 'This secret is no longer available.');
  }
}
