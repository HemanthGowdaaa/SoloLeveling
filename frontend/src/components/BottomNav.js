import React from 'react';

const NAV_ITEMS = [
  { id: 'dashboard',    icon: '🏠', label: 'DASHBOARD'  },
  { id: 'quests',       icon: '⚔️', label: 'QUESTS'     },
  { id: 'skills',       icon: '🌌', label: 'SKILLS'     },
  { id: 'achievements', icon: '🏅', label: 'AWARDS'     },
  { id: 'profile',      icon: '👤', label: 'PROFILE'    },
];

export default function BottomNav({ activeSection, onNavigate }) {
  return (
    <nav className="bottom-nav">
      {NAV_ITEMS.map(item => (
        <button
          key={item.id}
          className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
          id={`nav-${item.id}`}
          onClick={() => onNavigate(item.id)}
        >
          <span className="nav-icon">{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  );
}
