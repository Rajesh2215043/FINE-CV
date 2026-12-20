import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, FileText } from 'lucide-react';
import { Brand } from './Brand';
import { UserMenu } from './Sidebar';
import { ThemeToggle } from './ui';

export function DashboardSidebar() {
  const { pathname } = useLocation();
  const active = pathname === '/resumes' || pathname === '/';
  return (
    <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 flex-col border-r border-line bg-panel px-3 py-4 lg:flex">
      <Link to="/resumes" className="mb-7 px-1.5" aria-label="Fine CV — My Resumes">
        <Brand />
      </Link>

      <div className="px-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-tertiary">Workspace</div>
      <nav className="mt-1.5 flex-1" aria-label="Main">
        <Link
          to="/resumes"
          aria-current={active ? 'page' : undefined}
          className="flex items-center gap-2.5 rounded-lg border border-line-strong bg-hover px-2.5 py-2 text-[13px] font-medium text-ink transition-colors duration-150 ease-out"
        >
          <FileText className="h-4 w-4 shrink-0" /> My Resumes
        </Link>

        <div className="mt-6 rounded-xl border border-line bg-subtle p-3.5">
          <div className="text-xs font-semibold text-ink">Autosave active</div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Every edit saves automatically to your account with local backup until synced.
          </p>
          <ul className="mt-3 space-y-1.5 text-[11px] text-muted">
            {['Unlimited resumes', 'All templates included', 'PDF export & sharing'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] bg-accent text-accent-ink">
                  <Check className="h-2.5 w-2.5" strokeWidth={2.75} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
        <ThemeToggle className="w-full" />
        <UserMenu />
      </div>
    </aside>
  );
}

export function SidebarShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas lg:flex">
      <DashboardSidebar />
      {/* Tablet & Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-line bg-panel px-4 py-2.5 lg:hidden">
        <Link to="/resumes" aria-label="Fine CV — My Resumes" className="shrink-0">
          <Brand />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle compact />
          <UserMenu compact align="top" />
        </div>
      </div>
      <main className="min-w-0 flex-1 bg-canvas">{children}</main>
    </div>
  );
}
