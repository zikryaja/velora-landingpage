import { useEffect } from 'react';

// Keep content visible until the browser can safely observe it.
export function ScrollMotion({ home }: { home: boolean }) {
  useEffect(() => {
    const main = document.getElementById('main-content');
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!main || !('IntersectionObserver' in window)) return;

    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.motionState = 'shown';
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -4% 0px' });

    function scan() {
      if (preference.matches) return;
      main!.querySelectorAll<HTMLElement>('[data-reveal]').forEach(element => {
        if (seen.has(element)) return;
        seen.add(element);
        // Elements already on screen should remain visible during hydration.
        if (element.getBoundingClientRect().top < window.innerHeight - 40) return;
        element.dataset.motionState = 'pending';
        observer.observe(element);
      });
    }

    function revealFocused(event: FocusEvent) {
      if (!(event.target instanceof Element)) return;
      const element = event.target.closest<HTMLElement>('[data-motion-state="pending"]');
      if (element) {
        element.dataset.motionState = 'shown';
        observer.unobserve(element);
      }
    }

    function updatePreference() {
      if (preference.matches) {
        observer.disconnect();
        main!.querySelectorAll<HTMLElement>('[data-motion-state]').forEach(element => {
          element.removeAttribute('data-motion-state');
        });
      } else scan();
    }

    // Room and facility content can arrive after the initial render.
    const changes = new MutationObserver(scan);
    changes.observe(main, { childList: true, subtree: true });
    main.addEventListener('focusin', revealFocused);
    preference.addEventListener('change', updatePreference);
    scan();
    return () => {
      changes.disconnect();
      observer.disconnect();
      main.removeEventListener('focusin', revealFocused);
      preference.removeEventListener('change', updatePreference);
      main.querySelectorAll('[data-motion-state]').forEach(element => element.removeAttribute('data-motion-state'));
    };
  }, []);

  useEffect(() => {
    if (!home) return;
    const hero = document.querySelector<HTMLElement>('.public-hero');
    const motion = window.matchMedia('(min-width: 801px) and (prefers-reduced-motion: no-preference)');
    if (!hero) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const offset = motion.matches ? Math.min(30, Math.max(0, -hero.getBoundingClientRect().top) * 0.06) : 0;
      hero.style.setProperty('--home-parallax', `${offset}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    update();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      hero.style.removeProperty('--home-parallax');
    };
  }, [home]);

  return null;
}
