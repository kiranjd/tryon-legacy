import React from 'react';
import assets from '../assets/index.js';

// Minimal catalog; can be extended to ~25
// NOTE: Thumbnails are reused placeholders for now to keep the patch small.
// Each style carries rich tags that power the new rail-category pills and modal filters.
export const STYLES = [
  {
    id: 'cartoon',
    label: 'Cartoon',
    thumb: assets.after2,
    tags: ['Anime', 'Bold', 'Trending', 'Fun'],
    featured: true,
  },
  {
    id: 'oil_painting',
    label: 'Oil Painting',
    thumb: assets.oil,
    tags: ['Painterly', 'Classic', 'Traditional'],
    featured: true,
  },
  {
    id: 'cyberpunk',
    label: 'Cyberpunk',
    thumb: assets.cyberpunk,
    tags: ['Futuristic', 'Neon', 'Film'],
    featured: true,
  },
  {
    id: 'watercolor',
    label: 'Watercolor',
    thumb: assets.watercolor,
    tags: ['Painterly', 'Soft', 'Traditional'],
    featured: true,
  },
  // ——— India-forward presets ———
  {
    id: 'tollywood_mass',
    label: 'Tollywood Mass Poster',
    thumb: assets.cyberpunk,
    tags: ['Film', 'Neon', 'Trending'],
    featured: false,
  },
  {
    id: 'kollywood_thriller',
    label: 'Kollywood Neon Thriller',
    thumb: assets.cyberpunk,
    tags: ['Film', 'Neon'],
    featured: false,
  },
  {
    id: 'mughal_miniature',
    label: 'Mughal Miniature',
    thumb: assets.oil,
    tags: ['Traditional', 'Classic', 'Painterly'],
    featured: false,
  },
  {
    id: 'rajasthani_miniature',
    label: 'Rajput Miniature',
    thumb: assets.oil,
    tags: ['Traditional', 'Classic'],
    featured: false,
  },
  {
    id: 'tanjore_gold',
    label: 'Tanjore Gold',
    thumb: assets.oil,
    tags: ['Traditional', 'Painterly', 'Classic'],
    featured: false,
  },
  {
    id: 'madhubani_folk',
    label: 'Madhubani Folk',
    thumb: assets.watercolor,
    tags: ['Traditional', 'Folk', 'Painterly'],
    featured: false,
  },
  {
    id: 'gond_forest',
    label: 'Gond Art',
    thumb: assets.watercolor,
    tags: ['Traditional', 'Folk'],
    featured: false,
  },
  {
    id: 'warli_minimal',
    label: 'Warli Minimal',
    thumb: assets.after4,
    tags: ['Traditional', 'Folk', 'Monochrome'],
    featured: false,
  },
  {
    id: 'kalamkari_textile',
    label: 'Kalamkari Textile',
    thumb: assets.watercolor,
    tags: ['Traditional', 'Folk', 'Fashion'],
    featured: false,
  },
  {
    id: 'pattachitra_classic',
    label: 'Pattachitra',
    thumb: assets.oil,
    tags: ['Traditional', 'Folk', 'Painterly'],
    featured: false,
  },
  {
    id: 'haldi_glow',
    label: 'Wedding Haldi Glow',
    thumb: assets.after2,
    tags: ['Weddings', 'Festivals', 'Fashion', 'Trending'],
    featured: true,
  },
  {
    id: 'sangeet_glitter',
    label: 'Sangeet Sparkle',
    thumb: assets.after1,
    tags: ['Weddings', 'Fashion', 'Festivals'],
    featured: false,
  },
  {
    id: 'barat_blast',
    label: 'Baraat Blast',
    thumb: assets.after3,
    tags: ['Weddings', 'Festivals', 'Fun'],
    featured: false,
  },
  {
    id: 'diwali_neon',
    label: 'Diwali Neon',
    thumb: assets.cyberpunk,
    tags: ['Festivals', 'Neon', 'Trending', 'Fun'],
    featured: true,
  },
  {
    id: 'holi_color_burst',
    label: 'Holi Color Burst',
    thumb: assets.watercolor,
    tags: ['Festivals', 'Fun', 'Trending'],
    featured: true,
  },
  {
    id: 'navratri_mirrorwork',
    label: 'Navratri Mirrorwork',
    thumb: assets.after5,
    tags: ['Festivals', 'Fashion'],
    featured: false,
  },
  {
    id: 'durga_puja_pandal',
    label: 'Durga Puja Glow',
    thumb: assets.after6,
    tags: ['Festivals', 'Traditional'],
    featured: false,
  },
  {
    id: 'onam_pookalam',
    label: 'Onam Pookalam',
    thumb: assets.watercolor,
    tags: ['Festivals', 'Traditional'],
    featured: false,
  },
  {
    id: 'eid_festive',
    label: 'Eid Festive',
    thumb: assets.after1,
    tags: ['Festivals', 'Classic'],
    featured: false,
  },
  {
    id: 'cricket_ipl_fan',
    label: 'Cricket Fan Poster',
    thumb: assets.after3,
    tags: ['Sports', 'Trending', 'Fun'],
    featured: true,
  },
  {
    id: 'monsoon_mood',
    label: 'Monsoon Mood',
    thumb: assets.before3,
    tags: ['Street', 'Classic', 'Trending'],
    featured: false,
  },
  {
    id: 'street_food_cinema',
    label: 'Street Food Cinema',
    thumb: assets.before2,
    tags: ['Street', 'Fun', 'Trending'],
    featured: false,
  },
  {
    id: 'auto_rickshaw_pop',
    label: 'Auto Rickshaw Pop',
    thumb: assets.after2,
    tags: ['Fun', 'Street', 'Retro'],
    featured: false,
  },
  {
    id: 'retro_vhs_doordarshan',
    label: 'Retro Doordarshan',
    thumb: assets.after3,
    tags: ['Retro', 'Film', 'Trending'],
    featured: false,
  },
  {
    id: 'desi_hiphop_lofi',
    label: 'Desi Hip-Hop Lofi',
    thumb: assets.after1,
    tags: ['Trending', 'Fashion', 'Fun'],
    featured: false,
  },
  {
    id: 'y2k_desi',
    label: 'Y2K Desi',
    thumb: assets.cyberpunk,
    tags: ['Trending', 'Fashion', 'Neon'],
    featured: false,
  },
];

