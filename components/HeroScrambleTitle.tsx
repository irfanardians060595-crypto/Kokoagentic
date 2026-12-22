'use client';

import { useEffect, useRef, useState } from 'react';

const LINES = [
  { text: 'Koko Agentic', className: '' },
  { text: 'Autonomous', className: '' },
  { text: 'Intelligence in Action', className: 'hero-scramble-line--blue hero-scramble-line--compact' },
];
const FULL_TEXT = LINES.map((line) => line.text).join('\n');
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/\\+=*?';

function randomGlyph() {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
}

type ScrambleState = { chars: string[]; locked: number[] };

export default function HeroScrambleTitle() {
  const [state, setState] = useState<ScrambleState>(() => ({ chars: Array.from(FULL_TEXT), locked: [] }));
  const startedRef = useRef(false);

  useEffect(() => {
    let intervalId: number | undefined;

    const startScramble = () => {
      if (startedRef.current) return;
      startedRef.current = true;

      const finalChars = Array.from(FULL_TEXT);
      const positions = finalChars.map((char, index) => (char === ' ' || char === '\n' ? -1 : index)).filter((index) => index >= 0);
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduceMotion) {
        setState({ chars: finalChars, locked: positions });
        return;
      }

      const startedAt = performance.now();
      setState({
        chars: finalChars.map((char) => (char === ' ' || char === '\n' ? char : randomGlyph())),
        locked: [],
      });

      intervalId = window.setInterval(() => {
        const elapsed = performance.now() - startedAt;
        const locked = positions.filter((_, order) => elapsed >= 220 + order * 35);
        const lockedSet = new Set(locked);
        const chars = finalChars.map((char, index) => {
          if (char === ' ' || char === '\n' || lockedSet.has(index)) return char;
          return randomGlyph();
        });
        setState({ chars, locked });

        if (locked.length === positions.length) {
          if (intervalId !== undefined) window.clearInterval(intervalId);
          setState({ chars: finalChars, locked: positions });
        }
      }, 54);
    };

    const handleIntroComplete = () => startScramble();
    window.addEventListener('koko:intro:complete', handleIntroComplete);


    return () => {
      window.removeEventListener('koko:intro:complete', handleIntroComplete);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, []);

  const renderLine = (line: string, offset: number, className = '') => (
    <span key={line} className={`hero-scramble-line ${className}`} aria-hidden="true">
      {Array.from(line).map((char, localIndex) => {
        const index = offset + localIndex;
        const isLocked = state.locked.includes(index);
        const isSpace = char === ' ';
        const shown = state.chars[index] ?? char;
        return (
          <span
            key={index}
            className={`hero-scramble-char${isSpace ? ' is-space' : ''}${!isSpace && !isLocked && startedRef.current ? ' is-scrambling' : ''}${isLocked ? ' is-locked' : ''}`}
          >{isSpace ? '\u00a0' : shown}</span>
        );
      })}
    </span>
  );

  let offset = 0;
  return (
    <h1 className="hero-scramble-title" aria-label="Koko Agentic Autonomous Intelligence in Action">
      {LINES.map((line) => {
        const node = renderLine(line.text, offset, line.className);
        offset += Array.from(line.text).length + 1;
        return node;
      })}
    </h1>
  );
}
