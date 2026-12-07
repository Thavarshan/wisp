import { describe, expect, it } from 'vitest';

import {
  constantTimeEqual,
  decryptContent,
  encryptContent,
  generateToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from './crypto';

const key = btoa(String.fromCharCode(...new Uint8Array(32).fill(7)));

describe('token primitives', () => {
  it('generates independent 32-byte lowercase hexadecimal tokens', () => {
    const first = generateToken();
    const second = generateToken();

    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(second).toMatch(/^[0-9a-f]{64}$/);
    expect(second).not.toBe(first);
  });

  it('hashes tokens with SHA-256 and compares in constant-time', async () => {
    const tokenHash = await hashToken('a'.repeat(64));

    expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashToken('a'.repeat(64))).toBe(tokenHash);
    expect(constantTimeEqual(tokenHash, tokenHash)).toBe(true);
    expect(constantTimeEqual(tokenHash, `${tokenHash.slice(0, -1)}0`)).toBe(
      false,
    );
    expect(constantTimeEqual(tokenHash, 'short')).toBe(false);
  });
});

describe('authenticated encryption', () => {
  it(
    'round trips with unique nonces and binds the ' + 'secret and key version',
    async () => {
      const first = await encryptContent(
        'private message',
        key,
        'secret-id',
        'v1',
      );
      const second = await encryptContent(
        'private message',
        key,
        'secret-id',
        'v1',
      );

      expect(first.nonce).toHaveLength(12);
      expect(second.nonce).not.toEqual(first.nonce);
      await expect(
        decryptContent(first.ciphertext, first.nonce, key, 'secret-id', 'v1'),
      ).resolves.toBe('private message');
      await expect(
        decryptContent(
          first.ciphertext,
          first.nonce,
          key,
          'different-id',
          'v1',
        ),
      ).rejects.toThrow();
      await expect(
        decryptContent(first.ciphertext, first.nonce, key, 'secret-id', 'v2'),
      ).rejects.toThrow();
    },
  );

  it('rejects ciphertext modified after encryption', async () => {
    const encrypted = await encryptContent('message', key, 'id', 'v1');
    const changed = encrypted.ciphertext.slice();
    changed[0] = (changed[0] ?? 0) ^ 1;

    await expect(
      decryptContent(changed, encrypted.nonce, key, 'id', 'v1'),
    ).rejects.toThrow();
  });

  it('requires a 256-bit encryption key', async () => {
    await expect(
      encryptContent('message', btoa('too short'), 'id', 'v1'),
    ).rejects.toThrow('32 bytes');
  });
});

describe('password hashing', () => {
  it('verifies the correct password and rejects a different one', async () => {
    const hash = await hashPassword('correct horse battery staple');

    expect(hash).toMatch(/^pbkdf2-sha256\$600000\$/);
    await expect(
      verifyPassword('correct horse battery staple', hash),
    ).resolves.toBe(true);
    await expect(verifyPassword('incorrect', hash)).resolves.toBe(false);
  });
});
