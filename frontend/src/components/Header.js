import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Header({ onVoiceToggle, isListening }) {
  const [time, setTime] = useState('');
  const { logout } = useAuth();

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('en-US', { hour12: false }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
      window.location.href = '/login';
    }
  };

  return (
    <header className="header">
      <div className="logo">⚡ SOLO LEVELING ASSISTANT</div>
      <div className="header-right">
        <span className="sys-clock">{time}</span>
        <button
          className={`voice-btn ${isListening ? 'listening' : ''}`}
          id="voice-btn"
          onClick={onVoiceToggle}
          title="Voice Command [System, ...]"
        >
          🎤
          <div className="voice-waves">
            <div className="voice-wave" />
            <div className="voice-wave" />
            <div className="voice-wave" />
          </div>
        </button>
        <button
          className="logout-btn"
          onClick={handleLogout}
          title="Logout"
          style={{
            background: 'none',
            border: 'none',
            color: '#888',
            cursor: 'pointer',
            fontSize: '18px',
            padding: '0 10px',
            transition: 'color 0.3s',
          }}
          onMouseEnter={(e) => (e.target.style.color = '#aaa')}
          onMouseLeave={(e) => (e.target.style.color = '#888')}
        >
          🚪
        </button>
      </div>
    </header>
  );
}
