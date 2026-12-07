import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { createSecretResponseSchema } from '@wisp/validation';

const baseURL = process.env.PLAYWRIGHT_BASE_URL;

if (!baseURL) {
  throw new Error(
    'PLAYWRIGHT_BASE_URL must point to the deployed production URL.',
  );
}

test(
  'production UI, health endpoint, and one-time ' + 'secret lifecycle work',
  async ({ page }) => {
    const origin = new URL(baseURL).origin;
    const essentialResourceTypes = new Set([
      'document',
      'script',
      'stylesheet',
    ]);
    const failedEssentialRequests: string[] = [];
    const browserErrors: string[] = [];
    const loadedEssentialResourceTypes = new Set<string>();

    page.on('console', (message) => {
      if (message.type() === 'error') {
        browserErrors.push(message.text());
      }
    });
    page.on('pageerror', (error) => browserErrors.push(error.message));
    page.on('requestfailed', (request) => {
      const requestUrl = new URL(request.url());
      if (
        requestUrl.origin === origin &&
        essentialResourceTypes.has(request.resourceType())
      ) {
        const failure = request.failure()?.errorText ?? 'failed';
        failedEssentialRequests.push(
          `${request.resourceType()} ${requestUrl.pathname}: ` + failure,
        );
      }
    });
    page.on('response', (response) => {
      const request = response.request();
      const responseUrl = new URL(response.url());
      if (
        responseUrl.origin !== origin ||
        !essentialResourceTypes.has(request.resourceType())
      ) {
        return;
      }

      if (response.status() >= 400) {
        failedEssentialRequests.push(
          `${request.resourceType()} ${responseUrl.pathname}: ` +
            response.status(),
        );
      } else {
        loadedEssentialResourceTypes.add(request.resourceType());
      }
    });

    const homepage = await page.goto('/');
    expect(homepage?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: 'Share it once. Let it disappear.' }),
    ).toBeVisible();
    await expect(page.getByLabel('Secret identifier')).toBeVisible();
    expect(loadedEssentialResourceTypes.has('script')).toBe(true);
    expect(loadedEssentialResourceTypes.has('stylesheet')).toBe(true);
    expect(failedEssentialRequests).toEqual([]);

    const healthResponse = await fetch(new URL('/api/v1/health', baseURL), {
      signal: AbortSignal.timeout(20_000),
    });
    expect(healthResponse.status).toBe(200);
    expect(await healthResponse.json()).toEqual({ status: 'ok' });

    const content = `Wisp production smoke ${randomUUID()}`;
    const createResponse = await fetch(new URL('/api/v1/secrets', baseURL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, expiration: 'five_minutes' }),
      signal: AbortSignal.timeout(20_000),
    });
    expect(createResponse.status).toBe(201);

    const parsedCreation = createSecretResponseSchema.safeParse(
      await createResponse.json(),
    );
    if (!parsedCreation.success) {
      throw new Error(
        'Production secret creation returned an invalid response.',
      );
    }

    const {
      secret_id: secretId,
      share_url: shareUrl,
      expiration,
    } = parsedCreation.data;
    expect(expiration.value).toBe('five_minutes');
    const accessToken = new URL(shareUrl).hash.slice(1);
    const revealUrl = new URL(
      `/api/v1/secrets/${encodeURIComponent(secretId)}/reveal`,
      baseURL,
    );
    const revealOptions: RequestInit = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ access_token: accessToken }),
      signal: AbortSignal.timeout(20_000),
    };

    const firstReveal = await fetch(revealUrl, revealOptions);
    expect(firstReveal.status).toBe(200);
    expect(await firstReveal.json()).toEqual({ content });

    const secondReveal = await fetch(revealUrl, revealOptions);
    expect(secondReveal.status).toBe(404);

    expect(browserErrors).toEqual([]);
  },
);
