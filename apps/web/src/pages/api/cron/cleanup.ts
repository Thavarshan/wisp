import { timingSafeEqual } from 'node:crypto';
import type { NextApiRequest, NextApiResponse } from 'next';

import { cleanupExpiredRecords } from '@/server/maintenance';
import { getDatabase } from '@/server/db';
import { setPrivateHeaders } from '@/server/http';

export default async function handler(
  request: NextApiRequest,
  response: NextApiResponse,
) {
  setPrivateHeaders(response);
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.status(405).end();
    return;
  }

  const secret = process.env.CRON_SECRET;
  if (!secret) {
    response
      .status(503)
      .json({ error: 'Cron authorization is not configured.' });
    return;
  }

  const authorization = request.headers.authorization ?? '';
  const expected = Buffer.from(`Bearer ${secret}`);
  const supplied = Buffer.from(authorization);
  if (
    expected.length !== supplied.length ||
    !timingSafeEqual(expected, supplied)
  ) {
    response.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  try {
    await cleanupExpiredRecords(getDatabase(), Math.floor(Date.now() / 1000));
    response.status(200).json({ ok: true });
  } catch (error) {
    console.error('Scheduled cleanup failed.', error);
    response.status(500).json({ error: 'Cleanup failed.' });
  }
}
