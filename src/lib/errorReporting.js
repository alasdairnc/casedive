// Loads Sentry after the page, not before it: the library is about a third of
// the first download, and nobody needs it to start using the site. Errors
// thrown before it arrives are queued and sent once it does; the first one
// also makes it load at once.

const MAX_QUEUED = 20;

/**
 * @param {{ dsn?: string, enabled: boolean, loadClient?: () => Promise<{ startSentry: Function, sendReport: Function }> }} options
 * @returns {{ reportReactError: (error: unknown, info?: object) => void }}
 */
export function startErrorReporting({
  dsn,
  enabled,
  loadClient = () => import("./sentryClient.js"),
}) {
  // Off outside production and without a DSN. React errors still reach the
  // console.
  if (!enabled || !dsn) {
    return { reportReactError: (error) => console.error(error) };
  }

  let queue = [];
  let client = null;
  let loading = false;

  const report = (item) => {
    if (client) client.sendReport(item);
    else if (queue.length < MAX_QUEUED) queue.push(item);
    load();
  };
  const onError = (event) =>
    report({ kind: "error", error: event.error, message: event.message });
  const onRejection = (event) =>
    report({ kind: "rejection", error: event.reason });

  // From here on Sentry's own global handlers catch these.
  const stopListening = () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };

  function load() {
    if (loading) return;
    loading = true;
    loadClient()
      .then((loaded) => {
        // Sentry 11 doesn't support Safari 14, which the build still targets.
        // Error reporting must never break the app.
        loaded.startSentry(dsn);
        stopListening();
        client = loaded;
        queue.forEach((item) => client.sendReport(item));
      })
      .catch((err) => {
        stopListening();
        console.error("Sentry failed to start:", err);
      })
      .finally(() => {
        queue = [];
      });
  }

  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);

  // Safari has no requestIdleCallback.
  const loadWhenIdle = () =>
    window.requestIdleCallback
      ? window.requestIdleCallback(load, { timeout: 2000 })
      : setTimeout(load, 200);
  if (document.readyState === "complete") loadWhenIdle();
  else window.addEventListener("load", loadWhenIdle, { once: true });

  return {
    reportReactError: (error, info) => {
      console.error(error);
      report({ kind: "react", error, info });
    },
  };
}
