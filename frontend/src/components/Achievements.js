import React from 'react';
import { useProfile } from '../context/ProfileContext';
import { ACHIEVEMENTS } from '../data/achievements';

export default function Achievements() {
  const profile = useProfile();
  const { achievements: unlocked } = profile;

  return (
    <section id="sec-achievements" >
      <div className="panel">
        <div className="panel-title">ACHIEVEMENT REGISTRY</div>

        <div className="ach-grid">
          {ACHIEVEMENTS.map(a => {
            const isUnlocked = unlocked.includes(a.id);
            return (
              <div
                key={a.id}
                className={`ach-card ${isUnlocked ? 'unlocked' : ''}`}
              >
                <div className="ach-icon">{isUnlocked ? a.icon : '🔒'}</div>
                <div className="ach-name">{isUnlocked ? a.name : '???'}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
