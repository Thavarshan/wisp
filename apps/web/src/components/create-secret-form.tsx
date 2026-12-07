import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@wisp/ui';
import {
  createSecretSchema,
  MAX_CONTENT_LENGTH,
  type expirationOptions,
} from '@wisp/validation';

import { ExpirationOptions } from '@/components/expiration-options';
import { PasswordProtection } from '@/components/password-protection';
import { SecretContentInput } from '@/components/secret-content-input';
import { createSecret, SecretApiError } from '@/services/secret-api';

import type { CreatedSecret } from './secret-share-result';

type Props = {
  options: typeof expirationOptions;
  onCreated: (secret: CreatedSecret) => void;
};

type FormValues = z.infer<typeof createSecretSchema>;

export function CreateSecretForm({ options, onCreated }: Props) {
  const [passwordEnabled, setPasswordEnabled] = useState(false);
  const [apiError, setApiError] = useState('');
  const form = useForm<FormValues>({
    resolver: zodResolver(createSecretSchema),
    defaultValues: {
      content: '',
      expiration: options[0]?.value ?? 'one_day',
      password: '',
    },
  });
  const content = form.watch('content') ?? '';
  const expiration = form.watch('expiration');
  const password = form.watch('password') ?? '';
  const contentError = form.formState.errors.content?.message;
  const expirationError = form.formState.errors.expiration?.message;
  const passwordError = form.formState.errors.password?.message;

  async function submit(values: FormValues) {
    setApiError('');
    const payload = {
      content: values.content,
      expiration: values.expiration,
      password: passwordEnabled ? values.password || null : null,
    };

    try {
      const result = await createSecret(payload);
      onCreated({
        secretId: result.secret_id,
        shareUrl: result.share_url,
        revocationToken: result.revocation_token,
        expiresAt: result.expires_at,
        expiration: result.expiration,
        password: payload.password,
      });
      form.reset({
        content: '',
        expiration: options[0]?.value ?? 'one_day',
        password: '',
      });
      setPasswordEnabled(false);
    } catch (error) {
      if (error instanceof SecretApiError) {
        setApiError(error.message);
        for (const field of ['content', 'expiration', 'password'] as const) {
          const fieldMessage = error.fieldErrors[field]?.[0];
          if (fieldMessage) {
            form.setError(field, { type: 'server', message: fieldMessage });
          }
        }
        return;
      }

      setApiError(
        'We could not reach Wisp. Check your connection and try again.',
      );
    }
  }

  return (
    <>
      <CardHeader className="space-y-2 border-b border-border/60">
        <div>
          <h2 className="text-xl font-semibold">Create a secret</h2>
          <CardDescription>
            It will be deleted after it is revealed or expires.
          </CardDescription>
        </div>
      </CardHeader>

      <form
        onSubmit={(event) => {
          void form.handleSubmit(submit)(event);
        }}
      >
        <div className="space-y-6 p-6">
          <SecretContentInput
            value={content}
            onChange={(value) =>
              form.setValue('content', value, {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              })
            }
            error={contentError}
          />

          <ExpirationOptions
            value={expiration}
            onChange={(value) =>
              form.setValue('expiration', value, {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              })
            }
            error={expirationError}
          />

          <PasswordProtection
            enabled={passwordEnabled}
            onEnabledChange={setPasswordEnabled}
            password={password}
            onPasswordChange={(value) =>
              form.setValue('password', value, {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              })
            }
            error={passwordError}
          />

          {apiError && (
            <Alert variant="destructive" aria-live="assertive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertTitle>Could not create the link</AlertTitle>
              <AlertDescription>{apiError}</AlertDescription>
            </Alert>
          )}
        </div>

        <CardFooter
          className={[
            'flex-col items-stretch gap-3 border-t',
            'border-border/60 pt-6',
          ].join(' ')}
        >
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={
              form.formState.isSubmitting ||
              Array.from(content).length > MAX_CONTENT_LENGTH
            }
          >
            {form.formState.isSubmitting ? (
              <>
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Creating secure link…</span>
              </>
            ) : (
              <>
                <span>Create secure link</span>
                <ArrowRight className="ml-auto size-4" aria-hidden="true" />
              </>
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            By continuing, you confirm you have permission to share this
            information.
          </p>
        </CardFooter>
      </form>
    </>
  );
}
