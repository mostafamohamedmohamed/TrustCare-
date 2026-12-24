import type { Request, Response } from 'express';
import { createApp } from '../server';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: Request, res: Response) {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const apiPath = url.searchParams.get('path');

  if (!apiPath || apiPath.startsWith('/') || apiPath.split('/').includes('..')) {
    res.status(400).json({ error: 'Invalid API path' });
    return;
  }

  const query = new URLSearchParams(url.searchParams);
  query.delete('path');
  const queryString = query.toString();
  req.url = `/api/${apiPath}${queryString ? `?${queryString}` : ''}`;

  appPromise ??= createApp({ serveFrontend: false });
  const { app } = await appPromise;
  return app(req, res);
}
