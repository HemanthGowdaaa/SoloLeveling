/**
 * useAchievements.js
 * ─────────────────────────────────────────────────────────
 * Reads from ProfileContext + QuestContext, checks which
 * achievements should be unlocked, and calls
 * profile.unlockAchievement() for any new ones.
 *
 * Kept in a hook (not in a context) because it is a
 * cross-cutting concern, not owned state.
 *
 * Usage:
 *   const { checkAchievements } = useAchievements({ onToast });
 *   checkAchievements(); // call after every quest completion
 * ─────────────────────────────────────────────────────────
 */

import { useCallback } from 'react';
import { useProfile }  from '../context/ProfileContext';
import { useQuests }   from '../context/QuestContext';
import { ACHIEVEMENTS } from '../data/achievements';

/**
 * @param {object}   opts
 * @param {function} opts.onToast  — (message: string) => void
 */
export function useAchievements({ onToast } = {}) {
  const profile = useProfile();
  const quests  = useQuests();

  /**
   * Build the combined "snapshot" that achievement checks run against.
   * Deliberately does NOT cause re-renders by itself — only called
   * imperatively inside checkAchievements().
   */
  const buildSnapshot = useCallback(() => ({
    level:      profile.level,
    questsDone: quests.questsDone,
    streak:     profile.streak,
    skills:     profile.skills,
    catXp:      profile.catXp,
    achievements: profile.achievements,
  }), [profile, quests.questsDone]);

  /**
   * Check all achievement definitions against the current state.
   * Unlocks any that are newly satisfied.
   *
   * Returns an array of newly-unlocked achievement objects
   * (useful for testing or chaining additional effects).
   */
  const checkAchievements = useCallback(() => {
    const snapshot  = buildSnapshot();
    const unlocked  = snapshot.achievements;
    const newlyDone = [];

    ACHIEVEMENTS.forEach((ach) => {
      if (!unlocked.includes(ach.id) && ach.check(snapshot)) {
        profile.unlockAchievement(ach.id);
        newlyDone.push(ach);
        onToast?.(`🏅 ACHIEVEMENT UNLOCKED: ${ach.name}`);
      }
    });

    return newlyDone;
  }, [buildSnapshot, profile, onToast]);

  return { checkAchievements };
}
