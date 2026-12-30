import { useState } from 'react';

export default function SmartImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  fallback = null,
}) {
  const defaultFallback = `${import.meta.env.BASE_URL || '/'}images/legend-main.jpg`;
  const [imgSrc, setImgSrc] = useState(src || fallback || defaultFallback);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      className={className}
      onError={() => {
        const next = fallback || defaultFallback;
        if (imgSrc !== next) setImgSrc(next);
      }}
    />
  );
}
