// /api/_cors.js — Shared CORS configuration for all CaseDive API routes.

export const ALLOWED_ORIGINS = [
  "https://casedive.ca",
  "https://www.casedive.ca",
  "https://casedive.vercel.app",
];

// A Vercel preview may call its own API, at its deployment or branch address.
// Vercel sets these, so a visitor can't add one. Never in production.
function previewOrigins() {
  if (process.env.VERCEL_ENV !== "preview") return [];
  return [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .filter(Boolean)
    .map((host) => `https://${host}`);
}

export function isOriginAllowed(origin) {
  return ALLOWED_ORIGINS.includes(origin) || previewOrigins().includes(origin);
}

/**
 * Applies CORS headers to the response.
 * @param {object} req - Vercel/Node IncomingMessage
 * @param {object} res - Vercel/Node ServerResponse
 * @param {string} methods - e.g. "POST, OPTIONS" or "GET, OPTIONS"
 * @param {string} headers - e.g. "Content-Type" or "Authorization, Content-Type"
 */
export function applyCorsHeaders(req, res, methods, headers) {
  const origin = req.headers.origin ?? "";
  if (isOriginAllowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", headers);
  res.setHeader("Vary", "Origin");
}
