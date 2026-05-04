/**
 * AppCore.jsx
 * ─────────────────────────────────────────────────────────
 * Main game app component (shown after login)
 * Extracted from App.js to work with routing
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';

// Hooks

import { useProfile } from './context/ProfileContext';
import { useQuests } from './context/QuestContext';
import { useQuestActions } from './hooks/useQuestActions';

// Components

import Header from './components/Header';
import BottomNav from './components/BottomNav';
import Dashboard from './components/Dashboard';
import QuestLog from './components/QuestLog';
import SkillTree from './components/SkillTree';
import Achievements from './components/Achievements';
import Profile from './components/Profile';
import { Toast, VoiceBar, LevelUpOverlay } from './components/Overlays';

// ─────────────────────────────────────────────────────────
// AppCore — Main game experience
// ─────────────────────────────────────────────────────────
export default function AppCore() {

  // ── Ephemeral UI state (not persisted) ──────────────────
  const [section, setSection] = useState('dashboard');
  const [toastMsg, setToastMsg] = useState('');
  const [levelUpData, setLevelUpData] = useState({ visible: false, level: 1 });
  const [listening, setListening] = useState(false);
  const [voiceText, setVoiceText] = useState('SYSTEM LISTENING...');
  const toastTimerRef = useRef(null);
  const recognitionRef = useRef(null);

  // ── Context reads ────────────────────────────────────────
  const profile = useProfile();
  const quests = useQuests();

  // ── Toast helper ─────────────────────────────────────────
  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3200);
  }, []);

  // ── Level-up callback ────────────────────────────────────
  const handleLevelUp = useCallback((newLevel) => {
    setLevelUpData({ visible: true, level: newLevel });
    setTimeout(() => setLevelUpData((prev) => ({ ...prev, visible: false })), 3500);
  }, []);

  // ── Watch for Level Up ───────────────────────────────────
  const prevLevelRef = useRef(profile.level);
  useEffect(() => {
    // If the profile finishes loading and level is higher than prev,
    // trigger the level up overlay. But wait, during initial load,
    // prevLevel is 1. If loaded profile is 10, it'll trigger level up.
    // So we only want to trigger if it's NOT the initial load.
    // A simpler way is to just let ProfileContext trigger it, but we removed it.
    // Instead, if profile.hasInitialized is true and level increased:
    if (profile.hasInitialized && profile.level > prevLevelRef.current) {
      handleLevelUp(profile.level);
    }
    prevLevelRef.current = profile.level;
  }, [profile.level, profile.hasInitialized, handleLevelUp]);

  // ── Quest actions ────────────────────────────────────────
  const {
    completeQuest,
    completeSpecialQuest,
    ensureDailyQuests,
    generateSurprise,
    generateSecret,
    generateBoss,
  } = useQuestActions({ onToast: showToast });

  // ── Init: load today's quests on mount ───────────────────
  useEffect(() => {
    ensureDailyQuests();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Navigation ───────────────────────────────────────────
  const navigate = useCallback((name) => setSection(name), []);

  // ── Voice command map ────────────────────────────────────
  const voiceCommands = useCallback(
    () => [
      {
        patterns: ['generate quest', 'new quest', 'create quest'],
        action: () => ensureDailyQuests(),
      },
      {
        patterns: ['skill tree', 'show skill'],
        action: () => navigate('skills'),
      },
      {
        patterns: ['boss challenge', 'boss quest'],
        action: () => generateBoss(),
      },
      {
        patterns: ['secret quest', 'classified'],
        action: () => generateSecret(),
      },
      {
        patterns: ['surprise', 'random mission'],
        action: () => generateSurprise(),
      },
      {
        patterns: ['dashboard', 'go home'],
        action: () => navigate('dashboard'),
      },
      {
        patterns: ['achievements', 'my badges'],
        action: () => navigate('achievements'),
      },
      {
        patterns: ['profile', 'my profile'],
        action: () => navigate('profile'),
      },
      {
        patterns: ['what is my level', 'my level'],
        action: () => showToast(`LEVEL ${profile.level} | XP: ${profile.xp}`),
      },
      {
        patterns: ['my streak', 'show streak'],
        action: () => showToast(`STREAK: ${profile.streak} DAYS`),
      },
    ],
    [profile, navigate, ensureDailyQuests, generateBoss, generateSecret, generateSurprise, showToast]
  );

  // ── Voice handler ────────────────────────────────────────
  const handleVoiceToggle = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('VOICE NOT SUPPORTED IN THIS BROWSER');
      return;
    }

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
      setListening(false);
      return;
    }

    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setListening(true);
      setVoiceText('SYSTEM LISTENING...');
    };
    rec.onresult = (e) => {
      const t = e.results[0][0].transcript.toLowerCase();
      const lower = t.replace(/^system[,\s]*/, '').trim();
      setVoiceText(`"${t}"`);
      let matched = false;
      for (const cmd of voiceCommands()) {
        if (cmd.patterns.some((p) => lower.includes(p))) {
          cmd.action();
          matched = true;
          break;
        }
      }
      if (!matched) showToast('COMMAND NOT RECOGNIZED');
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);

    recognitionRef.current = rec;
    rec.start();
  }, [listening, showToast, voiceCommands]);

  // ── Wait for data to load ────────────────────────────────
  if (profile.isLoading || quests.isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          background: 'var(--c-bg)',
          color: 'var(--c-blue)',
          fontSize: '1.5rem',
        }}
      >
        Loading your data...
      </div>
    );
  }

  // ── Render ───────────────────────────────────────────────
  return (
    <div id="app" style={{ display: 'block' }}>
      <Header onVoiceToggle={handleVoiceToggle} isListening={listening} />

      <VoiceBar visible={listening} text={voiceText} />
      <Toast message={toastMsg} />

      {/* Sections — hidden via CSS class, not unmounted */}
      <div className={`section ${section === 'dashboard' ? 'active' : ''}`}>
        <Dashboard
          onCompleteQuest={completeQuest}
          onCompleteSpecial={completeSpecialQuest}
          onGenerateSurprise={generateSurprise}
          onGenerateSecret={generateSecret}
          onGenerateBoss={generateBoss}
        />
      </div>

      <div className={`section ${section === 'quests' ? 'active' : ''}`}>
        <QuestLog
          onCompleteQuest={completeQuest}
          onCompleteSpecial={completeSpecialQuest}
        />
      </div>

      <div className={`section ${section === 'skills' ? 'active' : ''}`}>
        <SkillTree isActive={section === 'skills'} />
      </div>

      <div className={`section ${section === 'achievements' ? 'active' : ''}`}>
        <Achievements />
      </div>

      <div className={`section ${section === 'profile' ? 'active' : ''}`}>
        <Profile onToast={showToast} />
      </div>

      <BottomNav activeSection={section} onNavigate={navigate} />

      <LevelUpOverlay visible={levelUpData.visible} level={levelUpData.level} />
    </div>
  );
}
