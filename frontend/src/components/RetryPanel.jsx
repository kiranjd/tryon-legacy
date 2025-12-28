import React from 'react';

// Simplified retry prompt: show a small label and a button
export default function RetryPanel({ onGoToPicker }) {
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div className="text-sm text-gray-600">Not happy? Try again.</div>
      <button
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 text-white font-medium shadow-sm hover:bg-sky-600"
        onClick={() => onGoToPicker?.()}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="23 4 23 10 17 10" />
          <polyline points="1 20 1 14 7 14" />
          <path d="M3.51 9a9 9 0 0 1 14.13-3.36L23 10" />
          <path d="M20.49 15a9 9 0 0 1-14.13 3.36L1 14" />
        </svg>
        <span className="leading-none">Pick a style</span>
      </button>
    </div>
  );
}
