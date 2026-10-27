import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = parseInt(env.VITE_PORT || env.PORT || '3000', 10);
  const serverUrl = env.VITE_SERVER_URL || 'http://localhost:5000';

  return {
    plugins: [react()],
    server: {
      host: env.VITE_HOST || '0.0.0.0',
      port: port,
      proxy: {
        '/api': {
          target: serverUrl,
          changeOrigin: true,
        },
        '/storage': {
          target: serverUrl,
          changeOrigin: true,
        },
      },
    },
  };
});
