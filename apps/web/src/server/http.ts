import type { NextApiRequest, NextApiResponse } from 'next';

import type { ApiError } from '@wisp/contracts';
import { ZodError } from 'zod';

import { AppError } from './errors';

/**
 * Applies no-store and defensive response headers to private API responses.
 *
 * @param response - The outgoing Next.js API response.
 */
export function setPrivateHeaders(response: NextApiResponse): void {
  response.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  response.setHeader('Pragma', 'no-cache');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.setHeader('X-Frame-Options', 'DENY');
}

/**
 * Converts known application and validation failures into API error responses.
 *
 * @param response - The outgoing response.
 * @param error - The error to translate.
 */
export function sendError(
  response: NextApiResponse<ApiError>,
  error: unknown,
): void {
  if (error instanceof AppError) {
    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.fields ? { fields: error.fields } : {}),
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    const fields: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (typeof field === 'string') {
        fields[field] ??= [];
        fields[field].push(issue.message);
      }
    }
    response.status(400).json({
      error: {
        code: 'validation_error',
        message: 'Check the submitted values and try again.',
        fields,
      },
    });
    return;
  }

  console.error('Unexpected request failure.');
  response.status(500).json({
    error: {
      code: 'internal_error',
      message: 'Something went wrong. Please try again.',
    },
  });
}

/**
 * Resolves the request address using the trusted proxy headers available.
 *
 * @param request - The incoming Next.js API request.
 * @returns The address used for rate-limit bucketing.
 */
export function getClientAddress(request: NextApiRequest): string {
  const realAddress = request.headers['x-real-ip'];
  if (typeof realAddress === 'string' && realAddress.length > 0) {
    return realAddress;
  }
  const forwardedAddresses = request.headers['x-forwarded-for'];
  if (typeof forwardedAddresses === 'string' && forwardedAddresses.length > 0) {
    return forwardedAddresses.split(',')[0]?.trim() ?? 'unknown';
  }
  return request.socket.remoteAddress ?? 'unknown';
}
