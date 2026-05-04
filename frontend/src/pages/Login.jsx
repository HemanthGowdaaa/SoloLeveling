// /**
//  * Login.jsx
//  * ─────────────────────────────────────────────────────────
//  * Login page component.
//  * Features: Email/Username + Password login, Google OAuth, Link to Register
//  */

// import React, { useState, useRef, useEffect } from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';
// import '../styles/Auth.css';

// export default function Login() {
//   // ── Hooks ──
//   const navigate = useNavigate();
//   const { login, googleLogin, loading, error, clearError, isAuthenticated } = useAuth();

//   // ── State ──
//   const [username, setUsername] = useState('');
//   const [password, setPassword] = useState('');
//   const [localError, setLocalError] = useState('');
//   const [shaking, setShaking] = useState(false);
//   const inputRef = useRef(null);

//   // ── Effects ──
//   useEffect(() => {
//     if (isAuthenticated) {
//       navigate('/dashboard');
//     }
//   }, [isAuthenticated, navigate]);

//   useEffect(() => {
//     inputRef.current?.focus();
//   }, []);

//   useEffect(() => {
//     if (error) {
//       setLocalError(error);
//       setShaking(true);
//       setTimeout(() => setShaking(false), 400);
//     }
//   }, [error]);

//   // ── Handlers ──
//   const handleLogin = async (e) => {
//     e.preventDefault();
//     setLocalError('');
//     clearError();

//     if (!username || !password) {
//       setLocalError('Username and password are required.');
//       return;
//     }

//     const result = await login(username, password);

//     if (!result.success) {
//       setLocalError(result.error);
//       setShaking(true);
//       setTimeout(() => setShaking(false), 400);
//     } else {
//       navigate('/dashboard');
//     }
//   };

//   const handleGoogleLogin = async (response) => {
//     if (response.credential) {
//       const result = await googleLogin(response.credential);
//       if (result.success) {
//         navigate('/dashboard');
//       } else {
//         setLocalError(result.error);
//       }
//     }
//   };

//   const handleKeyDown = (e) => {
//     if (e.key === 'Enter') handleLogin(e);
//   };

//   // ── Render ──
//   return (
//     <div id="auth-screen" className={shaking ? 'shaking' : ''}>
//       <div className="auth-container">
//         {/* Header */}
//         <div className="auth-header">
//           <div className="auth-glyph">🔐</div>
//           <div className="auth-title">SYSTEM ACCESS</div>
//           <div className="auth-subtitle">AUTHENTICATION v3.0</div>
//         </div>

//         {/* Form */}
//         <form className="auth-form" onSubmit={handleLogin}>
//           {/* Username/Email Input */}
//           <div className="form-group">
//             <input
//               ref={inputRef}
//               type="text"
//               placeholder="USERNAME OR EMAIL"
//               value={username}
//               onChange={(e) => setUsername(e.target.value)}
//               onKeyDown={handleKeyDown}
//               className="auth-input"
//               disabled={loading}
//               autoComplete="username"
//             />
//           </div>

//           {/* Password Input */}
//           <div className="form-group">
//             <input
//               type="password"
//               placeholder="PASSWORD"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//               onKeyDown={handleKeyDown}
//               className="auth-input"
//               disabled={loading}
//               autoComplete="current-password"
//             />
//           </div>

//           {/* Error Message */}
//           <div className="auth-error">{localError}</div>

//           {/* Submit Button */}
//           <button
//             type="submit"
//             className="auth-btn"
//             disabled={loading}
//           >
//             {loading ? '⟳ INITIALIZING...' : '⬡ LOGIN'}
//           </button>
//         </form>

//         {/* Divider */}
//         <div className="auth-divider">
//           <span>or</span>
//         </div>

//         {/* Google Login Button */}
//         <button
//           className="auth-btn google-btn"
//           disabled={loading}
//           onClick={() => {
//             // Initialize Google Sign-In
//             if (window.google) {
//               window.google.accounts.id.initialize({
//                 client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID,
//                 callback: handleGoogleLogin,
//               });
//               window.google.accounts.id.renderButton(
//                 document.getElementById('google-signin-button'),
//                 { theme: 'dark', size: 'large' }
//               );
//             }
//           }}
//         >
//           <span className="google-icon">🔵</span>
//           CONTINUE WITH GOOGLE
//         </button>

