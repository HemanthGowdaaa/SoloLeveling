import React, { createContext, useContext, useReducer } from 'react';

const STATE_KEY = 'sls_v2_state';

const DEFAULTS = {
  playerName: 'SOVEREIGN',
  level: 1,
  xp: 0,
  totalXp: 0,
  streak: 0,
  lastQuestDate: null,
  lastCompleted: null,
  questsDone: 0,
  achievements: [],
  skills: { mind: 0, body: 0, builder: 0, social: 0, spiritual: 0 },
  catXp: {
    brain: 0, builder: 0, finance: 0, problem: 0, explore: 0,
    social: 0, body: 0, selfcare: 0, creative: 0, spirit: 0, humor: 0, trends: 0,
  },
  dailyQuests: [],
  specialQuest: null,
  questHistory: [],
  aiApiKey: '',
  aiMode: false,
  lastCatUsed: [],
};

function loadState() {
  try {
    const saved = localStorage.getItem(STATE_KEY);
    if (saved) return { ...DEFAULTS, ...JSON.parse(saved) };
  } catch (e) {}
  return { ...DEFAULTS };
}

function persistState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (e) {}
}

function gameReducer(state, action) {
  let next;
  switch (action.type) {
    case 'PATCH':
      next = { ...state, ...action.payload };
      break;
    case 'SET':
      next = { ...state, [action.key]: action.value };
      break;
    default:
      return state;
  }
  persistState(next);
  return next;
}

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, null, loadState);

  const patch = (obj) => dispatch({ type: 'PATCH', payload: obj });
  const set   = (key, value) => dispatch({ type: 'SET', key, value });

  return (
    <GameContext.Provider value={{ state, patch, set }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
