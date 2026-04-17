import { useCallback, useRef } from 'react';
import { useGame } from '../context/GameContext';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  todayKey,
  generatePoolQuests,
  fetchAIQuests,
  buildAIQuest,
  generateSurprise as genSurprise,
  generateSecret  as genSecret,
  generateBoss    as genBoss,
  computeQuestCompletion,
  computeXPGain,
  addToHistory,
} from '../utils/questEngine';

/**
 * Custom hook that wires quest-engine pure functions into React state.
 * Returns action handlers that components call directly.
 */
export function useQuestEngine({ onToast, onLevelUp, onAchievement }) {
  const { state, patch, set } = useGame();
  const levelUpFiredRef = useRef(false);

  // ── Unlock achievements ──
  const checkAchievements = useCallback((nextState) => {
    const unlocked = [...(nextState.achievements || [])];
    const newlyUnlocked = [];

    ACHIEVEMENTS.forEach(a => {
      if (!unlocked.includes(a.id) && a.check(nextState)) {
        unlocked.push(a.id);
        newlyUnlocked.push(a);
      }
    });

    if (newlyUnlocked.length) {
      patch({ achievements: unlocked });
      newlyUnlocked.forEach(a => {
        onToast?.(`🏅 ACHIEVEMENT UNLOCKED: ${a.name}`);
        onAchievement?.();
      });
    }
  }, [patch, onToast, onAchievement]);

  // ── Add XP with level-up detection ──
  const addXP = useCallback((amount, customMsg) => {
    const { xp, level, totalXp } = state;
    const result = computeXPGain(xp, level, totalXp, amount);
    const nextPatch = { xp: result.xp, level: result.level, totalXp: result.totalXp };
    patch(nextPatch);
    onToast?.(customMsg || `+${amount} XP`);

    if (result.leveled) {
      onLevelUp?.(result.level);
    }

    checkAchievements({ ...state, ...nextPatch });
  }, [state, patch, onToast, onLevelUp, checkAchievements]);

  // ── Generate / refresh daily quests ──
  const ensureDailyQuests = useCallback(async () => {
    const today = todayKey();
    const { lastQuestDate, dailyQuests, aiApiKey, questHistory } = state;
    if (lastQuestDate === today && dailyQuests.length) return;

    // Show loading
    patch({ dailyQuests: [] });

    let quests;
    let updatedHistory = questHistory || [];
    let aiMode = false;

    if (aiApiKey) {
      try {
        const result = await fetchAIQuests(aiApiKey, updatedHistory);
        if (result && result.parsed && Array.isArray(result.parsed)) {
          quests = result.parsed.slice(0, 2).map((aq, i) =>
            buildAIQuest(aq, result.cats[i], i)
          );
          quests.forEach(q => {
            updatedHistory = addToHistory(updatedHistory, q.title, q.cat);
          });
          aiMode = true;
        }
      } catch (e) {}
    }

    if (!quests || !quests.length) {
      const poolResult = generatePoolQuests(updatedHistory);
      quests = poolResult.quests;
      updatedHistory = poolResult.updatedHistory;
    }

    patch({
      dailyQuests: quests,
      questHistory: updatedHistory,
      lastQuestDate: today,
      aiMode,
    });
  }, [state, patch]);

  // ── Complete a quest ──
  const completeQuest = useCallback((questId, isSpecial) => {
    const result = computeQuestCompletion(state, questId, isSpecial);
    if (!result) return;

    const { quest, patch: questPatch } = result;
    const merged = { ...state, ...questPatch };
    patch(questPatch);

    // Add XP
    addXP(quest.xp);

    // Streak rewards
    const { streak } = questPatch;
    if (streak === 3)  setTimeout(() => addXP(15, '🔥 STREAK BONUS +15 XP'), 1500);
    if (streak === 7)  setTimeout(() => handleGenerateSecret(), 2000);
    if (streak === 14) setTimeout(() => addXP(50, '⚡ STREAK LEGEND +50 XP'), 1500);
    if (streak === 30) setTimeout(() => handleGenerateBoss(), 2000);

    checkAchievements(merged);
  }, [state, patch, addXP, checkAchievements]);

  // ── Special quest generators ──
  const handleGenerateSurprise = useCallback(() => {
    const q = genSurprise(state.questHistory || []);
    const updatedHistory = addToHistory(state.questHistory || [], q.title, q.cat);
    patch({ specialQuest: q, questHistory: updatedHistory });
    onToast?.('🎲 SURPRISE MISSION ACTIVATED');
  }, [state, patch, onToast]);

  const handleGenerateSecret = useCallback(() => {
    const q = genSecret(state.questHistory || []);
    const updatedHistory = addToHistory(state.questHistory || [], q.title, q.cat);
    patch({ specialQuest: q, questHistory: updatedHistory });
    onToast?.('⚠ CLASSIFIED QUEST MATERIALIZED');
  }, [state, patch, onToast]);

  const handleGenerateBoss = useCallback(() => {
    const q = genBoss(state.questHistory || []);
    const updatedHistory = addToHistory(state.questHistory || [], q.title, q.cat);
    patch({ specialQuest: q, questHistory: updatedHistory });
    onToast?.('💀 BOSS CHALLENGE INITIATED — PREPARE');
  }, [state, patch, onToast]);

  return {
    ensureDailyQuests,
    completeQuest,
    generateSurprise: handleGenerateSurprise,
    generateSecret:   handleGenerateSecret,
    generateBoss:     handleGenerateBoss,
    addXP,
  };
}
