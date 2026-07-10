'use client';

import { motion } from 'framer-motion';
import { useRef } from 'react';
import type { Category } from '@srkr/shared';
import { cn } from '@/lib/utils';

interface Props {
  categories: Category[];
  active: string | null;
  onChange: (slug: string | null) => void;
}

export function CategoryPills({ categories, active, onChange }: Props) {
  return (
    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1">
      <Pill label="All" emoji="✨" selected={active === null} onClick={() => onChange(null)} />
      {categories.map((c) => (
        <Pill
          key={c.id}
          label={c.name}
          emoji={c.emoji ?? '🍽️'}
          selected={active === c.slug}
          onClick={() => onChange(c.slug)}
        />
      ))}
    </div>
  );
}

function Pill({
  label,
  emoji,
  selected,
  onClick,
}: {
  label: string;
  emoji: string;
  selected: boolean;
  onClick: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  return (
    <motion.button
      ref={ref}
      whileTap={{ scale: 0.95 }}
      onClick={() => {
        onClick();
        ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }}
      className={cn(
        'relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-200',
        selected ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {selected ? (
        <motion.span
          layoutId="cat-active"
          className="absolute inset-0 -z-10 rounded-full bg-primary shadow-btn"
          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
        />
      ) : (
        <span className="absolute inset-0 -z-10 rounded-full border border-border bg-card" />
      )}
      <span className="text-[15px] leading-none">{emoji}</span>
      {label}
    </motion.button>
  );
}
