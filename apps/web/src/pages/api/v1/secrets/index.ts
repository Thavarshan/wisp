import type { NextApiRequest, NextApiResponse } from 'next';

import { createSecretSchema } from '@wisp/validation';

import { getDatabase, getRuntimeEnv } from '@/server/db';
import { sendError, setPrivateHeaders } from '@/server/http';
import { enforceRateLimit } from '@/server/rate-limit';
import { createSecret } from '@/server/secrets';

export const config = {
  api: {
    bodyParser: { sizeLimit: '64kb' },
  },
};

export default async function handler(request: NextApiRequest, response: NextApiResponse) {
  setPrivateHeaders(response);
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    response.status(405).end();
    return;
  }

  try {
    const input = createSecretSchema.parse(request.body);
    const db = await getDatabase();
    await enforceRateLimit(
      db,
      'create',
      request.headers['cf-connecting-ip']?.toString() ?? request.socket.remoteAddress ?? 'unknown',
      10,
    );
    const env = await getRuntimeEnv();
    const result = await createSecret(db, input, env.WISP_ENCRYPTION_KEY_V1, env.WISP_BASE_URL);
    response.status(201).json(result);
  } catch (error) {
    sendError(response, error);
  }
}
