import { Component, type ErrorInfo, type ReactNode, useEffect } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AlertTriangle, FileQuestion, RefreshCw } from 'lucide-react';
import { Brand } from './components/Brand';
import { Spinner, Toaster } from './components/ui';
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
} from './pages/AuthPages';
import { DashboardPage } from './pages/Dashboard';
import { EditorPage } from './pages/Editor';
import { LandingPage } from './pages/LandingPage';
import { SharedResumePage } from './pages/SharedResumePage';
import { useAuthStore } from './store/authStore';

/* ========================================================================== */
/*                              Route guards                                 */
/* ========================================================================== */

function FullScreenLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-6 text-center">
      <Brand />
      <div className="flex items-center gap-2 text-sm font-medium text-muted">
        <Spinner className="h-4 w-4 text-ink" /> {label}
      </div>
    </div>
  );
}

function RootRedirect() {
  const initialized = useAuthStore((s) => s.initialized);
  const user = useAuthStore((s) => s.user);
  const timedOut = useAuthStore((s) => s.timedOut);
  const init = useAuthStore((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  if (!initialized) return <FullScreenLoader label="Getting things ready…" />;
  if (user) return <Navigate to="/resumes" replace />;
  // Idle-timeout sign-outs land on the login page with an explanation;
  // everyone else signed out sees the public landing page at the root.
  if (timedOut) return <Navigate to="/login?reason=timeout" replace />;
  return <LandingPage />;
}

function RequireAuth() {
  const initialized = useAuthStore((s) => s.initialized);
  const user = useAuthStore((s) => s.user);
  const timedOut = useAuthStore((s) => s.timedOut);
  const init = useAuthStore((s) => s.init);
  const location = useLocation();

  useEffect(() => {
    init();
  }, [init]);

  if (!initialized) return <FullScreenLoader label="Checking your session…" />;
  if (!user) {
    const next = `${location.pathname}${location.search}`;
    const reason = timedOut ? 'reason=timeout&' : '';
    return <Navigate to={`/login?${reason}next=${encodeURIComponent(next)}`} replace />;
  }
  return <Outlet />;
}

/**
 * Boots the auth store (and with it the idle-session watcher) on every entry
 * point, and sends the user to /login with an explanation when the idle
 * timeout fires while they are on a protected page. Protected-page redirects
 * from RequireAuth cover most cases; this also covers pages rendered outside
 * it. Public/shared pages are left alone.
 */
function SessionBootstrap() {
  const init = useAuthStore((s) => s.init);
  const timedOut = useAuthStore((s) => s.timedOut);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!timedOut) return;
    const { pathname, search } = location;
    const isProtected =
      pathname === '/resumes' || /^\/resume\/[^/]+\/(content|customization|ai-tools)$/.test(pathname);
    if (!isProtected) return;
    const next = `${pathname}${search}`;
    navigate(`/login?reason=timeout&next=${encodeURIComponent(next)}`, { replace: true });
  }, [timedOut, location.pathname, location.search, navigate]);

  return null;
}

/* ========================================================================== */
/*                               Not found                                   */
/* ========================================================================== */

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md rounded-xl border border-line bg-panel p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
          <FileQuestion className="h-6 w-6" />
        </div>
        <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Error 404</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink">This page took a detour</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The page you're looking for doesn't exist or has moved. Head back to your resumes and pick up where you left off.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/resumes" className="btn-primary">
            Back to My Resumes
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*                             Error boundary                                */
/* ========================================================================== */

class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep a console trace for debugging while showing a friendly recovery screen.
    console.error('Unexpected UI error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
          <div className="w-full max-w-md rounded-xl border border-line bg-panel p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-warning-border bg-warning-bg text-warning">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">Something went sideways</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              An unexpected error interrupted the page. Your edits are saved as you type, so reloading is safe.
            </p>
            <pre className="mt-3 max-h-24 overflow-auto rounded-lg border border-line bg-subtle px-3 py-2 text-left text-[11px] text-muted">
              {this.state.error.message}
            </pre>
            <button type="button" className="btn-primary mt-5" onClick={() => window.location.reload()}>
              <RefreshCw className="h-4 w-4" /> Reload the app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ========================================================================== */
/*                                  App                                      */
/* ========================================================================== */

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <SessionBootstrap />
        <Toaster />
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/resume/:shareId" element={<SharedResumePage />} />

          {/* Authenticated routes */}
          <Route element={<RequireAuth />}>
            <Route path="/resumes" element={<DashboardPage />} />
            <Route path="/resume/:resumeId/content" element={<EditorPage tab="content" />} />
            <Route path="/resume/:resumeId/customization" element={<EditorPage tab="customization" />} />
            <Route path="/resume/:resumeId/ai-tools" element={<EditorPage tab="ai-tools" />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
