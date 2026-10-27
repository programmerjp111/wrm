import { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

export const authHeader = {};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('auth')) || null;
    } catch {
      return null;
    }
  });

  function login(data) {
    sessionStorage.setItem('auth', JSON.stringify(data));
    setAuth(data);
  }

  function logout() {
    sessionStorage.removeItem('auth');
    setAuth(null);
  }

  const can = useCallback(() => true, []);

  return (
    <AuthContext.Provider value={{ auth, login, logout, can, authHeader }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      auth: null,
      login: () => {},
      logout: () => {},
      can: () => true,
      authHeader: {},
    };
  }
  return ctx;
}
