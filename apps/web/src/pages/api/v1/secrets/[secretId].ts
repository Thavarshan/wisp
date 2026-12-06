import type { NextApiRequest, NextApiResponse } from 'next';

import { revokeSecretSchema } from '@wisp/validation';

import { getDatabase } from '@/server/db';
import { sendError, setPrivateHeaders } from '@/server/http';
import { enforceRateLimit } from '@/server/rate-limit';
import { getSecretMetadata, revokeSecret } from '@/server/secrets';

export const config = {
  api: {
    bodyParser: { sizeLimit: '4kb' },
  },
};

export default async function handler(request: NextApiRequest, response: NextApiResponse) {
  setPrivateHeaders(response);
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
    const db = await getDatabase();
    if (request.method === 'GET') {
      response.status(200).json(await getSecretMetadata(db, secretId));
      return;
    }
    if (request.method === 'DELETE') {
      const { revocation_token: token } = revokeSecretSchema.parse(request.body);
      await enforceRateLimit(
        db,
        'revoke',
        request.headers['cf-connecting-ip']?.toString() ??
          request.socket.remoteAddress ??
          'unknown',
        10,
      );
      await revokeSecret(db, secretId, token);
      response.status(204).end();
      return;
    }

    response.setHeader('Allow', 'GET, DELETE');
    response.status(405).end();
  } catch (error) {
    sendError(response, error);
  }
}
