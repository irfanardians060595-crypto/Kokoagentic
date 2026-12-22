'use client';
import { useEffect, useRef, useState } from 'react';

const INTRO_DURATION_MS = 8000;
const REVEAL_START_MS = 4000;
const BRAND_TEXT = 'KOKO AGENTIC';
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+-<>?';

function randomGlyph() {
  return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
}

function notifyIntroComplete() {
  window.dispatchEvent(new Event('koko:intro:complete'));
}

export default function KokoIntro() {
  const [show, setShow] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isDecoded, setIsDecoded] = useState(false);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [playbackStarted, setPlaybackStarted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const startClockRef = useRef<(() => void) | null>(null);
  const finishRef = useRef<(() => void) | null>(null);
  const finishedRef = useRef(false);
  const [displayChars, setDisplayChars] = useState<string[]>(() =>
    Array.from(BRAND_TEXT, (char) => char === ' ' ? '\u00A0' : '·')
  );
  const [resolvedIndices, setResolvedIndices] = useState<number[]>([]);

  useEffect(() => {
    if (!show) return;

    let fadeTimer: number | undefined;
    let closeTimer: number | undefined;
    let started = false;
    let cancelled = false;

    const finish = () => {
      if (cancelled || finishedRef.current) return;
      finishedRef.current = true;
      // Stop intro decoding before the hero mascot video starts.
      videoRef.current?.pause();
      notifyIntroComplete();
      setShow(false);
    };

    const startClock = () => {
      if (cancelled || started || finishedRef.current) return;
      started = true;
      setPlaybackBlocked(false);
      setPlaybackStarted(true);
      fadeTimer = window.setTimeout(() => setIsExiting(true), INTRO_DURATION_MS - 450);
      closeTimer = window.setTimeout(finish, INTRO_DURATION_MS);
    };

    startClockRef.current = startClock;
    finishRef.current = finish;

    const video = videoRef.current;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !video) {
      startClock();
    } else {
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;

      const attemptPlayback = () => {
        if (cancelled || started) return;
        try {
          const playback = video.play();
          if (playback && typeof playback.then === 'function') {
            playback.then(startClock).catch(() => {
              if (!cancelled && !started) setPlaybackBlocked(true);
            });
          } else {
            startClock();
          }
        } catch {
          if (!cancelled && !started) setPlaybackBlocked(true);
        }
      };

      const handleCanPlay = () => attemptPlayback();
      const handlePlay = () => startClock();
      const handleVideoError = () => {
        if (!cancelled && !started) setPlaybackBlocked(true);
      };

      video.addEventListener('canplay', handleCanPlay);
      video.addEventListener('play', handlePlay);
      video.addEventListener('error', handleVideoError);

      if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) attemptPlayback();
      else video.load();

      const playbackWatchdog = window.setTimeout(() => {
        if (!cancelled && !started && video.paused) setPlaybackBlocked(true);
      }, 3500);

      return () => {
        cancelled = true;
        window.clearTimeout(fadeTimer);
        window.clearTimeout(closeTimer);
        window.clearTimeout(playbackWatchdog);
        video.removeEventListener('canplay', handleCanPlay);
        video.removeEventListener('play', handlePlay);
        video.removeEventListener('error', handleVideoError);
        startClockRef.current = null;
        finishRef.current = null;
      };
    }

    return () => {
      cancelled = true;
      window.clearTimeout(fadeTimer);
      window.clearTimeout(closeTimer);
      startClockRef.current = null;
      finishRef.current = null;
    };
  }, [show]);

  useEffect(() => {
    if (!show || !playbackStarted) return;

    const finalChars = Array.from(BRAND_TEXT);
    const letterPositions = finalChars
      .map((char, index) => char === ' ' ? -1 : index)
      .filter((index) => index >= 0);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayChars(finalChars.map((char) => char === ' ' ? '\u00A0' : char));
      setHasStarted(true);
      setIsDecoded(true);
      setResolvedIndices(letterPositions);
      return;
    }

    setHasStarted(false);
    setIsDecoded(false);
    setResolvedIndices([]);
    setDisplayChars(finalChars.map((char) => char === ' ' ? '\u00A0' : randomGlyph()));

    const timeouts: number[] = [];
    const intervals: number[] = [];
    const revealTimer = window.setTimeout(() => {
      setHasStarted(true);
      letterPositions.forEach((position, order) => {
        const startTimer = window.setTimeout(() => {
          let cycle = 0;
          const scrambleTimer = window.setInterval(() => {
            cycle += 1;
            if (cycle >= 6) {
              window.clearInterval(scrambleTimer);
              setDisplayChars((current) => current.map((char, index) =>
                index === position ? finalChars[position] : char
              ));
              setResolvedIndices((current) => [...current, position]);
              if (order === letterPositions.length - 1) setIsDecoded(true);
              return;
            }
            setDisplayChars((current) => current.map((char, index) =>
              index === position ? randomGlyph() : char
            ));
          }, 46);
          intervals.push(scrambleTimer);
        }, order * 108);
        timeouts.push(startTimer);
      });
    }, REVEAL_START_MS);
    timeouts.push(revealTimer);

    return () => {
      timeouts.forEach((timer) => window.clearTimeout(timer));
      intervals.forEach((timer) => window.clearInterval(timer));
    };
  }, [show, playbackStarted]);

  if (!show) return null;

  const playManually = async () => {
    const video = videoRef.current;
    if (!video) { startClockRef.current?.(); return; }
    try {
      await video.play();
      startClockRef.current?.();
    } catch {
      // Keep the intro deterministic even if the browser or codec refuses playback.
      // The poster remains as a visual fallback and the 8-second intro timeline can continue.
      setPlaybackBlocked(false);
      startClockRef.current?.();
    }
  };

  const skip = () => finishRef.current?.();

  return <div className={`koko-intro${isExiting ? ' is-exiting' : ''}`} role="dialog" aria-label="KOKO AGENTIC intro" aria-modal="true">
    <video
      ref={videoRef}
      className="koko-intro-video"
      autoPlay
      muted
      playsInline
      preload="auto"
      poster="/koko-intro.webp"
      aria-hidden="true"
      onPlay={() => startClockRef.current?.()}
      onError={() => setPlaybackBlocked(true)}
    >
      <source src="/koko-intro-mobile.mp4" type="video/mp4" media="(max-width: 760px)" />
      <source src="/koko-intro.mp4" type="video/mp4" />
    </video>
    <div className="koko-intro-shade" />
    <div className="koko-intro-brand" aria-label={BRAND_TEXT}>
      <div className={`koko-intro-title${hasStarted ? ' is-started' : ''}`} aria-hidden="true">
        {displayChars.map((char, index) => {
          const isSpace = BRAND_TEXT[index] === ' ';
          const isAccent = index > 4;
          const isResolved = resolvedIndices.includes(index);
          return <span
            key={index}
            className={`koko-intro-letter${isSpace ? ' is-space' : ''}${isAccent ? ' is-accent' : ''}${hasStarted && !isSpace && !isResolved ? ' is-scrambling' : ''}${isResolved ? ' is-resolved' : ''}`}
          >{char}</span>;
        })}
      </div>
      <small className={`koko-intro-tagline${isDecoded ? ' is-visible' : ''}`}>AUTONOMOUS INTELLIGENCE IN ACTION</small>
    </div>
    {playbackBlocked && !playbackStarted && <button className="koko-intro-play" type="button" onClick={playManually}>PLAY INTRO ↗</button>}
    <button className="koko-intro-skip" onClick={skip}>SKIP INTRO <span aria-hidden="true">↗</span></button>
    <div className="koko-intro-progress" aria-hidden="true"><i className={playbackStarted ? 'is-running' : ''} /></div>
  </div>;
}
