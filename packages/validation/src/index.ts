import { z } from 'zod';

export const MAX_CONTENT_LENGTH = 10_000;
export const MAX_PASSWORD_BYTES = 72;

export const expirationOptions = [
  { value: 'five_minutes', label: '5 minutes', seconds: 5 * 60 },
  { value: 'thirty_minutes', label: '30 minutes', seconds: 30 * 60 },
  { value: 'one_hour', label: '1 hour', seconds: 60 * 60 },
  { value: 'six_hours', label: '6 hours', seconds: 6 * 60 * 60 },
  { value: 'twelve_hours', label: '12 hours', seconds: 12 * 60 * 60 },
  { value: 'one_day', label: '1 day', seconds: 24 * 60 * 60 },
  { value: 'two_days', label: '2 days', seconds: 2 * 24 * 60 * 60 },
  { value: 'one_week', label: '1 week', seconds: 7 * 24 * 60 * 60 },
] as const;

export const expirationOptionSchema = z.enum(
  expirationOptions.map(({ value }) => value) as [
    (typeof expirationOptions)[number]['value'],
    ...(typeof expirationOptions)[number]['value'][],
  ],
);

const passwordSchema = z
  .string()
  .refine(
    (value) => !value.includes('\0'),
    'Password cannot contain null bytes.',
  )
  .refine(
    (value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES,
    'Password must not exceed 72 UTF-8 bytes.',
  )
  .optional()
  .nullable();

export const createSecretSchema = z.object({
  content: z
    .string()
    .refine(
      (value) => value.trim().length > 0,
      'Add some content before creating a secret.',
    )
    .refine(
      (value) => Array.from(value).length <= MAX_CONTENT_LENGTH,
      `Secret content may not exceed ${MAX_CONTENT_LENGTH} characters.`,
    ),
  expiration: expirationOptionSchema,
  password: passwordSchema,
});

export const revealSecretSchema = z.object({
  access_token: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .optional(),
  password: passwordSchema,
});

export const revokeSecretSchema = z.object({
  revocation_token: z.string().regex(/^[0-9a-f]{64}$/),
});

export const createSecretResponseSchema = z.object({
  secret_id: z.string().regex(/^[0-9a-f]{64}$/),
  revocation_token: z.string().regex(/^[0-9a-f]{64}$/),
  share_url: z.url(),
  expires_at: z.iso.datetime(),
  expiration: z.object({ value: expirationOptionSchema, label: z.string() }),
});

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.array(z.string())).optional(),
  }),
});

export const revealSecretResponseSchema = z.object({
  content: z.string(),
});

export type CreateSecretInput = z.infer<typeof createSecretSchema>;
export type RevealSecretInput = z.infer<typeof revealSecretSchema>;
