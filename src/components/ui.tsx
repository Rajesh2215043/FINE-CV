import {
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, CheckCircle2, ChevronDown, Info, Minus, Moon, Plus, Sun, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { useThemeStore, useToastStore } from '../store/uiStore';

/* ------------------------------ ThemeToggle ------------------------------ */

export function ThemeToggle({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to OLED dark mode'}
      title={isDark ? 'Light mode' : 'OLED dark mode'}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-panel text-xs font-medium text-muted transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover hover:text-ink',
        compact ? 'h-8 w-8 shrink-0 p-0' : 'h-9 px-3',
        className,
      )}
    >
      {isDark ? <Sun className="h-3.5 w-3.5 shrink-0" /> : <Moon className="h-3.5 w-3.5 shrink-0" />}
      {!compact && <span className="rail-label truncate">{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}

/* ------------------------------- Modal ------------------------------- */

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
  className?: string;
  bodyClassName?: string;
  hideClose?: boolean;
  closeOnBackdrop?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  maxWidth = 'max-w-lg',
  className,
  bodyClassName,
  hideClose,
  closeOnBackdrop = true,
}: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => panelRef.current?.focus(), 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
      lastFocus.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5">
      <div
        className="absolute inset-0 animate-fade-in"
        style={{ background: 'var(--backdrop)' }}
        onClick={() => closeOnBackdrop && onClose()}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-xl border border-line bg-panel outline-none animate-fade-in',
          maxWidth,
          className,
        )}
      >
        {(title || !hideClose) && (
          <div className="flex items-start gap-3.5 border-b border-line px-5 py-4 sm:px-6">
            {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
            <div className="min-w-0 flex-1">
              {title && (
                <h2 id={titleId} className="text-base font-semibold leading-snug text-ink sm:text-lg">
                  {title}
                </h2>
              )}
              {subtitle && <div className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">{subtitle}</div>}
            </div>
            {!hideClose && (
              <button type="button" onClick={onClose} className="icon-btn -mr-1 -mt-0.5 shrink-0" aria-label="Close dialog">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
        <div className={cn('min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6', bodyClassName)}>{children}</div>
        {footer && <div className="border-t border-line bg-subtle px-5 py-3.5 sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* ----------------------------- ConfirmDialog ----------------------------- */

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  danger = true,
  busy,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          <button type="button" className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="text-sm leading-relaxed text-muted">{message}</div>
    </Modal>
  );
}

/* ------------------------------ TickBox ------------------------------ */

export function TickBox({
  checked,
  color,
  size = 'md',
  className,
}: {
  checked: boolean;
  color?: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-150 ease-out',
        size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]',
        checked ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong bg-panel text-transparent',
        className,
      )}
      style={checked && color ? { backgroundColor: color, borderColor: color, color: '#FFFFFF' } : undefined}
    >
      <Check className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} strokeWidth={2.75} />
    </span>
  );
}

/* ------------------------------- Toggle ------------------------------- */
/* Rendered as a crisp rounded-square tick strap (no sliding pill switch). */

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
  className,
  accentColor,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
  accentColor?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-45',
        checked
          ? 'border-line-strong bg-hover text-ink'
          : 'border-line bg-panel text-muted hover:border-line-strong hover:bg-hover hover:text-ink',
        className,
      )}
    >
      <TickBox checked={checked} size="sm" color={accentColor} />
      <span className="sr-only sm:not-sr-only">{checked ? 'On' : 'Off'}</span>
    </button>
  );
}

/* ------------------------------ Checkbox ------------------------------ */
/* Clean, crisp tick strap row with sharp checkmark icon. */

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  className,
  disabled,
  accentColor,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  className?: string;
  disabled?: boolean;
  accentColor?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'group flex w-full cursor-pointer select-none items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left text-sm transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-45',
        checked
          ? 'border-line-strong bg-hover text-ink'
          : 'border-transparent bg-transparent text-ink hover:bg-hover',
        className,
      )}
    >
      <TickBox checked={checked} color={accentColor} className="mt-0.5" />
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{description}</span>}
      </span>
    </button>
  );
}

/* ------------------------------- Stepper ------------------------------- */

interface StepperProps {
  label: ReactNode;
  value: number;
  display?: string;
  onChange: (next: number) => void;
  step?: number;
  min?: number;
  max?: number;
  hint?: string;
}

export function Stepper({ label, value, display, onChange, step = 0.5, min = -Infinity, max = Infinity, hint }: StepperProps) {
  const clampVal = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(2))));
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <div className="text-sm font-medium text-ink">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-panel text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover disabled:opacity-35"
          aria-label={`Decrease ${typeof label === 'string' ? label : 'value'}`}
          onClick={() => onChange(clampVal(value - step))}
          disabled={value - step < min - 1e-9}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-[68px] text-center text-sm font-medium tabular-nums text-ink">
          {display ?? value}
        </span>
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-panel text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover disabled:opacity-35"
          aria-label={`Increase ${typeof label === 'string' ? label : 'value'}`}
          onClick={() => onChange(clampVal(value + step))}
          disabled={value + step > max + 1e-9}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------ Segmented ------------------------------ */

interface SegmentedProps<T extends string> {
  label?: string;
  options: { value: T; label?: string; icon?: ReactNode; ariaLabel?: string }[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
  size = 'md',
  fullWidth,
}: SegmentedProps<T>) {
  return (
    <div className={className} role="radiogroup" aria-label={label}>
      {label && <div className="label">{label}</div>}
      <div className={cn('inline-flex flex-wrap gap-1 rounded-lg border border-line bg-subtle p-1', fullWidth && 'flex w-full')}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={opt.ariaLabel || opt.label}
              title={opt.label}
              onClick={() => onChange(opt.value)}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-md border font-medium transition-colors duration-150 ease-out',
                size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs',
                fullWidth && 'flex-1',
                active ? 'border-line-strong bg-panel text-ink' : 'border-transparent text-muted hover:text-ink',
              )}
            >
              {opt.icon}
              {opt.label && <span>{opt.label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------ Accordion ------------------------------ */

export function Accordion({
  title,
  subtitle,
  open,
  onToggle,
  children,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('overflow-hidden rounded-xl border border-line bg-panel', className)}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 ease-out hover:bg-hover"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span className="min-w-0">
          <span className="block text-sm font-medium text-ink">{title}</span>
          {subtitle && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{subtitle}</span>}
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform duration-150 ease-out', open && 'rotate-180')} />
      </button>
      {open && <div className="border-t border-line px-4 py-3.5">{children}</div>}
    </div>
  );
}

/* ------------------------------- Toaster ------------------------------- */

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  if (!toasts.length) return null;
  return createPortal(
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[200] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4 md:bottom-5 md:left-auto md:right-5 md:translate-x-0 md:items-end">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            'pointer-events-auto flex w-full items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium animate-fade-in',
            t.type === 'error'
              ? 'border-danger-border bg-danger-bg text-danger'
              : t.type === 'info'
                ? 'border-line-strong bg-panel text-ink'
                : 'border-success-border bg-panel text-ink',
          )}
        >
          {t.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : t.type === 'info' ? (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          )}
          <span className="min-w-0 flex-1 leading-snug">{t.message}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss notification"
            className="text-muted transition-colors duration-150 ease-out hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}

/* ------------------------------ EmptyHint ------------------------------ */

export function Hint({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-line bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted">{children}</p>;
}

/* ------------------------------- Spinner ------------------------------- */

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent', className)}
      aria-hidden="true"
    />
  );
}
