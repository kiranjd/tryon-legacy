import React from 'react';

export default function GenerateCTA({ disabled, loading = false, onClick, children }) {
  return (
    <button
      className={`w-full h-12 sm:h-14 px-6 rounded-2xl font-semibold text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 inline-flex items-center justify-center gap-2 ${
        disabled
          ? 'bg-sky-300 cursor-not-allowed'
          : 'bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600'
      }`}
      disabled={disabled}
      onClick={onClick}
    >
      {loading ? (
        <>
          <span className="spinner w-4 h-4 border-2"></span>
          <span>Generating…</span>
        </>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="inline-block text-xl leading-none relative top-px"
          >
            ✨
          </span>
          {children}
        </>
      )}
    </button>
  );
}
