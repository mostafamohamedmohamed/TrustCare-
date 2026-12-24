import type { Request, Response } from 'express';

type CreateApp = typeof import('../server.ts').createApp;
let appPromise: ReturnType<CreateApp> | undefined;

export default async function handler(req: Request, res: Response) {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const apiPath = url.searchParams.get('path');

    if (!apiPath || apiPath.startsWith('/') || apiPath.split('/').includes('..')) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Invalid API path' }));
      return;
    }

    const query = new URLSearchParams(url.searchParams);
    query.delete('path');
    const queryString = query.toString();
    req.url = `/api/${apiPath}${queryString ? `?${queryString}` : ''}`;

    appPromise ??= import('../server.ts').then(({ createApp }) => createApp({ serveFrontend: false }));
    const { app } = await appPromise;
    return app(req, res);
  } catch (error) {
    console.error('Vercel API handler failed:', error);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Internal server error' }));
  }
}
