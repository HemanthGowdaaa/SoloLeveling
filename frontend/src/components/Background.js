import React, { useEffect, useRef } from 'react';

export default function Background() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let particles = [];
    let animId;
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const isMobile = window.innerWidth < 768;
    const count    = isMobile ? 40 : 80;
    particles = Array.from({ length: count }, () => ({
      x:  Math.random() * window.innerWidth,
      y:  Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r:  Math.random() * 1.5 + 0.3,
      c:  Math.random() > 0.6 ? '#00c8ff' : Math.random() > 0.5 ? '#b06fff' : '#00ffd5',
      a:  Math.random() * 0.4 + 0.05,
    }));

    const onMouseMove = (e) => { mx = e.clientX; my = e.clientY; };
    document.addEventListener('mousemove', onMouseMove);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        const dx = mx - p.x;
        const dy = my - p.y;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d < 120) { p.vx += (dx / d) * 0.015; p.vy += (dy / d) * 0.015; }
        p.vx *= 0.98; p.vy *= 0.98;
        p.x  += p.vx;  p.y  += p.vy;
        if (p.x < 0)              p.x = canvas.width;
        if (p.x > canvas.width)   p.x = 0;
        if (p.y < 0)              p.y = canvas.height;
        if (p.y > canvas.height)  p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle    = p.c;
        ctx.globalAlpha  = p.a;
        ctx.fill();
        ctx.globalAlpha  = 1;
      });
      animId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <>
      <canvas id="bg-canvas" ref={canvasRef} />
      <div className="scan-overlay" />
      <div className="vignette" />
    </>
  );
}
