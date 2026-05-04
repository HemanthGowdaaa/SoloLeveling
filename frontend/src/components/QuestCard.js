/**
 * QuestCard.js  (refactored)
 * ─────────────────────────────────────────────────────────
 * What changed from the original:
 *
 *  BEFORE  │  Called QuestEngine.complete() directly inside
 *           │  onClick, mixing business logic with rendering.
 *           │  Received quest id and called the engine itself.
 *
 *  AFTER   │  Fully presentational — zero imports from context
 *           │  or engine utilities.
 *           │  Calls onComplete(quest.id) and the parent/hook
 *           │  owns what happens next.
 *           │  Step-toggle state stays local (pure UI concern).
 *           │  CSS / className completely untouched.
 *
 * Props contract:
 *   quest      {object}   — the quest data object
 *   isSpecial  {boolean}  — true for surprise/secret/boss
 *   onComplete {function} — (questId: number) => void
 * ─────────────────────────────────────────────────────────
 */

import React, { useState } from 'react';
import { getCatMeta } from '../data/categories';

export default function QuestCard({ quest, isSpecial = false, onComplete }) {
  // Step-dot toggle is local UI state — not persisted, not global.
  const [completedSteps, setCompletedSteps] = useState(
    () => (quest.steps || []).map(() => false)
  );

  const {
    id,
    cat = quest.category,
    title,
    diff = quest.difficulty,
    xp = quest.xp_reward ?? 0,
    desc = quest.description ?? quest.desc,
    completed,
    type,
    aiGenerated = quest.is_ai_generated,
    steps = quest.steps || [],
  } = quest;

  const catMeta    = getCatMeta(cat);
  const xpColor    = type === 'boss'   ? 'var(--c-red)'
                   : type === 'secret' ? 'var(--c-purple)'
                   :                    'var(--c-gold)';
  const btnClass   = type === 'secret' ? 'btn-secret'
                   : type === 'boss'   ? 'btn-boss'
                   :                    '';
  const cardClass  = type === 'secret' ? 'type-secret'
                   : type === 'boss'   ? 'type-boss'
                   :                    '';
  const diffLabel  = diff === 'boss' ? 'BOSS' : (diff || 'medium').toUpperCase();

  const toggleStep = (i) =>
    setCompletedSteps(prev => prev.map((v, idx) => (idx === i ? !v : v)));

  return (
    <div
      className={`quest-card cat-${cat} ${cardClass}${completed ? ' completed' : ''}`}
      id={`qcard-${id}`}
    >
      <div className="quest-card-inner">

        {/* Top row */}
        <div className="quest-top">
          <span style={{ fontSize: 18, flexShrink: 0 }}>{catMeta.icon}</span>
          <span className="quest-name">{title}</span>
          <span className="quest-xp-badge" style={{ color: xpColor }}>+{xp}XP</span>
        </div>

        {/* Tags */}
        <div className="quest-tags">
          <span className={`cat-pill cat-${cat}`}>{catMeta.label}</span>
          <span className={`tag tag-${diff === 'boss' ? 'boss' : diff || 'medium'}`}>
            {diffLabel}
          </span>
          {type && type !== 'daily' && (
            <span className={`tag tag-${type === 'surprise' ? 'surprise' : type}`}>
              {type.toUpperCase()}
            </span>
          )}
          {aiGenerated && (
            <span
              className="cat-pill"
              style={{
                borderColor: 'rgba(176,111,255,.4)',
                color:       'var(--c-purple)',
                background:  'rgba(176,111,255,.08)',
              }}
            >
              ✦ AI
            </span>
          )}
        </div>

        {/* Description */}
        <div className="quest-desc">{desc}</div>

        {/* Step dots — AI-generated quests only */}
        {steps.length > 0 && (
          <div className="quest-progress-ring">
            {steps.map((step, i) => (
              <div
                key={i}
                className={`step-dot ${completedSteps[i] ? 'done' : 'todo'}`}
                title={step}
                onClick={() => toggleStep(i)}
              />
            ))}
            <span>{steps[0]}</span>
          </div>
        )}

        {/* Complete button — calls onComplete, nothing else */}
        <button
          className={`complete-btn ${btnClass}`}
          onClick={() => !completed && onComplete?.(id)}
          disabled={completed}
        >
          {completed ? '✓ COMPLETED' : '▶ MARK COMPLETE'}
        </button>

      </div>
    </div>
  );
}
