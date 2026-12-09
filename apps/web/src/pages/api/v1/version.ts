import type { NextApiRequest, NextApiResponse } from 'next';

import { setPrivateHeaders } from '@/server/http';

type VersionResponse = { commit: string | null };

export default function handler(
  request: NextApiRequest,
  response: NextApiResponse<VersionResponse>,
) {
  setPrivateHeaders(response);
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.status(405).end();
    return;
  }

  response.status(200).json({
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
  });
}
