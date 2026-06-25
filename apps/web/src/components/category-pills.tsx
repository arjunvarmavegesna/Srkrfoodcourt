'use client';

import { motion } from 'framer-motion';
import type { Category } from '@srkr/shared';
import { cn } from '@/lib/utils';

interface Props {
  categories: Category[];
  active: string | null;
  onChange: (slug: string | null) => void;
}

export function CategoryPills({ categories, active, onChange }: Props) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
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
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className={cn(
        'relative flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
        selected
          ? 'border-transparent text-primary-foreground'
          : 'border-border bg-card text-foreground hover:bg-muted',
      )}
    >
      {selected && (
        <motion.span
          layoutId="cat-pill"
          className="absolute inset-0 -z-10 rounded-full brand-gradient shadow-glow"
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
        />
      )}
      <span>{emoji}</span>
      {label}
    </motion.button>
  );
}
