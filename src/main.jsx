import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import App from "./App.jsx";
import { stripAnalyticsUrl } from "./lib/analyticsUrl.js";
import { startErrorReporting } from "./lib/errorReporting.js";
import "./index.css";

const { reportReactError } = startErrorReporting({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  enabled: import.meta.env.PROD,
});

// React 19 no longer rethrows render errors; it hands them to these hooks.
// Send them to Sentry with the component stack, and keep them in the
// console (Sentry is off outside production).
createRoot(document.getElementById("root"), {
  onUncaughtError: reportReactError,
  onCaughtError: reportReactError,
  onRecoverableError: reportReactError,
}).render(
  <StrictMode>
    <App />
    <Analytics beforeSend={stripAnalyticsUrl} />
  </StrictMode>,
);
