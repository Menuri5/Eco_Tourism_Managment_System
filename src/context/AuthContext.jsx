
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from 'react';

import { apiRequest, tokenStore } from '../api/api';

const AuthContext = createContext(null);

// Backend profile -> frontend user shape
const ROLE_MAP = {
  tourist: 'tourist',
  admin: 'admin',
  system_manager: 'manager',
};

const mapUser = (p) => ({
  ...p,
  role: ROLE_MAP[p.user_type] || 'tourist',
  avatar: p.avatar_url,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('ecolanka_user')
      );
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);
  const authOperationRef = useRef(0);

  const saveUser = (profile) => {
    const u = mapUser(profile);

    localStorage.setItem(
      'ecolanka_user',
      JSON.stringify(u)
    );

    setUser(u);

    return u;
  };

  // Restore and validate the existing session
  useEffect(() => {
    let cancelled = false;

    const version = tokenStore.version;
    const operation = authOperationRef.current;

    const isCurrent = () =>
      !cancelled &&
      tokenStore.version === version &&
      authOperationRef.current === operation;

    const restoreSession = async () => {
      try {
        if (tokenStore.access) {
          const data = await apiRequest('/auth/me');

          if (!isCurrent()) return;

          saveUser(data.user || data.profile || data);
        } else if (isCurrent()) {
          tokenStore.clear();
          setUser(null);
        }
      } catch {
        if (isCurrent()) {
          tokenStore.clear();
          setUser(null);
        }
      } finally {
        if (
          !cancelled &&
          authOperationRef.current === operation
        ) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Login with stale response protection
  const login = async (email, password) => {
    const operation = ++authOperationRef.current;

    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });

      if (authOperationRef.current !== operation) {
        return {
          success: false,
          error: 'Login request was superseded',
        };
      }

      if (
        !data.session?.access_token ||
        !data.session?.refresh_token ||
        !data.user
      ) {
        throw new Error('Invalid login response');
      }

      tokenStore.set(data.session);

      const u = saveUser(data.user);

      return {
        success: true,
        user: u,
      };
    } catch (e) {
      return {
        success: false,
        error: e.message,
      };
    } finally {
      if (authOperationRef.current === operation) {
        setLoading(false);
      }
    }
  };

  // Register a new user
  const register = async ({
    name,
    email,
    password,
    country,
    preferences,
  }) => {
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          name,
          email,
          password,
          country,
          preferences,
        },
        auth: false,
      });

      return {
        success: true,
        message: data.message,
      };
    } catch (e) {
      return {
        success: false,
        error: e.message,
      };
    }
  };

  // Invalidate the local session immediately
  const logout = async () => {
    ++authOperationRef.current;

    const accessToken = tokenStore.access;

    tokenStore.clear();
    setUser(null);
    setLoading(false);

    if (!accessToken) return;

    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        auth: false,
        token: accessToken,
      });
    } catch {
      // Local session remains cleared
    }
  };

  const hasRole = (role) => user?.role === role;

  const updateUser = (profile) => {
    if (!user || !tokenStore.access) return;

    if (profile.id !== user.id) return;

    return saveUser(profile);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        updateUser,
        hasRole,
        isAuthenticated: !!user,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
