import { POOL, SURPRISE, SECRET, BOSS, XP_MAP } from '../data/questPool';
import { CATS, getCatMeta } from '../data/categories';

const QUEST_COUNT = 2;

// ── Date helpers ──
export const todayKey = () => new Date().toISOString().slice(0, 10);
const yesterdayKey = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);

// ── History helpers (operate on questHistory array from state) ──
export function pruneHistory(history) {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return history.filter(h => h.date >= cutoff);
}

export function addToHistory(history, title, cat) {
  const pruned = pruneHistory(history);
  pruned.push({ title, cat, date: todayKey() });
  return pruned;
}

export function wasUsedRecently(history, title) {
  return history.some(h => h.title === title);
}

export function getRecentCats(history) {
  const twoDays = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return [...new Set(history.filter(h => h.date >= twoDays).map(h => h.cat))];
}

// ── Category rotation ──
export function pickCategories(history, count) {
  const allCats = Object.keys(CATS);
  const recentCats = getRecentCats(history);
  const fresh = allCats.filter(c => !recentCats.includes(c)).sort(() => Math.random() - 0.5);
  const stale = allCats.filter(c =>  recentCats.includes(c)).sort(() => Math.random() - 0.5);
  return [...fresh, ...stale].slice(0, count);
}

export function pickQuestFromCat(cat, history) {
  const questions = POOL[cat];
  if (!questions) return null;
  const fresh = questions.filter(q => !wasUsedRecently(history, q.title));
  const pool  = fresh.length > 0 ? fresh : questions;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ── Build a quest object from pool entry ──
export function buildDailyQuest(cat, questDef, idx) {
  const catMeta = getCatMeta(cat);
  const xp = XP_MAP[questDef.diff] || 20;
  return {
    id: Date.now() + idx,
    cat,
    title: questDef.title,
    diff: questDef.diff,
    xp,
    desc: questDef.desc,
    steps: [],
    skill: catMeta.skill,
    completed: false,
    type: 'daily',
    aiGenerated: false,
  };
}

// ── Build a quest from AI response ──
export function buildAIQuest(aiQ, fallbackCat, idx) {
  const cat = aiQ.cat || fallbackCat;
  const catMeta = getCatMeta(cat);
  const diff = ['easy', 'medium', 'hard'].includes(aiQ.diff) ? aiQ.diff : 'medium';
  return {
    id: Date.now() + idx,
    cat,
    title: aiQ.title,
    diff,
    xp: XP_MAP[diff],
    desc: aiQ.desc,
    steps: aiQ.steps || [],
    skill: catMeta.skill,
    completed: false,
    type: 'daily',
    aiGenerated: true,
  };
}

// ── Generate pool-based daily quests ──
export function generatePoolQuests(history) {
  const cats = pickCategories(history, QUEST_COUNT);
  const quests = [];
  let updatedHistory = [...history];

  cats.forEach((cat, i) => {
    const def = pickQuestFromCat(cat, updatedHistory);
    if (!def) return;
    const q = buildDailyQuest(cat, def, i);
    quests.push(q);
    updatedHistory = addToHistory(updatedHistory, def.title, cat);
  });

  return { quests, updatedHistory };
}

// ── Fetch AI-generated quests from Claude API ──
export async function fetchAIQuests(apiKey, history) {
  const cats = pickCategories(history, QUEST_COUNT);
  const catNames = cats.map(c => `${CATS[c].icon} ${CATS[c].label}`).join(', ');

  const prompt = `You are the Solo Leveling System AI assigning life quests. Generate exactly ${cats.length} quests — one for each category below.

Categories: ${catNames}

For each quest output ONLY valid JSON in this exact format (no markdown, no extra text):
[
  {
    "cat": "category_key",
    "title": "Quest Title (max 8 words)",
    "diff": "easy|medium|hard",
    "desc": "Exactly what to do in 1-2 sentences. Be specific and actionable. Max 60 words.",
    "steps": ["step 1", "step 2", "step 3"]
  }
]

Category keys to use: ${cats.join(', ')}
Rules:
- Each quest must be ACTIONABLE and completable within 1 day
- No repeating themes
- Hard quests require 2+ hours of real work
- Easy quests take 15-30 minutes
- Respond ONLY with the JSON array, nothing else`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-20250514',
        max_tokens: 800,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data.content?.[0]?.text || '';
    const clean = text.replace(/```json|```/g, '').trim();
    return { parsed: JSON.parse(clean), cats };
  } catch (e) {
    console.warn('AI quest generation failed, using pool:', e);
    return null;
  }
}

