import {
  apiErrorSchema,
  createSecretResponseSchema,
  revealSecretResponseSchema,
  type CreateSecretInput,
} from '@wisp/validation';

export class SecretApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code = 'request_failed',
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = 'SecretApiError';
  }
}

async function throwApiError(response: Response): Promise<never> {
  try {
    const body: unknown = await response.json();
    const parsed = apiErrorSchema.safeParse(body);
    if (parsed.success) {
      throw new SecretApiError(
        parsed.data.error.message,
        response.status,
        parsed.data.error.code,
        parsed.data.error.fields ?? {},
      );
    }
  } catch (error) {
    if (error instanceof SecretApiError) {
      throw error;
    }
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }

  throw new SecretApiError(
    `The request failed with status ${response.status}.`,
    response.status,
  );
}

export async function createSecret(input: CreateSecretInput) {
  const response = await fetch('/api/v1/secrets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    return throwApiError(response);
  }

  const result: unknown = await response.json();
  return createSecretResponseSchema.parse(result);
}

export async function revealSecret(
  secretId: string,
  input: { access_token: string; password: string | null },
) {
  const response = await fetch(
    `/api/v1/secrets/${encodeURIComponent(secretId)}/reveal`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );

  if (!response.ok) {
    return throwApiError(response);
  }

  const result: unknown = await response.json();
  return revealSecretResponseSchema.parse(result);
}

export async function revokeSecret(secretId: string, revocationToken: string) {
  const response = await fetch(
    `/api/v1/secrets/${encodeURIComponent(secretId)}`,
    {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revocation_token: revocationToken }),
    },
  );

  if (!response.ok) {
    return throwApiError(response);
  }
}
