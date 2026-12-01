/**
 * Netlify Function wrapping the Express API (server/dist is built by `npm run build`).
 * netlify.toml rewrites /api/* to this function; the Express app keeps its normal /api routes.
 */
import serverless from 'serverless-http';
import { createApp } from '../../server/dist/app.js';
import { connectDatabase } from '../../server/dist/db/connect.js';

const FUNCTION_PREFIX = '/.netlify/functions/api';
const app = createApp();

const handle = serverless(app, {
  binary: ['image/*', 'application/octet-stream', 'multipart/form-data'],
  request(req) {
    // Depending on how the request arrives, the path may carry the function prefix.
    if (req.url.startsWith(FUNCTION_PREFIX)) req.url = `/api${req.url.slice(FUNCTION_PREFIX.length)}`;
  },
});

// Re-used across warm invocations so we don't reconnect to MongoDB on every request.
let ready = null;

export const handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  try {
    ready ??= connectDatabase();
    await ready;
  } catch (err) {
    ready = null;
    console.error('[db] connection failed', err);
    return {
      statusCode: 503,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'Database unavailable, please try again shortly.' }),
    };
  }
  return handle(event, context);
};
