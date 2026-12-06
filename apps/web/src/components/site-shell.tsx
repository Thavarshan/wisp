import { ShieldCheck, Waves } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg text-lg font-bold tracking-tight text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
            <Waves aria-hidden="true" size={19} strokeWidth={2.5} />
          </span>
          wisp
        </Link>
        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 sm:text-sm">
          <ShieldCheck aria-hidden="true" size={16} className="text-emerald-600" />
          Encrypted. One-time. Private.
        </span>
      </header>
      <main className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">{children}</main>
      <footer className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-violet-100 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>Private messages that disappear after they are read.</span>
        <span>Wisp never stores your secret in plain text.</span>
      </footer>
    </div>
  );
}
