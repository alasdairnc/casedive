// The model call for /api/analyze: per-call time budget, one JSON retry, and
// the case-finder writer with today's model as backup.

import { buildSystemPrompt } from "../src/lib/prompts.js";
import { callAnthropic } from "./_anthropic.js";
import { parseModelJson } from "./_modelJson.js";
import { createSectionReader } from "./_answerStream.js";
import { isCaseFinderEnabled } from "./_caseFinder.js";
import {
  ANALYZE_MIN_RETRY_MS,
  ANALYZE_MODEL_TIMEOUT_MS,
  ANALYZE_POST_MODEL_RESERVE_MS,
  ANALYZE_TOTAL_BUDGET_MS,
  CASE_FINDER_WRITER,
} from "./_constants.js";
import { buildStatuteGrounding } from "./_statuteGrounding.js";
import { buildUserPromptContent } from "./_analyzePrompt.js";
import { matchLandmarkCases } from "./_analyzeRanking.js";

// ── Anthropic call ───────────────────────────────────────────────────────────

// Time left for one model call: the per-call cap, or what the request budget
// allows after reserving for the case-law retrieval that follows.
export function modelTimeoutMs(
  deadline,
  now = Date.now(),
  cap = ANALYZE_MODEL_TIMEOUT_MS,
) {
  // Never negative: AbortSignal.timeout() throws a RangeError on a negative delay.
  // At 0 the call aborts at once and the handler answers 504.
  return Math.max(
    0,
    Math.min(cap, deadline - now - ANALYZE_POST_MODEL_RESERVE_MS),
  );
}

// ── Parse with one retry ─────────────────────────────────────────────────────

export async function analyzeWithRetry(
  scenario,
  filters,
  apiKey,
  retrievedCases = [],
  deadline = Date.now() + ANALYZE_TOTAL_BUDGET_MS,
  writer = null,
  early = null,
) {
  // Once a try has put sections on the page, a later one isn't streamed: the
  // reader would see two different answers mixed. The finished one replaces all.
  const streaming = () =>
    early && !early.started
      ? { onText: createSectionReader(early.section) }
      : {};
  const grounding = buildStatuteGrounding(scenario, filters);
  const system = buildSystemPrompt(filters || {}, {
    statuteHints: grounding?.hints,
  });
  const matchedLandmarks =
    filters?.lawTypes?.case_law !== false ? matchLandmarkCases(scenario) : [];
  const messages = [
    {
      role: "user",
      content: buildUserPromptContent(
        scenario,
        matchedLandmarks,
        retrievedCases,
        grounding?.candidates,
      ),
    },
  ];

  // First attempt
  const first = await callAnthropic({
    messages,
    system,
    apiKey,
    ...writer,
    ...streaming(),
    timeoutMs: modelTimeoutMs(deadline, Date.now(), writer?.timeoutMs),
  });
  const raw = first.text;
  const usage = {
    stopReason: first.stopReason,
    outputTokens: first.outputTokens,
  };
  try {
    return {
      result: parseModelJson(raw),
      raw,
      matchedLandmarks,
      grounding,
      usage,
    };
  } catch {
    // No time left for a second call: give up now rather than run past the
    // function limit and lose the whole request. A case-finder writer isn't
    // retried either; writeAnswer hands over to today's model instead.
    if (writer || modelTimeoutMs(deadline) < ANALYZE_MIN_RETRY_MS) {
      return {
        result: null,
        raw,
        matchedLandmarks,
        grounding,
        usage: { ...usage, retrySkipped: true },
      };
    }
    // Retry: feed Claude its bad output back and ask for valid JSON only
    const retryMessages = [
      ...messages,
      { role: "assistant", content: raw },
      {
        role: "user",
        content:
          "Your previous response was not valid JSON. Return only the JSON object as specified — no explanation, no preamble, no markdown fences. Just the raw JSON.",
      },
    ];

    const retry = await callAnthropic({
      messages: retryMessages,
      system,
      apiKey,
      ...streaming(),
      timeoutMs: modelTimeoutMs(deadline),
    });
    const retryRaw = retry.text;
    // Keep the first call's numbers: a truncated first reply that the retry then
    // fixes is the case that shows max_tokens is binding.
    const retryUsage = {
      stopReason: retry.stopReason,
      outputTokens: retry.outputTokens,
      firstStopReason: usage.stopReason,
      firstOutputTokens: usage.outputTokens,
    };
    try {
      return {
        result: parseModelJson(retryRaw),
        raw,
        retryRaw,
        matchedLandmarks,
        grounding,
        usage: retryUsage,
      };
    } catch {
      return {
        result: null,
        raw,
        retryRaw,
        matchedLandmarks,
        grounding,
        usage: retryUsage,
      };
    }
  }
}

/**
 * The written answer. With the case finder on, Sonnet writes it; if that fails
 * for any reason, today's model does, and `fellBack` keeps it out of the cache.
 */
export async function writeAnswer(
  scenario,
  filters,
  apiKey,
  preCases,
  deadline,
  early = null,
) {
  let fellBack = false;
  if (isCaseFinderEnabled()) {
    try {
      const written = await analyzeWithRetry(
        scenario,
        filters,
        apiKey,
        preCases,
        deadline,
        CASE_FINDER_WRITER,
        early,
      );
      if (written.result && typeof written.result === "object") {
        return { ...written, fellBack };
      }
      console.warn(
        `[analyze] case-finder writer gave no usable answer (${written.usage.stopReason})`,
      );
    } catch (err) {
      console.warn(`[analyze] case-finder writer failed: ${err.message}`);
    }
    fellBack = true;
  }
  return {
    ...(await analyzeWithRetry(
      scenario,
      filters,
      apiKey,
      preCases,
      deadline,
      null,
      early,
    )),
    fellBack,
  };
}
