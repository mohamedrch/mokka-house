/**
 * Netlify Function wrapping the Express API (server/dist is built by `npm run build`).
 * netlify.toml rewrites /api/* to this function; the Express app keeps its normal /api routes.
 */
import serverless from 'serverless-http';

// NODE_ENV is forced here rather than in Netlify's settings: on the free plan variables apply to
// builds too, and NODE_ENV=production at build time would skip the dev dependencies needed to build.
process.env.NODE_ENV = 'production';

const FUNCTION_PREFIX = '/.netlify/functions/api';

// Loaded lazily (after NODE_ENV is set) and re-used across warm invocations.
let handlerPromise = null;

async function init() {
  const [{ createApp }, { connectDatabase }] = await Promise.all([
    import('../../server/dist/app.js'),
    import('../../server/dist/db/connect.js'),
  ]);
  await connectDatabase();
  return serverless(createApp(), {
    binary: ['image/*', 'application/octet-stream', 'multipart/form-data'],
    request(req) {
      // Depending on how the request arrives, the path may carry the function prefix.
      if (req.url.startsWith(FUNCTION_PREFIX)) req.url = `/api${req.url.slice(FUNCTION_PREFIX.length)}`;
    },
  });
}

export const handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  let handle;
  try {
    handlerPromise ??= init();
    handle = await handlerPromise;
  } catch (err) {
    handlerPromise = null;
    console.error('[api] startup failed:', err instanceof Error ? err.message : err);
    return {
      statusCode: 503,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'Service temporarily unavailable, please try again shortly.' }),
    };
  }
  return handle(event, context);
};
