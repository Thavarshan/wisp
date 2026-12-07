import type { NextApiRequest, NextApiResponse } from 'next';

import { expirationOptions } from '@wisp/validation';

import { setPrivateHeaders } from '@/server/http';

export default function handler(
  request: NextApiRequest,
  response: NextApiResponse,
) {
  setPrivateHeaders(response);
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.status(405).end();
    return;
  }

  response.status(200).json({ data: expirationOptions });
}
