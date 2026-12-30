// /api/analyze.js — Vercel Serverless Function
// Keeps the Anthropic API key server-side

import { randomUUID } from "crypto";
import { initSentry, Sentry } from "./_sentry.js";
initSentry();
import { rateLimitHeaders, redis } from "./_rateLimit.js";
import { checkRequestRateLimit } from "./_subscription.js";
import { createResponder } from "./_answerStream.js";
import { isCaseFinderEnabled, pickFromCorpus } from "./_caseFinder.js";
import { runCaseLawRetrieval } from "./_retrievalOrchestrator.js";
import {
  applyStandardApiHeaders,
  handleOptionsAndMethod,
  respondRateLimit,
  validateJsonRequest,
} from "./_apiCommon.js";
import {
  API_REDIS_TIMEOUT_MS,
  ANALYZE_POST_MODEL_RESERVE_MS,
  ANALYZE_TOTAL_BUDGET_MS,
} from "./_constants.js";
import { normalizeFilters } from "./_filters.js";
import { withRedisTimeout } from "./_redisTimeout.js";
import {
  logRequestStart,
  logRateLimitCheck,
  logValidationError,
  logCacheHit,
  logCacheMiss,
  logExternalApiCall,
  logSuccess,
  logError,
} from "./_logging.js";
import {
  computeTelemetryReason,
  flushMetricWrites,
  logRetrievalMetricsAsync,
} from "./_analyzeTelemetry.js";
import {
  CACHE_TTL_S,
  cacheKey,
  ensureMetaContainer,
  hasDegradedCaseLaw,
  withRequestId,
} from "./_analyzeCache.js";
import {
  matchLandmarkCases,
  selectTopRetrievedCases,
  toDisplayCase,
} from "./_analyzeRanking.js";
import {
  correctAggravatedLabel,
  correctAssaultParagraph,
  dropBroaderSectionDuplicates,
  fixCharter,
  fixCriminalCode,
  fixEarlySection,
  groundCivilLaw,
} from "./_analyzeFixes.js";
import {
  analyzeWithRetry,
  modelTimeoutMs,
  writeAnswer,
} from "./_analyzeModel.js";
import { attachCaseLaw } from "./_analyzeCaseLaw.js";

// The pieces live in _analyze*.js helpers (prompt, model, cache, ranking,
// fixes, case law, telemetry); underscore files are not deployed as functions.

export const __testables = {
  toDisplayCase,
  correctAssaultParagraph,
  correctAggravatedLabel,
  fixCriminalCode,
  dropBroaderSectionDuplicates,
  selectTopRetrievedCases,
  matchLandmarkCases,
  modelTimeoutMs,
  analyzeWithRetry,
  writeAnswer,
};

