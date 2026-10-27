import { createContext, useContext, useEffect, useState } from 'react';

const HealthContext = createContext({ online: true, checking: true });

export function useHealth() {
  return useContext(HealthContext);
}

async function ping() {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}

export default function HealthProvider({ children }) {
  const [online, setOnline] = useState(true);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let timer;

    async function check() {
      const ok = await ping();
      setOnline(ok);
      setChecking(false);
      timer = setTimeout(check, 15000); // re-check every 15s
    }

    check();
    return () => clearTimeout(timer);
  }, []);

  return (
    <HealthContext.Provider value={{ online, checking }}>
      {children}
    </HealthContext.Provider>
  );
}
