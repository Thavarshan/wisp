import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#171626',
        violet: {
          25: '#fbfaff',
          50: '#f6f3ff',
        },
      },
      boxShadow: {
        panel: '0 24px 80px -34px rgb(36 25 86 / 20%)',
      },
    },
  },
  plugins: [],
};

export default config;
