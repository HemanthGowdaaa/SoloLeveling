/**
 * AuthContext.js
 * ──────────────────────────────────────────────────────
 * Manages JWT authentication state.
 *
 * Handles: login, logout, Google login, token refresh
 * ─────────────────────────────────────────────────────
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
} from 'react';
import api from '../api/axios';

// ── Default state ──────────────────────────────────────────
const DEFAULT_STATE = {
  isAuthenticated: false,
  user: null,
  tokens: null,
  loginError: '',
  loginAttempts: 0,
  isLoading: false,
};

// ── Reducer ────────────────────────────────────────────
const AUTH_ACTIONS = {
  LOGIN_SUCCESS:  'LOGIN_SUCCESS',
  LOGIN_FAILURE:  'LOGIN_FAILURE',
  LOGOUT:         'LOGOUT',
  CLEAR_ERROR:    'CLEAR_ERROR',
  SET_LOADING:    'SET_LOADING',
};

function authReducer(state, action) {
  switch (action.type) {
    case AUTH_ACTIONS.SET_LOADING:
      return { ...state, isLoading: action.payload };

    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        tokens: action.payload.tokens,
        loginError: '',
        loginAttempts: 0,
        isLoading: false,
      };

    case AUTH_ACTIONS.LOGIN_FAILURE: {
      const attempts = state.loginAttempts + 1;
      return {
        ...state,
        isAuthenticated: false,
        loginAttempts: attempts,
        loginError: action.payload || (
          attempts >= 3
            ? `LOGIN FAILED [${attempts} ATTEMPTS]`
            : 'INVALID CREDENTIALS'
        ),
        isLoading: false,
      };
    }

    case AUTH_ACTIONS.LOGOUT:
      return { ...DEFAULT_STATE };

    case AUTH_ACTIONS.CLEAR_ERROR:
      return { ...state, loginError: '' };

    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────
const AuthContext = createContext(null);

// ── Provider ───────────────────────────────────────────
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, DEFAULT_STATE);

  // ── Actions ──────────────────────────────────────────

  const login = useCallback(async (usernameOrEmail, password) => {
    try {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });

      const response = await api.post('/login/', {
        username: usernameOrEmail,
        password: password,
      });

      const { access, refresh, user } = response.data.data;

      // Store tokens and user info in localStorage
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      localStorage.setItem('user_email', user.email);
      localStorage.setItem('username', user.username);

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: {
          user: user,
          tokens: { access, refresh },
        },
      });

      return true;
    } catch (error) {
      const errMsg = error.response?.data?.errors?.non_field_errors?.[0]
        || error.response?.data?.message
        || '';
      dispatch({ type: AUTH_ACTIONS.LOGIN_FAILURE, payload: errMsg || undefined });
      return false;
    }
  }, []);

  const googleLogin = useCallback(async (googleToken) => {
    try {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });

      const response = await api.post('/auth/google/', {
        token: googleToken,
      });

      const { access, refresh, user } = response.data.data;

      // Store tokens and user info in localStorage
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      localStorage.setItem('user_email', user.email);
      localStorage.setItem('username', user.username);

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: {
          user: user,
          tokens: { access, refresh },
        },
      });

      return true;
    } catch (error) {
      const errMsg = error.response?.data?.message || 'Google login failed';
      dispatch({ type: AUTH_ACTIONS.LOGIN_FAILURE, payload: errMsg });
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('username');
    dispatch({ type: AUTH_ACTIONS.LOGOUT });
  }, []);

  const clearError = useCallback(() => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  }, []);

  // ── Check if authenticated on mount ──
  React.useEffect(() => {
    const token = localStorage.getItem('access_token');
    const email = localStorage.getItem('user_email');
    const username = localStorage.getItem('username');
    if (token && !state.isAuthenticated) {
      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: {
          user: { email, username },
          tokens: {
            access: token,
            refresh: localStorage.getItem('refresh_token'),
          },
        },
      });
    }
  }, [state.isAuthenticated]);

  // ── Memoised value ────────────────────────────────────────
  const value = useMemo(() => ({
    isAuthenticated: state.isAuthenticated,
    user: state.user,
    loginError: state.loginError,
    loginAttempts: state.loginAttempts,
    isLoading: state.isLoading,
    login,
    googleLogin,
    logout,
    clearError,
  }), [state, login, googleLogin, logout, clearError]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Consumer hook ──────────────────────────────────────────
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
