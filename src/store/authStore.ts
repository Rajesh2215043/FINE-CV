import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { friendlyError } from '../lib/api';
import { clearIdleActivity, startIdleWatch, stopIdleWatch } from '../lib/idleSession';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  initialized: boolean;
  /** True when the session ended due to the idle timeout (not a manual sign-out). */
  timedOut: boolean;
  init: () => void;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  updatePassword: (password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

let initializing = false;

export const useAuthStore = create<AuthState>((set, get) => {
  // Called by the idle-session watcher when the inactivity window elapses.
  // Signs out through Supabase (revoking the refresh token, so password and
  // Google sessions cannot silently resume) and flags the timeout so the
  // router can send the user to /login with an explanation.
  const expireIdleSession = async () => {
    stopIdleWatch();
    clearIdleActivity();
    set({ user: null, session: null, loading: false, initialized: true, timedOut: true });
    try {
      await supabase.auth.signOut();
    } catch {
      /* ignore — local session is already cleared */
    }
  };

  return {
  user: null,
  session: null,
  loading: true,
  initialized: false,
  timedOut: false,

  init: () => {
    if (initializing || get().initialized) return;
    initializing = true;
    if (!isSupabaseConfigured) {
      set({ loading: false, initialized: true });
      return;
    }
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (data.session?.user) {
          // An idle expiry from the INITIAL_SESSION handler may have already
          // torn this session down — don't resurrect it.
          if (get().timedOut) return;
          const expired = startIdleWatch(data.session.user.id, {
            resetActivity: false,
            onExpire: () => void expireIdleSession(),
          });
          if (expired) return; // expireIdleSession already cleared state
        }
        set({
          session: data.session ?? null,
          user: data.session?.user ?? null,
          loading: false,
          initialized: true,
        });
      })
      .catch(() => set({ loading: false, initialized: true }));

    supabase.auth.onAuthStateChange((event, session) => {
      if (!session?.user) {
        stopIdleWatch();
        set({
          session: null,
          user: null,
          loading: false,
          initialized: true,
        });
        return;
      }
      // Fresh sign-ins (email/password and Google OAuth both surface as
      // SIGNED_IN; password-recovery links as PASSWORD_RECOVERY) restart the
      // idle clock. Restored sessions (INITIAL_SESSION), TOKEN_REFRESHED and
      // USER_UPDATED resume from the stored timestamp, so background token
      // refreshes and browser restarts never extend an idle session.
      // INITIAL_SESSION must NOT count as fresh just because the store user
      // is still null while it fires during boot.
      const isFreshSignIn = event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY';
      // Once an idle expiry has fired, ignore trailing events (e.g. a late
      // INITIAL_SESSION/TOKEN_REFRESHED carrying the dying session) instead
      // of resurrecting the user.
      if (get().timedOut && !isFreshSignIn) return;
      const expired = startIdleWatch(session.user.id, {
        resetActivity: isFreshSignIn,
        onExpire: () => void expireIdleSession(),
      });
      if (expired) return; // expireIdleSession already cleared state
      set({
        session,
        user: session.user,
        loading: false,
        initialized: true,
        timedOut: isFreshSignIn ? false : get().timedOut,
      });
    });
  },

  signIn: async (email, password) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      return {};
    } catch (err) {
      return { error: friendlyError(err) };
    }
  },

  signUp: async (email, password, fullName) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      if (!data.session) return { needsConfirmation: true };
      return {};
    } catch (err) {
      return { error: friendlyError(err) };
    }
  },

  signInWithGoogle: async () => {
    try {
      if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) throw error;
      return {};
    } catch (err) {
      return { error: friendlyError(err) };
    }
  },

  sendPasswordReset: async (email) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      return {};
    } catch (err) {
      return { error: friendlyError(err) };
    }
  },

  updatePassword: async (password) => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      return {};
    } catch (err) {
      return { error: friendlyError(err) };
    }
  },

  signOut: async () => {
    stopIdleWatch();
    clearIdleActivity();
    set({ user: null, session: null, timedOut: false });
    try {
      await supabase.auth.signOut();
    } catch {
      /* ignore */
    }
    set({ user: null, session: null, timedOut: false });
  },
  };
});
