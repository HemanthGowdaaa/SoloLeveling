import React from 'react';
import { useQuests } from '../context/QuestContext';
import QuestCard from './QuestCard';

export default function SpecialOperations({ onGenerateSurprise, onGenerateSecret, onGenerateBoss, onComplete }) {
  const quests = useQuests();
  const { specialQuest } = quests;

  return (
    <div className="panel">
      <div className="panel-title">SPECIAL OPERATIONS</div>

      <div className="action-grid">
        <button className="action-btn ab-surprise" onClick={onGenerateSurprise}>
          🎲 SURPRISE MISSION
        </button>
        <button className="action-btn ab-secret" onClick={onGenerateSecret}>
          🔮 SECRET QUEST
        </button>
      </div>

      <button className="ab-boss" onClick={onGenerateBoss}>
        💀 WEEKLY BOSS CHALLENGE
      </button>

      {specialQuest && (
        <div id="special-quest-list" style={{ marginTop: 10 }}>
          <QuestCard
            quest={specialQuest}
            isSpecial={true}
            onComplete={onComplete}
          />
        </div>
      )}
    </div>
  );
}
