// /**
//  * Profile.js  (refactored)
//  * ─────────────────────────────────────────────────────────
//  * What changed from the original:
//  *
//  *  BEFORE  │  Called State.set() and localStorage directly.
//  *           │  Mixed storage writes with form handling.
//  *
//  *  AFTER   │  Reads from useProfile() / useQuests() contexts.
//  *           │  Writes via context action creators only.
//  *           │  Reads/writes auth password via useAuth().
//  *           │  No direct localStorage access anywhere.
//  *           │  CSS / className completely untouched.
//  * ─────────────────────────────────────────────────────────
//  */

// import React, { useState, useEffect } from 'react';
// import { useProfile } from '../context/ProfileContext';
// import { useQuests } from '../context/QuestContext';
// import { useAuth } from '../context/AuthContext';
// import { getCatMeta } from '../data/categories';

// /**
//  * @param {function} onToast — (message: string) => void
//  */
// export default function Profile({ onToast }) {
//   const profile = useProfile();
//   const quests = useQuests();
//   const auth = useAuth();

//   // ── Local form state (not persisted until saved) ──────────
//   const [nameInput, setNameInput] = useState(profile.playerName);
//   const [aiKeyInput, setAiKeyInput] = useState(profile.aiApiKey || '');
//   const [oldPw, setOldPw] = useState('');
//   const [newPw, setNewPw] = useState('');

//   // Keep inputs in sync if context changes externally (e.g. reset)
//   useEffect(() => setNameInput(profile.playerName), [profile.playerName]);
//   useEffect(() => setAiKeyInput(profile.aiApiKey || ''), [profile.aiApiKey]);

//   // ── Derived display values ────────────────────────────────
//   const skillPts = profile.skillPoints;
//   const catXpRows = Object.entries(profile.catXp || {})
//     .filter(([, v]) => v > 0)
//     .sort((a, b) => b[1] - a[1])
//     .slice(0, 12);

//   // ── Handlers — call context actions, never localStorage ──
//   const handleSaveName = () => {
//     const trimmed = nameInput.trim().toUpperCase();
//     if (!trimmed) return;
//     profile.setName(trimmed);
//     onToast?.('PLAYER NAME UPDATED');
//   };

//   const handleSaveAiKey = () => {
//     profile.setAiKey(aiKeyInput);
//     onToast?.(aiKeyInput.trim() ? '✦ AI MODE ENABLED' : 'AI MODE DISABLED');
//   };

//   const handleChangePassword = () => {
//     const result = auth.changePassword(oldPw, newPw);
//     if (result.ok) {
//       onToast?.('ACCESS CODE UPDATED');
//       setOldPw(''); setNewPw('');
//     } else {
//       onToast?.(result.error);
//     }
//   };

//   const handleReset = () => {
//     if (window.confirm('RESET ALL PROGRESS? THIS CANNOT BE UNDONE.')) {
//       profile.resetProfile();
//       quests.resetQuests();
//       auth.logout();
//     }
//   };

//   return (
//     <section id="sec-profile">
//       <div className="panel">
//         <div className="panel-title">PLAYER PROFILE</div>

//         {/* Avatar */}
//         <div
//           className="avatar"
//           style={{ width: 80, height: 80, fontSize: 38, marginBottom: 20, borderRadius: '50%' }}
//         >
//           ⚔️
//         </div>

//         {/* Stats grid — all values from context, zero local state */}
//         <div className="profile-grid">
//           {[
//             ['LEVEL', profile.level],
//             ['TOTAL XP', profile.totalXp],
//             ['STREAK', `${profile.streak}d`],
//             ['QUESTS', quests.questsDone],
//             ['BADGES', profile.achievements.length],
//             ['SKILL PTS', skillPts],
//           ].map(([lbl, val]) => (
//             <div key={lbl} className="profile-stat">
//               <div className="profile-stat-val">{val}</div>
//               <div className="profile-stat-lbl">{lbl}</div>
//             </div>
//           ))}
//         </div>

//         {/* ── Name ──────────────────────────────────────── */}
//         <label className="pf-label" style={{ marginTop: 16 }}>
//           PLAYER DESIGNATION
//         </label>
//         <input
//           className="pf-input"
//           type="text"
//           maxLength={20}
//           placeholder="ENTER NAME"
//           value={nameInput}
//           onChange={e => setNameInput(e.target.value)}
//           onKeyDown={e => e.key === 'Enter' && handleSaveName()}
//         />
//         <button className="pf-save-btn" onClick={handleSaveName}>SAVE NAME</button>

