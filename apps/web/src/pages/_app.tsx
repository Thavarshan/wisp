import type { AppProps } from 'next/app';

import { ToastContextProvider, TooltipProvider } from '@wisp/ui';
import { AppearanceProvider } from '@/components/appearance-provider';

import '../styles/globals.css';

export default function WispApp({ Component, pageProps }: AppProps) {
  return (
    <AppearanceProvider>
      <TooltipProvider delayDuration={300}>
        <ToastContextProvider>
          <Component {...pageProps} />
        </ToastContextProvider>
      </TooltipProvider>
    </AppearanceProvider>
  );
}
