export {};

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    ASSETS: Fetcher;
    WISP_BASE_URL: string;
    WISP_ENCRYPTION_KEY_V1: string;
  }
}
