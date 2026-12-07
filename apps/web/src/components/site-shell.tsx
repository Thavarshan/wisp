import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { ThemeMenu } from './theme-menu';

export function SiteShell({
  children,
  align = 'center',
}: {
  children: ReactNode;
  align?: 'center' | 'start';
}) {
  return (
    <div
      className={[
        'relative min-h-screen overflow-hidden bg-background',
        'text-foreground',
      ].join(' ')}
    >
      <div
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className={[
            'absolute left-1/2 top-[-18rem] size-[36rem]',
            '-translate-x-1/2 rounded-full bg-primary/10 blur-3xl',
            'dark:bg-primary/5',
          ].join(' ')}
        />
        <div
          className={[
            'absolute bottom-[-20rem] right-[-10rem] size-[34rem]',
            'rounded-full bg-accent/70 blur-3xl dark:bg-accent/10',
          ].join(' ')}
        />
      </div>

      <header
        className={[
          'mx-auto flex w-full max-w-6xl items-center',
          'justify-between px-5 py-5 sm:px-8',
        ].join(' ')}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className={[
              'inline-flex shrink-0 rounded-md',
              'focus-visible:outline-none focus-visible:ring-2',
              'focus-visible:ring-ring focus-visible:ring-offset-2',
            ].join(' ')}
            aria-label="Wisp home"
          >
            <Image
              src="/images/logo.svg"
              alt="Wisp"
              width={80}
              height={38}
              priority
              className="h-7 w-auto dark:invert"
            />
          </Link>
          <span
            className={[
              'hidden border-l border-border pl-3 text-xs',
              'text-muted-foreground sm:inline',
            ].join(' ')}
          >
            Private links that disappear
          </span>
        </div>

        <ThemeMenu />
      </header>

      <main
        className={[
          'mx-auto flex min-h-[calc(100vh-9.5rem)] w-full max-w-6xl',
          'px-5 pb-12 sm:px-8',
          align === 'start' ? 'items-start' : 'items-center',
        ].join(' ')}
      >
        {children}
      </main>

      <footer
        className={[
          'mx-auto flex w-full max-w-6xl flex-col gap-1 px-5',
          'pb-7 text-center text-xs text-muted-foreground',
          'sm:flex-row sm:items-center sm:justify-between',
          'sm:px-8 sm:text-left',
        ].join(' ')}
      >
        <span>
          Wisp keeps secrets private, temporary, and out of your history.
        </span>
        <span className="font-mono tracking-wide">
          encrypted · one-time · expiring
        </span>
      </footer>
    </div>
  );
}
