/**
 * Dashboard.js  (refactored)
 * ─────────────────────────────────────────────────────────
 * What changed from the original:
 *
 *  BEFORE  │  Received all data via props from App.js.
 *           │  Called useGame() (monolithic context) directly
 *           │  inside child components.
 *
 *  AFTER   │  Uses useProfile() and useQuests() separately.
 *           │  Passes only what each child needs via props.
 *           │  No business logic — just composition.
 *           │  CSS / className untouched.
 * ─────────────────────────────────────────────────────────
 */

import React from 'react';
import { useProfile } from '../context/ProfileContext';
import { useQuests }  from '../context/QuestContext';
import PlayerCard         from './PlayerCard';
import QuestPanel         from './QuestPanel';
import SpecialOperations  from './SpecialOperations';

/**
 * @param {function} onCompleteQuest    — (questId: number) => void
 * @param {function} onCompleteSpecial  — () => void
 * @param {function} onGenerateSurprise — () => void
 * @param {function} onGenerateSecret   — () => void
 * @param {function} onGenerateBoss     — () => void
 */
export default function Dashboard({
  onCompleteQuest,
  onCompleteSpecial,
  onGenerateSurprise,
  onGenerateSecret,
  onGenerateBoss,
}) {
  // Reading from context here is fine — Dashboard is the
  // composition root for this section, so it naturally owns
  // the decision about what to pass down.
  const profile = useProfile();
  const quests  = useQuests();

  return (
    <section id="sec-dashboard" className="section active">
      <div className="dash-grid">

        {/* ── Left column: Player Status ───────────────── */}
        <div>
          <PlayerCard
            playerName={profile.playerName}
            level={profile.level}
            xp={profile.xp}
            xpPercent={profile.xpPercent}
            totalXp={profile.totalXp}
            streak={profile.streak}
            rank={profile.rank}
            questsDone={quests.questsDone}
            badgeCount={profile.achievements.length}
            skillPoints={profile.skillPoints}
            today={profile.today}
          />
        </div>

        {/* ── Right column: Quests ─────────────────────── */}
        <div>
          <QuestPanel
            quests={quests.dailyQuests}
            isGenerating={quests.isGenerating}
            aiMode={quests.aiMode}
            lastQuestDate={quests.lastQuestDate}
            onComplete={onCompleteQuest}
          />

          <SpecialOperations
            specialQuest={quests.specialQuest}
            onGenerateSurprise={onGenerateSurprise}
            onGenerateSecret={onGenerateSecret}
            onGenerateBoss={onGenerateBoss}
            onComplete={onCompleteSpecial}
          />
        </div>

      </div>
    </section>
  );
}
