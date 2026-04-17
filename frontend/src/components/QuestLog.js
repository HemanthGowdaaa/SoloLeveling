import React from 'react';
import { useQuests } from '../context/QuestContext';
import QuestCard from './QuestCard';
import { getCatMeta } from '../data/categories';
import { todayKey } from '../utils/questEngine';

export default function QuestLog({ onCompleteQuest, onCompleteSpecial }) {
  const quests = useQuests();
  const { dailyQuests, specialQuest, questHistory, total, done, pending, recentCats } = quests;

  return (
    <section id="sec-quests" >
      <div className="panel">
        <div className="panel-title">QUEST ARCHIVE</div>

        {/* Stats row */}
        <div className="quest-stats-row">
          <div className="qstat"><div className="qstat-val">{total}</div><div className="qstat-lbl">TODAY</div></div>
          <div className="qstat"><div className="qstat-val">{done}</div><div className="qstat-lbl">DONE</div></div>
          <div className="qstat"><div className="qstat-val">{pending}</div><div className="qstat-lbl">PENDING</div></div>
          <div className="qstat"><div className="qstat-val">{questHistory.length}</div><div className="qstat-lbl">7D HISTORY</div></div>
        </div>

        {/* Recent categories */}
        {recentCats.length > 0 && (
          <div className="history-bar">
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 2, marginRight: 4 }}>
              RECENT CATS:
            </span>
            {recentCats.map(cat => {
              const m = getCatMeta(cat);
              return (
                <span key={cat} className={`cat-pill cat-${cat}`} style={{ fontSize: 8, padding: '2px 6px' }}>
                  {m.icon} {cat.toUpperCase()}
                </span>
              );
            })}
          </div>
        )}

        {/* Daily quests */}
        {dailyQuests.length > 0 && (
          <>
            <div className="quest-section-title">TODAY'S QUESTS</div>
            {dailyQuests.map(q => (
              <QuestCard key={q.id} quest={q} isSpecial={false} onComplete={onCompleteQuest} />
            ))}
          </>
        )}

        {/* Special mission */}
        {specialQuest && (
          <>
            <div className="quest-section-title">SPECIAL MISSION</div>
            <QuestCard quest={specialQuest} isSpecial={true} onComplete={onCompleteSpecial} />
          </>
        )}

        {!dailyQuests.length && !specialQuest && (
          <div className="empty-quests">— NO QUESTS YET —</div>
        )}
      </div>
    </section>
  );
}
