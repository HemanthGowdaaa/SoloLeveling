/**
 * AuthContext.js (UPDATED)
 * ─────────────────────────────────────────────────────────
 * Manages JWT authentication state.
 * 
 * Handles:
 * - JWT token storage and retrieval
 * - User login/register/logout
 * - Google OAuth
 * - Token refresh
 * ─────────────────────────────────────────────────────────
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useEffect,
} from 'react';
import { authService } from '../api/authService';

// ── Default state ──────────────────────────────────────────
const DEFAULT_STATE = {
  isAuthenticated: false,
  user: null,
  profile: null,
  loading: false,
  error: '',
  isInitialized: false,  // Check if we've loaded from localStorage
};

// ── Reducer ────────────────────────────────────────────────
const AUTH_ACTIONS = {
  INIT_START: 'INIT_START',
  INIT_SUCCESS: 'INIT_SUCCESS',
  INIT_FAILURE: 'INIT_FAILURE',

  LOGIN_START: 'LOGIN_START',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',

  REGISTER_START: 'REGISTER_START',
  REGISTER_SUCCESS: 'REGISTER_SUCCESS',
  REGISTER_FAILURE: 'REGISTER_FAILURE',

  LOGOUT: 'LOGOUT',
  CLEAR_ERROR: 'CLEAR_ERROR',
  SET_PROFILE: 'SET_PROFILE',
};

function authReducer(state, action) {
  switch (action.type) {
    case AUTH_ACTIONS.INIT_START:
      return { ...state, loading: true };

    case AUTH_ACTIONS.INIT_SUCCESS:
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        loading: false,
        error: '',
        isInitialized: true,
      };

    case AUTH_ACTIONS.INIT_FAILURE:
      return {
        ...state,
        isAuthenticated: false,
        loading: false,
        error: '',
        isInitialized: true,
      };

    case AUTH_ACTIONS.LOGIN_START:
    case AUTH_ACTIONS.REGISTER_START:
      return { ...state, loading: true, error: '' };

    case AUTH_ACTIONS.LOGIN_SUCCESS:
    case AUTH_ACTIONS.REGISTER_SUCCESS:
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        loading: false,
        error: '',
      };

    case AUTH_ACTIONS.LOGIN_FAILURE:
    case AUTH_ACTIONS.REGISTER_FAILURE:
      return {
        ...state,
        isAuthenticated: false,
        loading: false,
        error: action.payload.error,
      };

    case AUTH_ACTIONS.LOGOUT:
      return { ...DEFAULT_STATE, isInitialized: true };

    case AUTH_ACTIONS.CLEAR_ERROR:
      return { ...state, error: '' };

    case AUTH_ACTIONS.SET_PROFILE:
      return { ...state, profile: action.payload.profile };

    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────
const AuthContext = createContext(null);

// ── Provider ───────────────────────────────────────────────
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, DEFAULT_STATE);

  // ── Initialize auth state from localStorage ─────────────
  useEffect(() => {
    const initAuth = () => {
      dispatch({ type: AUTH_ACTIONS.INIT_START });

      const user = authService.getStoredUser();
      const token = localStorage.getItem('access_token');

      if (user && token) {
        dispatch({
          type: AUTH_ACTIONS.INIT_SUCCESS,
          payload: { user },
        });
      } else {
        dispatch({ type: AUTH_ACTIONS.INIT_FAILURE });
      }
    };

    initAuth();
  }, []);

  // ── Actions ──────────────────────────────────────────────

  /**
   * Register a new user
   */
  const register = useCallback(async (username, email, password, passwordConfirm) => {
    dispatch({ type: AUTH_ACTIONS.REGISTER_START });

    try {
      await authService.register(username, email, password, passwordConfirm);

      dispatch({
        type: AUTH_ACTIONS.REGISTER_SUCCESS,
        payload: {
          user: {
            username,
            email,
          },
        },
      });

      return { success: true };
    } catch (error) {
      const errorMsg = typeof error === 'object'
        ? Object.values(error).flat().join(', ')
        : 'Registration failed';

      dispatch({
        type: AUTH_ACTIONS.REGISTER_FAILURE,
        payload: { error: errorMsg },
      });

      return { success: false, error: errorMsg };
    }
  }, []);

  /**
   * Login with email/username and password
   */
  const login = useCallback(async (username, password) => {
    dispatch({ type: AUTH_ACTIONS.LOGIN_START });

    try {
      const response = await authService.login(username, password);

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user: response.user },
      });

      return { success: true };
    } catch (error) {
      const errorMsg = typeof error === 'object'
        ? Object.values(error).flat().join(', ')
        : 'Login failed';

      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: { error: errorMsg },
      });

      return { success: false, error: errorMsg };
    }
  }, []);

  /**
   * Login with Google OAuth token
   */
  const googleLogin = useCallback(async (token) => {
    dispatch({ type: AUTH_ACTIONS.LOGIN_START });

    try {
      const response = await authService.googleLogin(token);

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user: response.user },
      });

      return { success: true, created: response.created };
    } catch (error) {
      const errorMsg = typeof error === 'object'
        ? Object.values(error).flat().join(', ')
        : 'Google login failed';

      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: { error: errorMsg },
      });

      return { success: false, error: errorMsg };
    }
  }, []);

  /**
   * Logout user
   */
  const logout = useCallback(() => {
    authService.logout();
    dispatch({ type: AUTH_ACTIONS.LOGOUT });
  }, []);

  /**
   * Clear error message
   */
  const clearError = useCallback(() => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  }, []);

  /**
   * Fetch and set user profile
   */
  const loadProfile = useCallback(async () => {
    try {
      const response = await authService.getProfile();
      if (response.profile) {
        dispatch({
          type: AUTH_ACTIONS.SET_PROFILE,
          payload: { profile: response.profile },
        });
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    }
  }, []);

  // ── Memoised value ────────────────────────────────────────
  const value = useMemo(() => ({
    // State
    isAuthenticated: state.isAuthenticated,
    user: state.user,
    profile: state.profile,
    loading: state.loading,
    error: state.error,
    isInitialized: state.isInitialized,
    // Actions
    register,
    login,
    googleLogin,
    logout,
    clearError,
    loadProfile,
  }), [state, register, login, googleLogin, logout, clearError, loadProfile]);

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
// export function useAuth() {
//   const ctx = useContext(AuthContext);
//   if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
//   return ctx;
// }
