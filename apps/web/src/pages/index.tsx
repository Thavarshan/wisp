import type { GetServerSideProps, InferGetServerSidePropsType } from 'next';
import Head from 'next/head';
import { useState } from 'react';

import { Badge, Card } from '@wisp/ui';
import { expirationOptions } from '@wisp/validation';

import { CreateSecretForm } from '@/components/create-secret-form';
import { RevokeSecretCard } from '@/components/revoke-secret-card';
import {
  SecretShareResult,
  type CreatedSecret,
} from '@/components/secret-share-result';
import { SiteShell } from '@/components/site-shell';

type Props = {
  options: typeof expirationOptions;
};

export const getServerSideProps: GetServerSideProps<Props> = () =>
  Promise.resolve({ props: { options: [...expirationOptions] } });

export default function Home({
  options,
}: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const [created, setCreated] = useState<CreatedSecret | null>(null);

  return (
    <SiteShell align="start">
      <Head>
        <title>Wisp | Share a secret</title>
        <meta
          name="description"
          content={
            'Share a private link that can be opened once and ' +
            'disappears after it is revealed or expires.'
          }
        />
      </Head>
      {created ? (
        <SecretShareResult
          secret={created}
          onCreateAnother={() => setCreated(null)}
        />
      ) : (
        <section className="w-full space-y-8 py-8 sm:py-10 lg:py-12">
          <header className="max-w-3xl space-y-4">
            <div className="space-y-2">
              <p
                className={[
                  'text-xs font-semibold uppercase tracking-[0.16em]',
                  'text-primary',
                ].join(' ')}
              >
                Built for private handoffs
              </p>
              <h1
                className={[
                  'max-w-2xl text-3xl font-semibold tracking-tight',
                  'text-foreground sm:text-4xl',
                ].join(' ')}
              >
                Share it once. Let it disappear.
              </h1>
            </div>
            <p
              className={[
                'max-w-2xl text-sm leading-6 text-muted-foreground',
                'sm:text-base sm:leading-7',
              ].join(' ')}
            >
              Create a private link for sensitive information. It can be opened
              once, then disappears automatically when revealed or expired.
            </p>
            <div
              className="flex flex-wrap gap-2"
              aria-label="Security properties"
            >
              <Badge variant="outline">Encrypted at rest</Badge>
              <Badge variant="outline">One-time access</Badge>
              <Badge variant="outline">Auto-deletes</Badge>
            </div>
          </header>

          <section
            aria-label="Secret actions"
            className={[
              'grid items-start gap-5',
              'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]',
              'lg:gap-6',
            ].join(' ')}
          >
            <Card
              className={[
                'overflow-hidden border-primary/20 bg-card shadow-lg',
                'shadow-primary/5',
                'transition-[border-color,box-shadow] duration-200',
                'focus-within:border-primary/40',
                'hover:border-primary/35 hover:shadow-xl',
                'motion-reduce:transition-none',
              ].join(' ')}
            >
              <CreateSecretForm options={options} onCreated={setCreated} />
            </Card>
            <RevokeSecretCard />
          </section>
        </section>
      )}
    </SiteShell>
  );
}
