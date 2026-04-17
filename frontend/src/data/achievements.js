// ── All achievement definitions ──
export const ACHIEVEMENTS = [
  // Quest milestones
  { id: 'first_quest', icon: '⚔️', name: 'FIRST BLOOD',     check: s => s.questsDone >= 1  },
  { id: 'quests_5',    icon: '🗡️', name: 'WARRIOR PATH',    check: s => s.questsDone >= 5  },
  { id: 'quests_10',   icon: '🏆', name: 'RELENTLESS',      check: s => s.questsDone >= 10 },
  { id: 'quests_25',   icon: '👑', name: 'CHAMPION',        check: s => s.questsDone >= 25 },
  { id: 'quests_50',   icon: '💎', name: 'LEGEND',          check: s => s.questsDone >= 50 },
  // Level milestones
  { id: 'level_5',     icon: '🌟', name: 'ASCENDING',       check: s => s.level >= 5  },
  { id: 'level_10',    icon: '💫', name: 'LEGENDARY',       check: s => s.level >= 10 },
  { id: 'level_20',    icon: '🌠', name: 'TRANSCENDENT',    check: s => s.level >= 20 },
  // Skill tree
  { id: 'mind_5',      icon: '🧠', name: 'MIND EXPLORER',   check: s => s.skills.mind >= 5     },
  { id: 'body_5',      icon: '💪', name: 'IRON BODY',       check: s => s.skills.body >= 5     },
  { id: 'builder_5',   icon: '🏗️', name: 'BUILDER MINDSET', check: s => s.skills.builder >= 5  },
  { id: 'social_3',    icon: '🤝', name: 'SOCIAL PIONEER',  check: s => s.skills.social >= 3   },
  { id: 'spirit_3',    icon: '🌌', name: 'INNER SEEKER',    check: s => s.skills.spiritual >= 3},
  // Category XP
  { id: 'brain_50',    icon: '💡', name: 'CODE MONK',       check: s => (s.catXp?.brain    || 0) >= 50 },
  { id: 'finance_50',  icon: '📊', name: 'MARKET WATCHER',  check: s => (s.catXp?.finance  || 0) >= 50 },
  { id: 'creative_40', icon: '🎨', name: 'CREATIVE SOUL',   check: s => (s.catXp?.creative || 0) >= 40 },
  { id: 'humor_30',    icon: '😊', name: 'JESTER OF JOY',   check: s => (s.catXp?.humor    || 0) >= 30 },
  { id: 'explore_40',  icon: '🧭', name: 'WANDERER',        check: s => (s.catXp?.explore  || 0) >= 40 },
  { id: 'trends_50',   icon: '🌐', name: 'TREND HUNTER',    check: s => (s.catXp?.trends   || 0) >= 50 },
  { id: 'selfcare_40', icon: '🧴', name: 'SELF MASTERY',    check: s => (s.catXp?.selfcare || 0) >= 40 },
  // Streak
  { id: 'streak_3',    icon: '🔥', name: 'STREAK IGNITION', check: s => s.streak >= 3  },
  { id: 'streak_7',    icon: '⚡', name: 'STREAK MASTER',   check: s => s.streak >= 7  },
  { id: 'streak_14',   icon: '☄️', name: 'STREAK LEGEND',   check: s => s.streak >= 14 },
  { id: 'streak_30',   icon: '🌠', name: 'UNSTOPPABLE',     check: s => s.streak >= 30 },
  // Completionist
  { id: 'all_cats',    icon: '🎯', name: 'COMPLETIONIST',   check: s => {
    const cx = s.catXp || {};
    return ['brain','builder','finance','problem','explore','social','body','selfcare','creative','spirit','humor','trends']
      .every(c => (cx[c] || 0) > 0);
  }},
];
