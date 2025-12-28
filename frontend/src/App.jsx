import React, { useEffect, useMemo, useRef, useState } from 'react';
import ProgressiveImage from './ProgressiveImage';
import { useNetworkSpeed, useImagePreloader } from './useImageOptimization';

// Always hit the site-wide /api unless overridden via env at build time
const API_BASE = import.meta.env.VITE_API_BASE || '/api';

// API Key management
const getStoredApiKey = () => localStorage.getItem('gemini_api_key') || '';
const setStoredApiKey = (key) => localStorage.setItem('gemini_api_key', key);
const clearStoredApiKey = () => localStorage.removeItem('gemini_api_key');

// Style catalog with popular artistic filters
const STYLE_CATALOG = [
  {
    id: 'ghibli',
    name: 'Studio Ghibli',
    desc: 'Anime style inspired by Studio Ghibli',
    prompt:
      'in the style of Studio Ghibli anime, hand-drawn animation, soft colors, whimsical, detailed background',
    icon: '🌸',
    color: 'from-green-400 to-blue-500',
  },
  {
    id: 'sketch',
    name: 'Pencil Sketch',
    desc: 'Artistic pencil drawing',
    prompt:
      'detailed pencil sketch drawing, graphite art, shading, artistic, black and white, professional sketch',
    icon: '✏️',
    color: 'from-gray-600 to-gray-800',
  },
  {
    id: 'comic',
    name: 'Comic Book',
    desc: 'Superhero comic book style',
    prompt:
      'comic book art style, bold lines, vibrant colors, dynamic pose, superhero aesthetic, marvel/dc style',
    icon: '💥',
    color: 'from-red-500 to-yellow-500',
  },
  {
    id: 'renaissance',
    name: 'Oil Painting',
    desc: 'Classic Renaissance portrait',
    prompt:
      'Renaissance oil painting style, classical portrait, rich textures, dramatic lighting, old master technique',
    icon: '🎨',
    color: 'from-amber-600 to-amber-800',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    desc: 'Futuristic neon aesthetic',
    prompt:
      'cyberpunk style, neon lights, futuristic, high-tech, glowing effects, night city vibes, holographic',
    icon: '🌃',
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'watercolor',
    name: 'Watercolor',
    desc: 'Soft watercolor painting',
    prompt:
      'watercolor painting style, soft edges, flowing colors, artistic, gentle brushstrokes, paper texture',
    icon: '🖌️',
    color: 'from-cyan-400 to-blue-400',
  },
];

