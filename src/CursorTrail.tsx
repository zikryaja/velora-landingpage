import { useEffect, useRef } from 'react';

const PARTICLES = 6;

export function CursorTrail() {
  const particles = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const motion = window.matchMedia('(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)');
    const positions = Array.from({ length: PARTICLES }, () => ({ x: 0, y: 0 }));
    let targetX = 0;
    let targetY = 0;
    let lastMove = 0;
    let frameId = 0;
    let initialized = false;

    const hide = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      initialized = false;
      for (const particle of particles.current) if (particle) particle.style.opacity = '0';
    };

    const animate = (now: number) => {
      const fade = Math.max(0, Math.min(1, (750 - (now - lastMove)) / 430));
      positions.forEach((position, index) => {
        const destination = index === 0 ? { x: targetX, y: targetY } : positions[index - 1];
        const easing = index === 0 ? .32 : .24;
        position.x += (destination.x - position.x) * easing;
        position.y += (destination.y - position.y) * easing;
        const particle = particles.current[index];
        if (!particle) return;
        particle.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
        particle.style.opacity = String(fade * (1 - index * .13));
      });
      if (fade > 0) frameId = requestAnimationFrame(animate);
      else hide();
    };

    const move = (event: PointerEvent) => {
      if (!motion.matches || event.pointerType !== 'mouse') return;
      targetX = event.clientX;
      targetY = event.clientY;
      lastMove = performance.now();
      if (!initialized) {
        for (const position of positions) { position.x = targetX; position.y = targetY; }
        initialized = true;
      }
      if (!frameId) frameId = requestAnimationFrame(animate);
    };
    const visibility = () => { if (document.hidden) hide(); };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('blur', hide);
    document.addEventListener('pointerleave', hide);
    document.addEventListener('visibilitychange', visibility);
    motion.addEventListener('change', hide);
    return () => {
      hide();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', hide);
      document.removeEventListener('pointerleave', hide);
      document.removeEventListener('visibilitychange', visibility);
      motion.removeEventListener('change', hide);
    };
  }, []);

  return <div className="velora-cursor-trail" aria-hidden="true">
    {Array.from({ length: PARTICLES }, (_, index) => <span key={index} ref={node => { particles.current[index] = node; }} />)}
  </div>;
}
