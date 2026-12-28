// /api/verify.js — Vercel Serverless Function
// Batch-verifies AI-generated case citations against the CanLII API.
// Degrades gracefully when CANLII_API_KEY is not set.

import { redis, rateLimitHeaders } from "./_rateLimit.js";
import { checkRequestRateLimit } from "./_subscription.js";
import { randomUUID, createHash } from "crypto";
import {
  applyStandardApiHeaders,
  handleOptionsAndMethod,
  respondRateLimit,
  validateJsonRequest,
} from "./_apiCommon.js";
import {
  parseCitation,
  buildCaseId,
  buildApiUrl,
  buildCaseUrl,
  buildSearchUrl,
  isReliable404,
  partiesMatch,
} from "../src/lib/canlii.js";
import {
  lookupSection,
  normalizeSection,
} from "../src/lib/criminalCodeData.js";
import { lookupCharterSection } from "../src/lib/charterData.js";
import { lookupCivilLawSection } from "../src/lib/civilLawData.js";
import { lookupStatuteSection } from "../src/lib/statuteLookup.js";
import { API_REDIS_TIMEOUT_MS } from "./_constants.js";
import {
  logRequestStart,
  logRateLimitCheck,
  logValidationError,
  logExternalApiCall,
  logSuccess,
  logError,
} from "./_logging.js";
import { withRedisTimeout } from "./_redisTimeout.js";
import { cachedVerifiedCases, rememberVerifiedCase } from "./_canliiCache.js";

// Matches bare Criminal Code section references like "s. 348(1)(b)", "section 7", "348"
const CRIMINAL_CODE_PATTERN = /^(s\.\s*|section\s+)?\d+/i;

// Matches civil law statute citations with a statute name prefix
const CIVIL_LAW_PATTERN =
  /\b(CDSA|YCJA|CHRA|CEA|CCRA|HTA|MVA|TSA|AHRA|HRC|controlled drugs|youth criminal justice|canadian human rights|human rights code|human rights act|canada evidence|corrections and conditional release|highway traffic|motor vehicle|residential tenanc|traffic safety)\b/i;

// Explicit Criminal Code check
const EXPLICIT_CC_PATTERN = /\b(criminal\s+code|CC)\b/i;

// Enforce the length limit, strip non-printable characters and repair broken
// Unicode, which encodeURIComponent throws on (the slice can cut an emoji in two).
function cleanCitation(raw) {
  return (
    raw
      .slice(0, 500)
      // eslint-disable-next-line no-control-regex -- stripping control chars is the point
      .replace(/[\x00-\x1F\x7F]/g, "")
      .trim()
      .toWellFormed()
  );
}

// Whether this citation would cost a CanLII call.
function needsCanliiLookup(citation) {
  const parsed = parseCitation(citation);
  return Boolean(parsed?.apiDbId && buildCaseId(parsed));
}

// "error" means CanLII failed, not that anything is known about the case. An
// answer holding one is never cached, or a short outage would show for 7 days.
function hasLookupError(results) {
  return Object.values(results).some((result) => result?.status === "error");
}

