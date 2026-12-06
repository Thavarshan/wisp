import { AlertCircle, Check, Eye, LoaderCircle, ShieldAlert, Trash2 } from 'lucide-react';
import type { GetServerSideProps, InferGetServerSidePropsType } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  Input,
} from '@wisp/ui';
import { MAX_PASSWORD_BYTES } from '@wisp/validation';

import { CopyButton } from '@/components/copy-button';
import { SecretContentInput } from '@/components/secret-content-input';
import { SiteShell } from '@/components/site-shell';
import { consumeAccessToken } from '@/lib/secret-link';
import { AppError } from '@/server/errors';
import { getDatabase } from '@/server/db';
import { getSecretMetadata } from '@/server/secrets';
import { revealSecret, SecretApiError } from '@/services/secret-api';

type Props = {
  secretId: string;
  hasPassword: boolean;
  expiresAt: string;
  unavailable: boolean;
  expired: boolean;
};

type RevealStatus =
  'ready' | 'revealing' | 'revealed' | 'cleared' | 'expired' | 'consumed' | 'error';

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
        expired: appError.status === 410,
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
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState('');
  const [status, setStatus] = useState<RevealStatus>(
    unavailable ? (expired ? 'expired' : 'consumed') : 'ready',
  );
  const accessTokenRef = useRef<string | null>(null);
  const contentRef = useRef<string | null>(null);

  const updateAccessToken = useCallback((value: string | null) => {
    accessTokenRef.current = value;
    setAccessToken(value ?? '');
  }, []);

  const updateContent = useCallback((value: string | null) => {
    contentRef.current = value;
    setContent(value);
  }, []);

  useEffect(() => {
    const token = consumeAccessToken();
    if (token) {
      updateAccessToken(token);
    } else if (!unavailable) {
      setError('This secret link is incomplete or invalid.');
    }

    const clearSensitiveState = () => {
      updateAccessToken(null);
      updateContent(null);
      setPassword('');
    };
    window.addEventListener('pagehide', clearSensitiveState);

    return () => {
      window.removeEventListener('pagehide', clearSensitiveState);
      accessTokenRef.current = null;
      contentRef.current = null;
    };
  }, [unavailable, updateAccessToken, updateContent]);

  useEffect(() => {
    if (
      !expiresAt ||
      status === 'revealed' ||
      status === 'cleared' ||
      status === 'consumed' ||
      status === 'expired'
    ) {
      return;
    }

    const expiresAtMillis = new Date(expiresAt).getTime();
    if (!Number.isFinite(expiresAtMillis)) {
      return;
    }

    const updateCountdown = () => {
      const timeLeft = expiresAtMillis - Date.now();
      if (timeLeft <= 0) {
        setCountdown('Expired');
        setStatus('expired');
        setError('This secret has expired.');
        updateAccessToken(null);
        setPassword('');
        return;
      }

      const totalSeconds = Math.floor(timeLeft / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      setCountdown(hours > 0 ? `${hours}h ${minutes}m ${seconds}s` : `${minutes}m ${seconds}s`);
    };

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [expiresAt, status, updateAccessToken]);

  async function handleReveal() {
    const token = accessTokenRef.current;
    if (!token || status === 'revealing' || status === 'revealed' || status === 'expired') {
      return;
    }

    setStatus('revealing');
    setError('');

    try {
      const result = await revealSecret(secretId, {
        access_token: token,
        password: hasPassword ? password : null,
      });
      updateContent(result.content);
      updateAccessToken(null);
      setPassword('');
      setStatus('revealed');
    } catch (caught) {
      if (caught instanceof SecretApiError && caught.status === 410) {
        setStatus('expired');
        updateAccessToken(null);
        setError(caught.message);
      } else if (caught instanceof SecretApiError && caught.status === 404) {
        setStatus('consumed');
        updateAccessToken(null);
        setError(caught.message);
      } else if (caught instanceof SecretApiError) {
        setStatus('error');
        setError(caught.fieldErrors.password?.[0] ?? caught.message);
      } else {
        setStatus('error');
        setError('We could not reach Wisp. Check your connection and try again.');
      }
      setPassword('');
    }
  }

  const heading = {
    ready: 'Ready to reveal',
    revealing: 'Revealing secret',
    revealed: 'Secret revealed',
    cleared: 'Plaintext cleared',
    expired: 'Secret expired',
    consumed: 'Secret already consumed',
    error: 'Ready to reveal',
  }[status];

  return (
    <SiteShell>
      <Head>
        <title>Reveal secret · Wisp</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <section className="mx-auto w-full max-w-2xl">
        <div className="sr-only" aria-live="polite">
          {heading}
        </div>
        <Card className="border-border/80 bg-card/95 shadow-xl shadow-primary/5 backdrop-blur">
          <CardHeader className="space-y-3 border-b border-border/60">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
                  One-time secret
                </p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                  {heading}
                </h1>
              </div>
              {status === 'ready' || status === 'error' || status === 'revealing' ? (
                <Badge variant="secondary" className="shrink-0">
                  {countdown}
                </Badge>
              ) : status === 'revealed' ? (
                <Badge variant="outline" className="shrink-0">
                  Revealed
                </Badge>
              ) : (
                <Badge variant="destructive" className="shrink-0">
                  Unavailable
                </Badge>
              )}
            </div>
            <p className="max-w-xl text-sm leading-6 text-muted-foreground">
              A successful reveal permanently deletes the stored message. Only continue if you are
              the intended recipient.
            </p>
          </CardHeader>

          <CardContent className="space-y-5 pt-6">
            {status === 'ready' && accessToken && (
              <Alert className="border-primary/20 bg-primary/5">
                <ShieldAlert className="size-4 text-primary" aria-hidden="true" />
                <AlertTitle>One-time access</AlertTitle>
                <AlertDescription>
                  The message is decrypted only for this request and cannot be retrieved again after
                  a successful reveal.
                </AlertDescription>
              </Alert>
            )}

            {status === 'ready' && !accessToken && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertTitle>Secure link key missing</AlertTitle>
                <AlertDescription>
                  {error ||
                    'Open the original share link again. The key is never retained after this page is refreshed.'}
                </AlertDescription>
              </Alert>
            )}

            {status === 'revealed' && (
              <Alert className="border-emerald-500/30 bg-emerald-500/5 text-foreground">
                <Check
                  className="size-4 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <AlertTitle>Secret revealed</AlertTitle>
                <AlertDescription>
                  The server copy has been deleted. Clear this screen when you are finished.
                </AlertDescription>
              </Alert>
            )}

            {status === 'cleared' && (
              <Alert>
                <Check className="size-4" aria-hidden="true" />
                <AlertTitle>Plaintext cleared from this page.</AlertTitle>
                <AlertDescription>This tab no longer holds the revealed message.</AlertDescription>
              </Alert>
            )}

            {(status === 'consumed' || status === 'expired') && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertTitle>
                  {status === 'consumed' ? 'Secret already consumed' : 'Secret expired'}
                </AlertTitle>
                <AlertDescription>
                  {error ||
                    (status === 'expired'
                      ? 'The expiration time passed before this message was opened.'
                      : 'It may have already been opened, revoked, or the link may be incorrect.')}
                </AlertDescription>
              </Alert>
            )}

            {(status === 'ready' || status === 'error' || status === 'revealing') && (
              <div className="space-y-4">
                {hasPassword && (
                  <div className="space-y-2">
                    <label htmlFor="password" className="text-sm font-medium">
                      Password required
                    </label>
                    <Input
                      id="password"
                      value={password}
                      onChange={(event) => setPassword(event.currentTarget.value)}
                      type="password"
                      autoComplete="off"
                      disabled={status === 'revealing' || !accessToken}
                      aria-invalid={Boolean(error)}
                      aria-describedby="password-help password-error"
                      placeholder="Enter the password shared with you"
                      maxLength={MAX_PASSWORD_BYTES}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') void handleReveal();
                      }}
                    />
                    <p id="password-help" className="text-xs text-muted-foreground">
                      The password is never stored by Wisp.
                    </p>
                    {status === 'error' && (
                      <p id="password-error" className="text-sm text-destructive" role="alert">
                        {error}
                      </p>
                    )}
                  </div>
                )}

                {status === 'error' && !hasPassword && (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" aria-hidden="true" />
                    <AlertTitle>Reveal failed</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
              </div>
            )}

            {status === 'revealed' && content !== null && (
              <SecretContentInput
                id="revealed-secret"
                value={content}
                onChange={() => undefined}
                label="Revealed content"
                helperText="Plaintext is only held in this page until you clear it."
                infoText=""
                readOnly
                required={false}
              />
            )}
          </CardContent>

          <CardFooter className="flex-col gap-3 border-t border-border/60 pt-6 sm:flex-row sm:justify-end">
            {status === 'revealed' && content !== null && (
              <>
                <CopyButton text={content} label="Copy revealed content" />
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    updateContent(null);
                    setStatus('cleared');
                  }}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Clear plaintext
                </Button>
              </>
            )}

            {status === 'cleared' && (
              <Button asChild>
                <Link href="/">Return to Wisp</Link>
              </Button>
            )}

            {(status === 'ready' || status === 'error' || status === 'revealing') && (
              <Button
                type="button"
                size="lg"
                className="w-full sm:w-auto"
                disabled={
                  !accessToken || status === 'revealing' || (hasPassword && password.length === 0)
                }
                onClick={() => void handleReveal()}
              >
                {status === 'revealing' ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
                {status === 'revealing' ? 'Revealing…' : 'Reveal secret'}
              </Button>
            )}
          </CardFooter>
        </Card>
      </section>
    </SiteShell>
  );
}
