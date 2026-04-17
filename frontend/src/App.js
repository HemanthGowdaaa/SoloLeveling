/**
 * App.js  (refactored)
 * ─────────────────────────────────────────────────────────
 * What changed from the original:
 *
 *  BEFORE  │  Single GameContext + useReducer blob.
 *           │  useQuestEngine hook wired directly here.
 *
 *  AFTER   │  AppProviders wraps everything.
 *           │  App only owns UI-level ephemeral state:
 *           │    · activeSection
 *           │    · toastMsg
 *           │    · levelUpData (overlay visibility)
 *           │    · voice listening
 *           │  All game data lives in the three contexts.
 * ─────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';

// Providers
import AppProviders from './context/AppProviders';

// Hooks
import { useAuth }         from './context/AuthContext';
import { useProfile }      from './context/ProfileContext';
import { useQuests }       from './context/QuestContext';
import { useQuestActions } from './hooks/useQuestActions';

// Components (unchanged — no CSS touched)
import Background      from './components/Background';
import LockScreen      from './components/LockScreen';
import Header          from './components/Header';
import BottomNav       from './components/BottomNav';
import Dashboard       from './components/Dashboard';
import QuestLog        from './components/QuestLog';
import SkillTree       from './components/SkillTree';
import Achievements    from './components/Achievements';
import Profile         from './components/Profile';
import { Toast, VoiceBar, LevelUpOverlay } from './components/Overlays';

// ─────────────────────────────────────────────────────────
// AppCore — rendered only after successful login
// ─────────────────────────────────────────────────────────
function AppCore() {
  // ── Ephemeral UI state (not persisted) ──────────────────
  const [section,     setSection]     = useState('dashboard');
  const [toastMsg,    setToastMsg]    = useState('');
  const [levelUpData, setLevelUpData] = useState({ visible: false, level: 1 });
  const [listening,   setListening]   = useState(false);
  const [voiceText,   setVoiceText]   = useState('SYSTEM LISTENING...');
  const toastTimerRef  = useRef(null);
  const recognitionRef = useRef(null);

  // ── Context reads ────────────────────────────────────────
  const profile = useProfile();
  const quests  = useQuests();

  // ── Toast helper ─────────────────────────────────────────
  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3200);
  }, []);

  // ── Level-up callback (passed into ProfileProvider) ──────
  // This is the bridge between ProfileContext and the UI overlay.
  // ProfileProvider calls onLevelUp(newLevel) when level increases.
  const handleLevelUp = useCallback((newLevel) => {
    setLevelUpData({ visible: true, level: newLevel });
    setTimeout(() => setLevelUpData(prev => ({ ...prev, visible: false })), 3500);
  }, []);

  // ── Quest actions ────────────────────────────────────────
  const {
    completeQuest,
    completeSpecialQuest,
    ensureDailyQuests,
    generateSurprise,
    generateSecret,
    generateBoss,
  } = useQuestActions({ onToast: showToast, onLevelUp: handleLevelUp });

  // ── Init: load today's quests on mount ───────────────────
  useEffect(() => {
    ensureDailyQuests();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Navigation ───────────────────────────────────────────
  const navigate = useCallback((name) => setSection(name), []);

  // ── Voice command map ────────────────────────────────────
  const voiceCommands = useCallback(() => [
    { patterns: ['generate quest', 'new quest', 'create quest'],
      action:   () => ensureDailyQuests() },
    { patterns: ['skill tree', 'show skill'],
      action:   () => navigate('skills') },
    { patterns: ['boss challenge', 'boss quest'],
      action:   () => generateBoss() },
    { patterns: ['secret quest', 'classified'],
      action:   () => generateSecret() },
    { patterns: ['surprise', 'random mission'],
      action:   () => generateSurprise() },
    { patterns: ['dashboard', 'go home'],
      action:   () => navigate('dashboard') },
    { patterns: ['achievements', 'my badges'],
      action:   () => navigate('achievements') },
    { patterns: ['profile', 'my profile'],
      action:   () => navigate('profile') },
    { patterns: ['what is my level', 'my level'],
      action:   () => showToast(`LEVEL ${profile.level} | XP: ${profile.xp}`) },
    { patterns: ['my streak', 'show streak'],
      action:   () => showToast(`STREAK: ${profile.streak} DAYS`) },
  ], [profile, navigate, ensureDailyQuests, generateBoss, generateSecret, generateSurprise, showToast]);

  const handleVoiceToggle = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast('VOICE NOT SUPPORTED IN THIS BROWSER'); return; }

    if (listening) {
      try { recognitionRef.current?.stop(); } catch (e) {}
      setListening(false);
      return;
    }

    const rec = new SR();
    rec.lang = 'en-US'; rec.interimResults = false; rec.maxAlternatives = 1;

    rec.onstart  = () => { setListening(true); setVoiceText('SYSTEM LISTENING...'); };
    rec.onresult = (e) => {
      const t     = e.results[0][0].transcript.toLowerCase();
      const lower = t.replace(/^system[,\s]*/, '').trim();
      setVoiceText(`"${t}"`);
      let matched = false;
      for (const cmd of voiceCommands()) {
        if (cmd.patterns.some(p => lower.includes(p))) {
          cmd.action(); matched = true; break;
        }
      }
      if (!matched) showToast('COMMAND NOT RECOGNIZED');
    };
    rec.onend   = () => setListening(false);
    rec.onerror = () => setListening(false);

    recognitionRef.current = rec;
    rec.start();
  }, [listening, showToast, voiceCommands]);

  // ── Render ───────────────────────────────────────────────
  return (
    <div id="app" style={{ display: 'block' }}>
      <Header onVoiceToggle={handleVoiceToggle} isListening={listening} />

      <VoiceBar visible={listening} text={voiceText} />
      <Toast message={toastMsg} />

      {/* Sections — hidden via CSS class, not unmounted */}
      <div className={`section ${section === 'dashboard'    ? 'active' : ''}`}>
        <Dashboard
          onCompleteQuest={completeQuest}
          onCompleteSpecial={completeSpecialQuest}
          onGenerateSurprise={generateSurprise}
          onGenerateSecret={generateSecret}
          onGenerateBoss={generateBoss}
        />
      </div>

      <div className={`section ${section === 'quests'       ? 'active' : ''}`}>
        <QuestLog
          onCompleteQuest={completeQuest}
          onCompleteSpecial={completeSpecialQuest}
        />
      </div>

      {/* <SkillTree isActive={section === 'skills'} /> */}
      <div className={`section ${section === 'skills' ? 'active' : ''}`}>
        <SkillTree isActive={section === 'skills'} />
      </div>

      <div className={`section ${section === 'achievements' ? 'active' : ''}`}>
        <Achievements />
      </div>

      <div className={`section ${section === 'profile'      ? 'active' : ''}`}>
        <Profile onToast={showToast} />
      </div>

      <BottomNav activeSection={section} onNavigate={navigate} />

      <LevelUpOverlay visible={levelUpData.visible} level={levelUpData.level} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// AuthGate — shown until user logs in
// ─────────────────────────────────────────────────────────
function AuthGate() {
  const { isAuthenticated, loginError, loginAttempts, login, clearError } = useAuth();

  if (isAuthenticated) return <AppCore />;

  return (
    <LockScreen
      onUnlock={login}
      error={loginError}
      attempts={loginAttempts}
      onClearError={clearError}
    />
  );
}

// ─────────────────────────────────────────────────────────
// Root App — providers wrap everything
// ─────────────────────────────────────────────────────────
export default function App() {
  // onLevelUp is passed DOWN through AppProviders → ProfileProvider.
  // ProfileProvider fires it when a level-up occurs so AppCore can
  // show the overlay — without ProfileContext importing any UI code.
  const [levelUpTrigger, setLevelUpTrigger] = useState(null);

  return (
    <>
      <Background />
      <AppProviders onLevelUp={setLevelUpTrigger}>
        <AuthGate />
      </AppProviders>
    </>
  );
}
