import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  MailCheck,
  User as UserIcon,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { Spinner, ThemeToggle } from '../components/ui';
import { friendlyError } from '../lib/api';
import { IDLE_TIMEOUT_MINUTES } from '../lib/idleSession';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { toast } from '../store/uiStore';

/* ------------------------------ Shared shell ------------------------------ */

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
    </svg>
  );
}

function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[1fr_1fr]">
      <aside className="hidden flex-col justify-between border-r border-line bg-panel px-12 py-10 lg:flex">
        <div className="flex items-center justify-between">
          <Brand />
          <ThemeToggle compact />
        </div>
        <div className="max-w-md py-12">
          <div className="inline-flex items-center gap-2 rounded-md border border-line bg-subtle px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-muted">
            Resume Workspace
          </div>
          <h1 className="mt-5 text-[36px] font-semibold leading-[1.12] tracking-tight text-ink">
            Build a resume with quiet precision.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            Pick a structured template, refine your typography and layout, and export a crisp A4 or US Letter PDF.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-ink">
            {[
              '100+ structured templates ready to customize',
              'Live split-screen A4 canvas with full layout control',
              'Autosaved privately with shareable read-only links',
            ].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] bg-accent text-accent-ink">
                  <Check className="h-3 w-3" strokeWidth={2.75} />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-10 rounded-xl border border-line bg-subtle p-5">
            <div className="rounded-lg border border-line bg-panel p-5">
              <div className="h-2.5 w-28 rounded-sm bg-[#18181B]" />
              <div className="mt-1.5 h-1.5 w-20 rounded-sm bg-[#6B6B73]" />
              <div className="mt-4 border-t border-[#E4E3DE] pt-3">
                <div className="h-1.5 w-16 rounded-sm bg-[#18181B]" />
                <div className="mt-2 space-y-1.5">
                  <div className="h-1.5 w-full rounded-sm bg-[#E4E3DE]" />
                  <div className="h-1.5 w-11/12 rounded-sm bg-[#E4E3DE]" />
                  <div className="h-1.5 w-4/5 rounded-sm bg-[#E4E3DE]" />
                </div>
              </div>
              <div className="mt-4 border-t border-[#E4E3DE] pt-3">
                <div className="h-1.5 w-20 rounded-sm bg-[#1F4D3D]" />
                <div className="mt-2 space-y-1.5">
                  <div className="h-1.5 w-10/12 rounded-sm bg-[#E4E3DE]" />
                  <div className="h-1.5 w-3/4 rounded-sm bg-[#E4E3DE]" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted">Private workspace · Your resumes stay in your account.</p>
      </aside>

      <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="mb-8 flex w-full max-w-[420px] items-center justify-between lg:hidden">
          <Brand />
          <ThemeToggle compact />
        </div>
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
}

