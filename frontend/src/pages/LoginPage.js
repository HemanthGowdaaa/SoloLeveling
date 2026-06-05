import React, { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import GoogleLoginButton from '../components/GoogleLoginButton';

export default function LoginPage() {
  const { login, loginError, isLoading, clearError } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  const validateForm = useCallback(() => {
    const errors = {};

    if (!identifier.trim()) {
      errors.identifier = 'Username or email is required';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }, [identifier, password]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    clearError();

    if (!validateForm()) {
      return;
    }

    const success = await login(identifier, password);
    if (success && rememberMe) {
      localStorage.setItem('remembered_email', identifier);
    }
  }, [identifier, password, rememberMe, login, validateForm, clearError]);

  React.useEffect(() => {
    const remembered = localStorage.getItem('remembered_email');
    if (remembered) {
      setIdentifier(remembered);
    }
  }, []);

  return (
    <div className="auth-container">
      {/* Login Card */}
      <div className="auth-card">
        {/* Header */}
        <div className="auth-header">
          <h1 className="auth-title">SOVEREIGN</h1>
          <p className="auth-subtitle">Gamified Task Management System</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="auth-form">
          {/* Error Alert */}
          {loginError && (
            <div className="auth-general-err">
              <p>{loginError}</p>
            </div>
          )}

          {/* Username/Email Field */}
          <div className="auth-group">
            <label htmlFor="identifier" className="auth-label">
              Username or Email
            </label>
            <input
              id="identifier"
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                clearError();
              }}
              className={`auth-input ${validationErrors.identifier ? 'auth-input-err' : ''}`}
              placeholder="your_username or you@example.com"
              disabled={isLoading}
            />
            {validationErrors.identifier && (
              <p className="auth-err-msg">{validationErrors.identifier}</p>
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
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearError();
                }}
                className={`auth-input ${validationErrors.password ? 'auth-input-err' : ''}`}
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
            {validationErrors.password && (
              <p className="auth-err-msg">{validationErrors.password}</p>
            )}
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="auth-action-row">
            <label className="auth-remember">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isLoading}
              />
              <span>Remember me</span>
            </label>
            <a href="#forgot" className="auth-forgot">
              Forgot password?
            </a>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="auth-btn-submit"
          >
            {isLoading ? (
              <>
                <div className="spinner"></div>
                <span>Logging in...</span>
              </>
            ) : (
              <span>Login</span>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="auth-divider">or continue with</div>

        {/* Google OAuth Button — uses real @react-oauth/google */}
        <GoogleLoginButton />

        {/* Registration Link */}
        <p className="auth-footer-link">
          Don't have an account?{' '}
          <a href="/register">Create one</a>
        </p>
      </div>
    </div>
  );
}
