import React, { useState, useEffect, useRef } from 'react';

function ProgressiveImage({
  src,
  alt,
  className = '',
  placeholder = null,
  onClick = null,
  loadingClass = 'blur-sm opacity-60',
  lazyLoad = true,
  rootMargin = '50px',
  fallbackSrc = null,
}) {
  const [imageSrc, setImageSrc] = useState(placeholder);
  const [imageRef, setImageRef] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isInView, setIsInView] = useState(!lazyLoad);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!lazyLoad) {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [lazyLoad, rootMargin]);

  useEffect(() => {
    if (!isInView || !src) return;

    const img = new Image();

    img.onload = () => {
      setImageSrc(src);
      setLoading(false);
      setError(false);
    };

    img.onerror = () => {
      setError(true);
      setLoading(false);
      if (fallbackSrc && fallbackSrc !== src) {
        img.src = fallbackSrc;
      }
    };

    img.src = src;
    setImageRef(img);

    return () => {
      if (img) {
        img.onload = null;
        img.onerror = null;
      }
    };
  }, [src, isInView, fallbackSrc]);

  const finalClassName = `${className} ${loading ? loadingClass : ''} transition-all duration-300`;

  return (
    <div ref={containerRef} className="relative">
      {!isInView ? (
        <div className={`${className} bg-neutral-800 animate-pulse`} />
      ) : error ? (
        <div
          className={`${className} bg-neutral-800 flex items-center justify-center`}
        >
          <span className="text-mute text-sm">Failed to load</span>
        </div>
      ) : (
        <img
          src={imageSrc || placeholder}
          alt={alt}
          className={finalClassName}
          onClick={onClick}
        />
      )}
    </div>
  );
}

export default ProgressiveImage;
