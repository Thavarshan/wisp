import type { NextApiRequest, NextApiResponse } from 'next';

import { revealSecretSchema } from '@wisp/validation';

import { getDatabase, getRuntimeEnv } from '@/server/db';
import { sendError, setPrivateHeaders } from '@/server/http';
import { enforceRateLimit } from '@/server/rate-limit';
import { revealSecret } from '@/server/secrets';

export const config = {
  api: {
    bodyParser: { sizeLimit: '4kb' },
  },
};

export default async function handler(request: NextApiRequest, response: NextApiResponse) {
  setPrivateHeaders(response);
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    response.status(405).end();
    return;
  }

  const secretId = request.query.secretId;
  if (typeof secretId !== 'string') {
    response.status(404).json({
      error: {
        code: 'secret_unavailable',
        message: 'This secret is no longer available.',
      },
    });
    return;
  }

  try {
    const { access_token: accessToken, password } = revealSecretSchema.parse(request.body);
    const db = await getDatabase();
    await enforceRateLimit(
      db,
      `reveal:${secretId}`,
      request.headers['cf-connecting-ip']?.toString() ?? request.socket.remoteAddress ?? 'unknown',
      20,
    );
    const env = await getRuntimeEnv();
    const content = await revealSecret(db, secretId, accessToken, password, {
      v1: env.WISP_ENCRYPTION_KEY_V1,
    });
    response.status(200).json({ content });
  } catch (error) {
    sendError(response, error);
  }
}
