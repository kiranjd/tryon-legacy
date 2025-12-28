import { useState, useEffect } from 'react';

export function useNetworkSpeed() {
  const [connectionType, setConnectionType] = useState('unknown');
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);

  useEffect(() => {
    if ('connection' in navigator) {
      const connection =
        navigator.connection ||
        navigator.mozConnection ||
        navigator.webkitConnection;

      const updateConnectionInfo = () => {
        const effectiveType = connection.effectiveType;
        setConnectionType(effectiveType);
        setIsSlowNetwork(
          effectiveType === 'slow-2g' ||
            effectiveType === '2g' ||
            effectiveType === '3g',
        );
      };

      updateConnectionInfo();
      connection.addEventListener('change', updateConnectionInfo);

      return () =>
        connection.removeEventListener('change', updateConnectionInfo);
    }
  }, []);

  return { connectionType, isSlowNetwork };
}

export function useImageQuality(originalSrc) {
  const { isSlowNetwork } = useNetworkSpeed();
  const [qualitySrc, setQualitySrc] = useState(originalSrc);

  useEffect(() => {
    if (!originalSrc) return;

    if (isSlowNetwork && originalSrc.includes('/uploads/')) {
      const urlParts = originalSrc.split('.');
      const extension = urlParts.pop();
      const basePath = urlParts.join('.');
      setQualitySrc(`${basePath}_thumb.${extension}`);
    } else {
      setQualitySrc(originalSrc);
    }
  }, [originalSrc, isSlowNetwork]);

  return qualitySrc;
}

export function useImagePreloader(images = []) {
  const [loadedImages, setLoadedImages] = useState(new Set());
  const [loadingProgress, setLoadingProgress] = useState(0);

  useEffect(() => {
    if (images.length === 0) return;

    const loaded = new Set();
    let loadedCount = 0;

    const preloadImage = (src) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          loaded.add(src);
          loadedCount++;
          setLoadingProgress((loadedCount / images.length) * 100);
          resolve(src);
        };
        img.onerror = () => {
          loadedCount++;
          setLoadingProgress((loadedCount / images.length) * 100);
          resolve(src);
        };
        img.src = src;
      });
    };

    Promise.all(images.map(preloadImage)).then(() => {
      setLoadedImages(loaded);
    });
  }, [images]);

  return { loadedImages, loadingProgress };
}

export function useIntersectionObserver(options = {}) {
  const [entries, setEntries] = useState([]);
  const [observer, setObserver] = useState(null);

  useEffect(() => {
    const obs = new IntersectionObserver((entries) => setEntries(entries), {
      rootMargin: options.rootMargin || '50px',
      threshold: options.threshold || 0,
    });
    setObserver(obs);
    return () => obs.disconnect();
  }, [options.rootMargin, options.threshold]);

  const observe = (element) => {
    if (observer && element) {
      observer.observe(element);
    }
  };

  const unobserve = (element) => {
    if (observer && element) {
      observer.unobserve(element);
    }
  };

  return { entries, observe, unobserve };
}
