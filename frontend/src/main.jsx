import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import App from './App.jsx';

// Direct all /api requests to the backend server (e.g. http://192.168.1.27:5000/api)
const rawApiUrl = import.meta.env.VITE_API_URL;
const API_BASE = rawApiUrl
  ? (() => {
      const base = rawApiUrl.replace(/\/$/, '');
      return base.endsWith('/api') ? base : `${base}/api`;
    })()
  // : `${window.location.protocol}//${window.location.hostname}/api`;
  : `${window.location.origin}/api`;

const originalFetch = window.fetch;
window.fetch = function (input, init) {
  if (typeof input === 'string') {
    if (input.startsWith('/api/')) {
      input = `${API_BASE}${input.slice(4)}`;
    } else if (input === '/api') {
      input = API_BASE;
    }
  } else if (input instanceof Request) {
    const url = new URL(input.url, window.location.origin);
    if (url.pathname.startsWith('/api/') || url.pathname === '/api') {
      const newUrl = input.url.replace(url.origin + '/api', API_BASE);
      input = new Request(newUrl, input);
    }
  }
  return originalFetch.call(this, input, init);
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