export default async function handler(req, res) {
  const requestId = req.headers["x-vercel-id"] || randomUUID();
  const startMs = Date.now();
  logRequestStart(req, "verify", requestId);
  applyStandardApiHeaders(req, res, "POST, OPTIONS", "Content-Type");

  if (handleOptionsAndMethod(req, res, "POST")) return;
  if (
    !validateJsonRequest(req, res, {
      requestId,
      endpoint: "verify",
      maxBytes: 50_000,
      logValidationError,
    })
  ) {
    return;
  }

  const { result: rlResult, identity: rlIdentity } =
    await checkRequestRateLimit(req, "verify");
  logRateLimitCheck(requestId, "verify", rlResult, rlIdentity);
  const rlHeaders = rateLimitHeaders(rlResult);
  Object.entries(rlHeaders).forEach(([k, v]) => res.setHeader(k, v));
  if (respondRateLimit(res, rlResult)) return;

  const { citations } = req.body;

  if (!Array.isArray(citations) || citations.length === 0) {
    logValidationError(
      requestId,
      "verify",
      "citations array is required",
      "citations",
    );
    return res.status(400).json({ error: "citations array is required" });
  }
  if (citations.length > 10) {
    logValidationError(requestId, "verify", "Too many citations", "citations");
    return res.status(400).json({ error: "Maximum 10 citations per request." });
  }

  // v2: a 404 on a recent case is now "not_found"; older entries say "unverified".
  const cacheKey = `cache:verify:v2:${createHash("sha256").update(JSON.stringify(citations)).digest("hex")}`;
  if (redis) {
    try {
      const cached = await withRedisTimeout(
        redis.get(cacheKey),
        API_REDIS_TIMEOUT_MS,
      );
      const saved = typeof cached === "string" ? JSON.parse(cached) : cached;
      // Answers saved before errors were kept out can still hold one.
      if (saved && !hasLookupError(saved)) {
        logSuccess(requestId, "verify", 200, Date.now() - startMs, rlResult, {
          cached: true,
          citationsProcessed: citations.length,
        });
        return res.status(200).json(saved);
      }
    } catch {
      // Best-effort cache: on a Redis error, carry on without it.
    }
  }

  const apiKey = process.env.CANLII_API_KEY || "";
  const results = {};

  // api/analyze.js has usually just looked these cases up; reuse its answers.
  const knownCases = apiKey
    ? await cachedVerifiedCases([
        ...new Set(
          citations
            .filter((raw) => typeof raw === "string")
            .map(cleanCitation)
            .filter(needsCanliiLookup),
        ),
      ])
    : new Map();

  // Process in batches of 3 to avoid hammering the CanLII API with 10 simultaneous requests.
  const CONCURRENCY = 3;
  const processCitation = async (rawCitation) => {
    if (!rawCitation || typeof rawCitation !== "string") {
      // Not always a string, and an object's own toString can throw.
      const label = rawCitation === "" ? "" : JSON.stringify(rawCitation);
      results[label] = {
        status: "unparseable",
        searchUrl: buildSearchUrl(""),
      };
      return;
    }
    const citation = cleanCitation(rawCitation);
    if (!citation) {
      results[rawCitation] = {
        status: "unparseable",
        searchUrl: buildSearchUrl(""),
      };
      return;
    }

    // 1. Check for explicit Criminal Code references (e.g., "Criminal Code s. 348")
    if (EXPLICIT_CC_PATTERN.test(citation)) {
      const entry = lookupSection(citation);
      if (entry) {
        results[citation] = {
          status: "verified",
          url: entry.url,
          searchUrl: buildSearchUrl(citation),
          title: entry.title,
          severity: entry.severity,
          maxPenalty: entry.maxPenalty,
        };
        return;
      }
      // If not in main CC, check sentencing subset in civil law
      const foundCivil = lookupCivilLawSection(citation);
      if (foundCivil) {
        results[citation] = {
          status: "verified",
          url: foundCivil.entry.url,
          searchUrl: buildSearchUrl(citation),
          title: foundCivil.entry.title,
          statute: foundCivil.entry.statute,
          jurisdiction: foundCivil.entry.jurisdiction,
        };
        return;
      }
    }

    // 2. Civil law statute citations (CDSA, YCJA, CHRA, etc.)
    if (CIVIL_LAW_PATTERN.test(citation)) {
      // Curated entries first; CDSA/YCJA fall back to the full Act data, which
      // also supplies severity/maxPenalty for curated sections.
      const full = lookupStatuteSection(citation);
      const found = lookupCivilLawSection(citation) || full;
      if (found) {
        results[citation] = {
          status: "verified",
          url: found.entry.url,
          searchUrl: buildSearchUrl(citation),
          title: found.entry.title,
          statute: found.entry.statute,
          jurisdiction: found.entry.jurisdiction,
          ...(full?.entry.severity && {
            severity: full.entry.severity,
            maxPenalty: full.entry.maxPenalty,
          }),
        };
      } else {
        results[citation] = {
          status: "unverified",
          searchUrl: buildSearchUrl(citation),
        };
      }
      return;
    }

    // 3. Charter citations with explicit "Charter" prefix — validate against Charter DB
    if (/charter/i.test(citation)) {
      const entry = lookupCharterSection(citation);
      if (entry) {
        results[citation] = {
          status: "verified",
          url: entry.url,
          searchUrl: buildSearchUrl(citation),
          title: entry.title,
          part: entry.part,
        };
      } else {
        results[citation] = {
          status: "unverified",
          url: "https://laws-lois.justice.gc.ca/eng/const/page-15.html",
          searchUrl: buildSearchUrl(citation),
        };
      }
      return;
    }

    // 4. Bare section references (could be CC or Charter)
    // Guard: skip if this parses as a case citation — year-like numbers (e.g. [1992] in SCR
    // citations) must not be misclassified as Criminal Code section numbers.
    if (CRIMINAL_CODE_PATTERN.test(citation) && !parseCitation(citation)) {
      const sectionNum = normalizeSection(citation);
      const num = parseFloat(sectionNum);

      // Prioritize Charter for bare references in the 1-35 range (except if explicitly specified as CC earlier)
      if (num >= 1 && num <= 35) {
        const charterEntry = lookupCharterSection(citation);
        if (charterEntry) {
          results[citation] = {
            status: "verified",
            url: charterEntry.url,
            searchUrl: buildSearchUrl(citation),
            title: charterEntry.title,
            part: charterEntry.part,
          };
          return;
        }
      }

      // Otherwise check Criminal Code
      const entry = lookupSection(citation);
      if (entry) {
        results[citation] = {
          status: "verified",
          url: entry.url,
          searchUrl: buildSearchUrl(citation),
          title: entry.title,
          severity: entry.severity,
          maxPenalty: entry.maxPenalty,
        };
      } else {
        // Final check for Charter (in case it wasn't caught by the 1-35 check)
        const charterEntry = lookupCharterSection(citation);
        if (charterEntry) {
          results[citation] = {
            status: "verified",
            url: charterEntry.url,
            searchUrl: buildSearchUrl(citation),
            title: charterEntry.title,
          };
        } else {
          // Unverified section — format is valid but not in our lookup
          const url = sectionNum
            ? `https://laws-lois.justice.gc.ca/eng/acts/c-46/section-${sectionNum}.html`
            : "https://laws-lois.justice.gc.ca/eng/acts/c-46/";
          results[citation] = {
            status: "unverified",
            url,
            searchUrl: buildSearchUrl(citation),
          };
        }
      }
      return;
    }

    const parsed = parseCitation(citation);

    if (!parsed) {
      results[citation] = {
        status: "unparseable",
        searchUrl: buildSearchUrl(citation),
      };
      return;
    }

    if (!parsed.apiDbId) {
      results[citation] = {
        status: "unknown_court",
        searchUrl: buildSearchUrl(citation),
      };
      return;
    }

    const caseId = buildCaseId({
      year: parsed.year,
      courtCode: parsed.courtCode,
      number: parsed.number,
      isLegacy: parsed.isLegacy,
    });

    const searchUrl = buildSearchUrl(citation);

    if (!caseId) {
      // Valid citation format but no direct CanLII ID (e.g. SCR citation)
      results[citation] = { status: "unverified", searchUrl };
      return;
    }

    const caseUrl = buildCaseUrl(parsed.webDbId, parsed.year, caseId);

    if (!apiKey) {
      results[citation] = { status: "unverified", url: caseUrl, searchUrl };
      return;
    }

    const known = knownCases.get(citation);
    if (known) {
      results[citation] = {
        status: "verified",
        url: caseUrl,
        searchUrl,
        title: known.title || citation,
      };
      return;
    }

    try {
      const apiStartMs = Date.now();
      const apiRes = await fetch(buildApiUrl(parsed.apiDbId, caseId, apiKey), {
        signal: AbortSignal.timeout(8_000),
      });
      const apiDurationMs = Date.now() - apiStartMs;
      logExternalApiCall(
        requestId,
        "verify",
        "canlii",
        apiRes.status,
        apiDurationMs,
      );

      if (apiRes.status === 404) {
        // The client hides "not_found", so only say it when the miss is reliable.
        results[citation] = {
          status: isReliable404(parsed) ? "not_found" : "unverified",
          searchUrl,
        };
        return;
      }
      if (!apiRes.ok) {
        results[citation] = { status: "error", searchUrl };
        return;
      }

      const ct = apiRes.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        results[citation] = { status: "error", searchUrl };
        return;
      }
      const data = await apiRes.json();
      const canliiTitle = data.title || "";
      if (!partiesMatch(parsed.parties, canliiTitle)) {
        results[citation] = { status: "not_found", searchUrl };
        return;
      }
      results[citation] = {
        status: "verified",
        url: caseUrl,
        searchUrl,
        title: canliiTitle || citation,
      };
      rememberVerifiedCase(citation, results[citation]);
    } catch (err) {
      logError(requestId, "verify", err, 500, 0, {
        citationIndex: citations.indexOf(rawCitation),
      });
      results[citation] = { status: "error", searchUrl };
    }
  };

  for (let i = 0; i < citations.length; i += CONCURRENCY) {
    await Promise.all(citations.slice(i, i + CONCURRENCY).map(processCitation));
  }

  if (redis && !hasLookupError(results)) {
    try {
      await withRedisTimeout(
        redis.setex(cacheKey, 7 * 24 * 60 * 60, JSON.stringify(results)),
        API_REDIS_TIMEOUT_MS,
      );
    } catch {
      // Best-effort cache: on a Redis error, carry on without it.
    }
  }

  logSuccess(requestId, "verify", 200, Date.now() - startMs, rlResult, {
    citationsProcessed: citations.length,
  });
  return res.status(200).json(results);
}
