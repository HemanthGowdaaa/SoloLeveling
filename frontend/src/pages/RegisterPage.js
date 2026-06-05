import React, { useState, useCallback } from 'react';
import api from '../api/axios';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }, [errors]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

      try {
        await api.post('/register/', {
          username: formData.username,
          email: formData.email,
          password: formData.password,
          password_confirm: formData.confirmPassword,
        });

        setSuccess(true);
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } catch (error) {
        const errorData = error.response?.data || {};
        if (errorData.errors) {
          const fieldErrors = {};
          Object.keys(errorData.errors).forEach((key) => {
            fieldErrors[key] = Array.isArray(errorData.errors[key])
              ? errorData.errors[key][0]
              : errorData.errors[key];
          });
          setErrors(fieldErrors);
        } else {
          setErrors({
            general: errorData.message || errorData.detail || 'Registration failed. Please try again.',
          });
        }
      } finally {
        setIsLoading(false);
      }
  }, [formData, validateForm]);

  if (success) {
    return (
      <div className="auth-container">
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: 'var(--c-green)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 0 20px var(--c-green)'
          }}>
            <svg style={{ width: '32px', height: '32px', color: '#fff' }} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          <h2 style={{ fontFamily: 'var(--font-hud)', fontSize: '24px', color: '#fff', marginBottom: '8px' }}>REGISTRATION SUCCESSFUL!</h2>
          <p style={{ fontFamily: 'var(--font-mono)', color: 'var(--c-dim)', letterSpacing: '1px' }}>Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      {/* Register Card */}
      <div className="auth-card">
        {/* Header */}
        <div className="auth-header">
          <h1 className="auth-title">CREATE ACCOUNT</h1>
          <p className="auth-subtitle">Join the SOVEREIGN network</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="auth-form">
          {/* General Error */}
          {errors.general && (
            <div className="auth-general-err">
              <p>{errors.general}</p>
            </div>
          )}

          {/* Username Field */}
          <div className="auth-group">
            <label htmlFor="username" className="auth-label">
              Username
            </label>
            <input
              id="username"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className={`auth-input ${errors.username ? 'auth-input-err' : ''}`}
              placeholder="your_username"
              disabled={isLoading}
            />
            {errors.username && (
              <p className="auth-err-msg">{errors.username}</p>
            )}
          </div>

          {/* Email Field */}
          <div className="auth-group">
            <label htmlFor="email" className="auth-label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={`auth-input ${errors.email ? 'auth-input-err' : ''}`}
              placeholder="you@example.com"
              disabled={isLoading}
            />
            {errors.email && (
              <p className="auth-err-msg">{errors.email}</p>
            )}
          </div>

          {/* Password Field */}
          <div className="auth-group">
            <label htmlFor="password" className="auth-label">
              Password
            </label>
            <div className="auth-input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={`auth-input ${errors.password ? 'auth-input-err' : ''}`}
                placeholder="••••••••"
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="auth-toggle-pwd"
                disabled={isLoading}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
            {errors.password ? (
              <p className="auth-err-msg">{errors.password}</p>
            ) : (
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--c-dim2)', marginTop: '4px' }}>At least 8 characters</p>
            )}
          </div>

          {/* Confirm Password Field */}
          <div className="auth-group">
            <label htmlFor="confirmPassword" className="auth-label">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              className={`auth-input ${errors.confirmPassword ? 'auth-input-err' : ''}`}
              placeholder="••••••••"
              disabled={isLoading}
            />
            {errors.confirmPassword && (
              <p className="auth-err-msg">{errors.confirmPassword}</p>
            )}
          </div>

          {/* Register Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="auth-btn-submit"
          >
            {isLoading ? (
              <>
                <div className="spinner"></div>
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        {/* Login Link */}
        <p className="auth-footer-link">
          Already have an account?{' '}
          <a href="/login">Login here</a>
        </p>
      </div>
    </div>
  );
}
