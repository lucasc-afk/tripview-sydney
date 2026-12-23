import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import dotenv from 'dotenv';
import { dispatchTfnswRequest } from './server/tfnswHandler';

dotenv.config();

function tfnswProxyPlugin() {
  return {
    name: 'tfnsw-api-proxy',
    configureServer(server: any) {
      server.middlewares.use('/api/tfnsw', async (req: any, res: any) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Access-Control-Allow-Origin', '*');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        const parsed = new URL(req.url || '/', 'http://localhost');
        const result = await dispatchTfnswRequest(parsed.searchParams);
        res.statusCode = result.status;
        res.end(JSON.stringify(result.body));
      });
    },
    configurePreviewServer(server: any) {
      server.middlewares.use('/api/tfnsw', async (req: any, res: any) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        const parsed = new URL(req.url || '/', 'http://localhost');
        const result = await dispatchTfnswRequest(parsed.searchParams);
        res.statusCode = result.status;
        res.end(JSON.stringify(result.body));
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), tfnswProxyPlugin()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2022',
  },
});
