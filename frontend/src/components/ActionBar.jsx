import React from 'react';

export default function ActionBar({
  disabled,
  onDownload,
  onShare,
  onWhatsApp,
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        disabled={disabled}
        className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border border-gray-200 bg-white shadow-[0_1px_1px_rgba(0,0,0,0.05)] text-gray-800 hover:bg-gray-50 ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        onClick={() => onDownload?.('png')}
        title="Save to device"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="opacity-80"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      </button>
      <button
        disabled={disabled}
        className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border border-gray-200 bg-white shadow-[0_1px_1px_rgba(0,0,0,0.05)] text-gray-800 hover:bg-gray-50 ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        onClick={() => onShare?.('system')}
        title="Share"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="opacity-80"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M8.59 13.51l6.83 3.98" />
          <path d="M15.41 6.51L8.59 10.49" />
        </svg>
      </button>
      {onWhatsApp && (
        <button
          disabled={disabled}
          className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border border-gray-200 bg-white shadow-[0_1px_1px_rgba(0,0,0,0.05)] text-gray-800 hover:bg-gray-50 ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
          onClick={() => onWhatsApp?.()}
          title="Share on WhatsApp"
        >
          {/* WhatsApp icon */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="text-[#25D366]">
            <path d="M20.52 3.48A11.86 11.86 0 0012.07 0C5.46.06.19 5.33.25 11.94a11.7 11.7 0 001.6 5.98L0 24l6.24-1.63a11.9 11.9 0 005.83 1.53h.05c6.61-.06 11.88-5.33 11.94-11.94a11.86 11.86 0 00-3.54-8.48zM12.12 21.8h-.04a9.83 9.83 0 01-5-1.38l-.36-.21-3.7.97.99-3.61-.23-.37a9.77 9.77 0 01-1.46-5.16C2.26 6.7 6.78 2.2 12.1 2.2c2.64 0 5.12 1.03 6.99 2.9a9.78 9.78 0 012.88 6.99c-.05 5.33-4.57 9.71-9.85 9.71zm5.64-7.29c-.31-.16-1.84-.9-2.12-1-.28-.1-.48-.16-.68.16-.2.31-.78 1-.95 1.2-.17.2-.35.23-.66.08-.31-.16-1.31-.48-2.5-1.54-.92-.82-1.54-1.83-1.72-2.14-.18-.31-.02-.48.14-.64.14-.14.31-.37.47-.55.16-.18.21-.31.31-.51.1-.2.05-.39-.02-.55-.08-.16-.68-1.64-.93-2.24-.24-.58-.49-.5-.68-.51h-.58c-.2 0-.52.07-.79.39s-1.04 1.02-1.04 2.48 1.07 2.88 1.22 3.07c.16.2 2.11 3.23 5.11 4.52.71.31 1.26.49 1.69.62.71.23 1.36.2 1.88.12.57-.08 1.84-.75 2.1-1.47.26-.72.26-1.34.18-1.47-.08-.13-.28-.2-.59-.36z" />
          </svg>
        </button>
      )}
    </div>
  );
}
