import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Download,
  Eye,
  FileText,
  LayoutDashboard,
  LogOut,
  Palette,
  Share2,
  Sparkles,
} from 'lucide-react';
import { Brand } from './Brand';
import { ThemeToggle } from './ui';
import { cn } from '../lib/utils';
import { useAuthStore } from '../store/authStore';
import { useResumeStore } from '../store/resumeStore';
import { toast } from '../store/uiStore';

function useAccount() {
  const user = useAuthStore((s) => s.user);
  const email = user?.email || 'you@example.com';
  const meta = (user?.user_metadata || {}) as { full_name?: string; name?: string };
  const fullName = meta.full_name || meta.name || email.split('@')[0];
  const initialsText =
    fullName
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p: string) => p[0]?.toUpperCase())
      .join('') || 'U';
  return { email, fullName, initialsText };
}

export function UserMenu({
  compact = false,
  align = 'bottom',
}: {
  dark?: boolean;
  compact?: boolean;
  align?: 'bottom' | 'top';
}) {
  const { email, fullName, initialsText } = useAccount();
  const signOut = useAuthStore((s) => s.signOut);
  const reset = useResumeStore((s) => s.reset);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onSignOut = async () => {
    setOpen(false);
    reset();
    await signOut();
    toast('Signed out. See you soon!', 'info');
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors duration-150 ease-out hover:bg-hover',
          compact && 'justify-center',
        )}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-xs font-semibold text-ink">
          {initialsText}
        </span>
        {!compact && (
          <span className="rail-label min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-ink">{fullName}</span>
            <span className="block truncate text-[11px] text-muted">{email}</span>
          </span>
        )}
        {!compact && (
          <ChevronDown
            className={cn(
              'rail-label h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-150 ease-out',
              open && 'rotate-180',
            )}
          />
        )}
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-50 w-56 overflow-hidden rounded-lg border border-line bg-panel p-1 animate-fade-in',
            align === 'top' ? 'right-0 top-[calc(100%+6px)]' : 'bottom-full left-0 mb-2',
          )}
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-xs font-semibold text-ink">{fullName}</p>
            <p className="truncate text-[11px] text-muted">{email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            onClick={onSignOut}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-danger transition-colors duration-150 ease-out hover:bg-danger-bg"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export interface EditorNavActions {
  onPreview: () => void;
  onDownload: () => void;
  onShare: () => void;
}

export function EditorSidebar({
  resumeId,
  active,
  actions,
}: {
  resumeId: string;
  active: 'content' | 'customization' | 'ai-tools';
  actions: EditorNavActions;
}) {
  const items: { key: string; label: string; icon: ReactNode; to?: string; onClick?: () => void; active?: boolean }[] = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4 shrink-0" />, to: '/resumes' },
    { key: 'content', label: 'Content', icon: <FileText className="h-4 w-4 shrink-0" />, to: `/resume/${resumeId}/content`, active: active === 'content' },
    {
      key: 'customization',
      label: 'Customize',
      icon: <Palette className="h-4 w-4 shrink-0" />,
      to: `/resume/${resumeId}/customization`,
      active: active === 'customization',
    },
    { key: 'ai-tools', label: 'AI Tools', icon: <Sparkles className="h-4 w-4 shrink-0" />, to: `/resume/${resumeId}/ai-tools`, active: active === 'ai-tools' },
    { key: 'preview', label: 'Preview', icon: <Eye className="h-4 w-4 shrink-0" />, onClick: actions.onPreview },
    { key: 'download', label: 'Download', icon: <Download className="h-4 w-4 shrink-0" />, onClick: actions.onDownload },
    { key: 'share', label: 'Share link', icon: <Share2 className="h-4 w-4 shrink-0" />, onClick: actions.onShare },
  ];

  return (
    <>
      {/* Desktop full rail (>=1024px) & Tablet slim icon rail (768px–1023px) */}
      <aside className="studio-rail px-3 py-4">
        <Link to="/resumes" className="mb-6 flex items-center px-1.5" aria-label="Fine CV — My Resumes">
          <Brand compact />
        </Link>
        <nav className="flex flex-1 flex-col gap-0.5" aria-label="Resume editor">
          {items.map((item) => {
            const cls = cn(
              'rail-item flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-[13px] font-medium transition-colors duration-150 ease-out',
              item.active
                ? 'border-line-strong bg-hover text-ink'
                : 'border-transparent text-muted hover:bg-hover hover:text-ink',
            );
            return item.to ? (
              <Link
                key={item.key}
                to={item.to}
                className={cls}
                title={item.label}
                aria-current={item.active ? 'page' : undefined}
              >
                {item.icon}
                <span className="rail-label truncate">{item.label}</span>
              </Link>
            ) : (
              <button key={item.key} type="button" className={cls} title={item.label} onClick={item.onClick}>
                {item.icon}
                <span className="rail-label truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
          <ThemeToggle className="w-full" />
          <UserMenu />
        </div>
      </aside>

      {/* Mobile top bar (<768px) */}
      <div className="studio-topbar-nav sticky top-0 z-30">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <Link to="/resumes" aria-label="Fine CV — My Resumes" className="shrink-0">
            <Brand />
          </Link>
          <div className="flex items-center gap-1.5">
            <ThemeToggle compact />
            <UserMenu compact align="top" />
          </div>
        </div>
        <div className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line px-3 py-2">
          {items.map((item) => {
            const cls = cn(
              'flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-out',
              item.active
                ? 'border-line-strong bg-hover text-ink'
                : 'border-transparent text-muted hover:bg-hover hover:text-ink',
            );
            return item.to ? (
              <Link key={item.key} to={item.to} className={cls}>
                {item.icon}
                {item.label}
              </Link>
            ) : (
              <button key={item.key} type="button" className={cls} onClick={item.onClick}>
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
