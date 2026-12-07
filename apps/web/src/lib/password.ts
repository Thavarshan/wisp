export function generateSecurePassword(length = 12): string {
  const charset =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789' +
    '!@#$%^&*()_+';

  if (length < 8 || length > 128) {
    throw new Error('Password length must be between 8 and 128 characters.');
  }

  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Secure random number generation is unavailable.');
  }

  const maxUnbiasedValue =
    Math.floor(0x1_0000_0000 / charset.length) * charset.length;
  const randomValues = new Uint32Array(length);
  let password = '';

  while (password.length < length) {
    crypto.getRandomValues(randomValues);

    for (const value of randomValues) {
      if (value >= maxUnbiasedValue) continue;

      password += charset[value % charset.length];
      if (password.length === length) break;
    }
  }

  return password;
}
