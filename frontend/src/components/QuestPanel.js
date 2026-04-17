import React from 'react';
import { useQuests } from '../context/QuestContext';
import QuestCard from './QuestCard';
import { todayKey } from '../utils/questEngine';

export default function QuestPanel({ onComplete }) {
  const quests = useQuests();
  const { dailyQuests, aiMode } = quests;

  const isLoading = !dailyQuests || dailyQuests.length === 0;

  return (
    <div className="panel">
      <div className="panel-title">
        DAILY QUESTS
        <span className="panel-title-right">{todayKey()}</span>
      </div>

      {isLoading ? (
        <div className="empty-quests">
          <div className="spinner" style={{ margin: '0 auto 12px', width: 20, height: 20 }} />
          GENERATING QUESTS...
        </div>
      ) : (
        <>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 10,
            fontFamily: 'var(--font-mono)',
            fontSize: 9,
            color: aiMode ? 'var(--c-purple)' : 'var(--c-dim)',
            letterSpacing: 2,
          }}>
            {aiMode ? '✦ AI-GENERATED QUESTS' : '⚙ SYSTEM POOL QUESTS'}
          </div>

          {dailyQuests.map(quest => (
            <QuestCard
              key={quest.id}
              quest={quest}
              isSpecial={false}
              onComplete={onComplete}
            />
          ))}
        </>
      )}
    </div>
  );
}