// ── Special quest generators ──
export function generateSurprise(history) {
  const unused = SURPRISE.filter(s => !wasUsedRecently(history, s.title));
  const pool = unused.length ? unused : SURPRISE;
  const s = pool[Math.floor(Math.random() * pool.length)];
  const catMeta = getCatMeta(s.cat);
  return {
    ...s,
    id: Date.now(),
    completed: false,
    type: 'surprise',
    skill: catMeta?.skill || 'body',
    xp: s.xp || 25,
  };
}

export function generateSecret(history) {
  const unused = SECRET.filter(s => !wasUsedRecently(history, s.title));
  const pool = unused.length ? unused : SECRET;
  const s = pool[Math.floor(Math.random() * pool.length)];
  const catMeta = getCatMeta(s.cat);
  return {
    ...s,
    id: Date.now(),
    completed: false,
    type: 'secret',
    diff: 'hard',
    skill: catMeta?.skill || 'spiritual',
    xp: s.xp || 50,
  };
}

export function generateBoss(history) {
  const unused = BOSS.filter(b => !wasUsedRecently(history, b.title));
  const pool = unused.length ? unused : BOSS;
  const b = pool[Math.floor(Math.random() * pool.length)];
  const catMeta = getCatMeta(b.cat);
  return {
    ...b,
    id: Date.now(),
    completed: false,
    type: 'boss',
    diff: 'boss',
    skill: catMeta?.skill || 'mind',
    xp: b.xp || 75,
  };
}

// ── Quest completion logic — returns state patches ──
export function computeQuestCompletion(state, questId, isSpecial) {
  const { dailyQuests, specialQuest, skills, catXp, streak, lastCompleted, questsDone } = state;
  let q = null;
  let updatedDailyQuests = dailyQuests;
  let updatedSpecialQuest = specialQuest;

  if (isSpecial) {
    if (specialQuest && specialQuest.id === questId && !specialQuest.completed) {
      q = specialQuest;
      updatedSpecialQuest = { ...specialQuest, completed: true };
    }
  } else {
    const idx = dailyQuests.findIndex(x => x.id === questId);
    if (idx >= 0 && !dailyQuests[idx].completed) {
      q = dailyQuests[idx];
      updatedDailyQuests = dailyQuests.map((dq, i) =>
        i === idx ? { ...dq, completed: true } : dq
      );
    }
  }

  if (!q) return null;

  // Update skills
  const updatedSkills = { ...skills };
  if (q.skill) updatedSkills[q.skill] = (updatedSkills[q.skill] || 0) + 1;

  // Update catXp
  const updatedCatXp = { ...catXp };
  if (q.cat) updatedCatXp[q.cat] = (updatedCatXp[q.cat] || 0) + (q.xp || 20);

  // Update streak
  const today = todayKey();
  const yesterday = yesterdayKey();
  let newStreak = streak;
  let newLastCompleted = lastCompleted;
  if (lastCompleted !== today) {
    newStreak = lastCompleted === yesterday ? streak + 1 : 1;
    newLastCompleted = today;
  }

  return {
    quest: q,
    patch: {
      dailyQuests: updatedDailyQuests,
      specialQuest: updatedSpecialQuest,
      skills: updatedSkills,
      catXp: updatedCatXp,
      streak: newStreak,
      lastCompleted: newLastCompleted,
      questsDone: questsDone + 1,
    },
  };
}

// ── XP computation — returns new xp, level, totalXp ──
export function computeXPGain(currentXp, currentLevel, currentTotalXp, amount) {
  const XP_PER_LEVEL = 100;
  let xp = currentXp + amount;
  let level = currentLevel;
  let leveled = false;

  while (xp >= XP_PER_LEVEL) {
    xp -= XP_PER_LEVEL;
    level++;
    leveled = true;
  }

  return {
    xp,
    level,
    totalXp: currentTotalXp + amount,
    leveled,
  };
}
