import React from 'react';
import { STYLES } from './StylePicker.jsx';
import { track } from '../lib/analytics.js';

export default function SelectedStyleStrip({ styleId }) {
  const style = React.useMemo(
    () => STYLES.find((s) => s.id === styleId),
    [styleId],
  );

  // Smooth thumbnail transition on style change
  const lastThumbRef = React.useRef(style?.thumb);
  const [prevThumb, setPrevThumb] = React.useState(null);
  const [phase, setPhase] = React.useState('idle'); // idle | start | run
  React.useEffect(() => {
    const curr = style?.thumb;
    const last = lastThumbRef.current;
    if (!curr || !last || curr === last) return;
    setPrevThumb(last);
    setPhase('start');
    // Kick off enter on next frame
    const id = requestAnimationFrame(() => setPhase('run'));
    // Cleanup previous after transition
    const to = setTimeout(() => {
      setPrevThumb(null);
      setPhase('idle');
    }, 240);
    lastThumbRef.current = curr;
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(to);
    };
  }, [style?.thumb]);

  React.useEffect(() => {
    if (style?.id) track('inline_style_strip_shown', { styleId: style.id });
  }, [style?.id]);

  if (!style) return null;

  return (
    <div className="mb-3 sm:mb-3">
      <div className="w-full sm:w-[320px] sm:ml-auto rounded-xl bg-gradient-to-b from-white/95 to-white/85 backdrop-blur-sm border border-black/5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] px-3 py-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-12 h-12 rounded-md overflow-hidden flex-none">
            {/* Current */}
            <img
              src={style.thumb}
              alt={style.label}
              className={`absolute inset-0 w-full h-full object-cover rounded-md transition-all duration-200 ease-out ${
                phase === 'start'
                  ? '-translate-y-2 opacity-0'
                  : 'translate-y-0 opacity-100'
              }`}
            />
            {/* Previous fading/sliding out */}
            {prevThumb && (
              <img
                src={prevThumb}
                alt="Previous style"
                aria-hidden="true"
                className={`absolute inset-0 w-full h-full object-cover rounded-md transition-all duration-200 ease-in ${
                  phase === 'run'
                    ? 'translate-y-2 opacity-0'
                    : 'translate-y-0 opacity-100'
                }`}
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="px-3 py-2.5 rounded-md bg-white text-[13px] sm:text-[15px] text-gray-800 leading-[1.55] sm:leading-[1.6] overflow-hidden break-words line-clamp-2">
              {/* Keep exact message, add light emphasis via spans */}
              <span className="hidden sm:inline">{'You have selected '}</span>
              <span className="inline sm:hidden">{'Selected '}</span>
              {/* Truncate long labels so the note fits in two lines */}
              <span className="inline-block px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium text-[13px] sm:text-[14px] align-middle truncate max-w-[52%] sm:max-w-[60%]">
                {style.label}
              </span>
              <span className="inline sm:hidden">{'. Upload your photo'}</span>
              <span className="hidden sm:inline">{'. Upload your photo to get started'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
