// The case-law section of an /api/analyze answer, filled after the model has
// written: the case finder's picks, or retrieval ranked by the old rules, with
// the reason recorded in meta.case_law and in retrieval telemetry.

import { Sentry } from "./_sentry.js";
import { findCases } from "./_caseFinder.js";
import { runCaseLawRetrieval } from "./_retrievalOrchestrator.js";
import { logError, logExternalApiCall } from "./_logging.js";
import {
  computeTelemetryReason,
  logRetrievalMetricsAsync,
} from "./_analyzeTelemetry.js";
import { selectTopRetrievedCases, toDisplayCase } from "./_analyzeRanking.js";

// Sets result.case_law and meta.case_law in place.
export async function attachCaseLaw({
  requestId,
  scenario,
  filters,
  apiKey,
  result,
  meta,
  matchedLandmarks,
  finderPicks,
  finderDeadline,
}) {
  if (filters.lawTypes.case_law !== false) {
    const canliiKey = process.env.CANLII_API_KEY || "";
    const retrievalStartMs = Date.now();

    let found = null;
    if (finderPicks) {
      try {
        found = await findCases({
          scenario: scenario.trim(),
          picks: finderPicks,
          named: result.case_law,
          suggestions: result.suggestions,
          filters,
          apiKey,
          deadline: finderDeadline,
        });
      } catch (finderErr) {
        // The old rules below take over.
        console.warn(`[analyze] case finder failed: ${finderErr.message}`);
      }
    }

    if (found) {
      const reason = computeTelemetryReason({
        retrievalError:
          found.meta.upstreamErrors > 0 && found.cases.length === 0,
        finalCaseLawCount: found.cases.length,
      });
      result.case_law = found.cases;
      meta.case_law = {
        source: "case_finder",
        verifiedCount: found.cases.length,
        reason,
        retrieval: found.meta,
      };
      logRetrievalMetricsAsync({
        requestId,
        endpoint: "analyze",
        source: "retrieval",
        scenario,
        filters,
        reason,
        retrievalMeta: found.meta,
        retrievalLatencyMs: Date.now() - retrievalStartMs,
        finalCaseLawCount: found.cases.length,
      });
    } else if (!canliiKey || canliiKey.trim() === "") {
      result.case_law = [];
      meta.case_law = {
        source: "retrieval",
        verifiedCount: 0,
        reason: "missing_api_key",
      };
      logRetrievalMetricsAsync({
        requestId,
        endpoint: "analyze",
        source: "retrieval",
        scenario,
        filters,
        reason: "missing_api_key",
        retrievalLatencyMs: 0,
        finalCaseLawCount: 0,
      });
    } else {
      try {
        const { cases: retrievedCases, meta: retrievalMeta } =
          await runCaseLawRetrieval({
            scenario: scenario.trim(),
            filters,
            aiSuggestions: Array.isArray(result.suggestions)
              ? result.suggestions
              : [],
            aiCaseLaw: Array.isArray(result.case_law) ? result.case_law : [],
            landmarkMatches: matchedLandmarks,
            criminalCode: Array.isArray(result.criminal_code)
              ? result.criminal_code
              : [],
            civilLaw: Array.isArray(result.civil_law) ? result.civil_law : [],
            apiKey: canliiKey,
            maxResults: 10,
            timeoutMs: 7_000,
          });
        const retrievalDurationMs = Date.now() - retrievalStartMs;

        if ((retrievalMeta.verificationCalls || 0) > 0) {
          logExternalApiCall(
            requestId,
            "analyze",
            "canlii-retrieval",
            200,
            retrievalDurationMs,
            {
              ...retrievalMeta,
              casesReturned: retrievedCases.length,
            },
          );
        }

        result.case_law = selectTopRetrievedCases(
          scenario,
          retrievedCases,
          3,
        ).map(toDisplayCase);

        // CanLII or A2AJ failed fast and retrieval came back empty: an outage,
        // not a relevance miss. Logged as "no_verified" it fed the
        // no-verified rate and alert instead of the error rate. Tested on
        // what retrieval returned, not the ranked list: when the ranker
        // drops cases on purpose (a minor traffic stop), that stays a miss.
        const upstreamFailed =
          Number(retrievalMeta.upstreamErrors) > 0 &&
          retrievedCases.length === 0;
        const reason = computeTelemetryReason({
          retrievalError: upstreamFailed,
          reason: retrievalMeta.reason,
          finalCaseLawCount: result.case_law.length,
        });
        meta.case_law = {
          source: "retrieval_ranked",
          verifiedCount: result.case_law.length,
          reason,
          retrieval: {
            fallbackSearchUsed: Boolean(retrievalMeta.fallbackSearchUsed),
            fallbackReason: retrievalMeta.fallbackReason || null,
            retrievalPass: retrievalMeta.retrievalPass || null,
            issuePrimary: retrievalMeta.issuePrimary || null,
            verificationCalls: retrievalMeta.verificationCalls ?? 0,
            candidateCount: retrievalMeta.candidateCount ?? 0,
            termsTried: retrievalMeta.termsTried ?? 0,
            upstreamErrors: retrievalMeta.upstreamErrors ?? 0,
          },
        };
        logRetrievalMetricsAsync({
          requestId,
          endpoint: "analyze",
          source: "retrieval",
          scenario,
          filters,
          reason,
          retrievalMeta,
          retrievalLatencyMs: retrievalDurationMs,
          finalCaseLawCount: result.case_law.length,
          retrievalError: upstreamFailed,
          ...(upstreamFailed ? { errorMessage: "upstream_error" } : {}),
        });
      } catch (retrievalErr) {
        // Keep retrieval-first behavior even on retrieval failures (including timeout).
        if (!retrievalErr?.isTimeout) Sentry.captureException(retrievalErr);
        const retrievalErrMessage =
          retrievalErr && typeof retrievalErr.message === "string"
            ? retrievalErr.message
            : String(retrievalErr);
        const retrievalReason = retrievalErr?.isTimeout
          ? "retrieval_timeout"
          : "retrieval_error";
        console.error(
          `[analyze] Retrieval ${retrievalReason} for requestId ${requestId}: ${retrievalErrMessage}`,
        );
        logError(
          requestId,
          "analyze-retrieval",
          retrievalErr,
          500,
          Date.now() - retrievalStartMs,
        );

        const retrievalDurationMs = Date.now() - retrievalStartMs;
        logRetrievalMetricsAsync({
          requestId,
          endpoint: "analyze",
          source: "retrieval",
          scenario,
          filters,
          reason: computeTelemetryReason({
            retrievalError: true,
            reason: retrievalReason,
            finalCaseLawCount: 0,
          }),
          retrievalLatencyMs: retrievalDurationMs,
          finalCaseLawCount: 0,
          retrievalError: true,
          errorMessage: retrievalErrMessage,
        });

        result.case_law = [];
        meta.case_law = {
          source: "retrieval_error",
          verifiedCount: 0,
          reason: retrievalReason,
        };
      }
    }
  } else {
    result.case_law = [];
    meta.case_law = {
      source: "retrieval",
      verifiedCount: 0,
      reason: "filter_disabled",
    };
    logRetrievalMetricsAsync({
      requestId,
      endpoint: "analyze",
      source: "retrieval",
      scenario,
      filters,
      reason: "filter_disabled",
      retrievalLatencyMs: 0,
      finalCaseLawCount: 0,
    });
  }
}