//         {/* ── AI Key ────────────────────────────────────── */}
//         <div className="ai-panel" style={{ marginTop: 20 }}>
//           <div className="panel-title" style={{ marginBottom: 10 }}>
//             AI QUEST GENERATION
//           </div>
//           <p style={{
//             fontFamily: 'var(--font-mono)', fontSize: 10,
//             color: 'var(--c-dim)', lineHeight: 1.6, marginBottom: 10,
//           }}>
//             Enter your Claude API key to enable AI-generated quests. Leave blank
//             to use the built-in quest pool.
//           </p>
//           <div className="ai-key-row">
//             <input
//               className="ai-key-input"
//               type="password"
//               placeholder="sk-ant-api03-..."
//               value={aiKeyInput}
//               onChange={e => setAiKeyInput(e.target.value)}
//             />
//             <button className="ai-save-btn" onClick={handleSaveAiKey}>SAVE KEY</button>
//           </div>
//           <div className="ai-status" style={{ marginTop: 8 }}>
//             <div className={`ai-dot ${profile.aiApiKey ? 'on' : 'off'}`} />
//             <span style={{
//               fontFamily: 'var(--font-mono)', fontSize: 10,
//               color: profile.aiApiKey ? 'var(--c-green)' : 'var(--c-dim)',
//             }}>
//               {profile.aiApiKey
//                 ? 'AI MODE ACTIVE — Dynamic quests via Claude API'
//                 : 'AI MODE OFFLINE — Using built-in quest pool'}
//             </span>
//           </div>
//         </div>

//         {/* ── Category XP breakdown ─────────────────────── */}
//         <div style={{ marginTop: 20 }}>
//           <div className="panel-title">CATEGORY XP BREAKDOWN</div>
//           <div
//             className="profile-grid"
//             style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(110px,1fr))', marginTop: 0 }}
//           >
//             {catXpRows.length ? catXpRows.map(([cat, xp]) => {
//               const m = getCatMeta(cat);
//               return (
//                 <div key={cat} className="profile-stat">
//                   <div className="profile-stat-val" style={{ fontSize: 13 }}>
//                     {m.icon} {xp}xp
//                   </div>
//                   <div className="profile-stat-lbl">{cat.toUpperCase()}</div>
//                 </div>
//               );
//             }) : (
//               <div style={{
//                 color: 'var(--c-dim2)', fontFamily: 'var(--font-mono)',
//                 fontSize: 10, gridColumn: '1 / -1',
//               }}>
//                 Complete quests to see category XP here
//               </div>
//             )}
//           </div>
//         </div>

//         {/* ── Password change ───────────────────────────── */}
//         <div className="pw-section">
//           <label className="pf-label">CHANGE ACCESS CODE</label>
//           <input
//             className="pf-input"
//             type="password"
//             placeholder="CURRENT CODE"
//             value={oldPw}
//             onChange={e => setOldPw(e.target.value)}
//           />
//           <input
//             className="pf-input"
//             type="password"
//             placeholder="NEW CODE (min 4 chars)"
//             value={newPw}
//             onChange={e => setNewPw(e.target.value)}
//           />
//           <button className="pf-save-btn" onClick={handleChangePassword}>UPDATE CODE</button>
//           <button className="pf-danger-btn" onClick={handleReset}>RESET ALL DATA</button>
//         </div>

//       </div>
//     </section>
//   );
// }
//             Enter your Claude API key to enable AI - generated quests.Leave blank
//             to use the built -in quest pool.
//           </p >
//           <div className="ai-key-row">
//             <input
//               className="ai-key-input"
//               type="password"
//               placeholder="sk-ant-api03-..."
//               value={aiKeyInput}
//               onChange={e => setAiKeyInput(e.target.value)}
//             />
//             <button className="ai-save-btn" onClick={handleSaveAiKey}>SAVE KEY</button>
//           </div>
//           <div className="ai-status" style={{ marginTop: 8 }}>
//             <div className={`ai-dot ${profile.aiApiKey ? 'on' : 'off'}`} />
//             <span style={{
//               fontFamily: 'var(--font-mono)', fontSize: 10,
//               color: profile.aiApiKey ? 'var(--c-green)' : 'var(--c-dim)',
//             }}>
//               {profile.aiApiKey
//                 ? 'AI MODE ACTIVE — Dynamic quests via Claude API'
//                 : 'AI MODE OFFLINE — Using built-in quest pool'}
//             </span>
//           </div>
//         </div >

