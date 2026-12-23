import type { IncomingMessage, ServerResponse } from 'node:http';
import { dispatchTfnswRequest } from '../server/tfnswHandler';

export default async function handler(req: IncomingMessage & { url?: string }, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const parsed = new URL(req.url || '/', 'http://localhost');
  const result = await dispatchTfnswRequest(parsed.searchParams);

  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(result.body));
}