//         {/* Hidden Google Button Container */}
//         <div id="google-signin-button" className="google-button-container" />

//         {/* Link to Register */}
//         <div className="auth-footer">
//           <span>Don't have an account?</span>
//           <Link to="/register" className="auth-link">
//             Sign Up Here
//           </Link>
//         </div>
//       </div>
//     </div>
//   );
// }


/**
 * Login.jsx
 * ─────────────────────────────────────────────────────────
 * Login page component.
 * Features: Email/Username + Password login, Google OAuth, Link to Register
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Auth.css';

export default function Login() {
  // ── Hooks ──
  const navigate = useNavigate();
  const { login, googleLogin, loading, error, clearError, isAuthenticated } = useAuth();

  // ── State ──
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [shaking, setShaking] = useState(false);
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

  // ── Google: stable callback ref so initialize() doesn't go stale ──
  const handleGoogleLogin = useCallback(async (response) => {
    if (!response.credential) return;
    const result = await googleLogin(response.credential);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setLocalError(result.error);
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
    }
  }, [googleLogin, navigate]);

  // ── Initialize Google Sign-In once on mount ──
  useEffect(() => {
    const initGoogle = () => {
      window.google.accounts.id.initialize({
        client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID,
        callback: handleGoogleLogin,
      });
    };

    if (window.google) {
      initGoogle();
      return;
    }

    // Inject the GSI script if not already present
    const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initGoogle;
      document.head.appendChild(script);
    } else {
      // Script tag exists but window.google not ready yet — poll
      const interval = setInterval(() => {
        if (window.google) {
          initGoogle();
          clearInterval(interval);
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, [handleGoogleLogin]);

  // ── Handlers ──
  const handleLogin = async (e) => {
    e.preventDefault();
    setLocalError('');
    clearError();

    if (!username || !password) {
      setLocalError('Username and password are required.');
      return;
    }

    const result = await login(username, password);

    if (!result.success) {
      setLocalError(result.error);
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
    } else {
      navigate('/dashboard');
    }
  };

  // ── Trigger the Google One Tap / popup ──
  const handleGoogleButtonClick = () => {
    if (!window.google) {
      setLocalError('Google Sign-In is not available.');
      return;
    }
    window.google.accounts.id.prompt((notification) => {
      // One Tap was suppressed (e.g. user dismissed it) — fall back to renderButton flow
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        window.google.accounts.id.renderButton(
          document.getElementById('google-signin-button'),
          { theme: 'filled_black', size: 'large', width: '100%' }
        );
        document.getElementById('google-signin-button').style.display = 'block';
      }
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleLogin(e);
  };

  // ── Render ──
  return (
    <div id="auth-screen" className={shaking ? 'shaking' : ''}>
      <div className="auth-container">
        {/* Header */}
        <div className="auth-header">
          <div className="auth-glyph">🔐</div>
          <div className="auth-title">SYSTEM ACCESS</div>
          <div className="auth-subtitle">AUTHENTICATION v3.0</div>
        </div>

        {/* Form */}
        <form className="auth-form" onSubmit={handleLogin}>
          {/* Username/Email Input */}
          <div className="form-group">
            <input
              ref={inputRef}
              type="text"
              placeholder="USERNAME OR EMAIL"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={handleKeyDown}
              className="auth-input"
              disabled={loading}
              autoComplete="username"
            />
          </div>

          {/* Password Input */}
          <div className="form-group">
            <input
              type="password"
              placeholder="PASSWORD"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
              className="auth-input"
              disabled={loading}
              autoComplete="current-password"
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
            {loading ? '⟳ INITIALIZING...' : '⬡ LOGIN'}
          </button>
        </form>

        {/* Divider */}
        <div className="auth-divider">
          <span>or</span>
        </div>

        {/* Google Login Button — calls prompt() on click */}
        <button
          className="auth-btn google-btn"
          disabled={loading}
          onClick={handleGoogleButtonClick}
          type="button"
        >
          <span className="google-icon">🔵</span>
          CONTINUE WITH GOOGLE
        </button>

        {/* Fallback: rendered by Google SDK if One Tap is suppressed */}
        <div id="google-signin-button" style={{ display: 'none', marginTop: 8 }} />

        {/* Link to Register */}
        <div className="auth-footer">
          <span>Don't have an account?</span>
          <Link to="/register" className="auth-link">
            Sign Up Here
          </Link>
        </div>
      </div>
    </div>
  );
}