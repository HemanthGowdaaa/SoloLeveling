/**
 * Routes.jsx
 * ─────────────────────────────────────────────────────────
 * App routing - handles authentication flow and navigation
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Auth Pages
import Login from './pages/Login';
import Register from './pages/Register';

// App Pages
import AppCore from './AppCore';

// ── Protected Route Wrapper ──
function ProtectedRoute({ children }) {
  const { isAuthenticated, isInitialized, loading } = useAuth();

  if (!isInitialized || loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: 'var(--c-bg)',
        color: 'var(--c-blue)',
        fontSize: '1.2rem',
        fontFamily: 'var(--font-mono)',
        letterSpacing: '2px',
      }}>
        INITIALIZING...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// ── Public Route Wrapper (redirect if already logged in) ──
function PublicRoute({ children }) {
  const { isAuthenticated, isInitialized, loading } = useAuth();

  if (!isInitialized || loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: 'var(--c-bg)',
        color: 'var(--c-blue)',
        fontSize: '1.2rem',
        fontFamily: 'var(--font-mono)',
        letterSpacing: '2px',
      }}>
        INITIALIZING...
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// ── App Routes ──
export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        {/* App Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppCore />
            </ProtectedRoute>
          }
        />
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
