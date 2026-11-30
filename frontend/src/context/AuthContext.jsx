import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../api';
import { STATIC_MODE } from '../config';

const AuthContext = createContext(null);

/**
 * Decode a JWT payload without verifying the signature (verification is the
 * server's job). Handles base64url encoding, which uses `-`/`_` instead of
 * `+`/`/` and may omit padding.
 */
function decodeJwt(jwt) {
  try {
    const part = jwt.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(json);
    return {
      username: payload.sub,
      role: payload.role || null,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('traceback_token'));
  const [loading, setLoading] = useState(true);

  const decodeToken = useCallback((jwt) => decodeJwt(jwt), []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('traceback_token');
    localStorage.removeItem('traceback_user');
    setToken(null);
    setUser(null);
  }, []);

  // Try to load user info from token on mount
  useEffect(() => {
    if (token) {
      const decoded = decodeToken(token);
      if (decoded && decoded.exp * 1000 > Date.now()) {
        // In static mode, trust the token payload and skip the network
        // call so the public site never touches the API on load.
        if (STATIC_MODE) {
          setUser(decoded);
          setLoading(false);
          return;
        }
        // Try to fetch full user info from /auth/me endpoint
        authAPI.me()
          .then((res) => {
            setUser(res.data);
          })
          .catch((err) => {
            // If the server explicitly rejects the token, drop the session.
            // Otherwise (e.g. backend unreachable) fall back to the payload;
            // the server still enforces auth on every real request.
            if (err.response?.status === 401) {
              clearSession();
            } else {
              setUser(decoded);
            }
          })
          .finally(() => setLoading(false));
      } else {
        // Token expired — clean up
        clearSession();
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = async (credentials) => {
    const response = await authAPI.login(credentials);
    const jwt = response.data.token;
    localStorage.setItem('traceback_token', jwt);
    setToken(jwt);

    // Fetch full user info
    try {
      const meRes = await authAPI.me();
      setUser(meRes.data);
    } catch {
      // Fallback to decoded JWT
      const decoded = decodeToken(jwt);
      setUser(decoded);
    }

    return response;
  };

  const register = async (userData) => {
    const response = await authAPI.register(userData);
    return response;
  };

  const logout = () => {
    clearSession();
  };

  const isAuthenticated = !!token && !!user;
  const isAdmin = user?.role === 'ROLE_ADMIN';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isAuthenticated,
        isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
