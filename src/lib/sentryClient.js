// The only module that imports the Sentry browser library. errorReporting.js
// loads it after the page has loaded. Named imports, so unused parts of the
// library stay out of the bundle.
import {
  browserTracingIntegration,
  captureException,
  captureMessage,
  init,
  reactErrorHandler,
} from "@sentry/react";
import { SENTRY_BASE_OPTIONS } from "./sentryOptions.js";

export function startSentry(dsn) {
  init({
    ...SENTRY_BASE_OPTIONS,
    dsn,
    environment: import.meta.env.MODE,
    integrations: [browserTracingIntegration()],
  });
}

// The callback only marks the error as handled by one, as it was when Sentry
// wrapped the console.error callback; errorReporting.js does the logging.
const sendReactError = reactErrorHandler(() => {});

/** Send one item queued by errorReporting.js. */
export function sendReport({ kind, error, info, message }) {
  if (kind === "react") {
    sendReactError(error, info);
    return;
  }
  // The mechanism Sentry's own global handlers would have recorded.
  const mechanism = {
    handled: false,
    type:
      kind === "rejection"
        ? "auto.browser.global_handlers.onunhandledrejection"
        : "auto.browser.global_handlers.onerror",
  };
  if (error === undefined && message) captureMessage(message, "error");
  else captureException(error, { mechanism });
}
