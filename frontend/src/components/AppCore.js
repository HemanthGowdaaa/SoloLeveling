import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useQuestActions } from '../hooks/useQuestActions';

import Header from './Header';
import BottomNav from './BottomNav';
import Dashboard from './Dashboard';
import QuestLog from './QuestLog';
import SkillTree from './SkillTree';
import Achievements from './Achievements';
import Profile from './Profile';
import { Toast, VoiceBar, LevelUpOverlay } from './Overlays';

export default function AppCore() {
  const [section, setSection] = useState('dashboard');
  const [toastMsg, setToastMsg] = useState('');
  const [levelUpData, setLevelUpData] = useState({ visible: false, level: 1 });
  const [listening, setListening] = useState(false);
  const [voiceText, setVoiceText] = useState('SYSTEM LISTENING...');
  const toastTimerRef = useRef(null);
  const recognitionRef = useRef(null);

  const { logout } = useAuth();
  const profile = useProfile();

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3200);
  }, []);

  const handleLevelUp = useCallback((newLevel) => {
    setLevelUpData({ visible: true, level: newLevel });
    setTimeout(() => setLevelUpData((prev) => ({ ...prev, visible: false })), 3500);
  }, []);

  const {
    completeQuest,
    completeSpecialQuest,
    ensureDailyQuests,
    generateSurprise,
    generateSecret,
    generateBoss,
  } = useQuestActions({ onToast: showToast, onLevelUp: handleLevelUp });

  useEffect(() => {
    ensureDailyQuests();
  }, [ensureDailyQuests]);

  const navigate = useCallback((name) => setSection(name), []);

  const voiceCommands = useCallback(() => [
    { patterns: ['generate quest', 'new quest', 'create quest'], action: () => ensureDailyQuests() },
    { patterns: ['skill tree', 'show skill'], action: () => navigate('skills') },
    { patterns: ['boss challenge', 'boss quest'], action: () => generateBoss() },
    { patterns: ['secret quest', 'classified'], action: () => generateSecret() },
    { patterns: ['surprise', 'random mission'], action: () => generateSurprise() },
    { patterns: ['dashboard', 'go home'], action: () => navigate('dashboard') },
    { patterns: ['achievements', 'my badges'], action: () => navigate('achievements') },
    { patterns: ['profile', 'my profile'], action: () => navigate('profile') },
    { patterns: ['logout', 'exit'], action: () => logout() },
    { patterns: ['what is my level', 'my level'], action: () => showToast(`LEVEL ${profile.level} | XP: ${profile.xp}`) },
    { patterns: ['my streak', 'show streak'], action: () => showToast(`STREAK: ${profile.streak} DAYS`) },
  ], [profile, navigate, ensureDailyQuests, generateBoss, generateSecret, generateSurprise, showToast, logout]);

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

  return (
    <div id="app" style={{ display: 'block' }}>
      <Header onVoiceToggle={handleVoiceToggle} isListening={listening} />

      <VoiceBar visible={listening} text={voiceText} />
      <Toast message={toastMsg} />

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
        <QuestLog onCompleteQuest={completeQuest} onCompleteSpecial={completeSpecialQuest} />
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
