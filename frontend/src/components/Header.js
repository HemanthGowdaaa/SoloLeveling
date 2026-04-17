import React, { useState, useEffect } from 'react';

export default function Header({ onVoiceToggle, isListening }) {
  const [time, setTime] = useState('');

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('en-US', { hour12: false }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="header">
      <div className="logo">⚡ SOLO LIFE SYSTEM v2</div>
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
      </div>
    </header>
  );
}
