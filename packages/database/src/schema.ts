import { blob, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const secrets = sqliteTable(
  'secrets',
  {
    secretId: text('secret_id').primaryKey().notNull(),
    revocationTokenHash: text('revocation_token_hash').notNull(),
    ciphertext: blob('ciphertext', { mode: 'buffer' }).notNull(),
    nonce: blob('nonce', { mode: 'buffer' }).notNull(),
    keyVersion: text('key_version').notNull(),
    passwordHash: text('password_hash'),
    createdAt: integer('created_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
  },
  (table) => [
    uniqueIndex('secrets_revocation_token_hash_unique').on(table.revocationTokenHash),
    uniqueIndex('secrets_nonce_unique').on(table.nonce),
  ],
);

export const rateLimitBuckets = sqliteTable('rate_limit_buckets', {
  bucketKey: text('bucket_key').primaryKey().notNull(),
  bucketStart: integer('bucket_start').notNull(),
  count: integer('count').notNull(),
});

export type SecretRecord = typeof secrets.$inferSelect;
