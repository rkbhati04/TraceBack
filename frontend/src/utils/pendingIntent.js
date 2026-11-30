// Stores a visitor's intended action while they sign in, then lets the
// destination page resume it. Uses sessionStorage so it is per-tab and
// short-lived, and never holds credentials.
const KEY = 'traceback_pending_intent';
const MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

export function savePendingIntent(intent) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...intent, createdAt: Date.now() }));
  } catch {
    // Storage unavailable (private mode/quota) — the redirect still works,
    // the visitor just has to re-enter their details.
  }
}

/**
 * Read the pending intent. If `expectedType` is given, only return a matching
 * intent (mismatched intents are left untouched for their own page).
 */
export function readPendingIntent(expectedType) {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const intent = JSON.parse(raw);
    if (!intent || Date.now() - (intent.createdAt || 0) > MAX_AGE_MS) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    if (expectedType && intent.type !== expectedType) return null;
    return intent;
  } catch {
    return null;
  }
}

export function clearPendingIntent() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** Only allow same-origin absolute paths, to prevent open redirects. */
export function safeRedirectPath(path, fallback = '/') {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
    return fallback;
  }
  return path;
}
