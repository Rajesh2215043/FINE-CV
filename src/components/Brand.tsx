import { cn } from '../lib/utils';

export function Brand({
  dark: _dark = false,
  compact = false,
  className,
}: {
  dark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-btn-primary text-btn-primary-text">
        <svg viewBox="0 0 32 32" className="h-4 w-4" aria-hidden="true">
          <path d="M7 6h18v6H13v4h9v6h-9v6H7V6z" fill="currentColor" />
        </svg>
      </span>
      <span
        className={cn(
          'text-[18px] font-bold leading-none tracking-tight text-ink',
          compact && 'rail-brand-text',
        )}
      >
        Fine CV
      </span>
    </div>
  );
}
