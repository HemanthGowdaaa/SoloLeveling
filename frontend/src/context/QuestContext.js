/**
 * QuestContext.js
 * ─────────────────────────────────────────────────────────
 * Owns everything quest-related:
 *   dailyQuests · specialQuest · questHistory ·
 *   aiMode · lastQuestDate · questsDone
 *
 * Intentionally knows nothing about XP, levels, or
 * achievements — those belong to ProfileContext.
 * Coordination between the two happens in useQuestActions.js.
 *
 * TODO (backend): Replace the localStorage init + sync with
 *   GET /api/quests and POST /api/quests/complete.
 *   The reducer actions and context shape stay the same.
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
import { STORAGE_KEYS, storageGet, storageSet } from '../utils/storage';
import questService from '../api/questService';
import { getCatMeta } from '../data/categories';
import { useAuth } from './AuthContext';

// ── Default state ──────────────────────────────────────────
const QUEST_DEFAULTS = {
  dailyQuests:   [],
  specialQuest:  null,
  questHistory:  [],   // [{ title, cat, date: 'YYYY-MM-DD' }]
  questsDone:    0,
  lastQuestDate: null, // 'YYYY-MM-DD' — the date quests were last generated
  aiMode:        false,
  isGenerating:  false,
  isLoading:     true,  // Add loading flag
};

function normalizeQuest(quest) {
  const cat = quest.cat ?? quest.category ?? 'general';
  const catMeta = getCatMeta(cat);
  return {
    id: quest.id,
    title: quest.title,
    desc: quest.desc ?? quest.description ?? '',
    cat,
    diff: quest.diff ?? quest.difficulty ?? 'medium',
    xp: quest.xp ?? quest.xp_reward ?? 0,
    completed: quest.completed ?? false,
    type: quest.type ?? (quest.is_daily ? 'daily' : 'special') ?? 'daily',
    aiGenerated: quest.aiGenerated ?? quest.is_ai_generated ?? false,
    steps: quest.steps ?? [],
    skill: catMeta.skill,
  };
}

// ── Action types ───────────────────────────────────────────
export const QUEST_ACTIONS = {
  SET_GENERATING:   'SET_GENERATING',
  SET_DAILY_QUESTS: 'SET_DAILY_QUESTS',
  SET_SPECIAL:      'SET_SPECIAL',
  COMPLETE_DAILY:   'COMPLETE_DAILY',
  COMPLETE_SPECIAL: 'COMPLETE_SPECIAL',
  APPEND_HISTORY:   'APPEND_HISTORY',
  INCREMENT_DONE:   'INCREMENT_DONE',
  RESET:            'RESET',
  HYDRATE:          'HYDRATE',
};

// ── History helpers (pure) ─────────────────────────────────
const HISTORY_TTL_DAYS = 7;

function pruneHistory(history) {
  const cutoff = new Date(Date.now() - HISTORY_TTL_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return history.filter((h) => h.date >= cutoff);
}

// ── Reducer ────────────────────────────────────────────────
function questReducer(state, action) {
  switch (action.type) {

    case QUEST_ACTIONS.HYDRATE:
      return { ...QUEST_DEFAULTS, ...action.payload, isLoading: false };

    case QUEST_ACTIONS.SET_GENERATING:
      return { ...state, isGenerating: action.payload };

    case QUEST_ACTIONS.SET_DAILY_QUESTS:
      return {
        ...state,
        dailyQuests:   action.payload.quests,
        lastQuestDate: action.payload.date,
        aiMode:        action.payload.aiMode ?? false,
        isGenerating:  false,
      };

    case QUEST_ACTIONS.SET_SPECIAL:
      return { ...state, specialQuest: action.payload };

    case QUEST_ACTIONS.COMPLETE_DAILY: {
      const id = action.payload;
      return {
        ...state,
        dailyQuests: state.dailyQuests.map((q) =>
          q.id === id ? { ...q, completed: true } : q
        ),
      };
    }

    case QUEST_ACTIONS.COMPLETE_SPECIAL:
      if (!state.specialQuest) return state;
      return {
        ...state,
        specialQuest: { ...state.specialQuest, completed: true },
      };

    case QUEST_ACTIONS.APPEND_HISTORY: {
      const entry    = action.payload; // { title, cat, date }
      const pruned   = pruneHistory(state.questHistory);
      return { ...state, questHistory: [...pruned, entry] };
    }

    case QUEST_ACTIONS.INCREMENT_DONE:
      return { ...state, questsDone: state.questsDone + 1 };

    case QUEST_ACTIONS.RESET:
      return { ...QUEST_DEFAULTS };

    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────
const QuestContext = createContext(null);

// ── Provider ───────────────────────────────────────────────
export function QuestProvider({ children }) {
  // ── Initialise with loading state ──
  const [state, dispatch] = useReducer(
    questReducer,
    QUEST_DEFAULTS,
    () => QUEST_DEFAULTS
  );

  // ── Loading & error state for API calls ──
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [hasInitialized, setHasInitialized] = React.useState(false);

  // ── Fetch daily quests from API on mount ──
  const { isAuthenticated } = useAuth();
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchQuests = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const questsData = await questService.getDailyQuests();
        const normalized = questsData.map(normalizeQuest);
        const today = new Date().toISOString().slice(0, 10);
        dispatch({
          type: QUEST_ACTIONS.SET_DAILY_QUESTS,
          payload: { quests: normalized, date: today, aiMode: false },
        });
        setHasInitialized(true);
      } catch (err) {
        console.error('Failed to fetch daily quests from API:', err);
        setError(err.message);
        // Fallback: load from localStorage
        const saved = storageGet(STORAGE_KEYS.QUESTS, {});
        dispatch({ type: QUEST_ACTIONS.HYDRATE, payload: { ...QUEST_DEFAULTS, ...saved } });
        setHasInitialized(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchQuests();
  }, [isAuthenticated]); // Only run when authenticated

  // ── Persist to localStorage on every state change (after loading) ──
  useEffect(() => {
    if (!state.isLoading) {
      storageSet(STORAGE_KEYS.QUESTS, state);
    }
  }, [state]);

  // ── Low-level dispatch actions ────────────────────────────

  const setGenerating = useCallback((isGenerating) => {
    dispatch({ type: QUEST_ACTIONS.SET_GENERATING, payload: isGenerating });
  }, []);

  /**
   * Replace daily quests (called by useQuestActions after generation).
   * @param {object[]} quests
   * @param {string}   date      'YYYY-MM-DD'
   * @param {boolean}  aiMode
   */
  const setDailyQuests = useCallback((quests, date, aiMode = false) => {
    const normalized = quests.map(normalizeQuest);
    dispatch({
      type: QUEST_ACTIONS.SET_DAILY_QUESTS,
      payload: { quests: normalized, date, aiMode },
    });
    // Record each quest title in history to prevent repetition
    normalized.forEach((q) =>
      dispatch({
        type: QUEST_ACTIONS.APPEND_HISTORY,
        payload: { title: q.title, cat: q.cat, date },
      })
    );
  }, []);

  /**
   * Set the current special quest (surprise / secret / boss).
   * @param {object} quest
   */
  const setSpecialQuest = useCallback((quest) => {
    const normalized = normalizeQuest(quest);
    dispatch({ type: QUEST_ACTIONS.SET_SPECIAL, payload: normalized });
    dispatch({
      type: QUEST_ACTIONS.APPEND_HISTORY,
      payload: {
        title: normalized.title,
        cat:   normalized.cat,
        date:  new Date().toISOString().slice(0, 10),
      },
    });
  }, []);

  /**
   * Mark a daily quest as completed and increment the done counter.
   * Returns the completed quest object (or null if not found / already done).
   */
  const completeDailyQuest = useCallback((questId) => {
    const quest = state.dailyQuests.find(
      (q) => q.id === questId && !q.completed
    );
    if (!quest) return null;

    dispatch({ type: QUEST_ACTIONS.COMPLETE_DAILY,  payload: questId });
    dispatch({ type: QUEST_ACTIONS.INCREMENT_DONE });
    return quest;
  }, [state.dailyQuests]);

  /**
   * Mark the active special quest as completed.
   * Returns the quest object (or null if none / already done).
   */
  const completeSpecialQuest = useCallback(() => {
    const quest = state.specialQuest;
    if (!quest || quest.completed) return null;

    dispatch({ type: QUEST_ACTIONS.COMPLETE_SPECIAL });
    dispatch({ type: QUEST_ACTIONS.INCREMENT_DONE });
    return quest;
  }, [state.specialQuest]);

  const resetQuests = useCallback(() => {
    dispatch({ type: QUEST_ACTIONS.RESET });
  }, []);

  // ── Derived / convenience getters ─────────────────────────
  const derived = useMemo(() => {
    const total   = state.dailyQuests.length + (state.specialQuest ? 1 : 0);
    const done    = state.dailyQuests.filter((q) => q.completed).length
                  + (state.specialQuest?.completed ? 1 : 0);
    const pending = total - done;

    const recentCats = [
      ...new Set(
        pruneHistory(state.questHistory)
          .slice(-16)
          .map((h) => h.cat)
      ),
    ];

    return { total, done, pending, recentCats };
  }, [state.dailyQuests, state.specialQuest, state.questHistory]);

  // ── Memoised context value ────────────────────────────────
  const value = useMemo(() => ({
    // State
    dailyQuests:   state.dailyQuests,
    specialQuest:  state.specialQuest,
    questHistory:  state.questHistory,
    questsDone:    state.questsDone,
    lastQuestDate: state.lastQuestDate,
    aiMode:        state.aiMode,
    isGenerating:  state.isGenerating,
    // Derived
    ...derived,
    // API state
    isLoading,
    error,
    hasInitialized,
    // Actions (low-level — prefer useQuestActions for coordinated logic)
    setGenerating,
    setDailyQuests,
    setSpecialQuest,
    completeDailyQuest,
    completeSpecialQuest,
    resetQuests,
  }), [
    state, derived,
    isLoading, error, hasInitialized,
    setGenerating, setDailyQuests, setSpecialQuest,
    completeDailyQuest, completeSpecialQuest, resetQuests,
  ]);

  return (
    <QuestContext.Provider value={value}>
      {children}
    </QuestContext.Provider>
  );
}

// ── Consumer hook ──────────────────────────────────────────
export function useQuests() {
  const ctx = useContext(QuestContext);
  if (!ctx) throw new Error('useQuests must be used inside <QuestProvider>');
  return ctx;
}
