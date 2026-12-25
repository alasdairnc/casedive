import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getSupabase,
  isAuthEnabled,
  mayHaveSession,
  sessionStorageKey,
  authMethods,
  authRedirectUrl,
  initialAuthParams,
} from "./supabase.js";
import { friendlyAuthError } from "./authErrors.js";

export const AuthContext = createContext(null);

const SESSION_RESTORE_TIMEOUT_MS = 3000;

const WELCOME_COPY = {
  signup: "Email confirmed — you're signed in.",
  email_change: "Email updated — you're signed in.",
};

/**
 * Single source of truth for auth. One getSession() call and one
 * onAuthStateChange subscription for the whole app; components read it via
 * useAuth().
 *
 * The Supabase client loads on demand: straight away when this browser may
 * hold a session, otherwise on the first auth action or when another tab signs
 * in. Everyone else never downloads it.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(mayHaveSession);
  // A reset-password link carries type=recovery. Supabase also fires
  // PASSWORD_RECOVERY once the session lands; seeding from the URL means the
  // prompt still opens if that event beats the subscription.
  const [recovery, setRecovery] = useState(
    isAuthEnabled &&
      Boolean(initialAuthParams?.hasSession) &&
      initialAuthParams?.type === "recovery",
  );
  // One-off message for the app shell: { kind: "welcome" | "linkError", message }
  const [authNotice, setAuthNotice] = useState(null);
  const arrivedViaLink = useRef(
    Boolean(initialAuthParams?.hasSession) &&
      initialAuthParams?.type !== "recovery",
  );
  // Set by the effect below: loads the client and subscribes to it, once.
  const connectRef = useRef(null);

  useEffect(() => {
    // Email link came back with an error (expired / already used link).
    // Supabase leaves these params in the URL, so tidy them away too.
    if (!isAuthEnabled || !initialAuthParams?.error) return;
    const friendly = friendlyAuthError(
      initialAuthParams.errorCode ||
        initialAuthParams.errorDescription ||
        initialAuthParams.error,
    );
    setAuthNotice({ kind: "linkError", message: friendly.message });
    try {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!isAuthEnabled) return undefined;
    let active = true;
    let connecting = null;
    let subscription = null;

    const applySession = (session) => {
      if (!active) return;
      if (session) {
        setUser(session.user);
        setToken(session.access_token);
        if (arrivedViaLink.current) {
          arrivedViaLink.current = false;
          const type = initialAuthParams?.type;
          setAuthNotice({
            kind: "welcome",
            message:
              WELCOME_COPY[type] ||
              `Signed in${session.user?.email ? ` as ${session.user.email}` : ""}.`,
          });
        }
      } else {
        setUser(null);
        setToken(null);
      }
    };

    // Resolves to the client, with this provider subscribed to it.
    const connect = () => {
      connecting ??= getSupabase()
        .then((supabase) => {
          if (!supabase || !active) return supabase;
          ({
            data: { subscription },
          } = supabase.auth.onAuthStateChange((event, session) => {
            applySession(session);
            // Fired when the user lands on the site from a password-reset email
            // link — the app should prompt for a new password.
            if (event === "PASSWORD_RECOVERY" && active) {
              setRecovery(true);
            }
          }));
          return supabase;
        })
        .catch((err) => {
          connecting = null; // the download failed; let the next action retry
          throw err;
        });
      return connecting;
    };
    connectRef.current = connect;

    const restoreSession = () =>
      connect()
        .then((supabase) => supabase?.auth.getSession())
        .then((result) => applySession(result?.data?.session ?? null))
        .catch(() => {
          /* stay signed out; the header still offers Sign In */
        });

    let loadingFallback;
    if (mayHaveSession()) {
      // The header hides Sign In while loading. If getSession() ever stalls
      // (it waits on a cross-tab storage lock), stop waiting and show it anyway;
      // a late session still arrives through onAuthStateChange.
      loadingFallback = setTimeout(() => {
        if (active) setLoading(false);
      }, SESSION_RESTORE_TIMEOUT_MS);
      restoreSession().finally(() => {
        clearTimeout(loadingFallback);
        if (active) setLoading(false);
      });
    }

    // Signing in on another tab signs this one in too. Once connected, the
    // client hears about that itself; until then, watch for the stored session.
    const onStorage = (event) => {
      if (connecting || !event.newValue) return;
      if (event.key === sessionStorageKey()) restoreSession();
    };
    window.addEventListener("storage", onStorage);

    return () => {
      active = false;
      connectRef.current = null;
      clearTimeout(loadingFallback);
      window.removeEventListener("storage", onStorage);
      subscription?.unsubscribe();
    };
  }, []);

  // Runs one auth call and returns its result. Resolves to { error } when auth
  // is off or the client couldn't be downloaded, like any other failed call.
  const withClient = useCallback(async (call) => {
    let supabase;
    try {
      supabase = await connectRef.current?.();
    } catch {
      // Worded so friendlyAuthError() shows its connection message.
      return { error: { message: "Failed to fetch" } };
    }
    if (!supabase) return { error: { message: "Auth not configured" } };
    return call(supabase.auth);
  }, []);

  const signIn = useCallback(
    async (email, password) => {
      const { data, error } = await withClient((auth) =>
        auth.signInWithPassword({
          email,
          password,
        }),
      );
      if (error) return error.message;
      if (data?.session) {
        setUser(data.user);
        setToken(data.session.access_token);
      }
      return null;
    },
    [withClient],
  );

  const signUp = useCallback(
    async (email, password) => {
      const { data, error } = await withClient((auth) =>
        auth.signUp({
          email,
          password,
          options: { emailRedirectTo: authRedirectUrl() },
        }),
      );
      if (error) return { error: error.message, needsConfirmation: false };
      if (data?.session) {
        // Email confirmation disabled in Supabase — user is signed in right away.
        setUser(data.user);
        setToken(data.session.access_token);
        return { error: null, needsConfirmation: false };
      }
      // No session: Supabase sent a confirmation email. This is also what an
      // already-registered email returns (enumeration-safe), so the caller
      // should show a neutral "check your email" notice either way.
      return { error: null, needsConfirmation: true };
    },
    [withClient],
  );

  // Check the code from a confirmation or reset email. Success signs the user
  // in: a "signup" code confirms the address, a "recovery" code opens a reset
  // session (and fires PASSWORD_RECOVERY, so the app prompts for a new
  // password). A wrong and an expired code return the same error.
  const verifyEmailCode = useCallback(
    async (email, token, type) => {
      const { data, error } = await withClient((auth) =>
        auth.verifyOtp({
          email,
          token,
          type,
        }),
      );
      if (error) return error.message;
      if (data?.session) {
        setUser(data.user);
        setToken(data.session.access_token);
      }
      return null;
    },
    [withClient],
  );

  // The modal closes on success, so say it worked the way an emailed
  // confirmation link does: the same welcome toast.
  const verifySignupCode = useCallback(
    async (email, token) => {
      const err = await verifyEmailCode(email, token, "signup");
      if (!err) {
        setAuthNotice({ kind: "welcome", message: WELCOME_COPY.signup });
      }
      return err;
    },
    [verifyEmailCode],
  );

  const verifyRecoveryCode = useCallback(
    (email, token) => verifyEmailCode(email, token, "recovery"),
    [verifyEmailCode],
  );

  const signInWithGoogle = useCallback(async () => {
    const { error } = await withClient((auth) =>
      auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: authRedirectUrl() },
      }),
    );
    // On success the browser navigates away to Google.
    return error ? error.message : null;
  }, [withClient]);

  const resendConfirmation = useCallback(
    async (email) => {
      const { error } = await withClient((auth) =>
        auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: authRedirectUrl() },
        }),
      );
      return error ? error.message : null;
    },
    [withClient],
  );

  const resetPassword = useCallback(
    async (email) => {
      const { error } = await withClient((auth) =>
        auth.resetPasswordForEmail(email, {
          redirectTo: authRedirectUrl(),
        }),
      );
      return error ? error.message : null;
    },
    [withClient],
  );

  const updatePassword = useCallback(
    async (password) => {
      const { error } = await withClient((auth) =>
        auth.updateUser({ password }),
      );
      return error ? error.message : null;
    },
    [withClient],
  );

  const clearRecovery = useCallback(() => setRecovery(false), []);
  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  const signOut = useCallback(async () => {
    let supabase;
    try {
      supabase = await connectRef.current?.();
      // Supabase drops the stored session even when the revoke call fails.
      await supabase?.auth.signOut();
    } catch {
      // It can still throw before reaching that cleanup (e.g. timing out on
      // the cross-tab storage lock). Drop the stored session ourselves so a
      // reload doesn't sign the user straight back in.
      try {
        const key = supabase?.auth?.storageKey ?? sessionStorageKey();
        if (key) window.localStorage.removeItem(key);
      } catch {
        /* storage blocked: nothing more we can do */
      }
    }
    setUser(null);
    setToken(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      recovery,
      authNotice,
      isAuthEnabled,
      authMethods,
      signIn,
      signUp,
      verifySignupCode,
      verifyRecoveryCode,
      signInWithGoogle,
      resendConfirmation,
      signOut,
      resetPassword,
      updatePassword,
      clearRecovery,
      clearAuthNotice,
    }),
    [
      user,
      token,
      loading,
      recovery,
      authNotice,
      signIn,
      signUp,
      verifySignupCode,
      verifyRecoveryCode,
      signInWithGoogle,
      resendConfirmation,
      signOut,
      resetPassword,
      updatePassword,
      clearRecovery,
      clearAuthNotice,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
