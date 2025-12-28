import React from 'react';

export default function ResultCompare({ beforeSrc, afterSrc, introPeek = true, showHandle = true, showBefore = true, initialPercent = 90, autoplayFromTo, onAutoplayEnd, direction = 'ltr' }) {
  const containerRef = React.useRef(null);
  const [percent, setPercent] = React.useState(initialPercent);
  const rafRef = React.useRef(null);
  const targetRef = React.useRef(percent);

  React.useEffect(() => {
    const el = containerRef.current;
    if (el) el.style.setProperty('--reveal', `${percent}%`);
  }, []);

  // Update when initialPercent changes (e.g., when compare toggles on)
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.setProperty('--reveal', `${initialPercent}%`);
    setPercent(initialPercent);
    targetRef.current = initialPercent;
  }, [initialPercent]);

  function updateFromEvent(e) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const raw = Math.max(0, Math.min(100, ((x - rect.left) / rect.width) * 100));
    // Use the same percentage for both LTR and RTL. The CSS handles
    // clipping/position based on direction, so no JS inversion here.
    const p = raw;
    targetRef.current = p;
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(() => {
        el.style.setProperty('--reveal', `${targetRef.current}%`);
        setPercent(targetRef.current);
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      });
    }
  }

  // Intro animation: peek from ~90% -> 30% -> 90%
  React.useEffect(() => {
    if (!introPeek) return;
    const el = containerRef.current;
    if (!el) return;
    let start;
    const keyframes = [90, 30, 90];
    const segTime = 500; // ms per segment
    function lerp(a, b, t) { return a + (b - a) * t; }
    function frame(ts) {
      if (start == null) start = ts;
      const elapsed = ts - start;
      const seg = Math.min(2, Math.floor(elapsed / segTime));
      const t = Math.min(1, (elapsed - seg * segTime) / segTime);
      const p = lerp(keyframes[seg], keyframes[seg + 1] || keyframes[seg], t);
      el.style.setProperty('--reveal', `${p}%`);
      setPercent(p);
      if (elapsed < segTime * 2) {
        requestAnimationFrame(frame);
      }
    }
    requestAnimationFrame(frame);
  }, [afterSrc, introPeek]);

  // Optional programmatic reveal animation from -> to
  React.useEffect(() => {
    if (!autoplayFromTo) return;
    const { from = 100, to = 0, durationMs = 900, delayMs = 0 } = autoplayFromTo || {};
    const el = containerRef.current;
    if (!el) return;
    let raf;
    let start;
    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
    function frame(ts) {
      if (start == null) start = ts;
      const elapsed = ts - start;
      const t = Math.min(1, Math.max(0, (elapsed - delayMs) / durationMs));
      const eased = easeInOutCubic(t);
      const p = from + (to - from) * eased;
      el.style.setProperty('--reveal', `${p}%`);
      setPercent(p);
      if (elapsed < delayMs + durationMs) {
        raf = requestAnimationFrame(frame);
      } else {
        if (typeof onAutoplayEnd === 'function') onAutoplayEnd();
      }
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [autoplayFromTo, onAutoplayEnd]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-square overflow-hidden compare ${direction === 'rtl' ? 'rtl' : ''}`}
      aria-label="Before after comparison"
      // Allow vertical page scrolling when swiping over the image
      style={{ touchAction: 'pan-y' }}
    >
      <img
        src={afterSrc}
        alt="After"
        className="absolute inset-0 w-full h-full object-cover"
      />
      {showBefore && (
        <img
          src={beforeSrc}
          alt="Before"
          className="absolute inset-0 w-full h-full object-cover clip-before"
        />
      )}
      <button
        role="slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className={`absolute top-0 bottom-0 -translate-x-1/2 focus:outline-none focus:ring-2 focus:ring-sky-500 handle touch-none ${showHandle && showBefore ? '' : 'opacity-0 pointer-events-none'}`}
        style={direction === 'rtl' ? { right: `calc(100% - var(--reveal))` } : { left: `var(--reveal)` }}
        onMouseDown={(e) => {
          const move = (ev) => updateFromEvent(ev);
          const up = () => {
            window.removeEventListener('mousemove', move);
            window.removeEventListener('mouseup', up);
          };
          window.addEventListener('mousemove', move);
          window.addEventListener('mouseup', up);
        }}
        onTouchStart={(e) => {
          const move = (ev) => updateFromEvent(ev);
          const up = () => {
            window.removeEventListener('touchmove', move);
            window.removeEventListener('touchend', up);
          };
          window.addEventListener('touchmove', move, { passive: true });
          window.addEventListener('touchend', up);
        }}
        onClick={updateFromEvent}
        tabIndex={0}
        onKeyDown={(e) => {
          const el = containerRef.current;
          if (!el) return;
          const step = 5;
          const isRtl = direction === 'rtl';
          if (e.key === 'ArrowLeft') {
            const p = Math.max(0, Math.min(100, percent + (isRtl ? step : -step)));
            el.style.setProperty('--reveal', `${p}%`);
            setPercent(p);
          }
          if (e.key === 'ArrowRight') {
            const p = Math.max(0, Math.min(100, percent + (isRtl ? -step : step)));
            el.style.setProperty('--reveal', `${p}%`);
            setPercent(p);
          }
          if (e.key === 'Home') {
            el.style.setProperty('--reveal', `0%`);
            setPercent(0);
          }
          if (e.key === 'End') {
            el.style.setProperty('--reveal', `100%`);
            setPercent(100);
          }
        }}
      >
        <div className="knob">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-900">
            <polyline points="12 8 8 12 12 16" />
          </svg>
        </div>
      </button>
    </div>
  );
}
