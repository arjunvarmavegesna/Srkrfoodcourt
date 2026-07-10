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
  rounded?: boolean;
}

/** Renders food photography; on missing/broken image falls back to a soft neutral tile + emoji. */
export function FoodImage({ src, alt, emoji, className, sizes, priority }: FoodImageProps) {
  const [errored, setErrored] = useState(false);
  const showFallback = !src || errored;

  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      {showFallback ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted to-secondary">
          <span className="text-[2.75rem] opacity-80 drop-shadow-sm">{emoji ?? '🍽️'}</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes ?? '(max-width: 768px) 50vw, 320px'}
          priority={priority}
          className="object-cover transition-transform duration-500 ease-spring group-hover:scale-[1.05]"
          onError={() => setErrored(true)}
        />
      )}
    </div>
  );
}
