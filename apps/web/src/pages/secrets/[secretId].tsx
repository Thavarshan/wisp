import { useEffect, useState } from 'react';
import type { GetServerSideProps, InferGetServerSidePropsType } from 'next';
import { Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole } from 'lucide-react';

import { Button, Card, Input, Textarea } from '@wisp/ui';
import { apiErrorSchema, revealSecretResponseSchema } from '@wisp/validation';
import { SiteShell } from '@/components/site-shell';
import { getDatabase } from '@/server/db';
import { AppError } from '@/server/errors';
import { getSecretMetadata } from '@/server/secrets';

type Props = {
  secretId: string;
  hasPassword: boolean;
  expiresAt: string;
  unavailable: boolean;
  expired: boolean;
};

export const getServerSideProps: GetServerSideProps<Props> = async ({ params, res }) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const secretId = params?.secretId;
  if (typeof secretId !== 'string') {
    return { notFound: true };
  }

  try {
    const metadata = await getSecretMetadata(await getDatabase(), secretId);
    return {
      props: {
        secretId,
        hasPassword: metadata.has_password,
        expiresAt: metadata.expires_at,
        unavailable: false,
        expired: false,
      },
    };
  } catch (error) {
    const appError = error instanceof AppError ? error : null;
    if (!appError) {
      throw error;
    }
    return {
      props: {
        secretId,
        hasPassword: false,
        expiresAt: '',
        unavailable: true,
        expired: appError?.status === 410,
      },
    };
  }
};

export default function SecretPage({
  secretId,
  hasPassword,
  expiresAt,
  unavailable,
  expired,
}: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const [accessToken, setAccessToken] = useState('');
  const [password, setPassword] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = window.location.hash.slice(1);
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    if (/^[0-9a-f]{64}$/.test(token)) {
      setAccessToken(token);
    } else {
      setError('This secret link is incomplete or invalid.');
    }
  }, []);

  async function reveal() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/v1/secrets/${secretId}/reveal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: accessToken, password }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const parsedError = apiErrorSchema.safeParse(result);
        setError(
          parsedError.success ? parsedError.data.error.message : 'This secret is unavailable.',
        );
        return;
      }
      setContent(revealSecretResponseSchema.parse(result).content);
      setAccessToken('');
      setPassword('');
    } catch {
      setError('We could not reach Wisp. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SiteShell>
      <section className="mx-auto max-w-xl py-10 sm:py-16">
        <Card className="overflow-hidden border-violet-100 p-6 shadow-panel sm:p-9">
          {content ? (
            <div className="space-y-5">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <Eye size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-ink">Your secret message</h1>
                <p className="mt-1 text-sm text-slate-600">
                  This message has been permanently consumed.
                </p>
              </div>
              <Textarea
                readOnly
                aria-label="Secret message"
                value={content}
                className="min-h-48 bg-violet-25 text-base leading-7"
              />
            </div>
          ) : unavailable ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <EyeOff size={22} />
              </div>
              <h1 className="text-2xl font-semibold text-ink">
                {expired ? 'This secret has expired' : 'This secret is unavailable'}
              </h1>
              <p className="text-sm leading-6 text-slate-600">
                {expired
                  ? 'The expiration time passed before this message was opened.'
                  : 'It may have already been opened, revoked, or the link may be incorrect.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <LockKeyhole size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-ink">Someone sent you a secret</h1>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Open it once and it disappears. Expires {new Date(expiresAt).toISOString()} UTC.
                </p>
              </div>
              {hasPassword && (
                <div className="space-y-2">
                  <label
                    htmlFor="secret-password"
                    className="flex items-center gap-2 text-sm font-medium text-slate-800"
                  >
                    <KeyRound size={15} />
                    Enter the password
                  </label>
                  <Input
                    id="secret-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void reveal();
                    }}
                  />
                </div>
              )}
              {error && (
                <p role="alert" className="text-sm text-rose-700">
                  {error}
                </p>
              )}
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={!accessToken || loading || (hasPassword && !password)}
                onClick={() => void reveal()}
              >
                {loading ? (
                  <>
                    <LoaderCircle className="animate-spin" size={18} />
                    Opening securely…
                  </>
                ) : (
                  'Reveal secret once'
                )}
              </Button>
              <p className="text-center text-xs text-slate-500">
                Opening this message permanently deletes it.
              </p>
            </div>
          )}
        </Card>
      </section>
    </SiteShell>
  );
}
