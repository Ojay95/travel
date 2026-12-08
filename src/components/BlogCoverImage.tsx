'use client';

import React, { useState } from 'react';
import { Compass } from 'lucide-react';

interface BlogCoverImageProps {
  src?: string;
  alt: string;
  title: string;
  category?: string;
  className?: string;
}

export default function BlogCoverImage({
  src,
  alt,
  title,
  category,
  className = 'w-full h-full object-cover',
}: BlogCoverImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt || title}
        className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 flex flex-col justify-between p-6 text-white"
      >
        <div className="flex items-center gap-2 text-xs text-blue-200 font-medium">
          <Compass className="w-4 h-4 shrink-0" />
          <span>{category || 'Aventtur Editorial'}</span>
        </div>
        <div className="text-lg font-display font-bold leading-snug text-white/95 line-clamp-3">
          {title}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || title}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
