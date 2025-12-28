import React from 'react';
import { track } from '../lib/analytics.js';

export default function SelectedPhotoStrip({
  src,
  status, // 'ready' | 'styled' | 'generating' | 'done' | 'error'
  styleLabel,
  onReplace,
  onClose,
  disabled,
}) {
  const pill = React.useMemo(() => {
    switch (status) {
      case 'ready':
        return 'Ready';
      case 'styled':
        return `Style: ${styleLabel || 'Selected'}`;
      case 'generating':
        return 'Generating… ~5s';
      case 'done':
        return 'Done';
      case 'error':
        return 'Failed — Retry';
      default:
        return '';
    }
  }, [status, styleLabel]);

  // Track minimal visibility
  React.useEffect(() => {
    if (!src) return;
    track('inline_strip_shown', { state: status });
  }, [src, status]);

  if (!src) return null;

  return (
    <div className="mb-3 sm:mb-3">
      <div className="w-full sm:w-[320px] sm:ml-auto rounded-xl border border-gray-200 bg-white/90 backdrop-blur-sm shadow-lg px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={src}
              alt="Selected"
              className="w-12 h-12 rounded-lg object-cover flex-none"
            />
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200 flex-none">
              {pill}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-none">
            <button
              type="button"
              className="text-sm text-gray-700 hover:text-gray-900 disabled:opacity-50"
              onClick={() => {
                track('replace_clicked');
                onReplace?.();
              }}
              disabled={disabled}
            >
              New Photo
            </button>
            <button
              type="button"
              aria-label="Remove photo"
              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 disabled:opacity-50"
              onClick={() => {
                track('photo_closed');
                onClose?.();
              }}
              disabled={disabled}
              title="Remove"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
