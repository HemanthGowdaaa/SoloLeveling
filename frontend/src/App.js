/**
 * App.js (UPDATED)
 * ─────────────────────────────────────────────────────────
 * Root app component with routing and providers
 * 
 * Updated to use:
 * - React Router for navigation (Login → Register → Dashboard)
 * - JWT authentication via AuthContext
 * - AppProviders for game contexts
 * ─────────────────────────────────────────────────────────
 */

import React from 'react';

// Providers
import AppProviders from './context/AppProviders';

// Components
import Background from './components/Background';
import Routes from './Routes';

// ─────────────────────────────────────────────────────────
// Root App — providers wrap everything
// ─────────────────────────────────────────────────────────
export default function App() {
  return (
    <>
      <Background />
      <AppProviders>
        <Routes />
      </AppProviders>
    </>
  );
}
