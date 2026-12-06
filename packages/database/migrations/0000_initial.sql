CREATE TABLE `secrets` (
  `secret_id` text PRIMARY KEY NOT NULL CHECK (length(`secret_id`) = 64),
  `revocation_token_hash` text NOT NULL CHECK (length(`revocation_token_hash`) = 64),
  `ciphertext` blob NOT NULL,
  `nonce` blob NOT NULL CHECK (length(`nonce`) = 12),
  `key_version` text NOT NULL,
  `password_hash` text,
  `created_at` integer NOT NULL,
  `expires_at` integer NOT NULL,
  CHECK (`expires_at` > `created_at`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `secrets_revocation_token_hash_unique` ON `secrets` (`revocation_token_hash`);
--> statement-breakpoint
CREATE UNIQUE INDEX `secrets_nonce_unique` ON `secrets` (`nonce`);
--> statement-breakpoint
CREATE INDEX `secrets_expires_at_index` ON `secrets` (`expires_at`);
--> statement-breakpoint
CREATE TABLE `rate_limit_buckets` (
  `bucket_key` text PRIMARY KEY NOT NULL,
  `bucket_start` integer NOT NULL,
  `count` integer NOT NULL
);
