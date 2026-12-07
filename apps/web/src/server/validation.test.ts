import { describe, expect, it } from 'vitest';

import {
  createSecretSchema,
  expirationOptions,
  revealSecretSchema,
  revokeSecretSchema,
} from '@wisp/validation';

describe('secret request validation', () => {
  it(
    'accepts every supported expiration and ' + 'rejects unsupported values',
    () => {
      for (const option of expirationOptions) {
        expect(
          createSecretSchema.safeParse({
            content: 'message',
            expiration: option.value,
          }).success,
        ).toBe(true);
      }

      expect(
        createSecretSchema.safeParse({
          content: 'message',
          expiration: 'never',
        }).success,
      ).toBe(false);
    },
  );

  it('enforces content and password size and rejects null bytes', () => {
    const valid = { expiration: 'one_day' };
    expect(
      createSecretSchema.safeParse({ ...valid, content: 'x'.repeat(10_000) })
        .success,
    ).toBe(true);
    expect(
      createSecretSchema.safeParse({ ...valid, content: 'x'.repeat(10_001) })
        .success,
    ).toBe(false);
    expect(
      createSecretSchema.safeParse({
        ...valid,
        content: '😀'.repeat(10_000),
      }).success,
    ).toBe(true);
    expect(
      createSecretSchema.safeParse({
        ...valid,
        content: '😀'.repeat(10_001),
      }).success,
    ).toBe(false);
    expect(
      createSecretSchema.safeParse({
        ...valid,
        content: 'message',
        password: 'é'.repeat(36),
      }).success,
    ).toBe(true);
    expect(
      createSecretSchema.safeParse({
        ...valid,
        content: 'message',
        password: 'é'.repeat(37),
      }).success,
    ).toBe(false);
    expect(
      createSecretSchema.safeParse({
        ...valid,
        content: 'message',
        password: 'bad\0password',
      }).success,
    ).toBe(false);
  });

  it(
    'requires hexadecimal bearer and revocation ' + 'tokens of the right size',
    () => {
      expect(
        revealSecretSchema.safeParse({ access_token: 'a'.repeat(64) }).success,
      ).toBe(true);
      expect(
        revealSecretSchema.safeParse({ access_token: 'a'.repeat(63) }).success,
      ).toBe(false);
      expect(
        revokeSecretSchema.safeParse({ revocation_token: 'g'.repeat(64) })
          .success,
      ).toBe(false);
    },
  );
});
