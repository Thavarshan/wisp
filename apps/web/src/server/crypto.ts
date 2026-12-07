const encoder = new TextEncoder();
const passwordIterations = 600_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

/**
 * Generates a cryptographically secure 256-bit bearer token.
 *
 * @returns The token encoded as lowercase hexadecimal.
 */
export function generateToken(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
}

/**
 * Hashes a bearer token before it is stored or compared with database data.
 *
 * @param token - The plaintext token to hash.
 * @returns The lowercase hexadecimal SHA-256 digest.
 */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(token));
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Compares two strings without returning early based on their contents.
 *
 * @param left - The first value to compare.
 * @param right - The second value to compare.
 * @returns Whether both encoded values are equal.
 */
export function constantTimeEqual(left: string, right: string): boolean {
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  const length = Math.max(leftBytes.length, rightBytes.length);
  let mismatch = leftBytes.length ^ rightBytes.length;

  for (let index = 0; index < length; index += 1) {
    mismatch |= (leftBytes[index] ?? 0) ^ (rightBytes[index] ?? 0);
  }

  return mismatch === 0;
}

function decodeEncryptionKey(encodedKey: string): Uint8Array {
  const key = base64ToBytes(encodedKey);
  if (key.length !== 32) {
    throw new Error('The configured encryption key must be 32 bytes.');
  }
  return key;
}

async function importEncryptionKey(encodedKey: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    asArrayBuffer(decodeEncryptionKey(encodedKey)),
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt'],
  );
}

/**
 * Encrypts secret content using AES-GCM and secret-specific authenticated data.
 *
 * @param plaintext - The content to encrypt.
 * @param encodedKey - The base64-encoded 256-bit encryption key.
 * @param secretId - The identifier bound to the ciphertext.
 * @param keyVersion - The key version bound to the ciphertext.
 * @returns The ciphertext and its unique nonce.
 */
export async function encryptContent(
  plaintext: string,
  encodedKey: string,
  secretId: string,
  keyVersion: string,
): Promise<{ ciphertext: Uint8Array; nonce: Uint8Array }> {
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const key = await importEncryptionKey(encodedKey);
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: asArrayBuffer(nonce),
      additionalData: asArrayBuffer(
        encoder.encode(`${secretId}:${keyVersion}`),
      ),
      tagLength: 128,
    },
    key,
    asArrayBuffer(encoder.encode(plaintext)),
  );

  return {
    ciphertext: new Uint8Array(ciphertext),
    nonce,
  };
}

/**
 * Decrypts content only when its ciphertext and secret metadata authenticate.
 *
 * @param ciphertext - The encrypted content bytes.
 * @param nonce - The nonce returned by {@link encryptContent}.
 * @param encodedKey - The base64-encoded 256-bit encryption key.
 * @param secretId - The identifier authenticated during encryption.
 * @param keyVersion - The key version authenticated during encryption.
 * @returns The recovered plaintext.
 */
export async function decryptContent(
  ciphertext: Uint8Array,
  nonce: Uint8Array,
  encodedKey: string,
  secretId: string,
  keyVersion: string,
): Promise<string> {
  const plaintext = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: asArrayBuffer(nonce),
      additionalData: asArrayBuffer(
        encoder.encode(`${secretId}:${keyVersion}`),
      ),
      tagLength: 128,
    },
    await importEncryptionKey(encodedKey),
    asArrayBuffer(ciphertext),
  );
  return new TextDecoder().decode(plaintext);
}

/**
 * Derives a salted PBKDF2 hash for password-protected secrets.
 *
 * @param password - The password supplied by the secret creator.
 * @returns A versioned encoding containing the salt and derived hash.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const result = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: asArrayBuffer(salt),
      iterations: passwordIterations,
    },
    material,
    256,
  );

  return [
    'pbkdf2-sha256',
    String(passwordIterations),
    bytesToBase64(salt),
    bytesToBase64(new Uint8Array(result)),
  ].join('$');
}

/**
 * Verifies a password against the stored, versioned PBKDF2 representation.
 *
 * @param password - The password supplied for a reveal attempt.
 * @param encodedHash - The stored algorithm, cost, salt, and hash.
 * @returns Whether the password matches the stored hash.
 */
export async function verifyPassword(
  password: string,
  encodedHash: string,
): Promise<boolean> {
  const [algorithm, iterationsValue, saltValue, expectedValue] =
    encodedHash.split('$');
  if (
    algorithm !== 'pbkdf2-sha256' ||
    !iterationsValue ||
    !saltValue ||
    !expectedValue
  ) {
    return false;
  }

  const iterations = Number(iterationsValue);
  if (
    !Number.isSafeInteger(iterations) ||
    iterations < 100_000 ||
    iterations > 1_000_000
  ) {
    return false;
  }

  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const actual = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: asArrayBuffer(base64ToBytes(saltValue)),
      iterations,
    },
    material,
    256,
  );

  return constantTimeEqual(
    bytesToHex(new Uint8Array(actual)),
    bytesToHex(base64ToBytes(expectedValue)),
  );
}
