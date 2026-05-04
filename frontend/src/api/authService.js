/**
 * authService.js
 * ─────────────────────────────────────────────────────────
 * API service for authentication (register, login, Google)
 */

import axiosInstance from './axios';

export const authService = {
  /**
   * Register a new user
   */
  register: async (username, email, password, passwordConfirm) => {
    try {
      const response = await axiosInstance.post('/auth/register/', {
        username,
        email,
        password,
        password_confirm: passwordConfirm,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Registration failed' };
    }
  },

  /**
   * Login with email/username and password
   */
  login: async (username, password) => {
    try {
      const response = await axiosInstance.post('/auth/login/', {
        username,
        password,
      });
      
      // Store tokens
      if (response.data.access) {
        localStorage.setItem('access_token', response.data.access);
        localStorage.setItem('refresh_token', response.data.refresh);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Login failed' };
    }
  },

  /**
   * Login with Google OAuth token
   */
  googleLogin: async (token) => {
    try {
      const response = await axiosInstance.post('/auth/google/', { token });
      
      // Store tokens
      if (response.data.access) {
        localStorage.setItem('access_token', response.data.access);
        localStorage.setItem('refresh_token', response.data.refresh);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Google login failed' };
    }
  },

  /**
   * Get current user info
   */
  getMe: async () => {
    try {
      const response = await axiosInstance.get('/auth/me/');
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch user info' };
    }
  },

  /**
   * Get current user's game profile
   */
  getProfile: async () => {
    try {
      const response = await axiosInstance.get('/auth/profile/');
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch profile' };
    }
  },

  /**
   * Logout (clear local storage)
   */
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  },

  /**
   * Get stored user from localStorage
   */
  getStoredUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },
};
