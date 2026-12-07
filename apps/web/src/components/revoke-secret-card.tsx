import { AlertCircle, Check, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  Input,
  Label,
} from '@wisp/ui';

import { SecretApiError, revokeSecret } from '@/services/secret-api';

export function RevokeSecretCard() {
  const [secretId, setSecretId] = useState('');
  const [revocationToken, setRevocationToken] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'revoked'>(
    'idle',
  );
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('submitting');
    setError('');

    try {
      await revokeSecret(secretId, revocationToken);
      setSecretId('');
      setRevocationToken('');
      setStatus('revoked');
    } catch (caught) {
      setStatus('idle');
      setError(
        caught instanceof SecretApiError
          ? caught.message
          : 'We could not reach Wisp. Check your connection and try again.',
      );
    }
  }

  return (
    <Card
      className={[
        'border-border/80 bg-card/90 shadow-md',
        'shadow-primary/5',
        'transition-[border-color,box-shadow] duration-200',
        'focus-within:border-amber-500/40',
        'hover:border-amber-500/30 hover:shadow-lg',
        'motion-reduce:transition-none',
      ].join(' ')}
    >
      <CardHeader className="space-y-2 border-b border-border/60">
        <div>
          <h2 className="text-xl font-semibold">Revoke a secret</h2>
          <CardDescription>
            Stop a private link before it is opened.
          </CardDescription>
        </div>
      </CardHeader>

      <form
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        <CardContent className="space-y-4 pt-6">
          <p className="text-sm leading-6 text-muted-foreground">
            Enter the secret identifier and private revocation token shown when
            you created the link. Revocation cannot be undone.
          </p>

          <div className="space-y-2">
            <Label htmlFor="revoke-secret-id">Secret identifier</Label>
            <Input
              id="revoke-secret-id"
              value={secretId}
              onChange={(event) => {
                setSecretId(event.currentTarget.value);
                setStatus('idle');
                setError('');
              }}
              placeholder="Secret identifier"
              autoComplete="off"
              maxLength={64}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="revoke-token">Revocation token</Label>
            <Input
              id="revoke-token"
              value={revocationToken}
              onChange={(event) => {
                setRevocationToken(event.currentTarget.value);
                setStatus('idle');
                setError('');
              }}
              placeholder="Private revocation token"
              autoComplete="off"
              maxLength={64}
              required
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertTitle>Could not revoke this secret</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {status === 'revoked' && (
            <Alert>
              <Check className="size-4" aria-hidden="true" />
              <AlertTitle>Secret revoked</AlertTitle>
              <AlertDescription>
                The link can no longer be opened.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>

        <CardFooter className="border-t border-border/60 pt-6">
          <Button
            type="submit"
            variant="outline"
            className={[
              'w-full border-amber-500/40 text-amber-800',
              'hover:bg-amber-500/10 hover:text-amber-900',
              'dark:text-amber-300 dark:hover:text-amber-200',
            ].join(' ')}
            disabled={status === 'submitting' || !secretId || !revocationToken}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {status === 'submitting' ? 'Revoking…' : 'Revoke secret'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
