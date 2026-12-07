# API

Wisp exposes JSON routes under `/api/v1`. Routes use no cookies, return
`Cache-Control: no-store`, and reject unsupported methods with `405`.

## Authentication model

- The share URL carries a 256-bit access token in the URL fragment.
- The browser sends that token only in the reveal request body.
- The server stores the SHA-256 hash of the token, never the raw token.
- Revocation uses a separate token returned once at creation time.
- Secret content is encrypted before storage.

The token in the fragment is never part of the HTTP request URL. Do not log
request bodies or place tokens in query strings.

## Endpoints

| Method   | Path                                | Purpose                     |
| -------- | ----------------------------------- | --------------------------- |
| `GET`    | `/api/v1/expiration-options`        | List supported expirations  |
| `POST`   | `/api/v1/secrets`                   | Create a secret             |
| `GET`    | `/api/v1/secrets/{secretId}`        | Read non-sensitive metadata |
| `POST`   | `/api/v1/secrets/{secretId}/reveal` | Consume and reveal a secret |
| `DELETE` | `/api/v1/secrets/{secretId}`        | Revoke a secret             |
| `GET`    | `/api/v1/health`                    | Check database connectivity |
| `GET`    | `/api/cron/cleanup`                 | Internal scheduled cleanup  |

## Create a secret

`POST /api/v1/secrets`

```json
{
  "content": "A synthetic test secret.",
  "expiration": "five_minutes",
  "password": null
}
```

`content` is required and limited to 10,000 characters. `expiration` must be
one of the values from the expiration endpoint. `password` is optional and
limited to 72 UTF-8 bytes.

Successful response (`201`):

```json
{
  "secret_id": "<64 lowercase hex characters>",
  "revocation_token": "<64 lowercase hex characters>",
  "share_url": "<origin>/secrets/<id>#<token>",
  "expires_at": "2026-01-01T00:00:00.000Z",
  "expiration": { "value": "five_minutes", "label": "5 minutes" }
}
```

Store the revocation token if early deletion may be needed. It is not stored
in plaintext and cannot be recovered later.

## Read metadata

`GET /api/v1/secrets/{secretId}`

```json
{
  "secret_id": "<64 lowercase hex characters>",
  "has_password": false,
  "expires_at": "2026-01-01T00:00:00.000Z"
}
```

The route returns `404` when the secret is unknown or already consumed, and
`410` when it has expired.

## Reveal a secret

`POST /api/v1/secrets/{secretId}/reveal`

```json
{
  "access_token": "<64 lowercase hex characters>",
  "password": null
}
```

Successful response (`200`):

```json
{ "content": "A synthetic test secret." }
```

A successful reveal deletes the row before decryption. A second reveal returns
`404`. A wrong password does not consume the secret and returns `400` with a
field error.

## Revoke a secret

`DELETE /api/v1/secrets/{secretId}`

```json
{ "revocation_token": "<64 lowercase hex characters>" }
```

A successful revocation returns `204` with no body. An invalid or already
consumed secret returns `404`.

## Other routes

`GET /api/v1/expiration-options` returns:

```json
{ "data": [{ "value": "five_minutes", "label": "5 minutes", "seconds": 300 }] }
```

`GET /api/v1/health` returns `200` with `{"status":"ok"}` when PostgreSQL
responds. It returns `500` when the database check fails.

`GET /api/cron/cleanup` requires `Authorization: Bearer <CRON_SECRET>`. It
deletes expired secrets and stale rate-limit buckets, then returns
`{"ok":true}`. Vercel Cron is the intended caller.

## Errors

Errors use one shape:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Check the submitted values.",
    "fields": { "content": ["Required."] }
  }
}
```

`fields` is present for validation and field-specific failures. Common codes
include `validation_error`, `secret_unavailable`, `secret_expired`,
`incorrect_password`, `rate_limited`, and `internal_error`.

## Rate limits

Rate limits use a fixed 60-second window and a hashed bucket key:

- Create: 10 requests per client address.
- Reveal: 20 requests per secret and client address.
- Revoke: 10 requests per client address.

Limits are application-level best effort. They do not replace platform-level
protection or edge rate limiting.
