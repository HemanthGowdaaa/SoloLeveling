/**
 * Profile.js (Redesigned with Solo Leveling Theme)
 * ─────────────────────────────────────────────────────────
 * Design Decisions:
 *  1. RPG layout: Left is Hunter ID card; Right is Skills, Interests, Achievements
 *  2. Neon Blue / Cyan glow themes matching Shadow Monarch aura.
 *  3. Interactive Autocomplete search for User Interests.
 *  4. No database IDs or aiApiKey displayed.
 * ─────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useRef } from 'react';
import { useProfile } from '../context/ProfileContext';
import { useQuests }  from '../context/QuestContext';
import { useAuth }    from '../context/AuthContext';
import profileService from '../api/profileService';
import './Profile.css';

export default function Profile({ onToast }) {
  const profile = useProfile();
  const quests  = useQuests();
  const auth    = useAuth();

  // ── Local form state ──────────────────────────
  const [nameInput, setNameInput] = useState(profile.playerName || '');
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');

  // ── Autocomplete Interests state ──────────────
  const [interestInput, setInterestInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setNameInput(profile.playerName || '');
  }, [profile.playerName]);

  // Autocomplete fetch logic (debounced)
  useEffect(() => {
    if (!interestInput.trim()) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const results = await profileService.searchInterests(interestInput);
        // Exclude interests already added
        const currentIds = (profile.interests || []).map(i => i.interest?.id);
        const filtered = results.filter(item => !currentIds.includes(item.id));
        setSuggestions(filtered);
      } catch (err) {
        console.error('Failed to search interests:', err);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [interestInput, profile.interests]);

  // Click outside listener for autocomplete dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setSuggestions([]);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Handlers ──
  const handleSaveName = () => {
    const trimmed = nameInput.trim().toUpperCase();
    if (!trimmed) return;
    profile.setName(trimmed);
    onToast?.('PLAYER NAME UPDATED');
  };

  const handleAddInterest = async (interestName) => {
    if (!interestName.trim()) return;
    await profile.addInterest(interestName.trim());
    setInterestInput('');
    setSuggestions([]);
    onToast?.(`INTEREST ADDED: ${interestName.trim().toUpperCase()}`);
  };

  const handleRemoveInterest = async (interestId, interestName) => {
    await profile.removeInterest(interestId);
    onToast?.(`INTEREST REMOVED: ${interestName.toUpperCase()}`);
  };

  const handleChangePassword = async () => {
    const result = await auth.changePassword(oldPw, newPw);
    if (result && result.ok) {
      onToast?.('ACCESS CODE UPDATED');
      setOldPw('');
      setNewPw('');
    } else {
      onToast?.(result?.error || 'Password update failed');
    }
  };

  const handleReset = () => {
    if (window.confirm('RESET ALL PROGRESS? THIS CANNOT BE UNDONE.')) {
      profile.resetProfile();
      quests.resetQuests();
      auth.logout();
    }
  };

  // ── Skills Configuration ──
  const skillIcons = {
    mind: { icon: '🧠', label: 'MIND' },
    body: { icon: '💪', label: 'BODY' },
    builder: { icon: '🏗️', label: 'BUILDER' },
    social: { icon: '🤝', label: 'SOCIAL' },
    spiritual: { icon: '☯️', label: 'SPIRITUAL' },
  };

  return (
    <div className="profile-container">
      {/* ── CHARACTER CARD (LEFT) ── */}
      <div className="char-card">
        <div className="avatar-container">
          <div className="avatar-glow" />
          <div className="char-avatar">⚔️</div>
          <div className="player-level-badge">LV.{profile.level}</div>
        </div>

        <div className="char-name">{profile.playerName}</div>
        <div className="char-rank">{profile.rank || 'NOVICE HUNTER'}</div>

        {/* XP Progress Bar */}
        <div className="xp-container">
          <div className="xp-header">
            <span>XP PROGRESS</span>
            <span>{Math.round(profile.xpPercent || 0)}%</span>
          </div>
          <div className="xp-bar-bg">
            <div className="xp-bar-fill" style={{ width: `${profile.xpPercent || 0}%` }} />
          </div>
        </div>

        {/* Profile Statistics */}
        <div style={{ width: '100%' }}>
          <div className="stat-row">
            <span className="stat-lbl">ALL-TIME XP</span>
            <span className="stat-val">{profile.totalXp}</span>
          </div>
          <div className="stat-row">
            <span className="stat-lbl">DAILY STREAK</span>
            <span className="stat-val">🔥 {profile.streak} Days</span>
          </div>
          <div className="stat-row">
            <span className="stat-lbl">QUESTS DONE</span>
            <span className="stat-val">{quests.questsDone || 0}</span>
          </div>
          <div className="stat-row">
            <span className="stat-lbl">ACHIEVEMENTS</span>
            <span className="stat-val">🏅 {profile.achievements?.length || 0}</span>
          </div>
        </div>
      </div>

      {/* ── DETAILS PANEL (RIGHT) ── */}
      <div className="details-container">
        {/* 1. Skill Tree Node System */}
        <div className="detail-panel">
          <div className="detail-panel-title">SKILLS TREE NODE</div>
          <div className="skills-tree">
            {Object.keys(skillIcons).map((key) => {
              const val = (profile.skills && profile.skills[key]) || 0;
              return (
                <div key={key} className="skill-node" title={`${skillIcons[key].label} Level`}>
                  <div className="skill-icon">{skillIcons[key].icon}</div>
                  <div className="skill-name">{skillIcons[key].label}</div>
                  <div className="skill-val">LV.{val}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Autocomplete Interests System */}
        <div className="detail-panel">
          <div className="detail-panel-title">INTEREST SPECIALIZATIONS</div>
          
          {/* Tag badging */}
          <div className="interest-tags-container">
            {profile.interests && profile.interests.length > 0 ? (
              profile.interests.map((item) => (
                <span key={item.id} className="interest-tag">
                  {item.interest?.name}
                  <button
                    className="interest-tag-remove"
                    onClick={() => handleRemoveInterest(item.interest?.id, item.interest?.name)}
                  >
                    ×
                  </button>
                </span>
              ))
            ) : (
              <div style={{ color: 'var(--c-dim)', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                NO SPECIALIZATIONS ASSOCIATED. ADD SOME BELOW.
              </div>
            )}
          </div>

          {/* Autocomplete Input Search */}
          <div className="autocomplete-wrapper" ref={dropdownRef}>
            <input
              className="autocomplete-input"
              type="text"
              placeholder="SEARCH OR DESIGNATE NEW INTEREST (e.g. Fitness, Anime)"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleAddInterest(interestInput);
                }
              }}
            />
            {suggestions.length > 0 && (
              <div className="suggestions-dropdown">
                {suggestions.map((item) => (
                  <div
                    key={item.id}
                    className="suggestion-item"
                    onClick={() => handleAddInterest(item.name)}
                  >
                    <span>{item.name}</span>
                    <span style={{ fontSize: '10px', color: 'var(--c-cyan)' }}>+{item.popularity_score} popular</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3. Settings Form */}
        <div className="detail-panel">
          <div className="detail-panel-title">SYSTEM PROTOCOL SETTINGS</div>
          
          <div className="profile-input-group">
            <label>PLAYER DESIGNATION</label>
            <input
              className="profile-input-field"
              type="text"
              maxLength={20}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
            <button className="pf-btn" onClick={handleSaveName}>UPDATE DESIGNATION</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '16px' }}>
            <div className="profile-input-group">
              <label>CURRENT KEYCODE</label>
              <input
                className="profile-input-field"
                type="password"
                placeholder="••••••••"
                value={oldPw}
                onChange={(e) => setOldPw(e.target.value)}
              />
            </div>
            <div className="profile-input-group">
              <label>NEW ACCESS KEYCODE</label>
              <input
                className="profile-input-field"
                type="password"
                placeholder="••••••••"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
              />
            </div>
          </div>
          <button className="pf-btn" onClick={handleChangePassword}>CONFIRM SECURITY KEYCODE</button>

          <div className="pf-danger-row">
            <button className="pf-btn pf-btn-danger" onClick={handleReset}>WIPE PLAYER RECORD</button>
          </div>
        </div>
      </div>
    </div>
  );
}
