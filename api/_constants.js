// Centralized API/runtime constants for easier tuning.

export const ANALYZE_CACHE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const ANTHROPIC_MESSAGES_URL = "https://api.anthropic.com/v1/messages";
export const ANTHROPIC_TIMEOUT_MS = 25_000;
// /api/analyze may run 60 s (vercel.json). One model call gets up to
// ANALYZE_MODEL_TIMEOUT_MS; a bad-JSON retry only runs if ANALYZE_MIN_RETRY_MS is
// left once the post-model case-law retrieval has been reserved for. The shorter
// ANTHROPIC_TIMEOUT_MS stays for endpoints with a 30 s limit (case-summary).
export const ANALYZE_TOTAL_BUDGET_MS = 55_000;
export const ANALYZE_MODEL_TIMEOUT_MS = 40_000;
export const ANALYZE_POST_MODEL_RESERVE_MS = 8_000;
export const ANALYZE_MIN_RETRY_MS = 12_000;
// Sized for Haiku 4.5 (median 894 output tokens, max 1800 over 131 recordings).
// Haiku 5.5 writes about 2.7x as much (median 2448, max 4031) and needs about
// 5000, so a model change has to move this too; see docs/model-upgrade-plan.md.
// Judge it from stopReason / outputTokens in the handler's logs.
export const ANALYZE_MAX_TOKENS = 1800;
export const ANTHROPIC_MODEL_ID =
  process.env.ANTHROPIC_MODEL_ID || "claude-haiku-4-5-20251001";

// Case finder (CASE_FINDER=on, docs/case-finder.md). Sonnet writes the answer,
// Haiku picks and reads cases. Both think before answering and can't be told not
// to, so the token caps are well above what the visible reply needs.
export const CASE_FINDER_WRITER = {
  model: "claude-sonnet-5-6",
  maxTokens: 8000,
  effort: "low",
  // Leaves time for today's model to answer if this one fails.
  timeoutMs: 28_000,
};
export const CASE_FINDER_READER = {
  model: "claude-haiku-5-5",
  maxTokens: 4000,
  effort: "low",
  timeoutMs: 15_000,
};
// Picking from the whole list needs more thought than reading one decision.
export const CASE_FINDER_PICKER_EFFORT = "medium";
export const A2AJ_BASE_URL = "https://api.a2aj.ca";
export const A2AJ_TIMEOUT_MS = 6_000;

export const API_REDIS_TIMEOUT_MS = 500;

// Redis timeouts are endpoint-specific because threshold checks must fail fast.
export const RATE_LIMIT_REDIS_TIMEOUT_MS = 500;
export const RETRIEVAL_THRESHOLDS_REDIS_TIMEOUT_MS = 500;
export const RETRIEVAL_HEALTH_STORE_REDIS_TIMEOUT_MS = 2000;
