// Retrieval telemetry for /api/analyze: metric writes the response waits for,
// and the reason each search is counted under.

import { logRetrievalMetrics } from "./_retrievalMetrics.js";

// Metrics writes start without blocking the retrieval path, but the response
// must not go out until they settle: once a serverless response ends, the
// function can be frozen and an unfinished Redis write is lost. Writes are one
// pipelined round trip, so waiting costs little. Keyed by requestId because one
// instance can serve overlapping requests.
const pendingMetricWrites = new Map();

export function logRetrievalMetricsAsync(payload) {
  const id = payload.requestId;
  const list = pendingMetricWrites.get(id) || new Set();
  const write = Promise.resolve(logRetrievalMetrics(payload))
    .catch(() => {})
    .finally(() => {
      // Self-cleaning, so error paths that never flush don't leak entries.
      list.delete(write);
      if (list.size === 0 && pendingMetricWrites.get(id) === list) {
        pendingMetricWrites.delete(id);
      }
    });
  list.add(write);
  pendingMetricWrites.set(id, list);
}

export async function flushMetricWrites(requestId) {
  const list = pendingMetricWrites.get(requestId);
  if (list?.size) await Promise.allSettled([...list]);
}

// Deliberate empty results keep their own reason. Flattening them to
// "no_verified" hid the UI's "no search terms" message and counted
// out-of-scope questions as retrieval failures.
const DELIBERATE_EMPTY_REASONS = new Set([
  "non_criminal_scope",
  "no_terms_or_databases",
]);

export function computeTelemetryReason({
  retrievalError = false,
  reason = "",
  finalCaseLawCount = 0,
}) {
  if (retrievalError === true) return "retrieval_error";
  if (reason === "missing_api_key") return "missing_api_key";
  if (finalCaseLawCount === 0 && DELIBERATE_EMPTY_REASONS.has(reason)) {
    return reason;
  }
  return finalCaseLawCount > 0 ? "verified_results" : "no_verified";
}
