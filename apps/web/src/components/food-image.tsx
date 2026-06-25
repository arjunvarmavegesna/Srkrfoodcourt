'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface FoodImageProps {
  src?: string | null;
  alt: string;
  emoji?: string | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

/** Renders food photography; on missing/broken image falls back to a branded gradient + emoji. */
export function FoodImage({ src, alt, emoji, className, sizes, priority }: FoodImageProps) {
  const [errored, setErrored] = useState(false);
  const showFallback = !src || errored;

  return (
    <div className={cn('relative overflow-hidden bg-secondary', className)}>
      {showFallback ? (
        <div className="brand-gradient flex h-full w-full items-center justify-center">
          <span className="text-5xl drop-shadow-sm">{emoji ?? '🍽️'}</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes ?? '(max-width: 768px) 50vw, 320px'}
          priority={priority}
          className="object-cover transition-transform duration-500 will-change-transform group-hover:scale-105"
          onError={() => setErrored(true)}
        />
      )}
    </div>
  );
}
