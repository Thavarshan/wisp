import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowUpRight,
  Check,
  CircleHelp,
  Clock3,
  Copy,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { GetServerSideProps, InferGetServerSidePropsType } from 'next';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button, Card, Input, Textarea } from '@wisp/ui';
import {
  apiErrorSchema,
  createSecretResponseSchema,
  createSecretSchema,
  expirationOptions,
  MAX_CONTENT_LENGTH,
} from '@wisp/validation';

import { SiteShell } from '@/components/site-shell';

type CreatedSecret = {
  secret_id: string;
  revocation_token: string;
  share_url: string;
  expires_at: string;
  expiration: { value: string; label: string };
};

type FormValues = z.infer<typeof createSecretSchema>;

type Props = {
  options: typeof expirationOptions;
};

export const getServerSideProps: GetServerSideProps<Props> = async () => ({
  props: { options: [...expirationOptions] },
});

export default function Home({ options }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const [created, setCreated] = useState<CreatedSecret | null>(null);
  const [notice, setNotice] = useState('');
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revocation, setRevocation] = useState({
    secretId: '',
    token: '',
  });
  const [revoked, setRevoked] = useState(false);
  const [revokeError, setRevokeError] = useState('');

  const form = useForm<FormValues>({
    resolver: zodResolver(createSecretSchema),
    defaultValues: {
      content: '',
      expiration: 'one_day',
      password: '',
    },
  });

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label} copied.`);
    } catch {
      setNotice('Clipboard access was unavailable. Select and copy the value.');
    }
  }

  async function create(values: FormValues) {
    setBusy(true);
    setApiError('');
    setNotice('');
    try {
      const response = await fetch('/api/v1/secrets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const parsedError = apiErrorSchema.safeParse(result);
        setApiError(
          parsedError.success ? parsedError.data.error.message : 'Could not create your secret.',
        );
        return;
      }
      setCreated(createSecretResponseSchema.parse(result));
      form.reset({ content: '', expiration: 'one_day', password: '' });
    } catch {
      setApiError('We could not reach Wisp. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function revoke(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRevokeError('');
    setRevoked(false);
    try {
      const response = await fetch(`/api/v1/secrets/${encodeURIComponent(revocation.secretId)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revocation_token: revocation.token }),
      });
      if (!response.ok) {
        const result: unknown = await response.json();
        const parsedError = apiErrorSchema.safeParse(result);
        setRevokeError(
          parsedError.success
            ? parsedError.data.error.message
            : 'This secret could not be revoked.',
        );
        return;
      }
      setRevoked(true);
      setRevocation({ secretId: '', token: '' });
    } catch {
      setRevokeError('We could not reach Wisp. Check your connection and try again.');
    }
  }

  return (
    <SiteShell>
      <section className="mx-auto grid max-w-5xl gap-10 py-8 lg:grid-cols-[1fr_0.88fr] lg:items-center lg:gap-16 lg:py-16">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-violet-800 shadow-sm">
            <Sparkles aria-hidden="true" size={14} />A little more privacy, by default
          </div>
          <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Send a secret.
            <br />
            <span className="text-violet-600">Not a permanent link.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-slate-600 sm:text-lg">
            Share a private note that disappears after it is read. No accounts, no inboxes, no
            lingering copies.
          </p>
          <div className="mt-8 flex flex-wrap gap-5 text-sm text-slate-600">
            <span className="inline-flex items-center gap-2">
              <EyeOff size={17} className="text-violet-600" />
              Read once
            </span>
            <span className="inline-flex items-center gap-2">
              <LockKeyhole size={17} className="text-violet-600" />
              Encrypted at rest
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock3 size={17} className="text-violet-600" />
              Expires automatically
            </span>
          </div>
        </div>

        <Card className="overflow-hidden border-violet-100 shadow-panel">
          {created ? (
            <div className="space-y-5 p-5 sm:p-7">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <Check aria-hidden="true" size={22} />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-ink">Your secret is ready</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Share this link. It will work once, until{' '}
                  {new Date(created.expires_at).toLocaleString()}.
                </p>
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="share-link"
                  className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Private share link
                </label>
                <div className="flex gap-2">
                  <Input
                    id="share-link"
                    readOnly
                    value={created.share_url}
                    className="min-w-0 text-xs sm:text-sm"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    aria-label="Copy share link"
                    onClick={() => void copy(created.share_url, 'Share link')}
                  >
                    <Copy size={17} />
                  </Button>
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                  <KeyRound size={16} />
                  Save this revocation token
                </p>
                <p className="mt-1 text-xs leading-5 text-amber-900">
                  It is shown only once and is needed to revoke the link early.
                </p>
                <div className="mt-3 flex gap-2">
                  <Input
                    readOnly
                    aria-label="Revocation token"
                    value={created.revocation_token}
                    className="min-w-0 border-amber-200 bg-white font-mono text-xs"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label="Copy revocation token"
                    onClick={() => void copy(created.revocation_token, 'Revocation token')}
                  >
                    <Copy size={17} />
                  </Button>
                </div>
              </div>
              {notice && (
                <p role="status" className="text-sm text-violet-800">
                  {notice}
                </p>
              )}
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setCreated(null);
                  setNotice('');
                }}
              >
                <RotateCcw size={16} />
                Create another secret
              </Button>
            </div>
          ) : (
            <form className="space-y-5 p-5 sm:p-7" onSubmit={form.handleSubmit(create)}>
              <div>
                <h2 className="text-xl font-semibold text-ink">Create a secret</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Your message is encrypted before it is saved.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="content" className="text-sm font-medium text-slate-800">
                    Secret message
                  </label>
                  <span className="text-xs text-slate-500">
                    {Array.from(form.watch('content')).length}/{MAX_CONTENT_LENGTH}
                  </span>
                </div>
                <Textarea
                  id="content"
                  placeholder="Type or paste your private message…"
                  aria-invalid={Boolean(form.formState.errors.content)}
                  {...form.register('content')}
                />
                {form.formState.errors.content && (
                  <p className="text-sm text-rose-700">{form.formState.errors.content.message}</p>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="expiration" className="text-sm font-medium text-slate-800">
                    Expires after
                  </label>
                  <select
                    id="expiration"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-violet-500"
                    {...form.register('expiration')}
                  >
                    {options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="flex items-center gap-1.5 text-sm font-medium text-slate-800"
                  >
                    Password <span className="font-normal text-slate-400">optional</span>
                  </label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Add another layer"
                    aria-invalid={Boolean(form.formState.errors.password)}
                    {...form.register('password')}
                  />
                </div>
              </div>
              {form.formState.errors.password && (
                <p className="text-sm text-rose-700">{form.formState.errors.password.message}</p>
              )}
              {apiError && (
                <p role="alert" className="text-sm text-rose-700">
                  {apiError}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy ? (
                  <>
                    <LoaderCircle className="animate-spin" size={18} />
                    Encrypting your secret…
                  </>
                ) : (
                  <>
                    Create private link
                    <ArrowUpRight size={17} />
                  </>
                )}
              </Button>
              <p className="text-center text-xs leading-5 text-slate-500">
                No account needed. The access key stays in your link fragment.
              </p>
            </form>
          )}
        </Card>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 border-t border-violet-100 py-8 sm:grid-cols-3">
        {[
          {
            icon: Shield,
            title: 'Private by design',
            text: 'The message is encrypted before it reaches the database.',
          },
          {
            icon: CircleHelp,
            title: 'One-time access',
            text: 'After the message is opened, it is permanently removed.',
          },
          {
            icon: Clock3,
            title: 'Your timeline',
            text: 'Choose an expiry from five minutes to one week.',
          },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-3 rounded-xl p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700 shadow-sm ring-1 ring-violet-100">
              <Icon size={17} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">{text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-5xl border-t border-violet-100 pt-8">
        <details className="group rounded-xl bg-white/70 p-4 shadow-sm ring-1 ring-slate-200">
          <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 marker:hidden">
            <span className="flex items-center justify-between">
              Revoke a secret before it is opened
              <span className="text-violet-600 group-open:rotate-180">⌄</span>
            </span>
          </summary>
          <form className="mt-5 grid gap-3 sm:grid-cols-3" onSubmit={revoke}>
            <Input
              aria-label="Secret identifier"
              placeholder="Secret identifier"
              value={revocation.secretId}
              onChange={(event) => setRevocation({ ...revocation, secretId: event.target.value })}
              required
            />
            <Input
              aria-label="Revocation token"
              placeholder="Revocation token"
              value={revocation.token}
              onChange={(event) => setRevocation({ ...revocation, token: event.target.value })}
              required
            />
            <Button type="submit" variant="outline">
              Revoke link
            </Button>
            {revoked && (
              <p role="status" className="text-sm text-emerald-700 sm:col-span-3">
                The secret has been revoked.
              </p>
            )}
            {revokeError && (
              <p role="alert" className="text-sm text-rose-700 sm:col-span-3">
                {revokeError}
              </p>
            )}
          </form>
        </details>
      </section>
    </SiteShell>
  );
}
