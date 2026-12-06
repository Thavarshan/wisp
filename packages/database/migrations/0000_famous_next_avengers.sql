CREATE TABLE "rate_limit_buckets" (
	"bucket_key" text PRIMARY KEY NOT NULL,
	"bucket_start" integer NOT NULL,
	"count" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "secrets" (
	"secret_id" text PRIMARY KEY NOT NULL,
	"revocation_token_hash" text NOT NULL,
	"ciphertext" "bytea" NOT NULL,
	"nonce" "bytea" NOT NULL,
	"key_version" text NOT NULL,
	"password_hash" text,
	"created_at" integer NOT NULL,
	"expires_at" integer NOT NULL,
	CONSTRAINT "secrets_secret_id_length_check" CHECK (char_length("secrets"."secret_id") = 64),
	CONSTRAINT "secrets_revocation_token_hash_length_check" CHECK (char_length("secrets"."revocation_token_hash") = 64),
	CONSTRAINT "secrets_nonce_length_check" CHECK (octet_length("secrets"."nonce") = 12),
	CONSTRAINT "secrets_expiration_check" CHECK ("secrets"."expires_at" > "secrets"."created_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "secrets_revocation_token_hash_unique" ON "secrets" USING btree ("revocation_token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "secrets_nonce_unique" ON "secrets" USING btree ("nonce");--> statement-breakpoint
CREATE INDEX "secrets_expires_at_index" ON "secrets" USING btree ("expires_at");