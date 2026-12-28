import { applyCorsHeaders, isOriginAllowed } from "./_cors.js";

export function applyStandardApiHeaders(
  req,
  res,
  methods = "POST, OPTIONS",
  allowHeaders = "Content-Type",
) {
  applyCorsHeaders(req, res, methods, allowHeaders);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Content-Security-Policy", "default-src 'none'");
  res.setHeader("Cache-Control", "no-store");
}

/**
 * Reject disallowed origins (403), answer preflight (200), and enforce the
 * allowed method(s) (405). Returns true when the response has been sent.
 * @param {string|string[]} method — one method or a list, e.g. ["GET", "POST"]
 */
export function handleOptionsAndMethod(req, res, method) {
  const allowedMethods = Array.isArray(method) ? method : [method];
  const origin = req.headers.origin ?? "";
  if (origin && !isOriginAllowed(origin)) {
    res.status(403).json({ error: "Origin not allowed" });
    return true;
  }
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return true;
  }
  if (!allowedMethods.includes(req.method)) {
    res.status(405).json({ error: "Method not allowed" });
    return true;
  }
  return false;
}

export function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Check the content type (415), size (413) and shape (400) of a JSON request.
 * After it returns true, req.body is an object, never null or a list.
 */
export function validateJsonRequest(
  req,
  res,
  { requestId, endpoint, maxBytes, logValidationError },
) {
  const ct = req.headers["content-type"] || "";
  if (!ct.includes("application/json")) {
    logValidationError(
      requestId,
      endpoint,
      "Invalid Content-Type",
      "content-type",
    );
    res.status(415).json({ error: "Content-Type must be application/json" });
    return false;
  }

  // Vercel parses req.body when it is first read and throws on invalid JSON;
  // JSON.stringify can throw on extreme nesting.
  let body;
  let bodySize;
  try {
    body = req.body;
    bodySize = Buffer.byteLength(
      typeof body === "string" ? body : JSON.stringify(body ?? ""),
    );
  } catch {
    logValidationError(requestId, endpoint, "Unreadable JSON body", "body");
    res.status(400).json({ error: "Invalid JSON body" });
    return false;
  }
  if (Number.isFinite(maxBytes) && bodySize > maxBytes) {
    logValidationError(
      requestId,
      endpoint,
      "Request body too large",
      "content-length",
    );
    res.status(413).json({ error: "Request body too large" });
    return false;
  }

  if (!isPlainObject(body)) {
    logValidationError(requestId, endpoint, "Body is not an object", "body");
    res.status(400).json({ error: "Request body must be a JSON object" });
    return false;
  }

  return true;
}

export function respondRateLimit(res, rlResult, messages = {}) {
  if (rlResult.allowed) return false;

  if (rlResult.reason === "backend_unavailable") {
    res.status(503).json({
      error:
        messages.backendUnavailable ||
        "Service temporarily unavailable. Please try again shortly.",
    });
    return true;
  }

  res.status(429).json({
    error: messages.exceeded || "Rate limit exceeded. Please try again later.",
  });
  return true;
}
