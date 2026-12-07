import { expect, test, type Page } from '@playwright/test';

async function createSecret(page: Page, options: { password?: string } = {}) {
  await page.goto('/');
  await page
    .getByRole('textbox', { name: 'Secret content' })
    .fill('A private test message');

  if (options.password) {
    await page
      .getByRole('checkbox', { name: 'Password protect this secret' })
      .check();
    await page.getByLabel('Secret password').fill(options.password);
  }

  await page.getByRole('button', { name: 'Create secure link' }).click();
  await expect(
    page.getByRole('heading', { name: 'Your secure link is ready' }),
  ).toBeVisible();

  return {
    url: await page.locator('#share-link').inputValue(),
    secretId: await page.locator('#created-secret-id').inputValue(),
    token: await page
      .getByRole('textbox', { name: 'Revocation token' })
      .inputValue(),
  };
}

test(
  'prioritizes secret creation and renders the ' +
    'eight-option expiration grid',
  async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Wisp | Share a secret');
    await expect(
      page.getByRole('heading', { name: 'Share it once. Let it disappear.' }),
    ).toBeVisible();
    await expect(page.getByText('Built for private handoffs')).toBeVisible();
    await expect(
      page.getByRole('group', { name: 'Choose appearance' }),
    ).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Secret content' }),
    ).toHaveAttribute('rows', '9');
    await expect(page.getByRole('radio')).toHaveCount(8);
    await expect(page.locator('main h2')).toHaveText([
      'Create a secret',
      'Revoke a secret',
    ]);

    await page.getByText('30 minutes', { exact: true }).click();
    await expect(page.getByRole('radio', { name: /30 minutes/ })).toBeChecked();
  },
);

test('supports light, dark, and system appearance with persistence', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Use Dark appearance' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.getByRole('button', { name: 'Use System appearance' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveClass(/light/);

  await page.getByRole('button', { name: 'Use Light appearance' }).click();
  await expect(page.locator('html')).toHaveClass(/light/);
});

test(
  'generates, reveals, regenerates, and clears ' + 'the optional password',
  async ({ page }) => {
    await page.goto('/');
    const checkbox = page.getByRole('checkbox', {
      name: 'Password protect this secret',
    });
    await checkbox.check();

    const input = page.getByLabel('Secret password');
    await expect(input).toBeVisible();
    await expect(input).toHaveValue(/\S{12}/);
    const firstPassword = await input.inputValue();

    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(input).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(input).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Regenerate password' }).click();
    await expect(input).not.toHaveValue(firstPassword);

    await checkbox.uncheck();
    await expect(input).toHaveCount(0);
    await checkbox.check();
    await expect(input).toHaveValue(/\S{12}/);
  },
);

test(
  'creates and reveals a one-time secret, then ' + 'clears its plaintext',
  async ({ page }) => {
    const { url } = await createSecret(page);
    expect(new URL(url).hash).toMatch(/^#[0-9a-f]{64}$/);

    await page.goto(url);
    await expect(page).toHaveTitle('Wisp | Reveal secret');
    await expect.poll(() => new URL(page.url()).hash).toBe('');
    await expect(
      page.getByText('The message is decrypted only for this request'),
    ).toBeVisible();
    await expect(page.getByText(/\d+m \d+s/)).toBeVisible();

    await page.getByRole('button', { name: 'Reveal secret' }).click();
    await expect(
      page.getByRole('heading', { name: 'Secret revealed', level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Revealed content' }),
    ).toHaveValue('A private test message');
    await page.getByRole('button', { name: 'Clear plaintext' }).click();
    await expect(
      page.getByRole('heading', { name: 'Plaintext cleared', level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Revealed content' }),
    ).toHaveCount(0);

    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Secret already consumed', level: 1 }),
    ).toBeVisible();
  },
);

test('a wrong password does not consume the protected secret', async ({
  page,
}) => {
  const { url } = await createSecret(page, { password: 'correct password' });
  await page.goto(url);
  await expect(page.getByLabel('Password required')).toBeVisible();

  await page.getByLabel('Password required').fill('incorrect password');
  await page.getByRole('button', { name: 'Reveal secret' }).click();
  await expect(
    page.getByText('The provided password is incorrect.'),
  ).toBeVisible();

  await page.getByLabel('Password required').fill('correct password');
  await page.getByRole('button', { name: 'Reveal secret' }).click();
  await expect(
    page.getByRole('heading', { name: 'Secret revealed', level: 1 }),
  ).toBeVisible();
});

test(
  'copies the share link, secret identifier, ' + 'and private revocation token',
  async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { url, secretId, token } = await createSecret(page);

    await page.getByRole('button', { name: 'Copy shareable URL' }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(url);

    await page.getByRole('button', { name: 'Copy secret identifier' }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(secretId);

    await page
      .getByRole('button', { name: 'Copy private revocation token' })
      .click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(token);
  },
);

test('confirms secret revocation and preserves cancellation', async ({
  page,
}) => {
  const { url, secretId } = await createSecret(page);
  expect(secretId).toBe(new URL(url).pathname.split('/').at(-1));

  await page.getByRole('button', { name: 'Revoke secret' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(
    'The share link will stop working immediately.',
  );
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'Revoke secret' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Revoke secret' })
    .click();
  await expect(
    page.getByText('The link can no longer be opened.'),
  ).toBeVisible();

  await page.goto(url);
  await expect(
    page.getByRole('heading', { name: 'Secret already consumed', level: 1 }),
  ).toBeVisible();
});

test('revokes a secret from the landing-page card', async ({ page }) => {
  const { url, secretId, token } = await createSecret(page);
  await page.getByRole('button', { name: 'Create another secret' }).click();

  await page.getByLabel('Secret identifier').fill(secretId);
  await page.getByLabel('Revocation token').fill(token);
  await page.getByRole('button', { name: 'Revoke secret' }).click();
  await expect(
    page.getByRole('heading', { name: 'Secret revoked' }),
  ).toBeVisible();

  await page.goto(url);
  await expect(
    page.getByRole('heading', { name: 'Secret already consumed', level: 1 }),
  ).toBeVisible();
});

test(
  'renders without horizontal overflow at the ' + 'required viewport sizes',
  async ({ page }) => {
    for (const viewport of [
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await expect(
        page.getByRole('heading', { name: 'Share it once. Let it disappear.' }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        `Horizontal overflow at ${viewport.width}x${viewport.height}`,
      ).toBe(true);

      const [createCard, revokeCard] = await page
        .getByRole('region', { name: 'Secret actions' })
        .locator(':scope > *')
        .evaluateAll((cards) =>
          cards.map((card) => {
            const { left, top } = card.getBoundingClientRect();
            return { left, top };
          }),
        );
      expect(createCard).toBeDefined();
      expect(revokeCard).toBeDefined();
      if (!createCard || !revokeCard) {
        throw new Error('Expected both secret action cards to render.');
      }
      if (viewport.width >= 1024) {
        expect(revokeCard.left).toBeGreaterThan(createCard.left);
        expect(revokeCard.top).toBe(createCard.top);
      } else {
        expect(revokeCard.top).toBeGreaterThan(createCard.top);
      }
    }
  },
);

test('authorizes Vercel cron cleanup requests', async ({ page }) => {
  const denied = await page.request.get('/api/cron/cleanup');
  expect(denied.status()).toBe(401);

  const authorized = await page.request.get('/api/cron/cleanup', {
    headers: { Authorization: 'Bearer playwright-test-cron-secret' },
  });
  expect(authorized.status()).toBe(200);
});
