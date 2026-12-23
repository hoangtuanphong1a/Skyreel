import serverless from 'serverless-http';
import { createApp } from './app.factory';

/**
 * Netlify Function bọc API Nest. netlify.toml chuyển /api/v1/* về đây.
 * App được dựng một lần và giữ lại giữa các lượt gọi khi function còn "ấm".
 */
type Handler = ReturnType<typeof serverless>;
let cached: Promise<Handler> | undefined;

async function build(): Promise<Handler> {
  const app = await createApp();
  await app.init();
  return serverless(app.getHttpAdapter().getInstance());
}

const FN_PREFIX = '/.netlify/functions/api';

export const handler = async (event: any, context: any) => {
  // Gọi thẳng /.netlify/functions/api/... thì đổi về /api/v1/... cho khớp route Nest.
  if (typeof event.path === 'string' && event.path.startsWith(FN_PREFIX)) {
    event.path = '/api/v1' + event.path.slice(FN_PREFIX.length);
  }
  context.callbackWaitsForEmptyEventLoop = false;
  cached ??= build().catch((err) => {
    cached = undefined;
    throw err;
  });
  const run = await cached;
  return run(event, context);
};
