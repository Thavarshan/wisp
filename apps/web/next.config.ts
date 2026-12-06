import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@wisp/contracts', '@wisp/database', '@wisp/ui', '@wisp/validation'],
  poweredByHeader: false,
  allowedDevOrigins: ['127.0.0.1'],
};

initOpenNextCloudflareForDev();

export default nextConfig;
