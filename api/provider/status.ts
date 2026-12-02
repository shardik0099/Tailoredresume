import type { Request, Response } from 'express';
import { createApiApp } from '../../server/createApp.ts';

const app = createApiApp();

export default function handler(req: Request, res: Response) {
  if (!req.url || !req.url.startsWith('/api/')) {
    req.url = '/api/provider/status';
  }
  return app(req, res);
}
