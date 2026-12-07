# Security

Report suspected vulnerabilities privately. Do not open a public issue; use
the process in [SECURITY.md](../SECURITY.md).

- Each access and revocation token is 32 cryptographically random bytes
  encoded as lowercase hexadecimal. SHA-256 hashes, never raw tokens, are
  stored in PostgreSQL.
- Secret content uses AES-256-GCM with a fresh 12-byte nonce and
  `secret_id:key_version` additional authenticated data. The key is provided
  as `WISP_ENCRYPTION_KEY_V1`; it is not stored in PostgreSQL.
- Passwords use PBKDF2-HMAC-SHA-256 with 600,000 iterations and a random
  16-byte salt using Node.js Web Crypto. Parameters are not silently reduced.
- Reveal checks the token, expiry, and optional password before a conditional
  deletion. Wrong passwords do not consume the secret. Successful deletion
  occurs before decryption so a failure cannot make a secret readable twice.
- The browser reads the access token from the fragment, removes it from the
  address bar immediately, keeps it in component memory, and sends it only in
  the reveal request body.
- Responses use no-store headers. Middleware generates a per-request CSP
  nonce, and sets no-referrer, frame denial, MIME sniffing protection, and
  production HSTS headers.
- PostgreSQL-backed request buckets limit creation, reveal, and revocation.
  They hash the client address instead of retaining the address itself. This
  is a best-effort app-level limit, not a substitute for Vercel's platform
  protections.
- The cleanup endpoint requires the `CRON_SECRET` Bearer token. Vercel Cron
  should be the only configured caller.

The encryption key must remain stable for all active records. Key rotation
requires retaining old key versions until records encrypted under them have
expired or been re-encrypted. Never log request bodies, passwords, bearer
tokens, revocation tokens, or plaintext.
