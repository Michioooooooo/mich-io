'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export default function SmoothScrollProvider() {
  const pathname = usePathname();
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Respect reduced motion preference
    if (document.body.classList.contains('reduce-motion')) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Scroll to top cleanly on route change
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }

    const ctx = gsap.context(() => {
      // 1. Scrubbed Top Scroll Progress Bar
      if (progressBarRef.current) {
        gsap.set(progressBarRef.current, { scaleX: 0, transformOrigin: 'left center' });
        gsap.to(progressBarRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.15,
          },
        });
      }

      // Skip reveal animations if reduced motion is enabled
      if (document.body.classList.contains('reduce-motion')) return;

      // 2. Crisp GSAP ScrollTrigger Reveals for sections & articles inside <main>
      const revealTargets = gsap.utils.toArray<HTMLElement>(
        'main section, main article, .mich-scroll-reveal'
      );

      revealTargets.forEach((el, idx) => {
        // Avoid animating huge iframes or game players that need fixed layout
        if (el.querySelector('iframe')) return;

        gsap.fromTo(
          el,
          {
            y: 34,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            delay: idx === 0 ? 0.04 : 0,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          }
        );
      });

      // 3. Staggered Game Card Pop-In (Entdecken Grid)
      const cards = gsap.utils.toArray<HTMLElement>('main a.xmas-snow-cap');
      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { y: 28, opacity: 0, scale: 0.97 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.55,
            stagger: 0.055,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: cards[0],
              start: 'top 92%',
              once: true,
            },
          }
        );
      }

      // 4. Optional scrubbed parallax elements ([data-scroll-parallax])
      gsap.utils.toArray<HTMLElement>('[data-scroll-parallax]').forEach((el) => {
        gsap.to(el, {
          yPercent: 14,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      });

      ScrollTrigger.refresh();
    });

    // Small delayed refresh for async-loaded Supabase data (games, news, assets)
    const refreshTimer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 650);

    return () => {
      clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3px] z-[9999] pointer-events-none bg-transparent"
    >
      <div
        ref={progressBarRef}
        className="w-full h-full origin-left bg-gradient-to-r from-[#facc15] via-[#fa5c5c] to-[#22d3ee] shadow-[0_0_12px_rgba(250,92,92,0.85)]"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
