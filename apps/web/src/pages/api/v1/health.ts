import type { NextApiRequest, NextApiResponse } from 'next';
import { sql } from 'drizzle-orm';

import { getDatabase } from '@/server/db';
import { sendError, setPrivateHeaders } from '@/server/http';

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

  try {
    const db = getDatabase();
    await Promise.resolve(db.execute(sql`select 1`));
    response.status(200).json({ status: 'ok' });
  } catch (error) {
    sendError(response, error);
  }
}