// ── Handler ──────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  const requestId = req.headers["x-vercel-id"] || randomUUID();
  const startMs = Date.now();
  logRequestStart(req, "analyze", requestId);
  applyStandardApiHeaders(req, res, "POST, OPTIONS", "Content-Type");

  if (handleOptionsAndMethod(req, res, "POST")) return;
  if (
    !validateJsonRequest(req, res, {
      requestId,
      endpoint: "analyze",
      maxBytes: 50_000,
      logValidationError,
    })
  ) {
    return;
  }

  const { result: rlResult, identity: rlIdentity } =
    await checkRequestRateLimit(req, "analyze");
  logRateLimitCheck(requestId, "analyze", rlResult, rlIdentity);
  const rlHeaders = rateLimitHeaders(rlResult);
  Object.entries(rlHeaders).forEach(([k, v]) => res.setHeader(k, v));
  if (respondRateLimit(res, rlResult)) return;

  const { scenario, filters: rawFilters } = req.body;

  if (!scenario || typeof scenario !== "string" || !scenario.trim()) {
    logValidationError(
      requestId,
      "analyze",
      "Scenario is required",
      "scenario",
    );
    return res.status(400).json({ error: "Scenario is required" });
  }
  if (scenario.length > 5000) {
    logValidationError(requestId, "analyze", "Scenario too long", "scenario");
    return res
      .status(400)
      .json({ error: "Scenario must be 5,000 characters or fewer." });
  }

  const filters = normalizeFilters(rawFilters);
  const responder = createResponder(req, res, requestId);

  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      logValidationError(
        requestId,
        "analyze",
        "ANTHROPIC_API_KEY is not configured",
        "environment",
      );
      return res
        .status(503)
        .json({ error: "Analysis service temporarily unavailable." });
    }

    // Check cache first
    if (redis) {
      try {
        const cacheKeyStr = cacheKey(scenario, filters);
        const cached = await withRedisTimeout(
          redis.get(cacheKeyStr),
          API_REDIS_TIMEOUT_MS,
        );
        const cachedResult = cached
          ? typeof cached === "string"
            ? JSON.parse(cached)
            : cached
          : null;
        // Degraded entries written before this check existed can still be in
        // Redis; analyze those again instead of serving them.
        if (cachedResult && !hasDegradedCaseLaw(cachedResult)) {
          if (filters.lawTypes.case_law !== false) {
            const cachedCaseLaw = Array.isArray(cachedResult?.case_law)
              ? cachedResult.case_law
              : [];
            const cachedCaseLawMeta =
              cachedResult?.meta && typeof cachedResult.meta === "object"
                ? cachedResult.meta.case_law || {}
                : {};

            logRetrievalMetricsAsync({
              requestId,
              endpoint: "analyze",
              source: "cache",
              scenario,
              filters,
              reason: computeTelemetryReason({
                reason:
                  typeof cachedCaseLawMeta.reason === "string"
                    ? cachedCaseLawMeta.reason
                    : "",
                finalCaseLawCount: cachedCaseLaw.length,
              }),
              retrievalLatencyMs: 0,
              finalCaseLawCount: cachedCaseLaw.length,
              retrievalMeta: {
                verifiedCount:
                  typeof cachedCaseLawMeta.verifiedCount === "number"
                    ? cachedCaseLawMeta.verifiedCount
                    : cachedCaseLaw.length,
              },
              cacheHit: true,
            });
          }

          logCacheHit(requestId, "analyze", cacheKeyStr);
          logSuccess(
            requestId,
            "analyze",
            200,
            Date.now() - startMs,
            rlResult,
            { cacheUsed: true },
          );
          await flushMetricWrites(requestId);
          return res.status(200).json(withRequestId(cachedResult, requestId));
        }
        logCacheMiss(requestId, "analyze");
      } catch {
        /* cache miss — proceed normally */
      }
    }

    // Pre-model pass: retrieval with no model input yet, so it only matches the
    // local corpus (landmark seeds and the fact-anchored fallback) and makes no
    // CanLII calls. Its cases go into the user message as reference context.
    // The pass after the model call is the one that looks citations up.
    let preRetrievedCases = [];
    const canliiKey = process.env.CANLII_API_KEY || "";
    if (filters.lawTypes.case_law !== false && canliiKey) {
      try {
        const { cases: preCases } = await runCaseLawRetrieval({
          scenario: scenario.trim(),
          filters,
          aiSuggestions: [],
          aiCaseLaw: [],
          landmarkMatches: [],
          criminalCode: [],
          apiKey: canliiKey,
          maxResults: 5,
          timeoutMs: 5_000,
        });
        preRetrievedCases = preCases;
      } catch {
        // Best-effort — Anthropic call proceeds without grounding blocks.
      }
    }

    // Leaves the old rules their usual time if the case finder fails.
    const finderDeadline =
      startMs + ANALYZE_TOTAL_BUDGET_MS - ANALYZE_POST_MODEL_RESERVE_MS;
    const finderPicks =
      isCaseFinderEnabled() && filters.lawTypes.case_law !== false
        ? pickFromCorpus({
            scenario: scenario.trim(),
            apiKey,
            deadline: finderDeadline,
          })
        : null;
    // findCases handles a failed pick; this stops an unhandled rejection if the
    // answer fails first and findCases never runs.
    finderPicks?.catch(() => {});

    // Each section goes to the browser as soon as the model has written it.
    let firstSectionMs = null;
    const early = responder.accepts
      ? {
          get started() {
            return responder.started;
          },
          section(key, value) {
            responder.section(
              key,
              fixEarlySection(key, value, scenario, filters),
            );
            if (responder.started) firstSectionMs ??= Date.now() - startMs;
          },
        }
      : null;

    const anthropicStartMs = Date.now();
    const { result, retryRaw, matchedLandmarks, grounding, usage, fellBack } =
      await writeAnswer(
        scenario,
        filters,
        apiKey,
        preRetrievedCases,
        startMs + ANALYZE_TOTAL_BUDGET_MS,
        early,
      );
    const anthropicDurationMs = Date.now() - anthropicStartMs;
    logExternalApiCall(
      requestId,
      "analyze",
      "anthropic",
      200,
      anthropicDurationMs,
      {
        retried: !!retryRaw,
        ...(fellBack ? { fellBack } : {}),
        ...(firstSectionMs === null ? {} : { firstSectionMs }),
        ...usage,
      },
    );

    if (!result) {
      logValidationError(
        requestId,
        "analyze",
        "AI returned unstructured response",
        "ai_output",
      );
      return responder.send(422, {
        error:
          "The AI returned an unstructured response for this scenario. Try adding more detail — specify the location, what happened, and any relevant context.",
      });
    }

    // Phase B retrieval-first path: use retrieved verified case-law as final source.
    const meta = ensureMetaContainer(result);
    result.criminal_code = fixCriminalCode(result.criminal_code, scenario);
    result.charter = fixCharter(result.charter);

    // Record what the grounding offered and what it changed.
    const grounded = groundCivilLaw(result, filters, scenario);
    if (grounded) meta.statutes = { ...(grounding?.meta || {}), ...grounded };

    await attachCaseLaw({
      requestId,
      scenario,
      filters,
      apiKey,
      result,
      meta,
      matchedLandmarks,
      finderPicks,
      finderDeadline,
    });

    // Store in cache (fire-and-forget), unless something was failing.
    const finderFailed =
      Boolean(finderPicks) && meta.case_law.source !== "case_finder";
    const cacheable = !hasDegradedCaseLaw(result) && !fellBack && !finderFailed;
    if (redis && cacheable) {
      withRedisTimeout(
        redis.setex(
          cacheKey(scenario, filters),
          CACHE_TTL_S,
          JSON.stringify(result),
        ),
        API_REDIS_TIMEOUT_MS,
      ).catch(() => {});
    }

    logSuccess(requestId, "analyze", 200, Date.now() - startMs, rlResult, {
      cached: Boolean(redis) && cacheable,
    });
    await flushMetricWrites(requestId);
    return responder.send(200, withRequestId(result, requestId));
  } catch (err) {
    await flushMetricWrites(requestId);
    // The model call hit its time cap. Say so instead of a generic 500, and keep
    // it out of Sentry as an exception (logError still records it).
    if (err?.name === "TimeoutError" || err?.name === "AbortError") {
      logError(requestId, "analyze", err, 504, Date.now() - startMs);
      return responder.send(504, {
        error:
          "The analysis took too long. Please try again, or shorten the scenario.",
      });
    }
    Sentry.captureException(err);
    const statusCode = err.status
      ? err.status >= 500
        ? 502
        : err.status
      : 500;
    logError(requestId, "analyze", err, statusCode, Date.now() - startMs);
    if (err.status) {
      return responder.send(statusCode, {
        error: "Analysis service temporarily unavailable.",
      });
    }
    return responder.send(500, { error: "Internal server error" });
  }
}
