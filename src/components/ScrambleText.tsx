'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const GLYPHS = '!<>-_\\/[]{}=+*^?#01XZ9';

interface ScrambleTextProps {
  text: string;
  className?: string;
  speedMs?: number;
}

export default function ScrambleText({
  text,
  className = '',
  speedMs = 28,
}: ScrambleTextProps) {
  const [display, setDisplay] = useState(text);
  const frameRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isAnimatingRef = useRef(false);

  const runScramble = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (document.body.classList.contains('reduce-motion')) {
      setDisplay(text);
      return;
    }
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    let iteration = 0;
    const total = text.length;

    if (frameRef.current) clearInterval(frameRef.current);

    frameRef.current = setInterval(() => {
      const next = text
        .split('')
        .map((char, idx) => {
          if (char === ' ' || char === '\n') return char;
          if (idx < iteration) return text[idx];
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');

      setDisplay(next);
      iteration += 0.55;

      if (iteration >= total) {
        if (frameRef.current) clearInterval(frameRef.current);
        frameRef.current = null;
        setDisplay(text);
        isAnimatingRef.current = false;
      }
    }, speedMs);
  }, [text, speedMs]);

  useEffect(() => {
    setDisplay(text);
    const t = setTimeout(() => {
      runScramble();
    }, 60);
    return () => {
      clearTimeout(t);
      if (frameRef.current) clearInterval(frameRef.current);
      isAnimatingRef.current = false;
    };
  }, [text, runScramble]);

  return (
    <span
      onMouseEnter={runScramble}
      className={`inline-block cursor-default ${className}`}
    >
      {display}
    </span>
  );
}
