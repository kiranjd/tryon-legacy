import React from 'react';

export default function UploaderCard({ onFile, exposeOpen, onUploadStart }) {
  const inputRef = React.useRef(null);
  const [error, setError] = React.useState('');
  const [thumb, setThumb] = React.useState('');
  const [meta, setMeta] = React.useState(null);

  const accept = 'image/jpeg,image/png,image/webp';
  const maxBytes = 10 * 1024 * 1024;

  const pick = (f) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError('Unsupported file type');
      return;
    }
    if (f.size > maxBytes) {
      setError('File is larger than 10MB');
      return;
    }
    setError('');
    const src = URL.createObjectURL(f);
    setThumb(src);
    setMeta({ name: f.name, size: f.size });
    onFile?.(f, src);
  };

  const onChange = (e) => pick(e.target.files?.[0]);

  // Expose an imperative opener so parents can trigger the native picker
  React.useEffect(() => {
    if (!exposeOpen) return;
    const fn = () => {
      try {
        onUploadStart?.({ source: 'filepicker' });
      } catch {}
      inputRef.current?.click();
    };
    exposeOpen(fn);
  }, [exposeOpen, onUploadStart]);

  React.useEffect(() => {
    const onPaste = (e) => {
      const f = Array.from(e.clipboardData?.items || [])
        .find((i) => i.type && i.type.startsWith('image/'))
        ?.getAsFile();
      if (f) {
        pick(f);
        // microtoast: leave to caller if desired
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const onDrop = (e) => {
    e.preventDefault();
    try {
      onUploadStart?.({ source: 'drag' });
    } catch {}
    const f = e.dataTransfer.files?.[0];
    pick(f);
  };
  const onDragOver = (e) => e.preventDefault();

  return (
    <>
      <div
        className="border rounded-2xl shadow-sm p-6 bg-white w-full max-w-full"
        onDrop={onDrop}
        onDragOver={onDragOver}
        aria-label="Upload a photo"
      >
        <input
          ref={inputRef}
          id="studio-file"
          type="file"
          accept={accept}
          className="hidden"
          onChange={onChange}
        />
        <div className="text-center">
          {!thumb ? (
            <>
              <button
                onClick={() => {
                  try {
                    onUploadStart?.({ source: 'filepicker' });
                  } catch {}
                  inputRef.current?.click();
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-semibold shadow-sm hover:from-sky-600 hover:to-indigo-600 focus:outline-none focus:ring-2 focus:ring-sky-500 max-w-full text-base"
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
                  className="opacity-95"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 5 17 10" />
                  <line x1="12" y1="5" x2="12" y2="16" />
                </svg>
                <span>Upload photo</span>
              </button>
              <p className="text-sm text-gray-500 mt-2">or drag & drop</p>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <img
                src={thumb}
                alt="Selected"
                className="w-20 h-20 object-cover rounded-xl border"
              />
              <div className="flex-1 text-left">
                <div className="text-sm font-medium text-gray-900 truncate">
                  {meta?.name || 'image'}
                </div>
                <div className="text-xs text-gray-500">
                  {formatSize(meta?.size || 0)}
                </div>
                <button
                  className="text-sm text-sky-600 mt-1"
                  onClick={() => inputRef.current?.click()}
                >
                  Replace
                </button>
              </div>
            </div>
          )}
          {error && <div className="text-sm text-red-600 mt-2">{error}</div>}
        </div>
      </div>
      {/* Trust microcopy outside card with better spacing */}
      <div className="mt-4 flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3.5 py-2 text-xs text-green-700 sm:text-sm">
          <span
            aria-hidden
            className="flex items-center text-base leading-none"
          >
            🔒
          </span>
          <span className="leading-snug">
            <span className="font-medium">
              Private • Auto-deletes in 24h • No sign-up
            </span>
          </span>
        </div>
      </div>
    </>
  );
}

function formatSize(n) {
  if (!n) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(u.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / Math.pow(1024, i)).toFixed(1)} ${u[i]}`;
}
