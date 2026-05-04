/**
 * ProfileContext.js
 * ─────────────────────────────────────────────────────────
 * Owns all player-identity data that persists across sessions:
 *   name · level · xp · totalXp · streak · skills · catXp ·
 *   achievements · aiApiKey
 *
 * Design decisions:
 *  1. useReducer keeps every mutation explicit and traceable.
 *  2. A single useEffect watches state and writes to localStorage
 *     (one-way sync: state → storage). This is the ONLY place
 *     that writes to STORAGE_KEYS.PROFILE.
 *  3. Every action creator is a stable useCallback so consumers
 *     never trigger unnecessary re-renders.
 *  4. Derived values (rank, xpPercent, skillPoints) are
 *     computed with useMemo and exposed directly — components
 *     never re-compute these themselves.
 *
 * TODO (backend): Replace storageGet init with an API fetch
 *  and replace the localStorage sync effect with an API write
 *  (debounced). Action signatures stay the same.
 * ─────────────────────────────────────────────────────────
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import { STORAGE_KEYS, storageGet, storageSet, storageWipeAll } from '../utils/storage';
import profileService from '../api/profileService';
import { useAuth } from './AuthContext';

// ── Ranks lookup ───────────────────────────────────────────
export const RANKS = [
  'NOVICE AWAKENED',    'APPRENTICE HUNTER', 'IRON RANK',
  'BRONZE WARRIOR',     'SILVER HUNTER',     'GOLD HUNTER',
  'PLATINUM ELITE',     'DIAMOND SOVEREIGN', 'SHADOW MONARCH',
  'S-RANK LEGEND',
];

// ── XP constants ───────────────────────────────────────────
export const XP_PER_LEVEL = 100;

// ── Default state ──────────────────────────────────────────
export const PROFILE_DEFAULTS = {
  playerName:    'SOVEREIGN',
  level:         1,
  xp:            0,        // xp within current level (0–99)
  totalXp:       0,        // all-time XP earned
  streak:        0,
  lastCompleted: null,     // ISO date string "YYYY-MM-DD"

  // Skill-tree point counters (incremented on quest completion)
  skills: {
    mind:      0,
    body:      0,
    builder:   0,
    social:    0,
    spiritual: 0,
  },

  // Per-category XP totals
  catXp: {
    brain: 0, builder: 0, finance: 0, problem: 0,
    explore: 0, social: 0, body: 0, selfcare: 0,
    creative: 0, spirit: 0, humor: 0, trends: 0,
  },

  achievements: [],  // array of achievement id strings
  aiApiKey:     '',
  isLoading:    true,  // Add loading flag
};

// ── Action types ───────────────────────────────────────────
export const PROFILE_ACTIONS = {
  SET_NAME:          'SET_NAME',
  ADD_XP:            'ADD_XP',
  UPDATE_SKILLS:     'UPDATE_SKILLS',
  UPDATE_CAT_XP:     'UPDATE_CAT_XP',
  UPDATE_STREAK:     'UPDATE_STREAK',
  UNLOCK_ACHIEVEMENT:'UNLOCK_ACHIEVEMENT',
  SET_AI_KEY:        'SET_AI_KEY',
  RESET:             'RESET',
  // Hydrate from storage / future API response
  HYDRATE:           'HYDRATE',
};

// ── Pure reducer ───────────────────────────────────────────
function profileReducer(state, action) {
  switch (action.type) {

    case PROFILE_ACTIONS.HYDRATE:
      return { ...PROFILE_DEFAULTS, ...action.payload, isLoading: false };

    case PROFILE_ACTIONS.SET_NAME:
      return { ...state, playerName: action.payload };

    case PROFILE_ACTIONS.ADD_XP: {
      const amount   = action.payload;
      let xp         = state.xp + amount;
      let level      = state.level;
      let leveled    = false;

      // Support multiple level-ups in one XP grant
      while (xp >= XP_PER_LEVEL) {
        xp    -= XP_PER_LEVEL;
        level += 1;
        leveled = true;
      }

      return {
        ...state,
        xp,
        level,
        totalXp: state.totalXp + amount,
        // Attach leveled flag so consumers can trigger the overlay
        _leveled:  leveled,
        _newLevel: level,
      };
    }

    case PROFILE_ACTIONS.UPDATE_SKILLS: {
      // payload: { skillKey: string }
      const key = action.payload;
      return {
        ...state,
        skills: {
          ...state.skills,
          [key]: (state.skills[key] || 0) + 1,
        },
      };
    }

    case PROFILE_ACTIONS.UPDATE_CAT_XP: {
      // payload: { cat: string, amount: number }
      const { cat, amount } = action.payload;
      return {
        ...state,
        catXp: {
          ...state.catXp,
          [cat]: (state.catXp[cat] || 0) + amount,
        },
      };
    }

    case PROFILE_ACTIONS.UPDATE_STREAK: {
      // payload: { today: string, yesterday: string }
      const { today, yesterday } = action.payload;
      if (state.lastCompleted === today) return state; // already updated today

      const newStreak = state.lastCompleted === yesterday
        ? state.streak + 1
        : 1;

      return { ...state, streak: newStreak, lastCompleted: today };
    }

    case PROFILE_ACTIONS.UNLOCK_ACHIEVEMENT: {
      const id = action.payload;
      if (state.achievements.includes(id)) return state; // idempotent
      return { ...state, achievements: [...state.achievements, id] };
    }

    case PROFILE_ACTIONS.SET_AI_KEY:
      return { ...state, aiApiKey: action.payload };

    case PROFILE_ACTIONS.RESET:
      return { ...PROFILE_DEFAULTS };

    default:
      return state;
  }
}

// ── Derived helpers (pure, used in useMemo) ─────────────────
function deriveRank(level) {
  return RANKS[Math.min(level - 1, RANKS.length - 1)];
}

function deriveXpPercent(xp) {
  return Math.min((xp / XP_PER_LEVEL) * 100, 100);
}

function deriveSkillPoints(skills) {
  return Object.values(skills).reduce((a, b) => a + b, 0);
}

// ── Context ────────────────────────────────────────────────
const ProfileContext = createContext(null);

// ── Provider ───────────────────────────────────────────────
export function ProfileProvider({ children }) {
  // ── Initialise with loading state ──
  const [state, dispatch] = useReducer(
    profileReducer,
    PROFILE_DEFAULTS,
    () => PROFILE_DEFAULTS
  );

  // ── Loading & error state for API calls ──
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [hasInitialized, setHasInitialized] = React.useState(false);

  // ── Fetch profile from API on mount ──
  const { isAuthenticated } = useAuth();
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const profileData = await profileService.getProfile();
        dispatch({ type: PROFILE_ACTIONS.HYDRATE, payload: profileData });
        setHasInitialized(true);
      } catch (err) {
        console.error('Failed to fetch profile from API:', err);
        setError(err.message);
        // Fallback: load from localStorage
        const saved = storageGet(STORAGE_KEYS.PROFILE, {});
        dispatch({ type: PROFILE_ACTIONS.HYDRATE, payload: { ...PROFILE_DEFAULTS, ...saved } });
        setHasInitialized(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [isAuthenticated]); // Only run when authenticated

  // ── Persist to localStorage on every state change (after loading) ──
  useEffect(() => {
    if (!state.isLoading) {
      // Strip internal-only flags before persisting
      const { _leveled, _newLevel, isLoading, ...toSave } = state;
      storageSet(STORAGE_KEYS.PROFILE, toSave);
    }
  }, [state]);



  // ── Action creators ───────────────────────────────────────

  const setName = useCallback((name) => {
    dispatch({ type: PROFILE_ACTIONS.SET_NAME, payload: name.trim().toUpperCase() });
  }, []);

  /**
   * Grant XP and automatically level up.
   * Also updates streak, skill points, and category XP for the
   * completed quest in one coordinated batch.
   *
   * @param {object} quest  The completed quest object
   */
  const applyQuestReward = useCallback((quest) => {
    const today     = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

    dispatch({ type: PROFILE_ACTIONS.ADD_XP,        payload: quest.xp });
    dispatch({ type: PROFILE_ACTIONS.UPDATE_STREAK,  payload: { today, yesterday } });
    if (quest.skill) {
      dispatch({ type: PROFILE_ACTIONS.UPDATE_SKILLS, payload: quest.skill });
    }
    if (quest.cat) {
      dispatch({ type: PROFILE_ACTIONS.UPDATE_CAT_XP, payload: { cat: quest.cat, amount: quest.xp } });
    }
  }, []);

  /**
   * Add a bonus XP grant (streak bonus, etc.) without a quest object.
   */
  const addBonusXP = useCallback((amount) => {
    dispatch({ type: PROFILE_ACTIONS.ADD_XP, payload: amount });
  }, []);

  const unlockAchievement = useCallback((id) => {
    dispatch({ type: PROFILE_ACTIONS.UNLOCK_ACHIEVEMENT, payload: id });
  }, []);

  const setAiKey = useCallback((key) => {
    dispatch({ type: PROFILE_ACTIONS.SET_AI_KEY, payload: key.trim() });
  }, []);

  const resetProfile = useCallback(() => {
    storageWipeAll();
    dispatch({ type: PROFILE_ACTIONS.RESET });
  }, []);

  // ── Derived values (never recalculate in components) ──────
  const derived = useMemo(() => ({
    rank:        deriveRank(state.level),
    xpPercent:   deriveXpPercent(state.xp),
    skillPoints: deriveSkillPoints(state.skills),
    today:       new Date().toLocaleDateString('en-US', {
                   weekday: 'short', month: 'short', day: 'numeric',
                 }),
  }), [state.level, state.xp, state.skills]);

  // ── Memoised context value ────────────────────────────────
  const value = useMemo(() => ({
    // Raw state
    playerName:    state.playerName,
    level:         state.level,
    xp:            state.xp,
    totalXp:       state.totalXp,
    streak:        state.streak,
    lastCompleted: state.lastCompleted,
    skills:        state.skills,
    catXp:         state.catXp,
    achievements:  state.achievements,
    aiApiKey:      state.aiApiKey,
    // Derived
    ...derived,
    // API state
    isLoading,
    error,
    hasInitialized,
    // Actions
    setName,
    applyQuestReward,
    addBonusXP,
    unlockAchievement,
    setAiKey,
    resetProfile,
  }), [state, derived, isLoading, error, hasInitialized, setName, applyQuestReward, addBonusXP, unlockAchievement, setAiKey, resetProfile]);

  return (
    <ProfileContext.Provider value={value}>
      {children}
    </ProfileContext.Provider>
  );
}

// ── Consumer hook ──────────────────────────────────────────
export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}