export default function App() {
  const [catalog, setCatalog] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [selectedStyle, setSelectedStyle] = useState(null);
  const [catalogMode, setCatalogMode] = useState('jewelry'); // 'jewelry' or 'style'
  const [photo, setPhoto] = useState(null);
  const [status, setStatus] = useState('');
  const [resultDataUrl, setResultDataUrl] = useState('');
  // Persist original upload in case state resets (e.g., retry edge cases)
  const [photoDataUrl, setPhotoDataUrl] = useState(() =>
    sessionStorage.getItem('tryon_photo_data_url') || '',
  );
  const [photoMeta, setPhotoMeta] = useState(() => {
    try {
      const raw = sessionStorage.getItem('tryon_photo_meta');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [prompt, setPrompt] = useState(
    localStorage.getItem('tryon_prompt') || '',
  );
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [showDebug, setShowDebug] = useState(false);
  const [lastPromptXml, setLastPromptXml] = useState('');
  const [health, setHealth] = useState(null);
  const [tweaks, setTweaks] = useState(() => new Set());
  const [jobId, setJobId] = useState(null);
  const lastSnapshotRef = useRef(null);
  const [viewer, setViewer] = useState(null); // { url, title }
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [apiKey, setApiKey] = useState(() => getStoredApiKey());
  const [showSettings, setShowSettings] = useState(false);
  const [tempApiKey, setTempApiKey] = useState('');
  const photoInputRef = useRef(null);
  const jewelryTabRef = useRef(null);
  const stylesTabRef = useRef(null);
  const generateBtnRef = useRef(null);

  // Compute chosen catalog items early, since validation depends on it
  const chosen = useMemo(
    () => catalog.filter((x) => selected.has(x.id || x.desc || x.name)),
    [catalog, selected],
  );

  // Helpers declared early to satisfy lint "no-use-before-define"
  const nudgeOnce = (el) => {
    if (!el) return;
    el.classList.remove('pop-once');
    // force reflow to restart animation if class exists
    void el.offsetWidth;
    el.classList.add('pop-once');
    setTimeout(() => el.classList.remove('pop-once'), 550);
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  // Validation framework: extensible rule set
  const validationRules = useMemo(
    () => [
      {
        id: 'photo',
        message: 'Upload a photo',
        applies: () => !photo && !photoDataUrl,
        nudge: () => {},
      },
      {
        id: 'jewelrySelection',
        message: 'Select at least one jewelry item or add instructions',
        applies: () =>
          catalogMode === 'jewelry' && !prompt.trim() && chosen.length === 0,
        nudge: () => {
          if (jewelryTabRef.current) nudgeOnce(jewelryTabRef.current);
          if (stylesTabRef.current) nudgeOnce(stylesTabRef.current);
        },
      },
      {
        id: 'styleSelection',
        message: 'Select a style or add instructions',
        applies: () =>
          catalogMode === 'style' && !prompt.trim() && !selectedStyle,
        nudge: () => {
          if (stylesTabRef.current) nudgeOnce(stylesTabRef.current);
          if (jewelryTabRef.current) nudgeOnce(jewelryTabRef.current);
        },
      },
    ],
    [photo, photoDataUrl, catalogMode, prompt, chosen.length, selectedStyle],
  );

  const runValidation = () => {
    const errors = validationRules.filter((r) => r.applies());
    return {
      ok: errors.length === 0,
      errors,
      message: errors.map((e) => e.message).join(' · '),
    };
  };

  useEffect(() => {
    const headers = apiKey ? { 'X-API-Key': apiKey } : {};
    fetch(`${API_BASE}/health`, { headers })
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => {});
    fetch(`${API_BASE}/catalog`, { headers })
      .then((r) => r.json())
      .then((j) => setCatalog(j.items || []))
      .catch(() => {});
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem('tryon_prompt', prompt);
  }, [prompt]);

  // moved earlier

  const onPickPhoto = (e) => {
    const f = e.target.files?.[0];
    if (f && f.type.startsWith('image/')) {
      setPhoto(Object.assign(f, { previewUrl: URL.createObjectURL(f) }));
      setResultDataUrl('');
      // Read and persist as data URL for robust retry without re-upload
      try {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          setPhotoDataUrl(dataUrl);
          setPhotoMeta({ name: f.name || 'photo.jpg', type: f.type || 'image/jpeg' });
          sessionStorage.setItem('tryon_photo_data_url', dataUrl);
          sessionStorage.setItem(
            'tryon_photo_meta',
            JSON.stringify({ name: f.name || 'photo.jpg', type: f.type || 'image/jpeg' }),
          );
        };
        reader.readAsDataURL(f);
      } catch {}
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setResultDataUrl('');
    setPhotoDataUrl('');
    setPhotoMeta(null);
    try {
      sessionStorage.removeItem('tryon_photo_data_url');
      sessionStorage.removeItem('tryon_photo_meta');
    } catch {}
  };

  const toggle = (id) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };

  const removeItem = async (id) => {
    if (!confirm('Remove this catalog item? This action cannot be undone.'))
      return;
    try {
      const r = await fetch(`${API_BASE}/catalog/${id}`, { method: 'DELETE' });
      const j = await r.json();
      if (!r.ok || !j?.ok) throw new Error(j?.error || 'delete failed');
      setCatalog(catalog.filter((it) => it.id !== id));
      setSelected((prev) => {
        const s = new Set(prev);
        s.delete(id);
        return s;
      });
      showToast('Item removed');
    } catch (e) {
      showToast('Failed to remove: ' + (e?.message || e));
    }
  };

  // Video job helpers removed per request

  const buildPrompt = () => {
    const chips = Array.from(tweaks);
    const chipText = chips.length ? ` ${chips.join('. ')}` : '';
    const stylePrompt = selectedStyle ? ` ${selectedStyle.prompt}` : '';
    return (prompt || '') + chipText + stylePrompt;
  };

  const doGenerate = async (opts = {}) => {
    if (busy) return;
    const v = runValidation();
    if (!v.ok) {
      v.errors.forEach((e) => e.nudge?.());
      if (v.message) showToast(v.message);
      return;
    }
    if (photo && photo.size < 20_000)
      showToast('Photo seems very small; results may fail.');
    // Clear previous result to avoid showing stale image when retrying
    setResultDataUrl('');
    setStatus('Generating…');
    setBusy(true);
    try {
      // Reconstruct photo from persisted data if state was lost
      let fileToSend = photo;
      if (!fileToSend && photoDataUrl) {
        try {
          const arr = photoDataUrl.split(',');
          const mime = (arr[0].match(/:(.*?);/)?.[1]) || photoMeta?.type || 'image/jpeg';
          const bstr = atob(arr[1] || '');
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) u8arr[n] = bstr.charCodeAt(n);
          const blob = new Blob([u8arr], { type: mime });
          fileToSend = new File([blob], photoMeta?.name || 'photo.jpg', { type: mime });
          // Also hydrate React state for subsequent retries in-session
          setPhoto(Object.assign(fileToSend, { previewUrl: URL.createObjectURL(fileToSend) }));
        } catch {}
      }

      const fd = new FormData();
      if (fileToSend) fd.append('photo', fileToSend, fileToSend.name || 'photo.jpg');

      if (catalogMode === 'jewelry') {
        fd.append(
          'selections',
          JSON.stringify(
            chosen.map((x) => ({ id: x.id, name: x.name, desc: x.desc })),
          ),
        );
      } else {
        // For style mode, we send an empty selection but the style is in the prompt
        fd.append('selections', JSON.stringify([]));
      }

      fd.append('prompt', opts.promptOverride ?? buildPrompt());
      fd.append('mode', catalogMode); // Send the mode so backend can handle differently if needed

      const dbg = showDebug ? '?debug=1' : '';
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort('timeout'), 120000);
      const headers = { Accept: 'application/json' };
      if (apiKey) headers['X-API-Key'] = apiKey;
      const resp = await fetch(`${API_BASE}/tryon${dbg}`, {
        method: 'POST',
        body: fd,
        headers,
        signal: ctrl.signal,
      });
      clearTimeout(timeout);
      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      const isJson = ct.includes('application/json');
      const body = isJson ? await resp.json() : await resp.text();
      if (!resp.ok) {
        const reason = body?.reason || '';
        const code = body?.code || '';
        if (code === 'missing_api_key') {
          setStatus('API key required');
          showToast('Please add your Gemini API key in Settings');
          setShowSettings(true);
          return;
        }
        if (String(reason).toUpperCase().includes('PROHIBITED'))
          setStatus(
            'Blocked by model safety filters. Try rephrasing the prompt.',
          );
        else setStatus('Error: ' + (body?.error || 'request failed'));
        if (body?.debug?.promptXml) setLastPromptXml(body.debug.promptXml);
        setJobId(body?.jobId || null);
        return;
      }
      const dataUrl = body?.imageDataUrl || '';
      if (!dataUrl) throw new Error('Invalid response: missing imageDataUrl');
      if (body?.debug?.promptXml) setLastPromptXml(body.debug.promptXml);
      setResultDataUrl(dataUrl);
      setJobId(body?.jobId || null);
      lastSnapshotRef.current = body?.snapshot || null;
      setStatus('Done');
    } catch (e) {
      if (e?.name === 'AbortError' || e === 'timeout')
        setStatus('Timed out. Please try again.');
      else setStatus('Error: ' + (e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const toggleTweak = (t) => {
    const s = new Set(tweaks);
    s.has(t) ? s.delete(t) : s.add(t);
    setTweaks(s);
  };

  const clearTweaks = () => setTweaks(new Set());

  const retrySame = () => doGenerate({});

  // Video generation removed per request

  // Video progress & history removed per request

  const handleDownload = async () => {
    try {
      const { downloadOrShareImage } = await import('./lib/download.js');
      await downloadOrShareImage({
        url: resultDataUrl,
        filename: `tryon-${jobId || 'preview'}.png`,
        title: 'My Jewelry Try-On',
        text: 'Check out my AI-generated jewelry try-on!',
        preferShare: false,
      });
    } catch (e) {
      try { window.open(resultDataUrl, '_blank'); } catch {}
    }
  };

  const handleShare = async () => {
    if (navigator.share && resultDataUrl) {
      try {
        const arr = resultDataUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });

        const file = new File([blob], `tryon-${jobId || 'preview'}.png`, {
          type: mime,
        });

        await navigator.share({
          title: 'My Jewelry Try-On',
          text: 'Check out my AI-generated jewelry try-on!',
          files: [file],
        });
      } catch (err) {
        // Fallback to copying the image
        showToast('Share not available, opening image instead');
        window.open(resultDataUrl, '_blank');
      }
    } else {
      // Fallback for browsers without share API
      window.open(resultDataUrl, '_blank');
    }
  };

  // Check if button should be enabled (green)
  const isReadyToGenerate =
    (photo || photoDataUrl) &&
    ((catalogMode === 'jewelry' && chosen.length > 0) ||
      (catalogMode === 'style' && selectedStyle) ||
      prompt.trim());
  const currentValidation = runValidation();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-4 sm:py-6 pb-20 max-w-7xl">
        {/* Toast Notification */}
        {toast && (
          <div className="fixed top-4 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-50 bg-neutral-900 border border-border text-white px-4 py-2 rounded-lg shadow-lg max-w-sm">
            {toast}
          </div>
        )}

        {/* Header */}
        <header className="mb-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="subtle-accent">
                <h1 className="text-2xl sm:text-3xl font-bold text-white">
                  Jewelry Try‑On
                </h1>
              </div>
              <p className="text-sm sm:text-base text-muted mt-1.5">
                Upload a photo, pick items, generate a preview.
              </p>
            </div>
            <button
              onClick={() => { setTempApiKey(apiKey); setShowSettings(true); }}
              className={`p-2 rounded-lg transition-colors ${
                apiKey
                  ? 'bg-green-600/20 text-green-400 hover:bg-green-600/30 border border-green-600/40'
                  : 'bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600/30 border border-yellow-600/40'
              }`}
              title={apiKey ? 'API Key configured' : 'Add API Key'}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm mt-3">
            <span
              className={`px-2 py-1 rounded-full ${
                health?.ok && (apiKey || !health?.needsApiKey)
                  ? 'bg-green-600/20 text-green-400 border border-green-600/40'
                  : 'bg-yellow-600/20 text-yellow-400 border border-yellow-600/40'
              }`}
            >
              {health?.ok && (apiKey || !health?.needsApiKey) ? '✓ Ready' : health?.needsApiKey ? '⚠ Add API Key' : 'Checking…'}
            </span>
            {health?.model && (
              <span className="text-muted">Model: {health.model}</span>
            )}
            {apiKey && (
              <span className="text-green-400/60">🔑 Using your API key</span>
            )}
          </div>
        </header>

        {/* Main Content Grid */}
        <main className="grid grid-cols-1 lg:[grid-template-columns:420px_1fr] gap-4 lg:gap-6">
          {/* Photo Upload Section */}
          <section className="card lg:sticky lg:top-4 self-start">
            <h2 className="section-title mb-3">Your Photo</h2>
            {!photo ? (
              <div className="space-y-3">
                <input
                  ref={photoInputRef}
                  className="hidden"
                  type="file"
                  accept="image/*"
                  onChange={onPickPhoto}
                  id="photo-upload"
                />
                <div
                  role="button"
                  onClick={() => {
                    if (photoInputRef.current) {
                      photoInputRef.current.value = '';
                      photoInputRef.current.click();
                    }
                  }}
                  className="border-2 border-dashed border-neutral-700 rounded-lg p-6 sm:p-8 text-center hover:border-neutral-600 cursor-pointer transition-colors"
                >
                  <svg
                    className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 text-neutral-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                  <p className="text-sm sm:text-base text-white mb-1">
                    Upload a photo
                  </p>
                  <p className="text-xs sm:text-sm text-muted">
                    Add a well-lit portrait
                  </p>
                  <span className="inline-flex mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors">
                    Choose File
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-lg border border-border overflow-hidden group">
                  <ProgressiveImage
                    className="block w-full h-48 sm:h-56 object-cover cursor-zoom-in"
                    onClick={() =>
                      setViewer({
                        url: photo.previewUrl,
                        title: 'Uploaded photo',
                      })
                    }
                    src={photo.previewUrl}
                    alt="Uploaded photo preview"
                    lazyLoad={false}
                  />
                  <button
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-600/90 hover:bg-red-600 backdrop-blur-sm flex items-center justify-center transition-colors"
                    onClick={removePhoto}
                    title="Remove photo"
                  >
                    <svg
                      className="w-4 h-4 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onPickPhoto}
                    className="hidden"
                    id="replace-photo"
                  />
                  <label
                    htmlFor="replace-photo"
                    className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-black/50 hover:bg-black/70 backdrop-blur cursor-pointer transition-all"
                    title="Replace photo"
                  >
                    <svg
                      className="w-4 h-4 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    className="btn btn-sm"
                    onClick={() =>
                      setViewer({
                        url: photo.previewUrl,
                        title: 'Uploaded photo',
                      })
                    }
                  >
                    View Full Size
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Catalog Section */}
          <section className="card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
              <h2 className="section-title">Catalog</h2>
              <div className="flex items-center gap-2">
                <button
                  ref={jewelryTabRef}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    catalogMode === 'jewelry'
                      ? 'bg-blue-600 text-white'
                      : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
                  }`}
                  onClick={() => setCatalogMode('jewelry')}
                >
                  Jewelry
                </button>
                <button
                  ref={stylesTabRef}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    catalogMode === 'style'
                      ? 'bg-purple-600 text-white'
                      : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
                  }`}
                  onClick={() => setCatalogMode('style')}
                >
                  Styles
                </button>
                <span className="text-xs sm:text-sm text-muted hidden sm:inline">
                  {catalogMode === 'jewelry'
                    ? `Selected: ${chosen.length}`
                    : selectedStyle
                      ? '1 style'
                      : 'No style'}
                </span>
              </div>
            </div>

            <div className="lg:max-h-[70vh] lg:overflow-auto pr-1 scrollbar-thin">
              {catalogMode === 'jewelry' && chosen.length > 0 && (
                <div className="p-2 rounded-lg bg-green-900/20 border border-green-600/30 mb-3">
                  <div className="text-xs text-green-400 mb-1">
                    Selected items:
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {chosen.map((item) => (
                      <span
                        key={item.id}
                        className="text-xs px-2 py-0.5 rounded-full bg-green-600/20 text-green-300 border border-green-600/40"
                      >
                        {item.name || item.desc || 'Item'}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {catalogMode === 'style' && selectedStyle && (
                <div className="p-2 rounded-lg bg-purple-900/20 border border-purple-600/30 mb-3">
                  <div className="text-xs text-purple-400 mb-1">
                    Selected style:
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{selectedStyle.icon}</span>
                    <div>
                      <div className="text-sm text-purple-300 font-medium">
                        {selectedStyle.name}
                      </div>
                      <div className="text-xs text-purple-400">
                        {selectedStyle.desc}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Jewelry Catalog */}
              {catalogMode === 'jewelry' && (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3">
                  {catalog.map((it) => (
                    <div
                      key={it.id}
                      className={`relative aspect-square rounded-lg overflow-hidden cursor-pointer transition-all ${
                        selected.has(it.id || it.desc || it.name)
                          ? 'ring-2 ring-green-500 shadow-lg shadow-green-500/20'
                          : 'ring-1 ring-border hover:ring-2 hover:ring-blue-500/50'
                      }`}
                      onClick={() => toggle(it.id || it.desc || it.name)}
                    >
                      {it.url ? (
                        <img
                          className="w-full h-full object-cover"
                          src={it.url}
                          alt={it.name || 'Catalog item'}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="w-full h-full bg-neutral-800 flex items-center justify-center">
                          <span className="text-2xl text-mute">•</span>
                        </div>
                      )}

                      {/* Text overlay */}
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-1 sm:p-2">
                        <div className="text-xs font-medium text-white truncate">
                          {it.name || it.desc || 'Item'}
                        </div>
                      </div>

                      {/* Top controls bar */}
                      <div className="absolute top-1 left-1 right-1 flex justify-between items-center">
                        {/* Remove button - left */}
                        <button
                          title="Remove from catalog"
                          className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-red-600/80 hover:bg-red-600 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeItem(it.id);
                          }}
                        >
                          <svg
                            className="w-3 h-3 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>

                        {/* Right side controls */}
                        <div className="flex items-center gap-1">
                          {/* View full button */}
                          {it.url && (
                            <button
                              className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center opacity-100 sm:opacity-0 sm:hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                setViewer({
                                  url: it.url,
                                  title: it.name || 'Item',
                                });
                              }}
                              title="View full size"
                            >
                              <svg
                                className="w-4 h-4 text-white"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                              </svg>
                            </button>
                          )}

                          {/* Selected label - right (no layout shift) */}
                          {selected.has(it.id || it.desc || it.name) && (
                            <div className="pointer-events-none select-none absolute right-1.5 top-1/2 -translate-y-1/2">
                              <span className="text-[10px] sm:text-xs px-1.5 py-0.5 rounded-full bg-green-600/90 text-white shadow">
                                Selected
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {catalogMode === 'jewelry' && (
                    <AddItemCard
                      onUploaded={(item) => setCatalog([item, ...catalog])}
                    />
                  )}
                </div>
              )}

              {/* Style Catalog */}
              {catalogMode === 'style' && (
                <div className="overflow-x-auto overflow-y-visible -mr-4 pr-4">
                  <div className="grid grid-flow-col auto-cols-max grid-rows-2 gap-2 sm:gap-3 py-1">
                    {STYLE_CATALOG.map((style) => (
                      <div
                        key={style.id}
                        className={`w-28 sm:w-32 relative rounded-lg p-3 sm:p-4 cursor-pointer transition-all border-2 ${
                          selectedStyle?.id === style.id
                            ? 'border-purple-500 bg-purple-900/20 shadow-lg shadow-purple-500/20'
                            : 'border-neutral-700 hover:border-purple-400 bg-neutral-900/50 hover:bg-neutral-800/50'
                        }`}
                        onClick={() =>
                          setSelectedStyle(
                            selectedStyle?.id === style.id ? null : style,
                          )
                        }
                      >
                        <div
                          className={`absolute inset-0 bg-gradient-to-br ${style.color} opacity-10 rounded-lg`}
                        ></div>
                        <div className="relative space-y-1 sm:space-y-2">
                          <div className="text-2xl sm:text-3xl text-center">
                            {style.icon}
                          </div>
                          <div className="text-xs sm:text-sm font-medium text-center">
                            {style.name}
                          </div>
                          <div className="text-xs text-muted text-center line-clamp-2 hidden sm:block">
                            {style.desc}
                          </div>
                        </div>
                        {selectedStyle?.id === style.id && (
                          <div className="pointer-events-none select-none absolute right-1.5 top-1/2 -translate-y-1/2">
                            <span className="text-[10px] sm:text-xs px-1.5 py-0.5 rounded-full bg-purple-600/90 text-white shadow">
                              Selected
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </main>

        {/* Result Display Section */}
        {(resultDataUrl || busy) && (
          <section className="card mt-4">
            <div className="text-sm text-muted mb-3">{status}</div>
            {busy && (
              <div className="relative rounded-lg border border-border overflow-hidden">
                <img
                  src={resultDataUrl || photo?.previewUrl}
                  alt="Generating preview"
                  className="block w-full max-h-72 object-cover blur-sm opacity-60"
                />
                <div className="absolute inset-0 grid place-items-center">
                  <div className="bg-black/60 px-6 py-3 rounded-full">
                    <span className="text-white font-medium">
                      Generating...
                    </span>
                  </div>
                </div>
              </div>
            )}
            {resultDataUrl && !busy && (
              <div className="space-y-3">
                <div className="relative rounded-lg border border-border overflow-hidden">
                  <img
                    className="block w-full"
                    src={resultDataUrl}
                    alt="AI-generated preview"
                  />
                  <div className="absolute top-2 right-2 bg-black/50 backdrop-blur px-2 py-1 rounded-lg text-xs text-white">
                    AI Generated
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2">
                  <button className="btn" onClick={retrySame} disabled={busy}>
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    Retry
                  </button>
                  <button className="btn" onClick={handleDownload}>
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                    Download
                  </button>
                  <button className="btn" onClick={handleShare}>
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 12L18 6M8 12l10 6"
                      />
                      <circle
                        cx="18"
                        cy="6"
                        r="2"
                        fill="currentColor"
                        stroke="none"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r="2"
                        fill="currentColor"
                        stroke="none"
                      />
                      <circle
                        cx="8"
                        cy="12"
                        r="2"
                        fill="currentColor"
                        stroke="none"
                      />
                    </svg>
                    Share
                  </button>
                  {/* 'Turn Into Video' button removed per request */}
                </div>

                {/* Video preview panel removed per request */}
              </div>
            )}
            {showDebug && lastPromptXml && !busy && (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-mute">
                  Show request prompt XML
                </summary>
                <pre className="mt-2 p-3 bg-neutral-900 rounded-lg border border-border whitespace-pre-wrap break-words text-xs max-h-64 overflow-auto">
                  {lastPromptXml}
                </pre>
                <button
                  className="btn mt-2"
                  onClick={() => {
                    navigator.clipboard?.writeText(lastPromptXml);
                    showToast('Prompt copied');
                  }}
                >
                  Copy Prompt
                </button>
              </details>
            )}
          </section>
        )}

        {/* Video History removed per request */}

        {/* Generate Section */}
        <div className="mt-6 space-y-3">
          {/* Advanced Options - Subtle collapsed */}
          <details className="group">
            <summary className="cursor-pointer text-xs text-neutral-500 hover:text-neutral-400 transition-colors inline-flex items-center gap-1">
              <svg
                className="w-3 h-3 transition-transform group-open:rotate-90"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
              Advanced options
            </summary>
            <div className="mt-3 p-3 bg-neutral-900/50 rounded-lg border border-neutral-800 space-y-3">
              <textarea
                rows={2}
                className="w-full rounded-md border border-neutral-700 bg-neutral-800 p-2 text-sm placeholder-neutral-500 focus:border-neutral-600 focus:outline-none"
                placeholder="Optional: extra instructions"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Smaller item size',
                  'Place a bit higher',
                  'Match lighting and shadows',
                  'Avoid overlapping hair',
                ].map((t) => (
                  <button
                    key={t}
                    className={`text-xs px-2 py-1 rounded-md transition-colors ${
                      tweaks.has(t)
                        ? 'bg-blue-600/80 text-white'
                        : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
                    }`}
                    onClick={() => toggleTweak(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {tweaks.size > 0 && (
                <button
                  className="text-xs text-neutral-500 hover:text-neutral-400 transition-colors"
                  onClick={clearTweaks}
                >
                  Clear tweaks
                </button>
              )}
              <label className="text-xs flex items-center gap-1.5 text-neutral-500">
                <input
                  type="checkbox"
                  checked={showDebug}
                  onChange={(e) => setShowDebug(e.target.checked)}
                  className="w-3 h-3 rounded border-neutral-700"
                />
                Debug mode
              </label>
            </div>
          </details>

          {/* Main Generate Button - Responsive */}
          <div className="relative group">
            <button
              ref={generateBtnRef}
              aria-disabled={!isReadyToGenerate || busy}
              className={`w-full py-4 sm:py-5 px-6 sm:px-8 text-base sm:text-lg font-semibold rounded-lg transition-all ${
                isReadyToGenerate
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-lg'
                  : 'bg-neutral-800 text-neutral-300 cursor-not-allowed'
              }`}
              onClick={() => {
                const v = runValidation();
                if (!v.ok) {
                  // Nudge relevant tabs/buttons
                  v.errors.forEach((e) => e.nudge?.());
                  // Also toast once for immediate feedback
                  if (v.message) showToast(v.message);
                  return;
                }
                doGenerate({});
              }}
              disabled={busy}
            >
              {busy ? (
                <span className="flex items-center justify-center gap-2 sm:gap-3">
                  <svg
                    className="animate-spin h-5 w-5 sm:h-6 sm:w-6"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span>Generating...</span>
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  {catalogMode === 'style'
                    ? selectedStyle
                      ? `Apply “${selectedStyle.name}” Style`
                      : 'Apply Style'
                    : chosen.length > 0
                      ? 'Try On Selected Jewelry'
                      : 'Generate Preview'}
                  {isReadyToGenerate && (
                    <svg
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  )}
                </span>
              )}
            </button>
            {!isReadyToGenerate && !busy && (
              <div className="hint-tooltip hidden group-hover:block">
                {currentValidation.message ||
                  'Upload a photo and choose options'}
              </div>
            )}
          </div>
        </div>

        {/* Video progress panel below the Generate button removed by request */}
      </div>

      {/* Full Size Image Viewer */}
      {viewer && (
        <div
          role="dialog"
          aria-label={viewer.title || 'Item image'}
          className="fixed inset-0 z-50 bg-black/80 grid place-items-center p-4"
          onClick={() => setViewer(null)}
        >
          <div
            className="relative max-w-5xl max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={viewer.url}
              alt={viewer.title || 'Item image'}
              className="max-w-full max-h-[85vh] rounded-xl border border-border object-contain"
            />
            <button
              className="absolute top-2 right-2 px-3 py-1.5 bg-black/60 hover:bg-black/80 text-white text-sm rounded-lg transition-colors"
              onClick={() => setViewer(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Video Presets Panel removed per request */}

      {/* Settings Modal */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 bg-black/80 grid place-items-center p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Settings</h3>
              <button
                onClick={() => setShowSettings(false)}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-2">
                  Gemini API Key
                </label>
                <input
                  type="password"
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  placeholder="Enter your Gemini API key"
                  className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:border-blue-500 focus:outline-none"
                />
                <p className="mt-2 text-xs text-neutral-500">
                  Get your free API key from{' '}
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:underline"
                  >
                    Google AI Studio
                  </a>
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setStoredApiKey(tempApiKey);
                    setApiKey(tempApiKey);
                    setShowSettings(false);
                    showToast(tempApiKey ? 'API key saved!' : 'API key cleared');
                  }}
                  className="flex-1 py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                >
                  Save
                </button>
                {apiKey && (
                  <button
                    onClick={() => {
                      clearStoredApiKey();
                      setApiKey('');
                      setTempApiKey('');
                      setShowSettings(false);
                      showToast('API key removed');
                    }}
                    className="py-2 px-4 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-600/40 rounded-lg font-medium transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-neutral-800">
                <p className="text-xs text-neutral-500">
                  Your API key is stored locally in your browser and never sent to our servers.
                  It's only used to communicate directly with Google's Gemini API.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddItemCard({ onUploaded }) {
  const [showForm, setShowForm] = useState(false);
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef(null);

  const onPick = (e) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      setShowForm(true);
    }
  };

  const onUpload = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('item_file', file, file.name || 'item.jpg');
      fd.append('name', (desc || 'Item').slice(0, 64));
      fd.append('desc', desc);
      const r = await fetch(`${API_BASE}/catalog/upload`, {
        method: 'POST',
        body: fd,
      });
      const j = await r.json();
      if (!r.ok || !j?.ok) throw new Error(j?.error || 'upload failed');
      onUploaded?.(j.item);
      setDesc('');
      setFile(null);
      setShowForm(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (e) {
      alert('Upload failed: ' + (e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const onCancel = () => {
    setDesc('');
    setFile(null);
    setShowForm(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (showForm && file) {
    return (
      <div className="col-span-full p-3 rounded-lg border border-dashed border-border bg-neutral-900/50 space-y-3">
        <div className="flex items-start gap-3">
          {file && (
            <div className="w-16 h-16 rounded-lg border border-border overflow-hidden bg-neutral-800 shrink-0">
              <img
                src={URL.createObjectURL(file)}
                alt="Preview"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1 space-y-2">
            <input
              className="w-full rounded-lg border border-border bg-neutral-900 p-2 text-sm"
              type="text"
              placeholder="Describe this jewelry item..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              autoFocus
            />
            <div className="flex gap-2">
              <button
                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg transition-colors"
                onClick={onUpload}
                disabled={!file || busy}
              >
                {busy ? 'Adding…' : 'Add to Catalog'}
              </button>
              <button
                className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-white text-xs rounded-lg transition-colors"
                onClick={onCancel}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={onPick}
        className="hidden"
        id="add-item-input"
      />
      <label
        htmlFor="add-item-input"
        className="aspect-square flex items-center justify-center gap-2 rounded-lg border border-dashed border-border hover:border-blue-600/50 hover:bg-neutral-900/50 cursor-pointer transition-all"
      >
        <div className="text-center">
          <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-600 flex items-center justify-center mx-auto mb-1">
            <svg
              className="w-4 h-4 text-blue-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
          </div>
          <span className="text-xs">Add</span>
        </div>
      </label>
    </>
  );
}
