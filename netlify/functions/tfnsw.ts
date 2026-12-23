import { dispatchTfnswRequest } from '../../server/tfnswHandler';

export async function handler(event: { queryStringParameters?: Record<string, string | undefined>; httpMethod?: string }) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(event.queryStringParameters || {})) {
    if (v !== undefined) params.set(k, v);
  }

  const result = await dispatchTfnswRequest(params);
  return {
    statusCode: result.status,
    headers,
    body: JSON.stringify(result.body),
  };
}