function Field({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  icon,
  rightSlot,
  minLength,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  icon?: ReactNode;
  rightSlot?: ReactNode;
  minLength?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-ink">{label}</span>
      <span className="relative block">
        {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">{icon}</span>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          className={`input py-2.5 ${icon ? 'pl-10' : ''} ${rightSlot ? 'pr-10' : ''}`}
        />
        {rightSlot && <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{rightSlot}</span>}
      </span>
    </label>
  );
}

function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function GoogleButton({ onClick, busy, label }: { onClick: () => void; busy?: boolean; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className="btn-secondary w-full py-2.5 text-sm">
      {busy ? <Spinner /> : <GoogleIcon />}
      {label || 'Continue with Google'}
    </button>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-tertiary">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

function PasswordFieldOnly({
  value,
  onChange,
  autoComplete,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      </span>
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder="Enter your password"
        required
        aria-label="Password"
        className="input py-2.5 pl-10 pr-10"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="icon-btn absolute right-1 top-1/2 -translate-y-1/2"
        aria-label={show ? 'Hide password' : 'Show password'}
        tabIndex={-1}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </span>
  );
}

function safeNext(raw: string | null | undefined): string {
  const fallback = '/resumes';
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || /[\\\\\u0000-\u001F\u007F]/.test(raw)) return fallback;

  try {
    const target = new URL(raw, window.location.origin);
    const decodedPathname = decodeURIComponent(target.pathname);
    if (
      target.origin !== window.location.origin ||
      decodedPathname.startsWith('//') ||
      /[\\\\\u0000-\u001F\u007F]/.test(decodedPathname)
    ) {
      return fallback;
    }
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
}

/* --------------------------------- Login --------------------------------- */

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const signIn = useAuthStore((s) => s.signIn);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    if (params.get('reset') === '1') toast('Password updated. Sign in with your new password.', 'success');
  }, [params]);

  if (initialized && user) return <Navigate to={next} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy(true);
    const res = await signIn(email, password);
    setBusy(false);
    if (res.error) setError(res.error);
    else navigate(next, { replace: true });
  };

  const onGoogle = async () => {
    setError('');
    setGoogleBusy(true);
    try {
      sessionStorage.setItem('flowcv:auth-next', next);
    } catch {
      /* ignore */
    }
    const res = await signInWithGoogle();
    if (res.error) {
      setError(res.error);
      setGoogleBusy(false);
    }
  };

  return (
    <AuthShell>
      <div className="rounded-xl border border-line bg-panel p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight text-ink">Welcome back</h2>
        <p className="mt-1 text-sm text-muted">Sign in to open your resumes and keep building.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          {params.get('reason') === 'timeout' && (
            <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning-bg px-3.5 py-2.5 text-sm text-warning">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                You were signed out after{' '}
                {IDLE_TIMEOUT_MINUTES % 60 === 0
                  ? `${IDLE_TIMEOUT_MINUTES / 60} hour${IDLE_TIMEOUT_MINUTES === 60 ? '' : 's'}`
                  : `${IDLE_TIMEOUT_MINUTES} minutes`}{' '}
                of inactivity. Please sign in again to continue.
              </span>
            </div>
          )}
          {error && <ErrorBanner message={error} />}
          <Field
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            autoComplete="email"
            icon={<Mail className="h-4 w-4" />}
          />
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-ink">Password</span>
              <Link to="/forgot-password" className="text-xs font-medium text-muted underline-offset-2 hover:text-ink hover:underline">
                Forgot password?
              </Link>
            </div>
            <PasswordFieldOnly value={password} onChange={setPassword} autoComplete="current-password" />
          </div>
          <button type="submit" className="btn-primary w-full py-2.5" disabled={busy}>
            {busy ? <Spinner /> : null}
            {busy ? 'Signing in…' : 'Sign in'}
            {!busy && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
        <div className="my-5">
          <Divider />
        </div>
        <GoogleButton onClick={onGoogle} busy={googleBusy} />
        <p className="mt-6 text-center text-sm text-muted">
          New to Fine CV?{' '}
          <Link
            to={`/signup${next !== '/resumes' ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-medium text-ink underline underline-offset-2 hover:opacity-80"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

/* --------------------------------- Signup -------------------------------- */

export function SignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const signUp = useAuthStore((s) => s.signUp);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  if (initialized && user && !needsConfirmation) return <Navigate to={next} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setBusy(true);
    const res = await signUp(email, password, fullName);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.needsConfirmation) {
      setNeedsConfirmation(true);
      return;
    }
    toast('Account created. Welcome to Fine CV!', 'success');
    navigate(next, { replace: true });
  };

  const onGoogle = async () => {
    setError('');
    setGoogleBusy(true);
    try {
      sessionStorage.setItem('flowcv:auth-next', next);
    } catch {
      /* ignore */
    }
    const res = await signInWithGoogle();
    if (res.error) {
      setError(res.error);
      setGoogleBusy(false);
    }
  };

  if (needsConfirmation) {
    return (
      <AuthShell>
        <div className="rounded-xl border border-line bg-panel p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
            <MailCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-xl font-semibold tracking-tight text-ink">Check your email</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            We sent a confirmation link to <span className="font-semibold text-ink">{email}</span>. Click the link to activate your account, then sign in.
          </p>
          <Link to="/login" className="btn-primary mt-6 w-full py-2.5">
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div className="rounded-xl border border-line bg-panel p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight text-ink">Create your account</h2>
        <p className="mt-1 text-sm text-muted">Start building your resume in less than a minute.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          {error && <ErrorBanner message={error} />}
          <Field
            label="Full name"
            value={fullName}
            onChange={setFullName}
            placeholder="Your full name"
            autoComplete="name"
            icon={<UserIcon className="h-4 w-4" />}
          />
          <Field
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            autoComplete="email"
            icon={<Mail className="h-4 w-4" />}
          />
          <div>
            <span className="mb-1.5 block text-xs font-medium text-ink">Password</span>
            <PasswordFieldOnly value={password} onChange={setPassword} autoComplete="new-password" />
            <p className="mt-1.5 text-xs text-muted">At least 6 characters.</p>
          </div>
          <button type="submit" className="btn-primary w-full py-2.5" disabled={busy}>
            {busy ? <Spinner /> : null}
            {busy ? 'Creating account…' : 'Create account'}
            {!busy && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
        <div className="my-5">
          <Divider />
        </div>
        <GoogleButton onClick={onGoogle} busy={googleBusy} label="Sign up with Google" />
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-2 hover:opacity-80">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

/* ----------------------------- Forgot password ---------------------------- */

export function ForgotPasswordPage() {
  const sendPasswordReset = useAuthStore((s) => s.sendPasswordReset);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    const res = await sendPasswordReset(email);
    setBusy(false);
    if (res.error) setError(res.error);
    else setSent(true);
  };

  return (
    <AuthShell>
      <div className="rounded-xl border border-line bg-panel p-6 sm:p-8">
        {sent ? (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
              <MailCheck className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-xl font-semibold tracking-tight text-ink">Check your inbox</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              If an account exists for <span className="font-semibold text-ink">{email}</span>, we've sent a link to reset your password.
            </p>
            <Link to="/login" className="btn-secondary mt-6 w-full py-2.5">
              <ArrowLeft className="h-4 w-4" /> Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <Link to="/login" className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-ink">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
            </Link>
            <h2 className="text-xl font-semibold tracking-tight text-ink">Forgot your password?</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Enter the email associated with your account and we'll send you a link to choose a new password.
            </p>
            <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
              {error && <ErrorBanner message={error} />}
              <Field
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="you@example.com"
                autoComplete="email"
                icon={<Mail className="h-4 w-4" />}
              />
              <button type="submit" className="btn-primary w-full py-2.5" disabled={busy}>
                {busy ? <Spinner /> : null}
                {busy ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          </>
        )}
      </div>
    </AuthShell>
  );
}

/* ----------------------------- Reset password ----------------------------- */

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const updatePassword = useAuthStore((s) => s.updatePassword);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setHasSession(Boolean(data.session));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) setHasSession(true);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    const res = await updatePassword(password);
    setBusy(false);
    if (res.error) setError(res.error);
    else setDone(true);
  };

  return (
    <AuthShell>
      <div className="rounded-xl border border-line bg-panel p-6 sm:p-8">
        {done ? (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-success-border bg-success-bg text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-xl font-semibold tracking-tight text-ink">Password updated</h2>
            <p className="mt-2 text-sm text-muted">Your password has been changed. You're ready to go.</p>
            <button type="button" className="btn-primary mt-6 w-full py-2.5" onClick={() => navigate('/resumes', { replace: true })}>
              Go to My Resumes <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold tracking-tight text-ink">Choose a new password</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">Enter and confirm your new password below.</p>
            {hasSession === false && (
              <div className="mt-4 rounded-lg border border-warning-border bg-warning-bg px-3.5 py-2.5 text-xs leading-relaxed text-warning">
                No active reset session was found. Open the reset link from your email in this browser, or{' '}
                <Link to="/forgot-password" className="font-semibold underline">
                  request a new one
                </Link>
                .
              </div>
            )}
            <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
              {error && <ErrorBanner message={error} />}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-ink">New password</span>
                <PasswordFieldOnly value={password} onChange={setPassword} autoComplete="new-password" />
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-ink">Confirm new password</span>
                <PasswordFieldOnly value={confirm} onChange={setConfirm} autoComplete="new-password" />
              </div>
              <button type="submit" className="btn-primary w-full py-2.5" disabled={busy}>
                {busy ? <Spinner /> : null}
                {busy ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </>
        )}
      </div>
    </AuthShell>
  );
}

/* ----------------------------- OAuth callback ----------------------------- */

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const next = useMemo(() => {
    try {
      return safeNext(sessionStorage.getItem('flowcv:auth-next'));
    } catch {
      return '/resumes';
    }
  }, []);

  const navigated = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const hashError = hashParams.get('error_description') || params.get('error_description') || params.get('error');
        if (hashError) throw new Error(hashError);

        const code = params.get('code');
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          try {
            sessionStorage.removeItem('flowcv:auth-next');
          } catch {
            /* ignore */
          }
          if (alive && !navigated.current) {
            navigated.current = true;
            navigate(next, { replace: true });
          }
          return;
        }
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
          const { data: after } = await supabase.auth.getSession();
          if (after.session) {
            try {
              sessionStorage.removeItem('flowcv:auth-next');
            } catch {
              /* ignore */
            }
            if (alive && !navigated.current) {
              navigated.current = true;
              navigate(next, { replace: true });
            }
            return;
          }
        }
        throw new Error('We could not complete sign-in. Please try again.');
      } catch (err) {
        if (alive) setError(friendlyError(err));
      }
    })();
    return () => {
      alive = false;
    };
  }, [navigate, next, params]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-sm rounded-xl border border-line bg-panel p-8 text-center">
        {error ? (
          <>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-danger-border bg-danger-bg text-danger">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-ink">Sign-in failed</h2>
            <p className="mt-2 text-sm text-muted">{error}</p>
            <Link to="/login" className="btn-primary mt-6 w-full py-2.5">
              Back to sign in
            </Link>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
              <Spinner className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-ink">Signing you in…</h2>
            <p className="mt-1.5 text-sm text-muted">Finishing authentication with your account.</p>
          </>
        )}
      </div>
    </div>
  );
}
