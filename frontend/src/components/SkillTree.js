import React, { useEffect, useRef, useState } from 'react';
import { useProfile } from '../context/ProfileContext';
import { SKILL_NODES, SKILL_EDGES, SKILL_LEGEND_ITEMS } from '../data/skillNodes';

const XP_PER_LEVEL = 10; // skill points per "strong unlock"

function getProgress(skills, skill) {
  if (!skill) return 10;
  return Math.min(skills[skill] || 0, 10);
}

function isUnlocked(node, skills) {
  if (node.isCore) return true;
  return getProgress(skills, node.skill) > 0;
}

function isStronglyUnlocked(node, skills) {
  if (node.isCore) return true;
  return getProgress(skills, node.skill) >= 3;
}

export default function SkillTree({ isActive }) {
  const profile = useProfile();
  const { skills } = profile;

  const svgRef      = useRef(null);
  const rafRef      = useRef(null);
  const offsetsRef  = useRef(
    SKILL_NODES.map(() => ({ t: Math.random() * Math.PI * 2, amp: Math.random() * 3 + 1 }))
  );
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 });

  // ── Draw loop ──
  const draw = (t) => {
    const svg = svgRef.current;
    if (!svg) return;

    const connG = svg.querySelector('#skill-connections');
    const nodeG = svg.querySelector('#skill-nodes');
    if (!connG || !nodeG) return;

    const time = t / 1000;

    // ── Connections ──
    connG.innerHTML = '';
    SKILL_EDGES.forEach(([a, b]) => {
      const na = SKILL_NODES[a];
      const nb = SKILL_NODES[b];
      const unlocked = isUnlocked(na, skills) || isUnlocked(nb, skills);
      const ay = na.cy + Math.sin(time + offsetsRef.current[a].t) * offsetsRef.current[a].amp;
      const by = nb.cy + Math.sin(time + offsetsRef.current[b].t) * offsetsRef.current[b].amp;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', na.cx); line.setAttribute('y1', ay);
      line.setAttribute('x2', nb.cx); line.setAttribute('y2', by);
      line.setAttribute('stroke',         unlocked ? na.color : '#1a2a4a');
      line.setAttribute('stroke-width',   unlocked ? 1.5 : 0.8);
      line.setAttribute('stroke-opacity', unlocked ? 0.45 : 0.1);
      line.setAttribute('stroke-dasharray', unlocked ? 'none' : '4 4');
      connG.appendChild(line);
    });

    // ── Nodes ──
    nodeG.innerHTML = '';
    SKILL_NODES.forEach((node, i) => {
      const oy      = Math.sin(time + offsetsRef.current[i].t) * offsetsRef.current[i].amp;
      const cy      = node.cy + oy;
      const unlocked = isUnlocked(node, skills);
      const strong   = isStronglyUnlocked(node, skills);
      const color    = unlocked ? node.color : '#1a2a4a';
      const glowId   = strong ? 'glow-strong' : unlocked ? 'glow-blue' : 'glow-dim';
      const fillOpacity = unlocked ? (strong ? 0.3 : 0.15) : 0.05;

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('filter', `url(#${glowId})`);
      g.setAttribute('data-id', node.id);
      g.style.cursor = 'pointer';

      // Outer ring for strong nodes
      if (strong) {
        const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        ring.setAttribute('cx', node.cx); ring.setAttribute('cy', cy);
        ring.setAttribute('r',  node.r + 5);
        ring.setAttribute('fill',           'none');
        ring.setAttribute('stroke',          node.color);
        ring.setAttribute('stroke-opacity', '0.3');
        ring.setAttribute('stroke-width',   '1');
        g.appendChild(ring);
      }

      // Main circle
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', node.cx); circle.setAttribute('cy', cy);
      circle.setAttribute('r',  node.r);
      circle.setAttribute('fill',           color);
      circle.setAttribute('fill-opacity',   fillOpacity);
      circle.setAttribute('stroke',         color);
      circle.setAttribute('stroke-width',   node.isCore ? 2 : 1.5);
      circle.setAttribute('stroke-opacity', unlocked ? '0.9' : '0.25');
      g.appendChild(circle);

      // Progress arc
      if (node.skill && unlocked) {
        const progress = Math.min(getProgress(skills, node.skill) / 10, 1);
        if (progress > 0) {
          const r = node.r + 3;
          const angle = progress * Math.PI * 2 - Math.PI / 2;
          const x2 = node.cx + r * Math.cos(angle);
          const y2 = cy + r * Math.sin(angle);
          const large = progress > 0.5 ? 1 : 0;
          const arc = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          arc.setAttribute('d', `M ${node.cx} ${cy - r} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`);
          arc.setAttribute('fill',           'none');
          arc.setAttribute('stroke',         node.color);
          arc.setAttribute('stroke-width',   '2');
          arc.setAttribute('stroke-opacity', '0.8');
          g.appendChild(arc);
        }
      }

      // Label
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x',           node.cx);
      text.setAttribute('y',           cy + node.r + 13);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('font-size',   node.r > 10 ? 9 : 8);
      text.setAttribute('font-family', 'Share Tech Mono');
      text.setAttribute('fill',        unlocked ? node.color : '#2a4060');
      text.setAttribute('fill-opacity', unlocked ? '0.9' : '0.5');
      text.textContent = node.label;
      g.appendChild(text);

      // Tooltip handlers
      g.addEventListener('mouseenter', (e) => {
        const pts = node.skill ? (skills[node.skill] || 0) : '∞';
        setTooltip({
          visible: true,
          text: `${node.label}  |  SKILL: ${node.skill || 'CORE'}  |  PTS: ${pts}`,
          x: e.clientX + 14,
          y: e.clientY - 10,
        });
      });
      g.addEventListener('mouseleave', () => setTooltip(t => ({ ...t, visible: false })));
      g.addEventListener('mousemove', (e) => {
        setTooltip(t => ({ ...t, x: e.clientX + 14, y: e.clientY - 10 }));
      });

      nodeG.appendChild(g);
    });
  };

  // ── Animation loop ──
  useEffect(() => {
    if (!isActive) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    let start = null;
    const loop = (timestamp) => {
      if (!start) start = timestamp;
      draw(timestamp - start);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isActive, skills]);

  return (
    <section id="sec-skills" >
      <div className="panel">
        <div className="panel-title">CONSTELLATION SKILL MAP</div>

        <div id="skill-svg-wrap">
          <svg
            id="skill-svg"
            ref={svgRef}
            viewBox="0 0 800 420"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <filter id="glow-blue" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-strong" x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="8" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-dim">
                <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id="starfield-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%"   stopColor="rgba(0,200,255,0.06)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0)" />
              </radialGradient>
            </defs>

            <rect width="800" height="420" fill="url(#starfield-grad)" />
            <g id="skill-connections" />
            <g id="skill-nodes" />
          </svg>
        </div>

        {/* Legend */}
        <div className="skill-legend">
          {SKILL_LEGEND_ITEMS.map(({ key, color }) => (
            <div key={key} className="legend-item">
              <div
                className="legend-dot"
                style={{ background: color, boxShadow: `0 0 6px ${color}40` }}
              />
              <span>
                {key.toUpperCase()}: {skills[key] || 0} pts
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip */}
      {tooltip.visible && (
        <div
          id="skill-tip"
          style={{ display: 'block', left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.text}
        </div>
      )}
    </section>
  );
}
