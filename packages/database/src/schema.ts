import { sql } from 'drizzle-orm';
import {
  check,
  customType,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => 'bytea',
});

export const secrets = pgTable(
  'secrets',
  {
    secretId: text('secret_id').primaryKey().notNull(),
    revocationTokenHash: text('revocation_token_hash').notNull(),
    ciphertext: bytea('ciphertext').notNull(),
    nonce: bytea('nonce').notNull(),
    keyVersion: text('key_version').notNull(),
    passwordHash: text('password_hash'),
    createdAt: integer('created_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
  },
  (table) => [
    uniqueIndex('secrets_revocation_token_hash_unique').on(
      table.revocationTokenHash,
    ),
    uniqueIndex('secrets_nonce_unique').on(table.nonce),
    index('secrets_expires_at_index').on(table.expiresAt),
    check(
      'secrets_secret_id_length_check',
      sql`char_length(${table.secretId}) = 64`,
    ),
    check(
      'secrets_revocation_token_hash_length_check',
      sql`char_length(${table.revocationTokenHash}) = 64`,
    ),
    check('secrets_nonce_length_check', sql`octet_length(${table.nonce}) = 12`),
    check(
      'secrets_expiration_check',
      sql`${table.expiresAt} > ${table.createdAt}`,
    ),
  ],
);

export const rateLimitBuckets = pgTable('rate_limit_buckets', {
  bucketKey: text('bucket_key').primaryKey().notNull(),
  bucketStart: integer('bucket_start').notNull(),
  count: integer('count').notNull(),
});

export type SecretRecord = typeof secrets.$inferSelect;
