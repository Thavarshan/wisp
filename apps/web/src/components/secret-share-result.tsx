import { useState } from 'react';
import { AlertTriangle, Check, ShieldAlert, Trash2 } from 'lucide-react';

import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  Input,
} from '@wisp/ui';

import { CopyButton } from '@/components/copy-button';
import { SecretApiError, revokeSecret } from '@/services/secret-api';

export type CreatedSecret = {
  secretId: string;
  shareUrl: string;
  revocationToken: string;
  expiresAt: string;
  expiration: { value: string; label: string };
  password: string | null;
};

type Props = {
  secret: CreatedSecret;
  onCreateAnother: () => void;
};

export function SecretShareResult({ secret, onCreateAnother }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'revoking' | 'revoked'>('idle');
  const [error, setError] = useState('');

  async function confirmRevoke() {
    setDialogOpen(false);
    setStatus('revoking');
    setError('');

    try {
      await revokeSecret(secret.secretId, secret.revocationToken);
      setStatus('revoked');
    } catch (caught) {
      setStatus('idle');
      setError(
        caught instanceof SecretApiError
          ? caught.message
          : 'Unable to revoke this secret. Please try again.',
      );
    }
  }

  return (
    <section className="mx-auto w-full max-w-2xl">
      <Card
        className={[
          'border-border/80 bg-card/95 shadow-xl',
          'shadow-primary/5 backdrop-blur',
        ].join(' ')}
      >
        <CardHeader className="space-y-4 border-b border-border/60">
          <div
            className={[
              'flex flex-col gap-4 sm:flex-row sm:items-start',
              'sm:justify-between',
            ].join(' ')}
          >
            <div className="min-w-0 space-y-2">
              <div
                className={[
                  'inline-flex size-10 items-center justify-center',
                  'rounded-xl bg-emerald-500/10 text-emerald-600',
                  'dark:text-emerald-400',
                ].join(' ')}
              >
                <Check className="size-5" aria-hidden="true" />
              </div>
              <h1
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
                aria-live="polite"
              >
                Your secure link is ready
              </h1>
              <p className="max-w-xl text-sm leading-6 text-muted-foreground">
                Send the link to the intended recipient. It will work once and
                then the secret is permanently deleted.
              </p>
            </div>
            <div
              className={[
                'flex shrink-0 flex-wrap justify-start gap-2',
                'sm:justify-end',
              ].join(' ')}
            >
              <Badge variant="secondary">{secret.expiration.label}</Badge>
              {secret.password && (
                <Badge variant="outline">Password protected</Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="share-link" className="text-sm font-medium">
                Shareable URL
              </label>
              <span className="text-right text-xs text-muted-foreground">
                Expires {new Date(secret.expiresAt).toLocaleString()}
              </span>
            </div>
            <div className="flex gap-2">
              <Input
                id="share-link"
                value={secret.shareUrl}
                readOnly
                className="min-w-0 font-mono text-xs"
                aria-describedby="share-link-help"
                onFocus={(event) => event.currentTarget.select()}
              />
              <CopyButton text={secret.shareUrl} label="Copy shareable URL" />
            </div>
            <p id="share-link-help" className="text-xs text-muted-foreground">
              Focus the field to select the full link.
            </p>
          </div>

          <div
            className={[
              'space-y-2 rounded-lg border border-border/70',
              'bg-background/60 p-4',
            ].join(' ')}
          >
            <label htmlFor="created-secret-id" className="text-sm font-medium">
              Secret identifier
            </label>
            <div className="flex gap-2">
              <Input
                id="created-secret-id"
                value={secret.secretId}
                readOnly
                className="min-w-0 font-mono text-xs"
                onFocus={(event) => event.currentTarget.select()}
              />
              <CopyButton
                text={secret.secretId}
                label="Copy secret identifier"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Use this with the private revocation token below to revoke the
              secret.
            </p>
          </div>

          {secret.password && (
            <div
              className={[
                'space-y-2 rounded-lg border border-primary/20',
                'bg-primary/5 p-4',
              ].join(' ')}
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                <ShieldAlert
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Separate password
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                Send this password through a different channel. It is not
                included in the link.
              </p>
              <div className="flex gap-2">
                <Input
                  value={secret.password}
                  readOnly
                  type="text"
                  aria-label="Secret password"
                  className="min-w-0 font-mono"
                />
                <CopyButton
                  text={secret.password}
                  label="Copy secret password"
                />
              </div>
            </div>
          )}

          <div
            className={[
              'space-y-2 rounded-lg border border-amber-500/30',
              'bg-amber-500/5 p-4',
            ].join(' ')}
            role="note"
          >
            <div
              className={[
                'flex items-center gap-2 text-sm font-medium',
                'text-amber-700 dark:text-amber-300',
              ].join(' ')}
            >
              <ShieldAlert className="size-4" aria-hidden="true" />
              Private revocation token
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              Keep this token private. Anyone with it can delete the secret
              before it is viewed. It is shown only once.
            </p>
            <div className="flex gap-2">
              <Input
                value={secret.revocationToken}
                readOnly
                type="text"
                aria-label="Revocation token"
                className="min-w-0 font-mono text-xs"
              />
              <CopyButton
                text={secret.revocationToken}
                label="Copy private revocation token"
              />
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="size-4" aria-hidden="true" />
              <AlertDescription>
                <strong>Revocation failed.</strong> {error}
              </AlertDescription>
            </Alert>
          )}

          {status === 'revoked' && (
            <Alert aria-live="polite">
              <Check className="size-4" aria-hidden="true" />
              <AlertDescription>
                <strong className="font-semibold">Secret revoked.</strong> The
                link can no longer be opened.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>

        <CardFooter
          className={[
            'flex-col gap-3 border-t border-border/60 pt-6',
            'sm:flex-row sm:justify-between',
          ].join(' ')}
        >
          <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="destructive"
                disabled={status === 'revoking' || status === 'revoked'}
              >
                <Trash2 className="mr-2 size-4" aria-hidden="true" />
                {status === 'revoking'
                  ? 'Revoking…'
                  : status === 'revoked'
                    ? 'Secret revoked'
                    : 'Revoke secret'}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <div className="flex items-start gap-3">
                <div
                  className={[
                    'flex size-10 shrink-0 items-center justify-center',
                    'rounded-full bg-destructive/10 text-destructive',
                  ].join(' ')}
                >
                  <AlertTriangle className="size-5" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <AlertDialogTitle>Revoke this secret?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The share link will stop working immediately. This cannot be
                    undone.
                  </AlertDialogDescription>
                </div>
              </div>
              <div
                className={[
                  'flex flex-col-reverse gap-2 sm:flex-row',
                  'sm:justify-end',
                ].join(' ')}
              >
                <AlertDialogCancel asChild>
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </AlertDialogCancel>
                <AlertDialogAction asChild>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => void confirmRevoke()}
                  >
                    Revoke secret
                  </Button>
                </AlertDialogAction>
              </div>
            </AlertDialogContent>
          </AlertDialog>
          <Button type="button" variant="outline" onClick={onCreateAnother}>
            Create another secret
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}
