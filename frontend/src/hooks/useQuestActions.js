/**
 * useQuestActions.js
 * ─────────────────────────────────────────────────────────
 * The single place that orchestrates a quest completion:
 *
 *   QuestContext.completeDailyQuest()   ← mark done, count++
 *   ProfileContext.applyQuestReward()   ← xp, streak, skills
 *   useAchievements.checkAchievements() ← unlock badges
 *   streak bonus XP                     ← addBonusXP
 *   special-quest generators            ← setSpecialQuest
 *
 * Components call ONE function (completeQuest / completeSpecial)
 * and this hook handles the cascade — keeping business logic
 * entirely out of components.
 *
 * Also owns quest generation (ensureDailyQuests, generateX)
 * so components never import quest-engine utils directly.
 * ─────────────────────────────────────────────────────────
 */

import { useCallback } from 'react';
import { useProfile }  from '../context/ProfileContext';
import { useQuests }   from '../context/QuestContext';
import { useAchievements } from './useAchievements';
import questService from '../api/questService';

// Quest-engine pure functions (no React, no state)
import {
  generatePoolQuests,
  fetchAIQuests,
  buildAIQuest,
  generateSurprise as genSurprise,
  generateSecret   as genSecret,
  generateBoss     as genBoss,
  addToHistory,
  todayKey,
} from '../utils/questEngine';

/**
 * @param {object}   opts
 * @param {function} opts.onToast   — (message: string) => void
 * @param {function} opts.onLevelUp — (level: number) => void
 */
export function useQuestActions({ onToast, onLevelUp } = {}) {
  const profile  = useProfile();
  const quests   = useQuests();
  const { checkAchievements } = useAchievements({ onToast });

  // ── Streak bonus helper ──────────────────────────────────
  const applyStreakBonus = useCallback((streak) => {
    if (streak === 3) {
      setTimeout(() => {
        profile.addBonusXP(15);
        onToast?.('🔥 STREAK BONUS +15 XP');
      }, 1500);
    }
    if (streak === 14) {
      setTimeout(() => {
        profile.addBonusXP(50);
        onToast?.('⚡ STREAK LEGEND +50 XP');
      }, 1500);
    }
    // Trigger special quests at certain milestones
    if (streak === 7) {
      setTimeout(() => generateSecret(), 2000);
    }
    if (streak === 30) {
      setTimeout(() => generateBoss(), 2000);
    }
  }, [profile, onToast]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Complete a daily quest ───────────────────────────────
  const completeQuest = useCallback((questId) => {
    const quest = quests.completeDailyQuest(questId);
    if (!quest) return; // already done or not found

    profile.applyQuestReward(quest);
    onToast?.(`+${quest.xp} XP`);

    // Send completion to backend (fire and forget with error logging)
    questService.completeQuest(questId).catch((err) => {
      console.error('Failed to sync quest completion to backend:', err);
    });

    // Check streak AFTER profile update — use the NEXT streak value
    const today     = todayKey();
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const nextStreak = profile.lastCompleted === yesterday
      ? profile.streak + 1
      : profile.lastCompleted === today ? profile.streak : 1;

    applyStreakBonus(nextStreak);
    checkAchievements();
  }, [quests, profile, onToast, applyStreakBonus, checkAchievements]);

  // ── Complete the special quest ───────────────────────────
  const completeSpecialQuest = useCallback(() => {
    const quest = quests.completeSpecialQuest();
    if (!quest) return;

    profile.applyQuestReward(quest);
    onToast?.(`+${quest.xp} XP`);

    // Send completion to backend (fire and forget with error logging)
    if (quest.id) {
      questService.completeQuest(quest.id).catch((err) => {
        console.error('Failed to sync special quest completion to backend:', err);
      });
    }

    checkAchievements();
  }, [quests, profile, onToast, checkAchievements]);

  // ── Daily quest generation ───────────────────────────────
  const ensureDailyQuests = useCallback(async () => {
    const today = todayKey();
    if (quests.lastQuestDate === today && quests.dailyQuests.length) return;

    quests.setGenerating(true);
    const history = quests.questHistory;
    let   generated;
    let   aiMode = false;

    // Try AI if a key is stored
    if (profile.aiApiKey) {
      try {
        const result = await fetchAIQuests(profile.aiApiKey, history);
        if (result?.parsed?.length) {
          generated = result.parsed
            .slice(0, 2)
            .map((aq, i) => buildAIQuest(aq, result.cats[i], i));
          aiMode = true;
        }
      } catch (e) {
        // fall through to pool
      }
    }

    if (!generated?.length) {
      const poolResult = generatePoolQuests(history);
      generated = poolResult.quests;
    }

    quests.setDailyQuests(generated, today, aiMode);
  }, [quests, profile.aiApiKey]);

  // ── Special quest generators ─────────────────────────────
  const generateSurprise = useCallback(() => {
    const q = genSurprise(quests.questHistory);
    quests.setSpecialQuest(q);
    onToast?.('🎲 SURPRISE MISSION ACTIVATED');
  }, [quests, onToast]);

  const generateSecret = useCallback(() => {
    const q = genSecret(quests.questHistory);
    quests.setSpecialQuest(q);
    onToast?.('⚠ CLASSIFIED QUEST MATERIALIZED');
  }, [quests, onToast]);

  const generateBoss = useCallback(() => {
    const q = genBoss(quests.questHistory);
    quests.setSpecialQuest(q);
    onToast?.('💀 BOSS CHALLENGE INITIATED — PREPARE');
  }, [quests, onToast]);

  return {
    completeQuest,
    completeSpecialQuest,
    ensureDailyQuests,
    generateSurprise,
    generateSecret,
    generateBoss,
  };
}
