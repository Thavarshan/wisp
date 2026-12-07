/* global module */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'packages-do-not-import-app',
      severity: 'error',
      from: { path: '^packages/' },
      to: { path: '^apps/' },
    },
    {
      name: 'ui-stays-generic',
      severity: 'error',
      from: { path: '^packages/ui/' },
      to: { path: '^packages/(?:contracts|database|validation)/' },
    },
    {
      name: 'contracts-stay-independent',
      severity: 'error',
      from: { path: '^packages/contracts/' },
      to: { path: '^packages/(?:database|ui|validation)/' },
    },
    {
      name: 'database-stays-independent',
      severity: 'error',
      from: { path: '^packages/database/' },
      to: { path: '^packages/(?:contracts|ui|validation)/' },
    },
    {
      name: 'validation-depends-on-contracts-only',
      severity: 'error',
      from: { path: '^packages/validation/' },
      to: { path: '^packages/(?:database|ui)/' },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsConfig: {
      fileName: 'apps/web/tsconfig.json',
    },
  },
};
