import React, { useEffect, useRef } from 'react';

// ── System Toast ──
export function Toast({ message }) {
  const visible = Boolean(message);
  return (
    <div id="sys-toast" className={visible ? 'show' : ''}>
      {message}
    </div>
  );
}

// ── Voice Bar ──
export function VoiceBar({ visible, text }) {
  return (
    <div id="voice-bar" className={visible ? 'show' : ''}>
      <span className="voice-equalizer">
        {[1,2,3,4,5].map(i => <span key={i} className="eq-bar" />)}
      </span>
      <span id="voice-bar-text">{text || 'SYSTEM LISTENING...'}</span>
    </div>
  );
}

// ── Level Up Overlay ──
export function LevelUpOverlay({ level, visible }) {
  const canvasRef = useRef(null);
  const prevVisible = useRef(false);

  useEffect(() => {
    if (!visible || prevVisible.current) return;
    prevVisible.current = true;

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');

    const particles = Array.from({ length: 200 }, () => ({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.5) * 16 - 2,
      r: Math.random() * 4 + 1,
      c: ['#00c8ff','#b06fff','#ffc847','#00ffd5','#ffffff','#ff4466'][Math.floor(Math.random() * 6)],
      life: 1,
      decay: Math.random() * 0.018 + 0.008,
    }));

    let raf;
    function emit() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life -= p.decay;
        if (p.life > 0) {
          alive = true;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle   = p.c;
          ctx.globalAlpha = p.life;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
      if (alive) raf = requestAnimationFrame(emit);
    }
    emit();
    return () => {
      cancelAnimationFrame(raf);
      prevVisible.current = false;
    };
  }, [visible]);

  return (
    <div id="levelup-overlay" style={{ opacity: visible ? 1 : 0, pointerEvents: visible ? 'auto' : 'none' }}>
      <div id="levelup-bg" />
      <canvas id="levelup-canvas" ref={canvasRef} />
      <div id="levelup-txt" style={{ transform: visible ? 'scale(1)' : 'scale(0.5)', opacity: visible ? 1 : 0, transition: 'transform 0.6s, opacity 0.6s' }}>
        LEVEL UP
      </div>
      <div id="levelup-sub" style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.5s 0.4s' }}>
        YOU ARE NOW LEVEL {level}
      </div>
    </div>
  );
}
