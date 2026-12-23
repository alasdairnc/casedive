import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { MASTER_CASE_LAW_DB } from "./src/lib/caselaw/index.js";
import { buildSearchUrl } from "./src/lib/canlii.js";
import {
  ANTHROPIC_MODEL_ID,
  ANTHROPIC_MESSAGES_URL,
  ANTHROPIC_TIMEOUT_MS,
} from "./api/_constants.js";

/**
 * Read a request body. Resolves null if the client aborted mid-request: an
 * unguarded `for await` rejects with "aborted", and as an unhandled rejection
 * that kills the dev server (WebKit e2e runs tear pages down mid-request).
 * @param {import("http").IncomingMessage} req
 * @returns {Promise<Buffer | null>}
 */
async function readBody(req) {
  const chunks = [];
  try {
    for await (const chunk of req) chunks.push(chunk);
  } catch {
    return null;
  }
  return Buffer.concat(chunks);
}

/**
 * A helper function to create a POST-only API handler for the dev server.
 * It handles OPTIONS requests, method validation, and body parsing.
 * @param {(body: any, req: import('http').IncomingMessage, res: import('http').ServerResponse) => Promise<void>} handler
 */
function createApiMiddleware(handler) {
  return async (req, res) => {
    // Handle CORS preflight requests
    if (req.method === "OPTIONS") {
      res.writeHead(200);
      res.end();
      return;
    }

    // Enforce POST method and parse JSON body
    if (req.method !== "POST") {
      res.writeHead(405, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Method not allowed" }));
      return;
    }

    const raw = await readBody(req);
    if (raw === null) return;
    try {
      const body = JSON.parse(raw.toString());
      await handler(body, req, res);
    } catch (err) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: "Invalid JSON or handler error",
          details: err.message,
        }),
      );
    }
  };
}

function findOfflineCase(scenario) {
  const text = String(scenario || "").toLowerCase();
  if (/break\s*and\s*enter|burglar|stolen|theft|house|home/.test(text)) {
    return MASTER_CASE_LAW_DB.find((entry) => entry.title === "R. v. Mann");
  }
  if (/assault|punch|fight|battered|hurt/.test(text)) {
    return MASTER_CASE_LAW_DB.find((entry) => entry.title === "R. v. Jobidon");
  }
  if (/detain|detention|search|seizure|warrant|privacy|phone/.test(text)) {
    return MASTER_CASE_LAW_DB.find((entry) => entry.title === "R. v. Grant");
  }
  if (/delay|11b|jordan|cody|adjourn/.test(text)) {
    return MASTER_CASE_LAW_DB.find((entry) => entry.title === "R. v. Jordan");
  }
  return MASTER_CASE_LAW_DB.find((entry) => entry.title === "R. v. Grant");
}

function buildOfflineAnalyzeResponse(scenario) {
  const selectedCase = findOfflineCase(scenario);
  const caseCitation = selectedCase?.citation || "2009 SCC 32";
  const caseUrl = buildSearchUrl(caseCitation);
  const text = String(scenario || "");
  const summary = /assault|punch|fight|battered|hurt/i.test(text)
    ? "This scenario raises an assault analysis with consent and bodily-harm issues."
    : "This scenario raises a property-offence analysis centred on break and enter and theft. Search-and-seizure issues may also matter depending on the police response.";
  const analysis = selectedCase
    ? `${selectedCase.title} is the closest landmark case available in local preview mode. ${selectedCase.ratio || selectedCase.facts || ""}`
    : "Local preview mode returned a deterministic fallback response because the Anthropic key is not configured.";

  return {
    summary,
    analysis,
    criminal_code: [],
    case_law: selectedCase
      ? [
          {
            citation: selectedCase.citation,
            title: selectedCase.title,
            court: selectedCase.court,
            year: selectedCase.year,
            summary: selectedCase.ratio || selectedCase.facts || summary,
            matched_content:
              selectedCase.facts || selectedCase.ratio || summary,
            verificationStatus: "verified",
            url_canlii: caseUrl,
          },
        ]
      : [],
    civil_law: [],
    charter: [],
    suggestions: [
      "Add more detail about how the entry occurred and what police observed.",
      "Include whether there was a detention, search, or arrest issue.",
    ],
    meta: {
      case_law: {
        source: "local_fallback",
        verifiedCount: selectedCase ? 1 : 0,
        reason: "missing_api_key",
        retrieval: {
          issuePrimary: /assault|punch|fight|battered|hurt/i.test(text)
            ? "assault"
            : "theft",
          searchCalls: 0,
          verificationCalls: 0,
          candidateCount: 1,
          termsTried: 0,
        },
      },
    },
  };
}

