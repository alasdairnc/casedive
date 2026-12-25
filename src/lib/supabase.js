const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Read what an email link or OAuth redirect put in the URL. Supabase's
 * implicit flow returns `#access_token=…&type=signup|recovery…` on success
 * (the link in a confirmation or reset email, or a Google redirect) and
 * `#error=…&error_code=otp_expired&error_description=…` (hash or query) on
 * failure. The client clears the hash once it has the session, so this has to
 * run at module load, before anything else touches the URL.
 */
export function parseAuthParams(hash = "", search = "") {
  const fromHash = new URLSearchParams(String(hash).replace(/^#/, ""));
  const fromQuery = new URLSearchParams(String(search).replace(/^\?/, ""));
  const get = (key) => fromHash.get(key) ?? fromQuery.get(key);

  const error = get("error");
  const errorCode = get("error_code");
  const errorDescription = get("error_description");
  const hasSession = Boolean(fromHash.get("access_token"));

  if (!hasSession && !error && !errorCode && !errorDescription) return null;

  return {
    type: get("type"),
    hasSession,
    error: error || errorCode || errorDescription || null,
    errorCode,
    errorDescription,
  };
}

export const initialAuthParams =
  typeof window === "undefined"
    ? null
    : parseAuthParams(window.location.hash, window.location.search);

// Both vars must be present for auth to work.
// In local dev without .env they'll be undefined — auth will be silently disabled.
export const isAuthEnabled = Boolean(supabaseUrl && supabaseAnonKey);

let clientPromise = null;

/**
 * The one shared Supabase client, or null when auth isn't configured. The
 * library is about 55 kB gzipped, so it downloads on the first call. Rejects if
 * that download fails; the next call tries again.
 */
export function getSupabase() {
  if (!isAuthEnabled) return Promise.resolve(null);
  clientPromise ??= import("./supabaseClient.js")
    .then(({ createBrowserClient }) =>
      createBrowserClient(supabaseUrl, supabaseAnonKey),
    )
    .catch((err) => {
      clientPromise = null;
      throw err;
    });
  return clientPromise;
}

// Where supabase-js keeps the session: its own default key, worked out here so
// we can look for a session without loading the library.
// tests/unit/supabaseLazyClient.test.js fails if the library's default changes.
export function sessionStorageKey(url = supabaseUrl) {
  try {
    return `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
  } catch {
    return null;
  }
}

/** Whether this browser holds a session, or the URL just brought one. */
export function mayHaveSession() {
  if (!isAuthEnabled) return false;
  if (initialAuthParams?.hasSession) return true;
  try {
    return window.localStorage.getItem(sessionStorageKey()) !== null;
  } catch {
    // Storage is blocked, so no session could have been kept.
    return false;
  }
}

/**
 * Which extra sign-in options the modal offers. Build-time flag (see
 * docs/auth-setup.md): Google stays off until its OAuth client is configured
 * in Supabase. Email + password is always on.
 */
export const authMethods = Object.freeze({
  google: import.meta.env.VITE_AUTH_GOOGLE === "true",
});

// Where email links and OAuth send the user back to. Every origin used here
// must be on the Supabase redirect allow-list, or Supabase falls back to the
// Site URL.
export function authRedirectUrl() {
  return typeof window === "undefined" ? undefined : window.location.origin;
}
