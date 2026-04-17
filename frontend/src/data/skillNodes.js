// ── Skill tree node positions in SVG 800x420 viewport ──
export const SKILL_NODES = [
  { id: 0,  cx: 400, cy: 210, r: 18, label: 'CORE',      skill: null,        color: '#00d4ff', isCore: true  },
  { id: 1,  cx: 400, cy: 70,  r: 14, label: 'MIND',      skill: 'mind',      color: '#818cf8'               },
  { id: 2,  cx: 620, cy: 130, r: 14, label: 'BUILDER',   skill: 'builder',   color: '#fb923c'               },
  { id: 3,  cx: 670, cy: 310, r: 14, label: 'BODY',      skill: 'body',      color: '#34d399'               },
  { id: 4,  cx: 230, cy: 360, r: 14, label: 'SOCIAL',    skill: 'social',    color: '#f472b6'               },
  { id: 5,  cx: 130, cy: 180, r: 14, label: 'SPIRIT',    skill: 'spiritual', color: '#a78bfa'               },
  { id: 6,  cx: 310, cy: 50,  r:  9, label: 'FOCUS',     skill: 'mind',      color: '#818cf8'               },
  { id: 7,  cx: 500, cy: 50,  r:  9, label: 'LOGIC',     skill: 'mind',      color: '#818cf8'               },
  { id: 8,  cx: 740, cy: 80,  r:  9, label: 'CREATE',    skill: 'builder',   color: '#fb923c'               },
  { id: 9,  cx: 740, cy: 220, r:  9, label: 'MARKET',    skill: 'builder',   color: '#fb923c'               },
  { id: 10, cx: 720, cy: 390, r:  9, label: 'STRENGTH',  skill: 'body',      color: '#34d399'               },
  { id: 11, cx: 540, cy: 400, r:  9, label: 'ENDURE',    skill: 'body',      color: '#34d399'               },
  { id: 12, cx: 110, cy: 380, r:  9, label: 'CONNECT',   skill: 'social',    color: '#f472b6'               },
  { id: 13, cx: 350, cy: 380, r:  9, label: 'EMPATHY',   skill: 'social',    color: '#f472b6'               },
  { id: 14, cx: 50,  cy: 110, r:  9, label: 'CLARITY',   skill: 'spiritual', color: '#a78bfa'               },
  { id: 15, cx: 50,  cy: 280, r:  9, label: 'PEACE',     skill: 'spiritual', color: '#a78bfa'               },
  { id: 16, cx: 220, cy: 30,  r:  7, label: 'DEEP WORK', skill: 'mind',      color: '#818cf8'               },
  { id: 17, cx: 590, cy: 380, r:  7, label: 'STAMINA',   skill: 'body',      color: '#34d399'               },
  { id: 18, cx: 760, cy: 320, r:  7, label: 'LEADERSHIP',skill: 'social',    color: '#f472b6'               },
  { id: 19, cx: 160, cy: 50,  r:  7, label: 'FLOW',      skill: 'spiritual', color: '#a78bfa'               },
];

export const SKILL_EDGES = [
  [0,1],[0,2],[0,3],[0,4],[0,5],
  [1,6],[1,7],[6,16],
  [2,8],[2,9],
  [3,10],[3,11],[11,17],
  [4,12],[4,13],[13,18],
  [5,14],[5,15],[14,19],
  [7,8],[9,10],[12,15],[6,19],[17,10],
];

export const SKILL_LEGEND_ITEMS = [
  { key: 'mind',      color: '#818cf8' },
  { key: 'body',      color: '#34d399' },
  { key: 'builder',   color: '#fb923c' },
  { key: 'social',    color: '#f472b6' },
  { key: 'spiritual', color: '#a78bfa' },
];
