/**
 * InterestContext.js
 * ─────────────────────────────────────────────────────────
 * Manages user interests state and API interactions.
 *
 * State:
 *  - allInterests: array of all available interests
 *  - userInterests: array of user's selected interests
 *  - isLoading: whether currently loading data
 *  - error: error message if any
 *
 * Actions:
 *  - fetchAllInterests()
 *  - fetchUserInterests()
 *  - addInterest(interestId)
 *  - removeInterest(userInterestId)
 *  - createAndAddInterest(name, description)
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
import interestService from '../api/interestService';

// ── Action types ──────────────────────────────────────────
const ACTIONS = {
  FETCH_START:         'FETCH_START',
  FETCH_ALL_SUCCESS:   'FETCH_ALL_SUCCESS',
  FETCH_USER_SUCCESS:  'FETCH_USER_SUCCESS',
  ADD_INTEREST:        'ADD_INTEREST',
  REMOVE_INTEREST:     'REMOVE_INTEREST',
  SET_ERROR:           'SET_ERROR',
  CLEAR_ERROR:         'CLEAR_ERROR',
};

// ── Initial state ──────────────────────────────────────────
const INITIAL_STATE = {
  allInterests: [],
  userInterests: [],
  isLoading: false,
  error: null,
};

// ── Reducer ────────────────────────────────────────────────
function interestReducer(state, action) {
  switch (action.type) {
    case ACTIONS.FETCH_START:
      return { ...state, isLoading: true, error: null };

    case ACTIONS.FETCH_ALL_SUCCESS:
      return {
        ...state,
        allInterests: action.payload,
        isLoading: false,
      };

    case ACTIONS.FETCH_USER_SUCCESS:
      return {
        ...state,
        userInterests: action.payload,
        isLoading: false,
      };

    case ACTIONS.ADD_INTEREST:
      return {
        ...state,
        userInterests: [...state.userInterests, action.payload],
      };

    case ACTIONS.REMOVE_INTEREST:
      return {
        ...state,
        userInterests: state.userInterests.filter(
          (ui) => ui.id !== action.payload
        ),
      };

    case ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, isLoading: false };

    case ACTIONS.CLEAR_ERROR:
      return { ...state, error: null };

    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────
const InterestContext = createContext(null);

// ── Provider ───────────────────────────────────────────────
export function InterestProvider({ children }) {
  const [state, dispatch] = useReducer(interestReducer, INITIAL_STATE);

  // ── Actions ──────────────────────────────────────────────

  const fetchAllInterests = useCallback(async () => {
    try {
      dispatch({ type: ACTIONS.FETCH_START });
      const data = await interestService.getInterests();
      // Handle both array and paginated responses
      const interests = Array.isArray(data) ? data : data.results || [];
      dispatch({ type: ACTIONS.FETCH_ALL_SUCCESS, payload: interests });
    } catch (err) {
      dispatch({
        type: ACTIONS.SET_ERROR,
        payload: 'Failed to fetch interests',
      });
      console.error('Error fetching interests:', err);
    }
  }, []);

  const fetchUserInterests = useCallback(async () => {
    try {
      dispatch({ type: ACTIONS.FETCH_START });
      const data = await interestService.getUserInterests();
      // Handle both array and paginated responses
      const userInterests = Array.isArray(data) ? data : data.results || [];
      dispatch({
        type: ACTIONS.FETCH_USER_SUCCESS,
        payload: userInterests,
      });
    } catch (err) {
      dispatch({
        type: ACTIONS.SET_ERROR,
        payload: 'Failed to fetch your interests',
      });
      console.error('Error fetching user interests:', err);
    }
  }, []);

  const addInterest = useCallback(async (interestId) => {
    try {
      dispatch({ type: ACTIONS.FETCH_START });
      const userInterest = await interestService.addUserInterest(interestId);
      dispatch({ type: ACTIONS.ADD_INTEREST, payload: userInterest });
      dispatch({ type: ACTIONS.CLEAR_ERROR });
      return true;
    } catch (err) {
      dispatch({
        type: ACTIONS.SET_ERROR,
        payload: 'Failed to add interest',
      });
      console.error('Error adding interest:', err);
      return false;
    }
  }, []);

  const removeInterest = useCallback(async (userInterestId) => {
    try {
      await interestService.removeUserInterest(userInterestId);
      dispatch({ type: ACTIONS.REMOVE_INTEREST, payload: userInterestId });
      dispatch({ type: ACTIONS.CLEAR_ERROR });
      return true;
    } catch (err) {
      dispatch({
        type: ACTIONS.SET_ERROR,
        payload: 'Failed to remove interest',
      });
      console.error('Error removing interest:', err);
      return false;
    }
  }, []);

  const createAndAddInterest = useCallback(
    async (name, description = '') => {
      try {
        dispatch({ type: ACTIONS.FETCH_START });
        // Create the interest
        const interest = await interestService.createInterest(name, description);
        // Add it to user
        const userInterest = await interestService.addUserInterest(interest.id);
        dispatch({ type: ACTIONS.ADD_INTEREST, payload: userInterest });
        // Also add to allInterests if not there
        dispatch({
          type: ACTIONS.FETCH_ALL_SUCCESS,
          payload: [...state.allInterests, interest],
        });
        dispatch({ type: ACTIONS.CLEAR_ERROR });
        return true;
      } catch (err) {
        dispatch({
          type: ACTIONS.SET_ERROR,
          payload: 'Failed to create and add interest',
        });
        console.error('Error creating interest:', err);
        return false;
      }
    },
    [state.allInterests]
  );

  const clearError = useCallback(() => {
    dispatch({ type: ACTIONS.CLEAR_ERROR });
  }, []);

  // ── Initialize: Fetch data on mount ──
  useEffect(() => {
    fetchAllInterests();
    fetchUserInterests();
  }, [fetchAllInterests, fetchUserInterests]);

  // ── Memoized value ────────────────────────────────────────
  const value = useMemo(
    () => ({
      // State
      allInterests: state.allInterests,
      userInterests: state.userInterests,
      isLoading: state.isLoading,
      error: state.error,
      // Actions
      fetchAllInterests,
      fetchUserInterests,
      addInterest,
      removeInterest,
      createAndAddInterest,
      clearError,
    }),
    [
      state,
      fetchAllInterests,
      fetchUserInterests,
      addInterest,
      removeInterest,
      createAndAddInterest,
      clearError,
    ]
  );

  return (
    <InterestContext.Provider value={value}>
      {children}
    </InterestContext.Provider>
  );
}

// ── Consumer hook ──────────────────────────────────────────
export function useInterest() {
  const ctx = useContext(InterestContext);
  if (!ctx) throw new Error('useInterest must be used inside <InterestProvider>');
  return ctx;
}
