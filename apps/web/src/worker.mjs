import openNextWorker from '../.open-next/worker.js';

export default {
  fetch(request, env, context) {
    return openNextWorker.fetch(request, env, context);
  },

  scheduled(_controller, env, context) {
    const now = Math.floor(Date.now() / 1000);
    context.waitUntil(
      env.DB.batch([
        env.DB.prepare('DELETE FROM secrets WHERE expires_at <= ?').bind(now),
        env.DB.prepare('DELETE FROM rate_limit_buckets WHERE bucket_start < ?').bind(now - 120),
      ]),
    );
  },
};
