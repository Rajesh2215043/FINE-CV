/**
 * Idle-session timeout.
 *
 * Supabase keeps refreshing the access token in the background, so a plain
 * "token expiry" check would never log an idle-but-open tab out. Instead we
 * track genuine user activity (pointer, keyboard, touch, scroll) in
 * localStorage and, once the user has been inactive for IDLE_TIMEOUT_MS,
 * sign them out via Supabase — which revokes the refresh token server-side.
 * The stored timestamp is shared across tabs, so activity in any tab keeps
 * the session alive, and closing the browser for longer than the timeout
 * signs the user out on their next visit. This applies identically to
 * email/password and Google OAuth sessions because both end up as a regular
 * Supabase session.
 */

const ACTIVITY_KEY = 'flowcv:last-activity';
const CHECK_INTERVAL_MS = 30_000;
// Write at most once every 5s so high-frequency events (mousemove/scroll)
// do not thrash localStorage.
const ACTIVITY_WRITE_THROTTLE_MS = 5_000;

function parseTimeoutMinutes(): number {
  const raw = (import.meta.env.VITE_SESSION_IDLE_TIMEOUT_MINUTES as string | undefined)?.trim();
  const parsed = raw ? Number(raw) : NaN;
  if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  return 60; // default: 1 hour of inactivity
}

/** Idle window after which a signed-in user is logged out automatically. */
export const IDLE_TIMEOUT_MINUTES = parseTimeoutMinutes();
export const IDLE_TIMEOUT_MS = IDLE_TIMEOUT_MINUTES * 60 * 1000;

interface ActivityRecord {
  userId: string;
  lastActivityAt: number;
}

let activeUserId: string | null = null;
let lastWrittenAt = 0;
let watching = false;
let checkTimer: number | null = null;
let expireTimer: number | null = null;
let onExpire: (() => void) | null = null;

function readActivity(): ActivityRecord | null {
  try {
    const raw = window.localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActivityRecord>;
    if (typeof parsed.userId !== 'string' || typeof parsed.lastActivityAt !== 'number') return null;
    return { userId: parsed.userId, lastActivityAt: parsed.lastActivityAt };
  } catch {
    return null;
  }
}

function writeActivity(userId: string, at = Date.now()) {
  try {
    window.localStorage.setItem(ACTIVITY_KEY, JSON.stringify({ userId, lastActivityAt: at }));
  } catch {
    /* storage unavailable (private mode etc.) — in-memory value still applies */
  }
  lastWrittenAt = at;
}

export function clearIdleActivity() {
  try {
    window.localStorage.removeItem(ACTIVITY_KEY);
  } catch {
    /* ignore */
  }
  lastWrittenAt = 0;
}

function isExpired(at: number): boolean {
  return Date.now() - at >= IDLE_TIMEOUT_MS;
}

function scheduleExpiryCheck() {
  if (expireTimer) window.clearTimeout(expireTimer);
  const record = readActivity();
  const last = record && record.userId === activeUserId ? record.lastActivityAt : lastWrittenAt;
  if (!last) return;
  const remaining = IDLE_TIMEOUT_MS - (Date.now() - last);
  // setTimeout max is ~24.8 days, well above our window — no overflow concern.
  expireTimer = window.setTimeout(() => checkIdleNow(), Math.max(0, remaining)) as unknown as number;
}

function checkIdleNow() {
  if (!activeUserId || !onExpire) return;
  const record = readActivity();
  const last = record && record.userId === activeUserId ? record.lastActivityAt : lastWrittenAt;
  if (last && isExpired(last)) {
    const callback = onExpire;
    stopIdleWatch();
    clearIdleActivity();
    callback();
    return;
  }
  scheduleExpiryCheck();
}

function touchActivity() {
  if (!activeUserId) return;
  const now = Date.now();
  if (now - lastWrittenAt < ACTIVITY_WRITE_THROTTLE_MS) return;
  writeActivity(activeUserId, now);
  scheduleExpiryCheck();
}

function onVisibilityChange() {
  // Background tabs throttle timers; re-check immediately when the user returns.
  if (document.visibilityState === 'visible') checkIdleNow();
}

function onStorage(event: StorageEvent) {
  if (event.key !== ACTIVITY_KEY) return;
  // A cleared record just means another tab signed out; Supabase's own
  // cross-tab session sync handles that sign-out here, so nothing to do.
  if (!event.newValue) return;
  try {
    const parsed = JSON.parse(event.newValue) as Partial<ActivityRecord>;
    if (parsed.userId === activeUserId && typeof parsed.lastActivityAt === 'number') {
      lastWrittenAt = parsed.lastActivityAt;
      scheduleExpiryCheck();
    }
  } catch {
    /* ignore malformed cross-tab writes */
  }
}

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel', 'scroll', 'input'] as const;

/**
 * Start watching activity for `userId`.
 * - `resetActivity: true` (fresh sign-in — password or Google): the idle
 *   clock starts now.
 * - `resetActivity: false` (restored/refreshed session): the clock resumes
 *   from the last stored activity, so token refreshes and browser restarts
 *   do NOT extend the session. A stored timestamp already past the timeout
 *   expires the session immediately.
 */
export function startIdleWatch(userId: string, opts: { resetActivity: boolean; onExpire: () => void }): boolean {
  onExpire = opts.onExpire;

  if (!opts.resetActivity) {
    const record = readActivity();
    if (record && record.userId === userId && isExpired(record.lastActivityAt)) {
      // Session was left idle past the timeout (e.g. browser reopened later).
      stopIdleWatch();
      clearIdleActivity();
      opts.onExpire();
      return true;
    }
    if (record && record.userId === userId) {
      lastWrittenAt = record.lastActivityAt;
    } else {
      // No record yet (first run after this feature shipped) — start the clock now.
      writeActivity(userId);
    }
  } else {
    writeActivity(userId);
  }
  activeUserId = userId;

  if (!watching) {
    watching = true;
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, touchActivity, { passive: true });
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', checkIdleNow);
    if (checkTimer) window.clearInterval(checkTimer);
    checkTimer = window.setInterval(checkIdleNow, CHECK_INTERVAL_MS) as unknown as number;
  }
  scheduleExpiryCheck();
  return false;
}

export function stopIdleWatch() {
  if (checkTimer) window.clearInterval(checkTimer);
  if (expireTimer) window.clearTimeout(expireTimer);
  checkTimer = null;
  expireTimer = null;
  if (watching) {
    for (const event of ACTIVITY_EVENTS) {
      window.removeEventListener(event, touchActivity);
    }
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('focus', checkIdleNow);
    watching = false;
  }
  activeUserId = null;
  return false;
}
