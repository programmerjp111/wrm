import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.PORT || env.VITE_PORT) || 5173;
  const backendPort = env.VITE_BACKEND_PORT || 5000;

  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port,
      allowedHosts: true,
      proxy: {
        '/api': `http://localhost:${backendPort}`,
        '/storage': `http://localhost:${backendPort}`,
        '/socket.io': {
          target: `http://localhost:${backendPort}`,
          ws: true,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('error', (err) => {
              if (err?.code === 'EPIPE' || err?.code === 'ECONNRESET') return;
              console.error('socket.io proxy error:', err.message);
            });
          },
        },
      },
    },
  };
});																																																																							
