import { cn } from '@/lib/utils';

/**
 * SRKR Food Court mark — a monoline "S" (two exact semicircles that also read as
 * a serving bowl) with a detached spark dot (freshness / a live digital order).
 * Pure `currentColor`, so it works in orange, white, black or any mono context.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 9 A7.5 7.5 0 0 1 24 24 A7.5 7.5 0 0 0 24 39"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="34" cy="10" r="3.4" fill="currentColor" />
    </svg>
  );
}

/** The app-icon lockup: mark reversed white-on-orange in a rounded tile. */
export function LogoTile({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-btn',
        className,
      )}
    >
      <LogoMark className="h-[58%] w-[58%]" />
    </span>
  );
}