//   {/* ── Category XP breakdown ──────────────────────── */ }
//   < div style = {{ marginTop: 20 }}>
//           <div className="panel-title">CATEGORY XP BREAKDOWN</div>
//           <div
//             className="profile-grid"
//             style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(110px,1fr))', marginTop: 0 }}
//           >
//             {catXpRows.length ? catXpRows.map(([cat, xp]) => {
//               const m = getCatMeta(cat);
//               return (
//                 <div key={cat} className="profile-stat">
//                   <div className="profile-stat-val" style={{ fontSize: 13 }}>
//                     {m.icon} {xp}xp
//                   </div>
//                   <div className="profile-stat-lbl">{cat.toUpperCase()}</div>
//                 </div>
//               );
//             }) : (
//               <div style={{
//                 color: 'var(--c-dim2)', fontFamily: 'var(--font-mono)',
//                 fontSize: 10, gridColumn: '1 / -1',
//               }}>
//                 Complete quests to see category XP here
//               </div>
//             )}
//           </div>
//         </div >

//   {/* ── Logout / Danger Zone ───────────────────────── */ }
//   < div className = "pw-section" >
//           <label className="pf-label">ACCOUNT ACTIONS</label>
//           <button
//             className="pf-save-btn"
//             onClick={handleLogout}
//             style={{ marginBottom: 8 }}
//           >
//             ⬡ LOGOUT
//           </button>
//           <button className="pf-danger-btn" onClick={handleReset}>
//             RESET ALL DATA
//           </button>
//         </div >

//       </div >
//     </section >
//   );
// }



/**
 * Profile.js  (refactored)
 * ─────────────────────────────────────────────────────────
 * What changed from the original:
 *
 *  BEFORE  │  Called State.set() and localStorage directly.
 *           │  Mixed storage writes with form handling.
 *
 *  AFTER   │  Reads from useProfile() / useQuests() contexts.
 *           │  Writes via context action creators only.
 *           │  Reads/writes auth password via useAuth().
 *           │  No direct localStorage access anywhere.
 *           │  CSS / className completely untouched.
 * ─────────────────────────────────────────────────────────
 */

import React, { useState, useEffect } from 'react';
import { useProfile } from '../context/ProfileContext';
import { useQuests } from '../context/QuestContext';
import { useAuth } from '../context/AuthContext';
import { getCatMeta } from '../data/categories';

/**
 * @param {function} onToast — (message: string) => void
 */
