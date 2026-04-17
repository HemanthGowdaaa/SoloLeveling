/**
 * AuthContext.js
 * ─────────────────────────────────────────────────────────
 * Manages authentication state.
 *
 * Currently: password is stored in localStorage only (no server).
 * Future:    swap login() / logout() bodies for real API calls.
 *            The context shape and exports stay the same.
 * ─────────────────────────────────────────────────────────
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
} from 'react';
import { STORAGE_KEYS, storageGet, storageSet, storageClear } from '../utils/storage';

// ── Constants ──────────────────────────────────────────────
const DEFAULT_PASSWORD = '1234';
const PW_KEY = 'sls_pw'; // kept separate — never serialised into auth state

// ── Default state ──────────────────────────────────────────
const DEFAULT_STATE = {
  isAuthenticated: false,
  loginError: '',
  loginAttempts: 0,
};

// ── Reducer ────────────────────────────────────────────────
const AUTH_ACTIONS = {
  LOGIN_SUCCESS:  'LOGIN_SUCCESS',
  LOGIN_FAILURE:  'LOGIN_FAILURE',
  LOGOUT:         'LOGOUT',
  CLEAR_ERROR:    'CLEAR_ERROR',
};

function authReducer(state, action) {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return { ...state, isAuthenticated: true, loginError: '', loginAttempts: 0 };

    case AUTH_ACTIONS.LOGIN_FAILURE: {
      const attempts = state.loginAttempts + 1;
      return {
        ...state,
        isAuthenticated: false,
        loginAttempts: attempts,
        loginError: attempts >= 3
          ? `ACCESS DENIED [${attempts} ATTEMPTS]`
          : 'INVALID CODE — TRY AGAIN',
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

// ── Context ────────────────────────────────────────────────
const AuthContext = createContext(null);

// ── Provider ───────────────────────────────────────────────
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, DEFAULT_STATE);

  // ── Helpers ──
  const getStoredPassword = useCallback(() => {
    return localStorage.getItem(PW_KEY) || DEFAULT_PASSWORD;
  }, []);

  // ── Actions ──────────────────────────────────────────────

  /**
   * Validate a password attempt.
   * Returns true on success so the caller can proceed.
   *
   * TODO (backend): replace localStorage check with
   *   const res = await api.post('/auth/login', { password })
   */
  const login = useCallback((password) => {
    if (password === getStoredPassword()) {
      dispatch({ type: AUTH_ACTIONS.LOGIN_SUCCESS });
      return true;
    }
    dispatch({ type: AUTH_ACTIONS.LOGIN_FAILURE });
    return false;
  }, [getStoredPassword]);

  /**
   * Change the local password.
   * Returns { ok: bool, error: string }
   *
   * TODO (backend): replace with
   *   const res = await api.post('/auth/change-password', { oldPassword, newPassword })
   */
  const changePassword = useCallback((oldPassword, newPassword) => {
    if (oldPassword !== getStoredPassword()) {
      return { ok: false, error: 'CURRENT CODE IS INCORRECT' };
    }
    if (!newPassword || newPassword.length < 4) {
      return { ok: false, error: 'NEW CODE MUST BE AT LEAST 4 CHARACTERS' };
    }
    localStorage.setItem(PW_KEY, newPassword);
    return { ok: true, error: '' };
  }, [getStoredPassword]);

  /**
   * Log out and optionally wipe all app data.
   */
  const logout = useCallback(() => {
    dispatch({ type: AUTH_ACTIONS.LOGOUT });
  }, []);

  const clearError = useCallback(() => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  }, []);

  // ── Memoised value ────────────────────────────────────────
  const value = useMemo(() => ({
    // State
    isAuthenticated: state.isAuthenticated,
    loginError:      state.loginError,
    loginAttempts:   state.loginAttempts,
    // Actions
    login,
    logout,
    changePassword,
    clearError,
  }), [state, login, logout, changePassword, clearError]);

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
