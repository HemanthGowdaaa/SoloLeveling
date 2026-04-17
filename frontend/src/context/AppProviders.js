/**
 * AppProviders.js
 * ─────────────────────────────────────────────────────────
 * Single composition point for all context providers.
 *
 * Wrap <App> with this once in index.js and every component
 * in the tree can access any context via its hook.
 *
 * Provider order matters:
 *  1. AuthProvider    — outermost, no dependencies
 *  2. ProfileProvider — needs onLevelUp callback from App
 *  3. QuestProvider   — may eventually need profile data
 *
 * Adding a new context later? Import and nest it here.
 * Zero other files need to change.
 * ─────────────────────────────────────────────────────────
 */

import React from 'react';
import { AuthProvider }    from './AuthContext';
import { ProfileProvider } from './ProfileContext';
import { QuestProvider }   from './QuestContext';

/**
 * @param {React.ReactNode} children
 * @param {function}        onLevelUp  — (newLevel: number) => void
 *                                       Passed through to ProfileProvider so
 *                                       App can trigger the LevelUp overlay
 *                                       without ProfileContext knowing about UI.
 */
export default function AppProviders({ children, onLevelUp }) {
  return (
    <AuthProvider>
      <ProfileProvider onLevelUp={onLevelUp}>
        <QuestProvider>
          {children}
        </QuestProvider>
      </ProfileProvider>
    </AuthProvider>
  );
}
