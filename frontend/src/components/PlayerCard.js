import React from 'react';
import { useProfile } from '../context/ProfileContext';
import { useQuests } from '../context/QuestContext';
import { RANKS } from '../context/ProfileContext';

export default function PlayerCard() {
  const profile = useProfile();
  const quests = useQuests();
  const { playerName, level, xp, totalXp, achievements, streak, skills, xpPercent } = profile;
  const { questsDone } = quests;
  const rank   = RANKS[Math.min(level - 1, RANKS.length - 1)];
  const today  = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const skillPts = Object.values(skills || {}).reduce((a, b) => a + b, 0);

  return (
    <div className="panel player-card">
      <div className="panel-title">
        PLAYER STATUS
        <span className="panel-title-right">{today}</span>
      </div>

      {/* Avatar */}
      <div className="avatar-wrap">
        <div className="avatar-ring" />
        <div className="avatar-ring" />
        <div className="avatar">⚔️</div>
      </div>

      {/* Name & Rank */}
      <div className="player-name">{playerName}</div>
      <div className="player-rank">[ {rank} ]</div>

      {/* Level */}
      <div className="level-display">
        <div>
          <div className="level-num">{level}</div>
          <div className="level-word">LEVEL</div>
        </div>
      </div>

      {/* XP Bar */}
      <div className="xp-row">
        <span>EXP</span>
        <span>{xp} / 100</span>
      </div>
      <div className="xp-track">
        <div className="xp-fill" style={{ width: `${xpPercent}%` }} />
      </div>

      {/* Mini stats */}
      <div className="stats-mini">
        <div className="stat-cell">
          <div className="stat-val">{questsDone}</div>
          <div className="stat-lbl">QUESTS DONE</div>
        </div>
        <div className="stat-cell">
          <div className="stat-val">{achievements.length}</div>
          <div className="stat-lbl">BADGES</div>
        </div>
        <div className="stat-cell">
          <div className="stat-val">{totalXp}</div>
          <div className="stat-lbl">TOTAL XP</div>
        </div>
        <div className="stat-cell">
          <div className="stat-val">{skillPts}</div>
          <div className="stat-lbl">SKILL PTS</div>
        </div>
      </div>

      {/* Streak */}
      <div className="streak-bar">
        <div className="streak-fire">🔥</div>
        <div>
          <div className="streak-val">{streak}</div>
          <div className="streak-lbl">DAY STREAK</div>
        </div>
      </div>
    </div>
  );
}