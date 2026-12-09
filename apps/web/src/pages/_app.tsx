import type { AppProps } from 'next/app';

import { Analytics } from '@vercel/analytics/next';
import { ToastContextProvider, TooltipProvider } from '@wisp/ui';
import { AppearanceProvider } from '@/components/appearance-provider';

import '../styles/globals.css';

export default function WispApp({ Component, pageProps }: AppProps) {
  return (
    <AppearanceProvider>
      <TooltipProvider delayDuration={300}>
        <ToastContextProvider>
          <Component {...pageProps} />
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </ToastContextProvider>
      </TooltipProvider>
    </AppearanceProvider>
  );
}