// Curated, mutually-exclusive base categories. A style is assigned to
// exactly one of these (its primary category). "Featured" and "Trending"
// are overlays that can include styles from any base category.
const BASE_CATEGORIES = [
  'Festivals',
  'Weddings',
  'Film',
  'Traditional',
  'Fashion',
  'Sports',
  'Fun',
];

function StyleCard({
  style,
  selected,
  dim,
  onClick,
  onFocus,
  variant = 'rail',
}) {
  const isSelected = selected === style.id;
  const widthClass =
    variant === 'grid' ? 'w-full' : 'w-[32vw] sm:w-40 md:w-44 lg:w-48 xl:w-52';
  return (
    <button
      id={`style-card-${style.id}`}
      onClick={onClick}
      onMouseEnter={onFocus}
      onFocus={onFocus}
      aria-pressed={isSelected}
      className={`group ${widthClass} relative rounded-2xl border border-neutral-200 text-left transition-all duration-300 sm:duration-500 ease-out will-change-transform ${
        isSelected
          ? 'ring-4 ring-indigo-500 ring-offset-2 ring-offset-white shadow-xl scale-[1.02]'
          : 'hover:shadow-md'
      } ${dim && !isSelected ? 'opacity-60' : 'opacity-100'}`}
      style={{ width: 'var(--card-w)' }}
    >
      <div className="w-full aspect-square relative overflow-hidden rounded-2xl">
        <img
          src={style.thumb}
          alt={style.label}
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
          width={512}
          height={512}
          sizes="(min-width: 1280px) 13rem, (min-width: 1024px) 12rem, (min-width: 640px) 10rem, 32vw"
        />
        {/* Name: full-width bottom bar, centered */}
        <div
          className={`absolute inset-x-0 bottom-0 py-0.5 text-center text-white ${
            isSelected ? 'bg-black/45' : 'bg-black/35'
          } backdrop-blur-[2px] text-[12px] font-medium`}
        >
          {style.label}
        </div>
        {/* Checkmark */}
        {isSelected && (
          <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-indigo-600 text-white grid place-items-center shadow-lg">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        )}
      </div>
    </button>
  );
}

function PillRow({ tags, selected, onSelect, apiRef, highlightTag }) {
  const listRef = React.useRef(null);
  const recenterTimer = React.useRef(null);
  // Expose a small API for parent to center a tag programmatically
  React.useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      center(tag) {
        try {
          const root = listRef.current;
          if (!root) return;
          const el = root.querySelector(`button[data-tag='${tag}']`);
          el?.scrollIntoView({
            behavior: 'smooth',
            inline: 'center',
            block: 'nearest',
          });
        } catch {}
      },
    };
  }, [apiRef]);

  // After horizontal scroll, center the selected pill after ~2.5s of idle
  React.useEffect(() => {
    const root = listRef.current;
    if (!root) return () => {};
    const onScroll = () => {
      if (recenterTimer.current) {
        clearTimeout(recenterTimer.current);
        recenterTimer.current = null;
      }
      recenterTimer.current = setTimeout(() => {
        try {
          const el = root.querySelector(`button[data-tag='${selected}']`);
          el?.scrollIntoView({
            behavior: 'smooth',
            inline: 'center',
            block: 'nearest',
          });
        } catch {}
      }, 2500);
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      root.removeEventListener('scroll', onScroll);
      if (recenterTimer.current) clearTimeout(recenterTimer.current);
      recenterTimer.current = null;
    };
  }, [selected]);

  return (
    <div className="flex items-center justify-between mb-3 shrink-0">
      <div
        ref={listRef}
        className="flex gap-1 overflow-x-auto no-scrollbar pr-2"
        role="tablist"
        aria-label="Filter styles"
      >
        {tags.map((t) => {
          const isSelected = selected === t;
          const isHighlighted = highlightTag === t;
          const cls = isSelected
            ? 'bg-indigo-600 text-white border-indigo-600'
            : isHighlighted
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-black/5 text-gray-700 border-gray-200 hover:bg-black/10';
          return (
            <button
              key={t}
              data-tag={t}
              role="tab"
              aria-selected={isSelected}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors duration-300 ${cls}`}
              onClick={() => onSelect?.(t)}
            >
              {t}
              {isHighlighted && (
                <svg
                  aria-hidden="true"
                  width="10"
                  height="10"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function StylePicker({
  selected,
  onSelect,
  onFocusStyle,
  onAllOpenChange,
}) {
  const [showAll, setShowAll] = React.useState(false);
  // Support enter/exit animations by keeping modal mounted during exit
  const [renderAll, setRenderAll] = React.useState(false);
  const [modalVisible, setModalVisible] = React.useState(false);
  // Mount-time entrance animation (fade + slight slide)
  const [enter, setEnter] = React.useState(false);
  const [filter, setFilter] = React.useState('All');
  const [railTab, setRailTab] = React.useState('Featured');
  const pendingScrollRef = React.useRef('');
  const categoryRef = React.useRef(null);
  const styleRailRef = React.useRef(null);

  // Compute a style's primary (exclusive) base category.
  const getPrimaryCategory = React.useCallback((style) => {
    if (!style) return '';
    const tags = style.tags || [];
    return BASE_CATEGORIES.find((t) => tags.includes(t)) || '';
  }, []);

  // (moved below after Featured/Trending memos)

  // Featured and Trending (de-duplicated across each other)
  const FEATURED_ALL = React.useMemo(
    () => STYLES.filter((s) => s.featured !== false),
    [],
  );
  const FEATURED_IDS = React.useMemo(
    () => new Set(FEATURED_ALL.map((s) => s.id)),
    [FEATURED_ALL],
  );
  const FEATURED = React.useMemo(
    () => FEATURED_ALL.slice(0, 6),
    [FEATURED_ALL],
  );
  const TRENDING_ALL = React.useMemo(
    () => STYLES.filter((s) => (s.tags || []).includes('Trending')),
    [],
  );
  const TRENDING_DEDUP = React.useMemo(
    () => TRENDING_ALL.filter((s) => !FEATURED_IDS.has(s.id)),
    [TRENDING_ALL, FEATURED_IDS],
  );

  // Choose the rail pill to highlight for a given style.
  // With de-dupe, prefer Trending only if the style is not Featured; otherwise use Featured.
  const pickRailTabForStyle = React.useCallback(
    (style) => {
      if (!style) return 'Featured';
      const tags = style.tags || [];
      if (tags.includes('Trending') && !FEATURED_IDS.has(style.id))
        return 'Trending';
      if (FEATURED_IDS.has(style.id)) return 'Featured';
      return getPrimaryCategory(style) || 'Featured';
    },
    [getPrimaryCategory, FEATURED_IDS],
  );
  const selectedStyle = React.useMemo(
    () => STYLES.find((s) => s.id === selected) || null,
    [selected],
  );
  const RAIL_TABS = [
    'Featured',
    'Trending',
    'Festivals',
    'Weddings',
    'Film',
    'Traditional',
    'Fashion',
    'Sports',
    'Fun',
  ];
  const railFiltered = React.useMemo(() => {
    if (railTab === 'Featured') return FEATURED;
    if (railTab === 'Trending') return TRENDING_DEDUP.slice(0, 8);
    // For base categories, ensure a style appears only under its primary
    return STYLES.filter((s) => getPrimaryCategory(s) === railTab).slice(0, 8);
  }, [railTab, FEATURED, TRENDING_DEDUP, getPrimaryCategory]);
  const displayFeatured = React.useMemo(() => {
    // Keep the rail stable; don't insert the selected style at the start.
    return railFiltered;
  }, [railFiltered]);

  // Limit modal filter pills to curated categories to avoid duplicates across many tags.
  const allTags = React.useMemo(() => {
    return ['All', 'Featured', 'Trending', ...BASE_CATEGORIES];
  }, []);

  const filteredStyles = React.useMemo(() => {
    if (filter === 'All') return STYLES;
    if (filter === 'Featured') return FEATURED_ALL;
    if (filter === 'Trending') return TRENDING_DEDUP;
    // Base categories: exclusive membership via primary category
    if (BASE_CATEGORIES.includes(filter))
      return STYLES.filter((s) => getPrimaryCategory(s) === filter);
    // Fallback (shouldn't occur given curated allTags)
    return STYLES;
  }, [filter, getPrimaryCategory, FEATURED_ALL, TRENDING_DEDUP]);

  const surpriseMe = () => {
    const pool = filteredStyles.length ? filteredStyles : STYLES;
    const r = pool[Math.floor(Math.random() * pool.length)];
    if (!r) return;
    onSelect?.(r.id);
    try {
      setRailTab(pickRailTabForStyle(r));
    } catch {}
    pendingScrollRef.current = r.id;
    setShowAll(false);
  };

  // Smoothly center the active pill in view when it changes in the modal
  const pillApi = React.useRef({ center: (/* tag */) => {} });
  React.useEffect(() => {
    if (!renderAll) return;
    const id = requestAnimationFrame(() => pillApi.current.center(filter));
    return () => cancelAnimationFrame(id);
  }, [renderAll, filter]);

  // Lock body scroll while modal is rendered (incl. during exit animation)
  React.useEffect(() => {
    if (renderAll) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
    return () => {};
  }, [renderAll]);

  // Notify parent when the All styles modal opens/closes so it can adjust UI (e.g., sticky CTAs)
  React.useEffect(() => {
    try {
      onAllOpenChange?.(showAll);
    } catch {}
  }, [showAll, onAllOpenChange]);

  // Manage render and visibility to enable transitions
  React.useEffect(() => {
    if (showAll) {
      setRenderAll(true);
      const id = requestAnimationFrame(() => setModalVisible(true));
      return () => cancelAnimationFrame(id);
    }
    setModalVisible(false);
    const t = setTimeout(() => setRenderAll(false), 260);
    return () => clearTimeout(t);
  }, [showAll]);

  // Trigger a subtle staged entrance on initial mount
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setEnter(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Category pills: after horizontal scroll, re-center the active category after ~2.5s idle
  React.useEffect(() => {
    const root = categoryRef.current;
    if (!root) return () => {};
    let timer = null;
    const onScroll = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      timer = setTimeout(() => {
        try {
          const el = root.querySelector("button[aria-selected='true']");
          el?.scrollIntoView({
            behavior: 'smooth',
            inline: 'center',
            block: 'nearest',
          });
        } catch {}
      }, 2500);
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      root.removeEventListener('scroll', onScroll);
      if (timer) clearTimeout(timer);
      timer = null;
    };
  }, [railTab]);

  // When changing category, reset the styles rail to its start
  React.useEffect(() => {
    const rail = styleRailRef.current;
    if (!rail) return () => {};
    const id = requestAnimationFrame(() => {
      try {
        rail.scrollTo({ left: 0, behavior: 'smooth' });
      } catch {}
    });
    return () => cancelAnimationFrame(id);
  }, [railTab]);

  return (
    <div id="style-picker" className="relative overflow-visible z-10">
      {/* Heading row: title + View all */}
      <div
        className={`flex items-baseline justify-between mb-2 px-0 transition-all duration-500 ease-out ${
          enter ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
        }`}
        style={{ transitionDelay: enter ? '60ms' : '0ms' }}
      >
        <div className="text-xl font-semibold text-gray-900">Pick a style</div>
        <button
          className="text-sm text-indigo-700 hover:underline"
          onClick={() => setShowAll(true)}
        >
          View all styles ({STYLES.length})
        </button>
      </div>

      {/* Subheader: rail category pills + swipe hint (mobile) */}
      <div
        className={`flex items-center justify-between mb-2 transition-all duration-500 ease-out ${
          enter ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
        }`}
        style={{ transitionDelay: enter ? '120ms' : '0ms' }}
      >
        <div
          ref={categoryRef}
          className="flex gap-1 overflow-x-auto no-scrollbar pr-2"
          role="tablist"
          aria-label="Style categories"
        >
          {RAIL_TABS.map((t) => {
            const isSelected = railTab === t;
            const highlight = selectedStyle
              ? pickRailTabForStyle(selectedStyle) === t
              : false;
            const cls = isSelected
              ? 'bg-indigo-600 text-white border-indigo-600'
              : highlight
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-black/5 text-gray-700 border-gray-200 hover:bg-black/10';
            return (
              <button
                key={t}
                role="tab"
                aria-selected={isSelected}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors duration-300 ${cls}`}
                onClick={() => setRailTab(t)}
              >
                {t}
                {highlight && (
                  <svg
                    aria-hidden="true"
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
        <div className="md:hidden flex-none text-[12px] text-gray-600">
          <span className="arrow-nudge" aria-hidden="true">
            ➡️
          </span>
        </div>
      </div>

      {/* Styles: Featured Rail */}
      <div
        className={`mb-3 transition-all duration-500 ease-out ${
          enter ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
        }`}
        style={{ transitionDelay: enter ? '180ms' : '0ms' }}
      >
        {/* Mobile rail */}
        <div
          className="md:hidden bleed-x"
          style={{ paddingLeft: 0, paddingRight: 0 }}
        >
          <div
            ref={styleRailRef}
            className="flex gap-3 overflow-x-auto no-scrollbar py-1 snap-x snap-mandatory"
            data-style-scroll
            style={{
              // 3-up: (100vw - 2*1rem gutters - 2*0.75rem gaps)/3
              // Add a slightly larger fudge to avoid subpixel clipping on some DPRs
              ['--card-w']: 'calc((100vw - 2rem - 1.5rem - 8px) / 3)',
              // Use internal spacers; snap paddings match spacer size
              scrollPaddingLeft: '1.25rem',
              scrollPaddingRight: '1.5rem',
              overscrollBehaviorX: 'contain',
            }}
          >
            {/* Start spacer so the first tile is fully visible initially */}
            <div className="flex-none" style={{ width: '1.25rem' }} />
            {displayFeatured.map((s, idx) => (
              <div key={s.id} className="snap-start">
                <StyleCard
                  style={s}
                  selected={selected}
                  dim={Boolean(selected)}
                  onFocus={() => onFocusStyle?.(s.id)}
                  onClick={(e) => {
                    onSelect?.(s.id);
                    // Minimal scroll: just enough to fully reveal the card
                    try {
                      e.currentTarget.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                        inline: 'nearest',
                      });
                    } catch {}
                  }}
                />
              </div>
            ))}
            {/* End spacer to ensure the last card isn't clipped */}
            <div className="flex-none" style={{ width: '1.5rem' }} />
          </div>
        </div>
        {/* Desktop grid */}
        <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 gap-3">
          {displayFeatured.map((s, idx) => (
            <StyleCard
              key={s.id}
              style={s}
              selected={selected}
              dim={Boolean(selected)}
              variant="grid"
              onFocus={() => onFocusStyle?.(s.id)}
              onClick={() => onSelect?.(s.id)}
            />
          ))}
        </div>
      </div>

      {/* Removed explicit selection label under rail */}

      {/* View all modal with transitions */}
      {renderAll && (
        <div
          className={`fixed inset-0 z-[200] grid place-items-center ${
            modalVisible ? '' : 'pointer-events-none'
          }`}
          role="dialog"
          aria-modal="true"
        >
          {/* Backdrop: fade in/out (slower) */}
          <div
            className={`absolute inset-0 bg-black/25 backdrop-blur-[2px] transition-opacity duration-300 ${
              modalVisible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setShowAll(false)}
          />
          {/* Panel: slide/scale + fade */}
          <div
            className={`relative z-10 max-w-5xl w-[92vw] bg-white rounded-xl shadow-2xl border border-neutral-200 p-4 flex flex-col h-[80vh] transition-all duration-500 ease-out will-change-transform ${
              modalVisible
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-3 sm:translate-y-4 scale-[0.98]'
            }`}
          >
            <div className="flex items-center justify-between mb-2 shrink-0">
              <div className="text-lg font-semibold">
                All styles ({filteredStyles.length}/{STYLES.length})
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="px-3 py-1.5 rounded-full bg-indigo-600 text-white text-sm inline-flex items-center gap-2"
                  onClick={surpriseMe}
                >
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="opacity-90"
                  >
                    <polyline points="16 3 21 3 21 8" />
                    <line x1="4" y1="20" x2="21" y2="3" />
                    <polyline points="21 16 21 21 16 21" />
                    <line x1="15" y1="15" x2="21" y2="21" />
                    <line x1="4" y1="4" x2="9" y2="9" />
                  </svg>
                  <span>Surprise me</span>
                </button>
                <button
                  className="ml-2 w-8 h-8 rounded-full border border-neutral-300 hover:bg-neutral-50"
                  onClick={() => setShowAll(false)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
            </div>
            {/* Modal filter pills (match home style) */}
            <PillRow
              tags={allTags}
              selected={filter}
              onSelect={(t) => {
                setFilter(t);
                // After state updates, nudge the chosen pill into centered view
                requestAnimationFrame(() => pillApi.current.center(t));
              }}
              apiRef={pillApi}
              highlightTag={
                selectedStyle ? pickRailTabForStyle(selectedStyle) : ''
              }
            />
            {/* Prevent single-row categories from stretching to full height */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 flex-1 min-h-0 overflow-auto place-content-start">
              {filteredStyles.map((s) => (
                <StyleCard
                  key={s.id}
                  style={s}
                  selected={selected}
                  dim={Boolean(selected)}
                  variant="grid"
                  onFocus={() => onFocusStyle?.(s.id)}
                  onClick={() => {
                    onSelect?.(s.id);
                    // Update the home rail pill to match the selected style's category
                    try {
                      setRailTab(pickRailTabForStyle(s));
                    } catch {}
                    // Close modal, then scroll featured rail to show selection
                    pendingScrollRef.current = s.id;
                    setShowAll(false);
                  }}
                />
              ))}
            </div>
            {/* Coach mark anchored to panel bottom, overlapping edge */}
            <div
              className={`pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 max-w-5xl w-[92vw] transition-all duration-300 ${
                modalVisible
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 translate-y-1'
              }`}
            >
              <div className="mx-auto w-max bg-white rounded-lg border border-neutral-200 shadow-lg px-3 py-1.5">
                <span className="text-xs text-gray-700 font-medium">
                  Select a style to continue
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* After modal closes, scroll featured rail to selected (if present), or to start if pinned */}
      {selected && (
        <ScrollHelper
          selected={selected}
          featuredIds={displayFeatured.map((x) => x.id)}
          pendingRef={pendingScrollRef}
        />
      )}
    </div>
  );

  // no-op
}

function ScrollHelper({ selected, featuredIds, pendingRef }) {
  React.useEffect(() => {
    // Only act when a selection originated from the modal
    if (!pendingRef.current || pendingRef.current !== selected) return;
    // Wait a frame for DOM updates (modal close, possibly pinned tile insertion)
    const id = requestAnimationFrame(() => {
      try {
        const rail = document.querySelector(
          '#style-picker [data-style-scroll]',
        );
        if (!rail) return;
        const inFeatured = featuredIds.includes(selected);
        if (inFeatured) {
          const el = document.getElementById(`style-card-${selected}`);
          el?.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
            inline: 'nearest',
          });
        } else {
          rail.scrollTo({ left: 0, behavior: 'smooth' });
        }
        // Clamp scrollLeft to avoid overscrolling beyond the right edge
        const max = rail.scrollWidth - rail.clientWidth;
        if (rail.scrollLeft > max)
          rail.scrollTo({ left: max, behavior: 'auto' });
      } catch {}
      pendingRef.current = '';
    });
    return () => cancelAnimationFrame(id);
  }, [selected, featuredIds]);
  return null;
}
