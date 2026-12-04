import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest, tokenStore } from '../api/api';

const AuthContext = createContext(null);

// Backend profile -> frontend user shape
const ROLE_MAP = { tourist: 'tourist', admin: 'admin', system_manager: 'manager' };
const mapUser = (p) => ({
  ...p,
  role: ROLE_MAP[p.user_type] || 'tourist',
  avatar: p.avatar_url,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ecolanka_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  const saveUser = (profile) => {
    const u = mapUser(profile);
    localStorage.setItem('ecolanka_user', JSON.stringify(u));
    setUser(u);
    return u;
  };

  // App open වෙනකොට token එක තාම valid ද බලනවා
  useEffect(() => {
    (async () => {
      if (tokenStore.access) {
        try {
          const data = await apiRequest('/auth/me');
          saveUser(data.user || data.profile || data);
        } catch {
          tokenStore.clear();
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    })();
  }, []);

  const login = async (email, password) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST', body: { email, password }, auth: false,
      });
      tokenStore.set(data.session);
      const u = saveUser(data.user);
      return { success: true, user: u };
    } catch (e) {
      return { success: false, error: e.message };
    }
  };

  const register = async ({ name, email, password, country, preferences }) => {
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST', body: { name, email, password, country, preferences }, auth: false,
      });
      return { success: true, message: data.message };
    } catch (e) {
      return { success: false, error: e.message };
    }
  };

  const logout = async () => {
    try { await apiRequest('/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    tokenStore.clear();
    setUser(null);
  };

  const hasRole = (role) => user?.role === role;
    const updateUser = (profile) => saveUser(profile);
  return (
    <AuthContext.Provider
      value={{ user, login, register, logout, updateUser, hasRole, isAuthenticated: !!user, loading }}    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);