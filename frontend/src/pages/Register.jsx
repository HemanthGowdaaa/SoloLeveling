/**
 * Register.jsx
 * ─────────────────────────────────────────────────────────
 * Registration page component.
 * Features: Username, Email, Password confirmation
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Auth.css';

export default function Register() {
  // ── Hooks ──
  const navigate = useNavigate();
  const { register, loading, error, clearError, isAuthenticated } = useAuth();

  // ── State ──
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [localError, setLocalError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [success, setSuccess] = useState(false);
  const inputRef = useRef(null);

  // ── Effects ──
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (error) {
      setLocalError(error);
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
    }
  }, [error]);

  // ── Validators ──
  const validateForm = () => {
    if (!username.trim()) {
      setLocalError('Username is required.');
      return false;
    }
    if (username.length < 3) {
      setLocalError('Username must be at least 3 characters.');
      return false;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setLocalError('Username can only contain letters, numbers, and underscores.');
      return false;
    }

    if (!email.trim()) {
      setLocalError('Email is required.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLocalError('Please enter a valid email.');
      return false;
    }

    if (!password.trim()) {
      setLocalError('Password is required.');
      return false;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters.');
      return false;
    }

    if (password !== passwordConfirm) {
      setLocalError('Passwords do not match.');
      return false;
    }

    return true;
  };

  // ── Handlers ──
  const handleRegister = async (e) => {
    e.preventDefault();
    setLocalError('');
    setSuccess(false);
    clearError();

    if (!validateForm()) {
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
      return;
    }

    const result = await register(username, email, password, passwordConfirm);

    if (!result.success) {
      setLocalError(result.error);
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
    } else {
      setSuccess(true);
      setUsername('');
      setEmail('');
      setPassword('');
      setPasswordConfirm('');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleRegister(e);
  };

  // ── Render ──
  return (
    <div id="auth-screen" className={shaking ? 'shaking' : ''}>
      <div className="auth-container">
        {/* Header */}
        <div className="auth-header">
          <div className="auth-glyph">⚙️</div>
          <div className="auth-title">CREATE ACCOUNT</div>
          <div className="auth-subtitle">SYSTEM REGISTRATION v3.0</div>
        </div>

        {/* Success Message */}
        {success && (
          <div className="auth-success">
            ✓ REGISTRATION SUCCESSFUL
            <br />
            <span>Redirecting to login...</span>
          </div>
        )}

        {/* Form */}
        {!success && (
          <form className="auth-form" onSubmit={handleRegister}>
            {/* Username Input */}
            <div className="form-group">
              <input
                ref={inputRef}
                type="text"
                placeholder="USERNAME"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={handleKeyDown}
                className="auth-input"
                disabled={loading}
                autoComplete="username"
              />
            </div>

            {/* Email Input */}
            <div className="form-group">
              <input
                type="email"
                placeholder="EMAIL ADDRESS"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={handleKeyDown}
                className="auth-input"
                disabled={loading}
                autoComplete="email"
              />
            </div>

            {/* Password Input */}
            <div className="form-group">
              <input
                type="password"
                placeholder="PASSWORD (min 8 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                className="auth-input"
                disabled={loading}
                autoComplete="new-password"
              />
            </div>

            {/* Confirm Password Input */}
            <div className="form-group">
              <input
                type="password"
                placeholder="CONFIRM PASSWORD"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                onKeyDown={handleKeyDown}
                className="auth-input"
                disabled={loading}
                autoComplete="new-password"
              />
            </div>

            {/* Error Message */}
            <div className="auth-error">{localError}</div>

            {/* Submit Button */}
            <button
              type="submit"
              className="auth-btn"
              disabled={loading}
            >
              {loading ? '⟳ CREATING...' : '⬡ REGISTER'}
            </button>
          </form>
        )}

        {/* Link to Login */}
        {!success && (
          <div className="auth-footer">
            <span>Already have an account?</span>
            <Link to="/login" className="auth-link">
              Log In Here
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
