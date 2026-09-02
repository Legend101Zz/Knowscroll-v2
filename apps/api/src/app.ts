import { Hono, type Handler } from 'hono';
import { buildSystemReport } from './system.js';

/**
 * Routes are collected as they are registered, so `/__system` cannot report a route the
 * app does not actually serve. A hand-maintained list would drift the first time someone
 * deleted a handler and forgot the doc — which is exactly the class of lie `pnpm truth`
 * exists to catch.
 */
export function createApp(): Hono {
  const app = new Hono();
  const routes: string[] = [];

  const route = (method: 'get' | 'post', path: string, handler: Handler): void => {
    routes.push(`${method.toUpperCase()} ${path}`);
    if (method === 'get') app.get(path, handler);
    else app.post(path, handler);
  };

  route('get', '/__system', (c) => c.json(buildSystemReport(routes)));
  route('get', '/health', (c) => c.json({ ok: true }));

  return app;
}