export default defineConfig(() => {
  // API keys use process.env directly in dev middleware (Node.js can access all env vars)
  return {
    // scripts/check.sh sets this, so its build never contains real values.
    envDir: process.env.IGNORE_ENV_FILES ? false : undefined,
    plugins: [
      react(),
      {
        name: "api-dev-middleware",
        configureServer(server) {
          // ── /api/analyze ──────────────────────────────────────────────
          server.middlewares.use(
            "/api/analyze",
            createApiMiddleware(async (body, req, res) => {
              const { scenario, filters } = body;
              if (
                !scenario ||
                typeof scenario !== "string" ||
                !scenario.trim()
              ) {
                res.writeHead(400, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ error: "Scenario is required" }));
                return;
              }

              if (!process.env.ANTHROPIC_API_KEY) {
                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(
                  JSON.stringify(
                    buildOfflineAnalyzeResponse(scenario, filters),
                  ),
                );
                return;
              }

              const { buildSystemPrompt } =
                await import("./src/lib/prompts.js");

              try {
                const response = await fetch(ANTHROPIC_MESSAGES_URL, {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "x-api-key": process.env.ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                  },
                  body: JSON.stringify({
                    model: ANTHROPIC_MODEL_ID,
                    max_tokens: 1000,
                    system: buildSystemPrompt(filters || {}),
                    messages: [{ role: "user", content: scenario }],
                  }),
                  signal: AbortSignal.timeout(ANTHROPIC_TIMEOUT_MS),
                });

                const data = await response.json();

                if (!response.ok) {
                  res.writeHead(response.status, {
                    "Content-Type": "application/json",
                  });
                  res.end(
                    JSON.stringify({
                      error:
                        data.error?.message ||
                        `Anthropic API error: ${response.status}`,
                    }),
                  );
                  return;
                }

                const text =
                  data.content?.map((b) => b.text || "").join("") || "";
                const clean = text.replace(/```json|```/g, "").trim();

                try {
                  const parsed = JSON.parse(clean);
                  res.writeHead(200, { "Content-Type": "application/json" });
                  res.end(JSON.stringify(parsed));
                } catch {
                  res.writeHead(500, { "Content-Type": "application/json" });
                  res.end(
                    JSON.stringify({
                      error:
                        "Failed to parse AI response (invalid JSON format)",
                    }),
                  );
                }
              } catch (err) {
                console.error("Analyze middleware error:", err);
                res.writeHead(500, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ error: "Internal server error" }));
              }
            }),
          );

          // ── /api/case-summary ─────────────────────────────────────────
          server.middlewares.use("/api/case-summary", async (req, res) => {
            if (req.method === "OPTIONS") {
              res.writeHead(200);
              res.end();
              return;
            }
            if (req.method !== "POST") {
              res.writeHead(405, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: "Method not allowed" }));
              return;
            }

            const raw = await readBody(req);
            if (raw === null) return;
            let body;
            try {
              body = JSON.parse(raw.toString());
            } catch {
              res.writeHead(400, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: "Invalid JSON" }));
              return;
            }

            const {
              citation,
              title,
              court,
              year,
              summary,
              matchedContent,
              scenario,
            } = body;
            if (!citation) {
              res.writeHead(400, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: "citation is required" }));
              return;
            }

            const prompt = [
              `Citation: ${citation}`,
              title ? `Title: ${title}` : null,
              court ? `Court: ${court}` : null,
              year ? `Year: ${year}` : null,
              summary ? `Existing summary: ${summary}` : null,
              matchedContent ? `Matched context: ${matchedContent}` : null,
              scenario ? `User scenario: ${scenario}` : null,
            ]
              .filter(Boolean)
              .join("\n");

            const system = `You are a Canadian legal research assistant. Given case metadata and context, produce a concise structured summary. Return ONLY valid JSON with these exact keys: facts, held, ratio, keyQuote, significance. Keep each field to 1-3 sentences. Set keyQuote to null if you cannot cite a verbatim passage from the provided context. Never fabricate holdings, quotes, or outcomes.`;

            try {
              const response = await fetch(ANTHROPIC_MESSAGES_URL, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "x-api-key": process.env.ANTHROPIC_API_KEY,
                  "anthropic-version": "2023-06-01",
                },
                body: JSON.stringify({
                  model: ANTHROPIC_MODEL_ID,
                  max_tokens: 800,
                  system,
                  messages: [{ role: "user", content: prompt }],
                }),
                signal: AbortSignal.timeout(ANTHROPIC_TIMEOUT_MS),
              });

              const data = await response.json();
              if (!response.ok) {
                res.writeHead(response.status, {
                  "Content-Type": "application/json",
                });
                res.end(
                  JSON.stringify({
                    error:
                      data.error?.message || `API error: ${response.status}`,
                  }),
                );
                return;
              }

              const text =
                data.content?.map((b) => b.text || "").join("") || "";
              const clean = text.replace(/```json|```/g, "").trim();
              try {
                const parsed = JSON.parse(clean);
                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify(parsed));
              } catch {
                res.writeHead(422, { "Content-Type": "application/json" });
                res.end(
                  JSON.stringify({
                    error: "Could not parse structured summary.",
                  }),
                );
              }
            } catch (err) {
              console.error("case-summary middleware error:", err);
              res.writeHead(500, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: "Internal server error" }));
            }
          });

          // ── /api/verify ──────────────────────────────────────────────
          server.middlewares.use("/api/verify", async (req, res) => {
            if (req.method === "OPTIONS") {
              res.writeHead(200);
              res.end();
              return;
            }
            if (req.method !== "POST") {
              res.writeHead(405, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: "Method not allowed" }));
              return;
            }

            const raw = await readBody(req);
            if (raw === null) return;
            let parsedBody;
            try {
              parsedBody = JSON.parse(raw.toString());
            } catch {
              res.writeHead(400, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: "Invalid JSON" }));
              return;
            }
            const { citations } = parsedBody;

            if (!Array.isArray(citations) || citations.length === 0) {
              res.writeHead(400, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: "citations array is required" }));
              return;
            }

            const {
              parseCitation,
              buildCaseId,
              buildApiUrl,
              buildCaseUrl,
              buildSearchUrl,
            } = await import("./src/lib/canlii.js");

            const apiKey = process.env.CANLII_API_KEY || "";
            const results = {};

            await Promise.all(
              citations.map(async (citation) => {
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
                });
                const caseUrl = buildCaseUrl(
                  parsed.webDbId,
                  parsed.year,
                  caseId,
                );
                const searchUrl = buildSearchUrl(citation);

                if (!apiKey) {
                  const localCase = MASTER_CASE_LAW_DB.find(
                    (entry) =>
                      entry.citation === citation ||
                      entry.title?.toLowerCase() === citation.toLowerCase(),
                  );
                  results[citation] = localCase
                    ? {
                        status: "verified",
                        url: caseUrl,
                        searchUrl,
                        title: localCase.title,
                      }
                    : {
                        status: "unverified",
                        url: caseUrl,
                        searchUrl,
                      };
                  return;
                }

                try {
                  const apiRes = await fetch(
                    buildApiUrl(parsed.apiDbId, caseId, apiKey),
                    { signal: AbortSignal.timeout(8_000) },
                  );
                  if (apiRes.status === 404) {
                    results[citation] = { status: "not_found", searchUrl };
                    return;
                  }
                  if (!apiRes.ok) {
                    results[citation] = { status: "error", searchUrl };
                    return;
                  }
                  const data = await apiRes.json();
                  results[citation] = {
                    status: "verified",
                    url: caseUrl,
                    searchUrl,
                    title: data.title || citation,
                  };
                } catch {
                  results[citation] = { status: "error", searchUrl };
                }
              }),
            );

            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(results));
          });
        },
      },
    ],
    build: {
      // Vite 6's default. Vite 8's default (Safari 16.4, Chrome 111) would
      // drop older iPhones and other browsers the site supports today.
      target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"],
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: "vendor",
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              },
            ],
          },
        },
      },
    },
  };
});
