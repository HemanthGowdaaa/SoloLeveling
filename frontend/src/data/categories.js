// ── Category metadata — 12 categories ──
export const CATS = {
  brain:    { label: 'Brain / Learning',   icon: '🧠', skill: 'mind',      color: 'var(--cat-brain)'    },
  builder:  { label: 'Startup / Builder',  icon: '🚀', skill: 'builder',   color: 'var(--cat-builder)'  },
  finance:  { label: 'Stocks / Finance',   icon: '📈', skill: 'mind',      color: 'var(--cat-finance)'  },
  problem:  { label: 'Problem Solving',    icon: '🛠️', skill: 'builder',   color: 'var(--cat-problem)'  },
  explore:  { label: 'Exploration',        icon: '🌍', skill: 'spiritual',  color: 'var(--cat-explore)'  },
  social:   { label: 'Social Courage',     icon: '🗣️', skill: 'social',    color: 'var(--cat-social)'   },
  body:     { label: 'Body Energy',        icon: '💪', skill: 'body',      color: 'var(--cat-body)'     },
  selfcare: { label: 'Self-Care',          icon: '🧴', skill: 'body',      color: 'var(--cat-selfcare)' },
  creative: { label: 'Creativity',         icon: '🎨', skill: 'spiritual',  color: 'var(--cat-creative)' },
  spirit:   { label: 'Spiritual',          icon: '🧘', skill: 'spiritual',  color: 'var(--cat-spirit)'   },
  humor:    { label: 'Humor / Play',       icon: '😂', skill: 'social',    color: 'var(--cat-humor)'    },
  trends:   { label: 'Trend Discovery',    icon: '🌐', skill: 'mind',      color: 'var(--cat-trends)'   },
};

export const getCatMeta = (cat) =>
  CATS[cat] || { label: cat, icon: '⚡', skill: 'mind', color: 'var(--c-blue)' };
