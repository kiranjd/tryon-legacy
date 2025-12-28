import React from 'react';
import assets from '../assets/index.js';
import StylePicker, { STYLES } from '../components/StylePicker.jsx';
// Sticky CTA implemented inline; legacy GenerateCTA not used here
import ResultCompare from '../components/ResultCompare.jsx';
import { useStudio } from '../lib/useStudio.js';
import { track } from '../lib/analytics.js';
import SelectedPhotoStrip from '../components/SelectedPhotoStrip.jsx';
import SelectedStyleStrip from '../components/SelectedStyleStrip.jsx';
import HeroMosaic from '../components/HeroMosaic.jsx';

export default function StyleStudioPage() {
  const studio = useStudio();
  // Track whether the All styles modal is open to hide floating CTAs
  const [stylesModalOpen, setStylesModalOpen] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [showCompareHandle, setShowCompareHandle] = React.useState(false);
  const resultSectionRef = React.useRef(null);
  const resultCardRef = React.useRef(null);
  const preScrollRef = React.useRef(false);
  const [focusedStyleId, setFocusedStyleId] = React.useState('');
  // Removed floating CTA pulse text/animation
  const [coachmark, setCoachmark] = React.useState(false);
  // Briefly highlight the style picker when navigating back from result
  const [nudgeStyles, setNudgeStyles] = React.useState(false);
  const openPickerRef = React.useRef(null);
  const hiddenFileInputRef = React.useRef(null);
  const resultHeadingRef = React.useRef(null);
  const [naturalSize, setNaturalSize] = React.useState('');
  // Result entrance + reveal sequence state
  const [textsVisible, setTextsVisible] = React.useState(false);
  const [revealActive, setRevealActive] = React.useState(false);
  const SCROLL_TOP_OFFSET = 96; // desired px from viewport top for the card
  const REVEAL_DELAY_MS = 420;
  const REVEAL_DURATION_MS = 900;
  const [overlayVisible, setOverlayVisible] = React.useState(false);

  // Close compare/fullscreen UI when changing flows so state doesn't leak
  const resetComparisonUI = React.useCallback(() => {
    try {
      setShowCompareHandle(false);
      setRevealActive(false);
      setIsFullscreen(false);
    } catch {}
  }, []);

  React.useEffect(() => {
    track('view_landing');
  }, []);

  const onPick = (file, src) => {
    // If compare/fullscreen was open, reset before switching photos
    resetComparisonUI();
    studio.onImageSelected(file, src);
    track('upload_done', { size: file?.size, mime: file?.type });
    track('photo_selected', {
      size: file?.size,
      mime: file?.type,
      exif_rotation: false,
    });
    // Auto-scroll to styles and show a one-time coachmark
    try {
      const seen = localStorage.getItem('coachmarkSeen');
      const section = document.getElementById('style-picker');
      // Center the style picker in the viewport after upload so
      // the user immediately focuses on choosing a style
      section?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (!seen) {
        setCoachmark(true);
        setTimeout(() => {
          setCoachmark(false);
          try {
            localStorage.setItem('coachmarkSeen', 'true');
          } catch {}
        }, 2500);
      }
    } catch {}
  };

  const onStylePick = (styleId) => {
    // Changing styles should close any active comparator
    resetComparisonUI();
    studio.onStyleSelected(styleId);
    track('style_select', { styleId, hasPhoto: Boolean(studio.state.src) });
    // No pulse text/animation on CTA when selecting a style without a photo
  };

  const scrollToResultAnchor = (offset = 200) => {
    try {
      const el = resultSectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const top = window.scrollY + rect.top - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      preScrollRef.current = true;
    } catch {}
  };

  const onGenerate = async () => {
    track('generate_start', { styleId: studio.state.style });
    // Start with compare/fullscreen closed for a clean reveal
    resetComparisonUI();
    // Pre-scroll immediately to minimize jump when result mounts
    scrollToResultAnchor(220);
    await studio.generate();
  };

  const onRetry = async () => {
    track('retry_clicked', { style: studio.state.style });
    scrollToResultAnchor(220);
    await studio.generate();
  };

  const onShare = async () => {
    if (studio.state.key !== 'result') return;
    const url = studio.state.resultUrl;
    const styleLabel =
      STYLES.find((s) => s.id === studio.state.style)?.label || 'Styled';
    const pageUrl =
      (typeof window !== 'undefined' ? window.location.origin : '') + '/tryon';
    const caption = `Made with ${styleLabel} on TryOn — ${pageUrl}`;
    // Follow existing share API: open system share sheet when available
    if (navigator.share) {
      navigator
        .share({ title: 'Share your result', text: caption, url })
        .catch(() => {});
    }
    const title = 'My styled image';
    const text = 'Check out my styled image!';

    // Prefer sharing the actual image file when supported (Web Share Level 2)
    try {
      if (url && navigator.share) {
        // Attempt to create a File from the result URL (data:, blob:, or http(s):)
        try {
          const res = await fetch(url, { mode: 'cors' });
          const blob = await res.blob();
          const mime = blob.type || 'image/png';
          const ext = mime.includes('jpeg')
            ? 'jpg'
            : mime.split('/')[1] || 'png';
          const filename = `styled-image.${ext}`;
          const file = new File([blob], filename, { type: mime });
          const shareData = { title, text, files: [file] };
          if (
            typeof navigator.canShare === 'function' &&
            navigator.canShare(shareData)
          ) {
            await navigator.share(shareData);
            return;
          }
        } catch {
          // If fetching/creating a file fails, fall through to URL/text share
        }

        // Fallback: share URL (when http/https) or just text
        const isHttp = typeof url === 'string' && /^https?:/i.test(url);
        const payload = isHttp ? { title, text, url } : { title, text };
        try {
          await navigator.share(payload);
          return;
        } catch {
          // Ignore and continue to final no-op
        }
      }
    } catch {
      // Swallow errors to avoid disrupting UX
    }

    // No supported share path; intentionally no further fallback
  };

  // Wire CTA to a simple hidden file input
  React.useEffect(() => {
    openPickerRef.current = () => {
      try {
        if (hiddenFileInputRef.current) {
          hiddenFileInputRef.current.value = '';
          hiddenFileInputRef.current.click();
        }
      } catch {}
    };
  }, []);

  // Auto-scroll to the generation/result section once generation starts
  React.useEffect(() => {
    if (studio.state.key === 'generating') {
      // Defer slightly to ensure the card is in the DOM, then aim the card
      const id = setTimeout(() => {
        try {
          const el =
            resultCardRef.current ||
            document.querySelector('[data-result-card="true"]');
          if (el) {
            const rect = el.getBoundingClientRect();
            // Place the card near the top with breathing space below for sticky elements
            const target = window.scrollY + rect.top - SCROLL_TOP_OFFSET;
            window.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
          } else if (!preScrollRef.current) {
            // Fallback to anchor if card not yet present
            const anchor = resultSectionRef.current;
            if (anchor) {
              const rect = anchor.getBoundingClientRect();
              const top = window.scrollY + rect.top - 220;
              window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
            }
          }
        } catch {}
        preScrollRef.current = false;
      }, 60);
      return () => clearTimeout(id);
    }
  }, [studio.state.key]);

  // While generating, show overlay + blurred source
  React.useEffect(() => {
    if (studio.state.key === 'generating') {
      setOverlayVisible(true);
      // Hide any result texts/pills/icons while generating a new image
      setTextsVisible(false);
      // Ensure compare handle isn't visible during generation
      setShowCompareHandle(false);
    }
  }, [studio.state.key]);

  // Ensure any overlays are cleared when an error occurs
  React.useEffect(() => {
    if (studio.state.key === 'error') {
      setOverlayVisible(false);
      setTextsVisible(false);
      setShowCompareHandle(false);
      setIsFullscreen(false);
    }
  }, [studio.state.key]);

  // Ensure texts are hidden before first paint when switching to result
  React.useLayoutEffect(() => {
    if (studio.state.key === 'result') {
      setTextsVisible(false);
    }
  }, [studio.state.key]);

  // No additional scroll when result arrives; we already aligned during generating

  // Orchestrate the shared transition from generating -> result
  React.useEffect(() => {
    if (studio.state.key !== 'result' || !studio.state.resultUrl) return;
    // Start with texts hidden
    setTextsVisible(false);
    // Show comparator immediately (with before fully visible) to avoid flashing the after image
    setRevealActive(true);
    // Fade out overlay; comparator will handle reveal
    setOverlayVisible(false);
    // no scale transition
    return () => {};
  }, [studio.state.key, studio.state.resultUrl]);

  // When leaving the result view (e.g., Try another), close compare/fullscreen
  React.useEffect(() => {
    if (studio.state.key !== 'result') {
      setShowCompareHandle(false);
      setIsFullscreen(false);
    }
  }, [studio.state.key]);

  // Clear any highlight when generation begins
  React.useEffect(() => {
    if (studio.state.key === 'generating') setNudgeStyles(false);
  }, [studio.state.key]);

  // Focus management once texts become visible (prevents scroll jitter)
  React.useEffect(() => {
    if (textsVisible) {
      try {
        if (resultHeadingRef.current?.focus) {
          try {
            resultHeadingRef.current.focus({ preventScroll: true });
          } catch {
            resultHeadingRef.current.focus();
          }
        }
      } catch {}
    }
  }, [textsVisible]);

  // Keyboard shortcuts
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'g' && studio.canGenerate) onGenerate();
      if (e.key === 'r' && studio.state.key === 'result') onRetry();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [studio.state, studio.canGenerate]);

  // Show result analytics and compute natural size
  React.useEffect(() => {
    if (studio.state.key !== 'result' || !studio.state.resultUrl) return;
    track('result_view_shown', { styleId: studio.state.style });
    try {
      const img = new Image();
      img.onload = () =>
        setNaturalSize(`${img.naturalWidth}×${img.naturalHeight}`);
      img.src = studio.state.resultUrl;
    } catch {}
  }, [studio.state.key, studio.state.resultUrl, studio.state.style]);

  // Sticky CTA state machine
  const hasPhoto = Boolean(studio.state.src);
  const hasStyle = Boolean(studio.state.style);
  const generating = studio.state.key === 'generating';
  const resultReady = studio.state.key === 'result';
  // If user selects a new style after a result, switch to floating CTA
  const styleChangedSinceResult =
    resultReady &&
    Boolean(studio.state.resultStyle) &&
    Boolean(studio.state.style) &&
    studio.state.style !== studio.state.resultStyle;
  const S =
    !hasPhoto && !focusedStyleId && !hasStyle
      ? 'S0'
      : !hasPhoto && (focusedStyleId || hasStyle)
        ? 'S1'
        : hasPhoto && !hasStyle
          ? 'S2'
          : hasPhoto &&
              hasStyle &&
              !generating &&
              (!resultReady || styleChangedSinceResult)
            ? 'S3'
            : generating
              ? 'S4'
              : 'S5';

  const featuredStyle = STYLES[0]?.id;
  const featuredLabel = STYLES[0]?.label || 'Featured';
  const selectedLabel = STYLES.find((s) => s.id === studio.state.style)?.label;
  const focusedLabel = STYLES.find((s) => s.id === focusedStyleId)?.label;

  function ctaLabel() {
    switch (S) {
      case 'S0':
        return 'Upload a photo';
      case 'S1':
        return 'Upload';
      case 'S2':
        return 'Pick a style to continue';
      case 'S3':
        return `Generate ${selectedLabel || 'style'} look`;
      case 'S4':
        return 'Generating… ~10s';
      case 'S5':
        return 'Try another style';
      default:
        return 'Continue';
    }
  }

  const handleStickyClick = async () => {
    track('cta_click', { state: S, label: ctaLabel() });
    if (S === 'S0' || S === 'S1') {
      // open file picker
      openPickerRef.current?.();
      return;
    }
    if (S === 'S2') {
      // No explicit style yet – pick the first visible in the rail (or featured)
      scrollToResultAnchor(220);
      let id = featuredStyle;
      try {
        const rail = document.querySelector(
          '#style-picker [data-style-scroll]',
        );
        if (rail) {
          const cRect = rail.getBoundingClientRect();
          const cards = Array.from(
            rail.querySelectorAll('[id^="style-card-"]'),
          );
          const hit = cards.find((el) => {
            const r = el.getBoundingClientRect();
            return r.left >= cRect.left - 1 && r.right <= cRect.right + r.width; // mostly in view
          });
          if (hit) {
            const m = /style-card-(.*)$/.exec(hit.id);
            if (m?.[1]) id = m[1];
          }
        }
      } catch {}
      studio.onStyleSelected(id);
      await studio.generate();
      return;
    }
    if (S === 'S3' || S === 'S5') {
      scrollToResultAnchor(220);
      await studio.generate();
      return;
    }
    // S4: no-op
  };

  return (
    <div className="min-h-screen overflow-x-hidden text-gray-900 pb-24 sm:pb-28">
      {/* Single, app-wide background for coherent look */}
      <div
        className="fixed inset-0 -z-10 bg-gradient-to-b from-indigo-50 via-sky-50 to-white"
        aria-hidden="true"
      />
      {/* Hero */}
      <section className="relative max-w-6xl mx-auto px-4 py-12 sm:py-16">
        {/* Remove section-specific background to avoid seams with global gradient */}
        {/* subtle radial glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[36rem] rounded-full blur-3xl opacity-70 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.35)_0%,rgba(99,102,241,0.25)_45%,transparent_70%)]" />
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <h1 className="my-8 text-3xl text-center sm:text-4xl font-semibold tracking-tight text-gray-900">
              Turn your photo into art in 3 clicks.
            </h1>
            <div>
              <HeroMosaic />
            </div>
            <p className="mt-3 text-center text-gray-900">
              Pick a style ➡️ Upload Photo ➡️ Get your look in 5 sec
            </p>
          </div>
        </div>
      </section>

      {/* Anchor for result area (always present so we can pre-scroll on click) */}
      <div
        ref={resultSectionRef}
        id="result-anchor"
        className="max-w-4xl mx-auto px-4"
        aria-hidden="true"
      />

      {/* Generator (styles only). Upload happens via CTA */}
      <section id="generator" className="relative max-w-6xl mx-6 sm:mx-8">
        {/* Hidden input the CTA will trigger */}
        <input
          ref={hiddenFileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              const src = URL.createObjectURL(f);
              onPick(f, src);
              track('upload_start', { size: f.size, mime: f.type });
            }
          }}
        />
        <div
          id="style-picker"
          className={`min-w-0 transition-opacity duration-500 ${nudgeStyles ? 'animate-pulse' : ''}`}
        >
          <StylePicker
            selected={studio.state.style}
            onSelect={onStylePick}
            onFocusStyle={(id) => {
              setFocusedStyleId(id);
              if (id) track('style_focus', { styleId: id });
            }}
            onAllOpenChange={(open) => setStylesModalOpen(Boolean(open))}
          />
        </div>
        {/* Inline error removed in favor of non-blocking toast */}
      </section>

      {/* Add scroll affordance only when there's no result/generation/error. */}
      {!studio.state.resultUrl &&
        studio.state.key !== 'generating' &&
        studio.state.key !== 'error' && (
          <div className="h-[28vh] sm:h-[34vh]" aria-hidden="true" />
        )}

      {/* Result area: keep a section mounted for generating, result, and error */}
      {(studio.state.key === 'generating' ||
        studio.state.resultUrl ||
        studio.state.key === 'error') && (
        <section className="max-w-4xl mx-auto px-4 pb-16 mt-8 sm:mt-10">
          {/* Header row placeholder to keep card top aligned across states */}
          <div className="mb-3 min-h-[32px]">
            {textsVisible && (
              <div
                className={`flex items-center justify-between transition-all duration-500 ${
                  textsVisible
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-1'
                }`}
              >
                <h2
                  ref={resultHeadingRef}
                  tabIndex="-1"
                  className="text-lg font-semibold"
                  aria-live="polite"
                >
                  Your new look
                </h2>
                {studio.state.style && (
                  <div className="text-xs">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-gray-100 text-gray-800 border border-gray-200">
                      {STYLES.find(
                        (s) =>
                          s.id ===
                          (studio.state.resultStyle || studio.state.style),
                      )?.label || 'Style'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Image card or placeholder (for error) */}
          {studio.state.key === 'generating' || studio.state.resultUrl ? (
            <div
              ref={resultCardRef}
              data-result-card="true"
              className={`relative w-full aspect-square overflow-hidden rounded-2xl shadow-lg bg-white`}
              aria-label={
                studio.state.key === 'generating'
                  ? 'Generating preview'
                  : 'Generated result'
              }
            >
              {studio.state.src && (
                <img
                  src={studio.state.src}
                  alt="Source"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ease-out ${studio.state.resultUrl ? 'opacity-0' : 'opacity-100'} ${studio.state.key === 'generating' ? 'blur-sm scale-[1.01]' : ''}`}
                />
              )}

              {/* Generating overlay fades out when result arrives */}
              <div
                className={`absolute inset-0 grid place-items-center transition-opacity duration-300 ${overlayVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
              >
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/60 text-white backdrop-blur-sm">
                  <span className="spinner w-4 h-4 border-2" />
                  <span className="text-sm">Shaping your style…</span>
                </div>
              </div>

              {/* Comparator layered on top once result is ready */}
              {studio.state.resultUrl && (
                <div className="absolute inset-0">
                  <ResultCompare
                    beforeSrc={studio.state.src}
                    afterSrc={studio.state.resultUrl}
                    introPeek={false}
                    showHandle={showCompareHandle}
                    showBefore={showCompareHandle || revealActive}
                    direction={showCompareHandle ? 'rtl' : 'ltr'}
                    initialPercent={
                      revealActive ? 100 : showCompareHandle ? 100 : 0
                    }
                    autoplayFromTo={
                      revealActive
                        ? {
                            from: 100,
                            to: 0,
                            durationMs: REVEAL_DURATION_MS,
                            delayMs: REVEAL_DELAY_MS,
                          }
                        : showCompareHandle
                          ? { from: 100, to: 50, durationMs: 700, delayMs: 0 }
                          : undefined
                    }
                    onAutoplayEnd={() => {
                      setRevealActive(false);
                      // Now that the after image is fully revealed, show texts
                      setTextsVisible(true);
                    }}
                  />
                </div>
              )}

              {/* Controls: Compare, Fullscreen */}
              <button
                type="button"
                aria-label="Toggle compare"
                className={`absolute top-3 right-14 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/70 text-white backdrop-blur hover:bg-black focus:outline-none focus:ring-2 focus:ring-white/60 transition-opacity duration-300 ${textsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                title="Compare"
                onClick={() => setShowCompareHandle((v) => !v)}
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
                >
                  <path d="M12 3v18" />
                  <polyline points="8 8 4 12 8 16" />
                  <polyline points="16 8 20 12 16 16" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="View fullscreen"
                className={`absolute top-3 right-3 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/70 text-white backdrop-blur hover:bg-black focus:outline-none focus:ring-2 focus:ring-white/60 transition-opacity duration-300 ${textsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                title="View fullscreen"
                onClick={() => setIsFullscreen(true)}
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
                >
                  <path d="M15 3h6v6" />
                  <path d="M21 3l-7 7" />
                  <path d="M9 21H3v-6" />
                  <path d="M3 21l7-7" />
                </svg>
              </button>
              {/* Download moved to meta row below */}
            </div>
          ) : (
            // Error placeholder to preserve scroll context and provide gentle affordance
            <div className="w-full aspect-square rounded-2xl border border-red-200 bg-white grid place-items-center">
              <div className="text-center px-4">
                <div className="text-red-600 font-medium mb-1">
                  Something went wrong
                </div>
                <p className="text-sm text-gray-700">
                  Please try again or pick another style.
                </p>
              </div>
            </div>
          )}

          {/* Meta below image */}
          {studio.state.resultUrl && (
            <div
              className={`mt-3 flex items-center justify-between text-sm text-gray-700 transition-opacity duration-500 relative z-10 ${
                textsVisible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div>
                Made in ~
                {Math.max(
                  5,
                  Math.round((studio.state.lastDurationMs || 8000) / 1000),
                )}
                s • 1 credit
              </div>
              <button
                type="button"
                className="text-indigo-600 hover:text-indigo-700"
                onClick={() => studio.download('png')}
              >
                Download
              </button>
            </div>
          )}
          {/* Spacer so users can scroll past sticky bar across all states incl. error */}
          {(studio.state.key === 'generating' ||
            studio.state.resultUrl ||
            studio.state.key === 'error') && (
            <div className="h-72 sm:h-96" aria-hidden="true" />
          )}
        </section>
      )}

      {/* Sticky Adaptive CTA (pre-result or changed-style-after-result) with gradient backdrop */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 transition-all duration-200 ${
          studio.state.key === 'result' && !styleChangedSinceResult
            ? 'opacity-0 translate-y-6 pointer-events-none'
            : 'opacity-100 translate-y-0'
        } ${stylesModalOpen ? 'translate-y-[140%] opacity-0 pointer-events-none' : ''}`}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white to-transparent" />
        <div className="relative px-4 pb-4">
          {/* Inline Selected Photo/Style Strip */}
          {studio.state.src ? (
            <SelectedPhotoStrip
              src={studio.state.src}
              status={
                studio.state.key === 'generating'
                  ? 'generating'
                  : studio.state.key === 'error'
                    ? 'error'
                    : studio.state.style
                      ? 'styled'
                      : 'ready'
              }
              styleLabel={
                STYLES.find((s) => s.id === studio.state.style)?.label
              }
              disabled={studio.state.key === 'generating'}
              onReplace={() => {
                // Do not clear the existing photo until a new one is chosen.
                resetComparisonUI();
                openPickerRef.current?.();
              }}
              onClose={() => {
                resetComparisonUI();
                studio.clearPhotoKeepStyle?.();
              }}
            />
          ) : (
            // When a style is selected but no photo yet
            studio.state.style && (
              <SelectedStyleStrip styleId={studio.state.style} />
            )
          )}
          <button
            onClick={handleStickyClick}
            disabled={generating}
            className={`w-full sm:w-[320px] sm:ml-auto h-12 rounded-xl text-white font-medium shadow-lg focus:outline-none focus:ring-2 focus:ring-orange-400 inline-flex items-center justify-center gap-2 ${
              generating
                ? 'cta-orange-disabled disabled:opacity-70'
                : 'cta-orange'
            }`}
          >
            {generating ? (
              <>
                <span className="spinner w-4 h-4 border-2" />
                <span>{ctaLabel()}</span>
              </>
            ) : (
              <>
                {S === 'S0' || S === 'S1' ? (
                  <svg
                    aria-hidden
                    className="w-5 h-5 relative top-[1px]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5" />
                    <path d="M7.5 10.5 12 6m0 0 4.5 4.5M12 6v12" />
                  </svg>
                ) : (
                  <span
                    aria-hidden
                    className="inline-block text-xl leading-none"
                  >
                    ✨
                  </span>
                )}
                <span>{ctaLabel()}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sticky action bar (result) — hidden if a new style is selected */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 transition-all duration-200 ${
          studio.state.key === 'result' && !styleChangedSinceResult
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-6 pointer-events-none'
        } ${stylesModalOpen ? 'translate-y-[140%] opacity-0 pointer-events-none' : ''}`}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white to-transparent" />
        <div className="relative px-4 pb-4">
          {/* Keep inline strip visible during Success */}
          {studio.state.src && (
            <SelectedPhotoStrip
              src={studio.state.src}
              status={studio.state.key === 'result' ? 'done' : 'ready'}
              styleLabel={
                STYLES.find(
                  (s) =>
                    s.id === (studio.state.resultStyle || studio.state.style),
                )?.label
              }
              disabled={false}
              onReplace={() => {
                // Keep current image until a new one is picked.
                resetComparisonUI();
                openPickerRef.current?.();
              }}
              onClose={() => {
                resetComparisonUI();
                studio.clearPhotoKeepStyle?.();
              }}
            />
          )}
          <div className="flex gap-3">
            <button
              type="button"
              aria-label="Share result"
              onClick={onShare}
              className="flex-1 h-14 rounded-full bg-indigo-600 text-white font-semibold shadow-lg inline-flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="opacity-90"
              >
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="M8.59 13.51l6.83 3.98" />
                <path d="M15.41 6.51L8.59 10.49" />
              </svg>
              <span>Share</span>
            </button>
            <button
              type="button"
              aria-label="Try another style"
              onClick={() => {
                track('tap_try_another', { styleId: studio.state.style });
                try {
                  // Clear any active compare/fullscreen state before switching
                  resetComparisonUI();
                  // Return to generator (orange CTA flow)
                  studio.tryAnother?.();
                  // Scroll the styles section into center view after state flips
                  setTimeout(() => {
                    const el = document.getElementById('style-picker');
                    if (!el) return;
                    const rect = el.getBoundingClientRect();
                    const top =
                      window.scrollY +
                      rect.top -
                      (window.innerHeight - rect.height) / 2;
                    window.scrollTo({
                      top: Math.max(0, top),
                      behavior: 'smooth',
                    });
                    setNudgeStyles(true);
                    setTimeout(() => setNudgeStyles(false), 1800);
                  }, 60);
                } catch {}
                track('returned_to_style');
              }}
              className="flex-1 h-14 rounded-full bg-gray-900 text-white font-semibold shadow-lg inline-flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-gray-400"
            >
              <span>Try another style</span>
            </button>
          </div>
        </div>
      </div>

      {/* Coachmark bubble */}
      {coachmark && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[150]">
          <div className="px-3 py-2 rounded-xl bg-black/80 text-white text-sm shadow-lg">
            Choose a style, then Generate.
          </div>
        </div>
      )}

      {/* Lightweight error toast (non-blocking) */}
      {studio.error ? (
        <ToastError message={studio.error} onRetry={onRetry} />
      ) : null}

      {/* Fullscreen overlay */}
      {isFullscreen && studio.state.key === 'result' && (
        <div
          className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-sm grid place-items-center"
          role="dialog"
          aria-modal="true"
        >
          <button
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
            aria-label="Close fullscreen"
            onClick={() => setIsFullscreen(false)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mx-auto"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <img
            src={studio.state.resultUrl}
            alt="Generated full view"
            className="max-w-[95vw] max-h-[90vh] rounded-xl shadow-2xl"
          />

          {/* Controls */}
          <div className="absolute left-1/2 -translate-x-1/2 bottom-6 flex items-center gap-3">
            <button
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 text-white hover:bg-white/20 border border-white/20"
              onClick={() => studio.download('png')}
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
                className="opacity-90"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>
            <button
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 text-white hover:bg-white/20 border border-white/20"
              onClick={() => onShare()}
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
                className="opacity-90"
              >
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="M8.59 13.51l6.83 3.98" />
                <path d="M15.41 6.51L8.59 10.49" />
              </svg>
            </button>
            {/* WhatsApp share intentionally removed */}
          </div>
        </div>
      )}
      {/* Removed toast/confetti/modal per simplified share flow */}
    </div>
  );
}

function ToastError({ message, onRetry }) {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => setVisible(true), [message]);
  if (!message || !visible) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-[150] bottom-24 sm:bottom-28 left-1/2 -translate-x-1/2 sm:left-auto sm:right-4 sm:translate-x-0 w-[92vw] sm:w-[320px] pointer-events-none"
    >
      <div className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-red-200 bg-white shadow-xl px-4 py-3">
        <div className="mt-0.5 text-red-600">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900">
            We couldn&apos;t generate that.
          </p>
          <p className="text-sm text-gray-700 break-words">{message}</p>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium bg-gray-900 text-white hover:bg-black"
              onClick={() => {
                try {
                  onRetry?.();
                } catch {}
              }}
            >
              Retry
            </button>
            <button
              type="button"
              className="text-sm text-gray-600 hover:text-gray-800"
              onClick={() => setVisible(false)}
              aria-label="Dismiss error"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
