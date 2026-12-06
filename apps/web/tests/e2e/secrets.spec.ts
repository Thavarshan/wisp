import { expect, test } from '@playwright/test';

async function createSecret(
  page: import('@playwright/test').Page,
  options: { password?: string } = {},
) {
  await page.goto('/');
  await page.getByLabel('Secret message').fill('A private test message');
  await expect(page.getByLabel('Secret message')).toHaveValue('A private test message');
  if (options.password) {
    await page.getByLabel(/Password/).fill(options.password);
  }
  await page.getByRole('button', { name: 'Create private link' }).click();
  await expect(page.getByRole('heading', { name: 'Your secret is ready' })).toBeVisible();
  return {
    url: await page.getByLabel('Private share link').inputValue(),
    token: await page.getByRole('textbox', { name: 'Revocation token' }).first().inputValue(),
  };
}

test('creates and consumes a one-time secret', async ({ page }) => {
  const { url } = await createSecret(page);
  await expect(url).toContain('#');

  await page.goto(url);
  await page.getByRole('button', { name: 'Reveal secret once' }).click();
  await expect(page.getByLabel('Secret message')).toHaveValue('A private test message');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'This secret is unavailable' })).toBeVisible();
});

test('wrong password does not consume a protected secret', async ({ page }) => {
  const { url } = await createSecret(page, { password: 'correct password' });
  await page.goto(url);
  await page.getByLabel('Enter the password').fill('incorrect password');
  await page.getByRole('button', { name: 'Reveal secret once' }).click();
  await expect(
    page.getByText('The provided password is incorrect.', { exact: true }),
  ).toBeVisible();
  await page.getByLabel('Enter the password').fill('correct password');
  await page.getByRole('button', { name: 'Reveal secret once' }).click();
  await expect(page.getByLabel('Secret message')).toHaveValue('A private test message');
});

test('only one of two concurrent reveal requests receives the secret', async ({ page }) => {
  const { url } = await createSecret(page);
  const share = new URL(url);
  const secretId = share.pathname.split('/').at(-1) ?? '';
  const accessToken = share.hash.slice(1);
  const makeReveal = () =>
    page.request.post(`/api/v1/secrets/${secretId}/reveal`, {
      data: { access_token: accessToken },
    });

  const responses = await Promise.all([makeReveal(), makeReveal()]);
  expect(responses.map((response) => response.status()).sort()).toEqual([200, 404]);
  const revealed = responses.find((response) => response.status() === 200);
  expect(await revealed?.json()).toEqual({ content: 'A private test message' });
});

test('revokes a secret with its one-time revocation token', async ({ page }) => {
  const { url, token } = await createSecret(page);
  const secretId = new URL(url).pathname.split('/').at(-1) ?? '';

  await page.goto('/');
  await page.getByText('Revoke a secret before it is opened').click();
  await page.getByLabel('Secret identifier').fill(secretId);
  await page.getByPlaceholder('Revocation token').fill(token);
  await page.getByRole('button', { name: 'Revoke link' }).click();
  await expect(page.getByRole('status')).toHaveText('The secret has been revoked.');

  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'This secret is unavailable' })).toBeVisible();
});

test('renders on narrow mobile screens without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Send a secret/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('authorizes Vercel cron cleanup requests', async ({ page }) => {
  const denied = await page.request.get('/api/cron/cleanup');
  expect(denied.status()).toBe(401);

  const authorized = await page.request.get('/api/cron/cleanup', {
    headers: { Authorization: 'Bearer playwright-test-cron-secret' },
  });
  expect(authorized.status()).toBe(200);
});