export default function Profile({ onToast }) {
  const profile = useProfile();
  const quests = useQuests();
  const auth = useAuth();

  // ── Local form state (not persisted until saved) ──────────
  const [nameInput, setNameInput] = useState(profile.playerName);
  const [aiKeyInput, setAiKeyInput] = useState(profile.aiApiKey || '');
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');

  // Keep inputs in sync if context changes externally (e.g. reset)
  useEffect(() => setNameInput(profile.playerName), [profile.playerName]);
  useEffect(() => setAiKeyInput(profile.aiApiKey || ''), [profile.aiApiKey]);

  // ── Derived display values ────────────────────────────────
  const skillPts = profile.skillPoints;
  const catXpRows = Object.entries(profile.catXp || {})
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  // ── Handlers — call context actions, never localStorage ──
  const handleSaveName = () => {
    const trimmed = nameInput.trim().toUpperCase();
    if (!trimmed) return;
    profile.setName(trimmed);
    onToast?.('PLAYER NAME UPDATED');
  };

  const handleSaveAiKey = () => {
    profile.setAiKey(aiKeyInput);
    onToast?.(aiKeyInput.trim() ? '✦ AI MODE ENABLED' : 'AI MODE DISABLED');
  };

  const handleChangePassword = () => {
    const result = auth.changePassword(oldPw, newPw);
    if (result.ok) {
      onToast?.('ACCESS CODE UPDATED');
      setOldPw(''); setNewPw('');
    } else {
      onToast?.(result.error);
    }
  };

  const handleLogout = () => {
    auth.logout();
  };

  const handleReset = () => {
    if (window.confirm('RESET ALL PROGRESS? THIS CANNOT BE UNDONE.')) {
      profile.resetProfile();
      quests.resetQuests();
      auth.logout();
    }
  };

  return (
    <section id="sec-profile">
      <div className="panel">
        <div className="panel-title">PLAYER PROFILE</div>

        {/* Avatar */}
        <div
          className="avatar"
          style={{ width: 80, height: 80, fontSize: 38, marginBottom: 20, borderRadius: '50%' }}
        >
          ⚔️
        </div>

        {/* Stats grid — all values from context, zero local state */}
        <div className="profile-grid">
          {[
            ['LEVEL', profile.level],
            ['TOTAL XP', profile.totalXp],
            ['STREAK', `${profile.streak}d`],
            ['QUESTS', quests.questsDone],
            ['BADGES', profile.achievements.length],
            ['SKILL PTS', skillPts],
          ].map(([lbl, val]) => (
            <div key={lbl} className="profile-stat">
              <div className="profile-stat-val">{val}</div>
              <div className="profile-stat-lbl">{lbl}</div>
            </div>
          ))}
        </div>

        {/* ── Name ──────────────────────────────────────── */}
        <label className="pf-label" style={{ marginTop: 16 }}>
          PLAYER DESIGNATION
        </label>
        <input
          className="pf-input"
          type="text"
          maxLength={20}
          placeholder="ENTER NAME"
          value={nameInput}
          onChange={e => setNameInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSaveName()}
        />
        <button className="pf-save-btn" onClick={handleSaveName}>SAVE NAME</button>

        {/* ── AI Key ────────────────────────────────────── */}
        <div className="ai-panel" style={{ marginTop: 20 }}>
          <div className="panel-title" style={{ marginBottom: 10 }}>
            AI QUEST GENERATION
          </div>
          <p style={{
            fontFamily: 'var(--font-mono)', fontSize: 10,
            color: 'var(--c-dim)', lineHeight: 1.6, marginBottom: 10,
          }}>
            Enter your Claude API key to enable AI-generated quests. Leave blank
            to use the built-in quest pool.
          </p>
          <div className="ai-key-row">
            <input
              className="ai-key-input"
              type="password"
              placeholder="sk-ant-api03-..."
              value={aiKeyInput}
              onChange={e => setAiKeyInput(e.target.value)}
            />
            <button className="ai-save-btn" onClick={handleSaveAiKey}>SAVE KEY</button>
          </div>
          <div className="ai-status" style={{ marginTop: 8 }}>
            <div className={`ai-dot ${profile.aiApiKey ? 'on' : 'off'}`} />
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 10,
              color: profile.aiApiKey ? 'var(--c-green)' : 'var(--c-dim)',
            }}>
              {profile.aiApiKey
                ? 'AI MODE ACTIVE — Dynamic quests via Claude API'
                : 'AI MODE OFFLINE — Using built-in quest pool'}
            </span>
          </div>
        </div>

        {/* ── Category XP breakdown ─────────────────────── */}
        <div style={{ marginTop: 20 }}>
          <div className="panel-title">CATEGORY XP BREAKDOWN</div>
          <div
            className="profile-grid"
            style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(110px,1fr))', marginTop: 0 }}
          >
            {catXpRows.length ? catXpRows.map(([cat, xp]) => {
              const m = getCatMeta(cat);
              return (
                <div key={cat} className="profile-stat">
                  <div className="profile-stat-val" style={{ fontSize: 13 }}>
                    {m.icon} {xp}xp
                  </div>
                  <div className="profile-stat-lbl">{cat.toUpperCase()}</div>
                </div>
              );
            }) : (
              <div style={{
                color: 'var(--c-dim2)', fontFamily: 'var(--font-mono)',
                fontSize: 10, gridColumn: '1 / -1',
              }}>
                Complete quests to see category XP here
              </div>
            )}
          </div>
        </div>

        {/* ── Password change ───────────────────────────── */}
        <div className="pw-section">
          <label className="pf-label">CHANGE ACCESS CODE</label>
          <input
            className="pf-input"
            type="password"
            placeholder="CURRENT CODE"
            value={oldPw}
            onChange={e => setOldPw(e.target.value)}
          />
          <input
            className="pf-input"
            type="password"
            placeholder="NEW CODE (min 4 chars)"
            value={newPw}
            onChange={e => setNewPw(e.target.value)}
          />
          <button className="pf-save-btn" onClick={handleChangePassword}>UPDATE CODE</button>
          <button
            className="pf-save-btn"
            onClick={handleLogout}
            style={{ marginBottom: 8 }}
          >
            ⬡ LOGOUT
          </button>
          <button className="pf-danger-btn" onClick={handleReset}>RESET ALL DATA</button>
        </div>

      </div>
    </section>
  );
}