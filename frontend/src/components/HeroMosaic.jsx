import React from 'react';
import assets from '../assets/index.js';

const tiles = [
  { before: assets.before1, after: assets.after1 },
  { before: assets.before3, after: assets.after3 },
  { before: assets.before2, after: assets.after2 },
  // { before: assets.before4, after: assets.after4 },
  // { before: assets.before5, after: assets.after5 },
  // { before: assets.before6, after: assets.after6 },
];

// URLs are provided by Vite via imported assets; see src/assets

export default function HeroMosaic() {
  React.useEffect(() => {
    // no-op, layout is static with CSS animations
  }, []);
  return (
    <div className="grid grid-cols-3 gap-3 select-none">
      {tiles.map((t, i) => (
        <div
          key={i}
          className={`group relative aspect-[4/5] rounded-xl overflow-hidden shadow-lg bg-gray-100 hero-tile hero-tile-${(i % 3) + 1}`}
        >
          <img
            src={t.before}
            alt="before"
            className="absolute inset-0 w-full h-full object-cover clip-before transition-transform duration-700 ease-out group-hover:scale-105"
            decoding="async"
            width={800}
            height={1000}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 33vw, 33vw"
            loading={i === 0 ? 'eager' : 'lazy'}
            fetchPriority={i === 0 ? 'high' : 'auto'}
          />
          <img
            src={t.after}
            alt="after"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            decoding="async"
            width={800}
            height={1000}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 33vw, 33vw"
            loading={i === 0 ? 'eager' : 'lazy'}
            fetchPriority={i === 0 ? 'high' : 'auto'}
          />
          {/* <div className="absolute inset-y-0 left-1/2 w-px bg-white/70"></div> */}
        </div>
      ))}
    </div>
  );
}
