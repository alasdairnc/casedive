// api/_a2aj.js
// Finding and reading real decisions in A2AJ's open index of Canadian case law
// (https://api.a2aj.ca, free, no key). Only case names, citations and legal
// search terms are ever sent, never what the user typed. Nothing is stored.
import { parseCitation } from "../src/lib/canlii.js";
import { sameCaseName } from "../src/lib/caseNames.js";
import { A2AJ_BASE_URL, A2AJ_TIMEOUT_MS } from "./_constants.js";

// Courts we use, and the first year A2AJ holds. Each court sets its own reuse
// terms: read them and add a row to docs/case-finder.md before adding one here.
// Every court but SCC and NLCA limits commercial use.
export const COURTS = {
  SCC: { from: 1877, level: "scc", province: null },
  ONCA: { from: 1998, level: "appeal", province: "Ontario" },
  BCCA: { from: 1999, level: "appeal", province: "British Columbia" },
  NSCA: { from: 1993, level: "appeal", province: "Nova Scotia" },
  NLCA: { from: 2009, level: "appeal", province: "Newfoundland and Labrador" },
  YKCA: { from: 2000, level: "appeal", province: "Yukon" },
  BCSC: { from: 2000, level: "superior", province: "British Columbia" },
  NSSC: { from: 2001, level: "superior", province: "Nova Scotia" },
  NSPC: { from: 2001, level: "provincial", province: "Nova Scotia" },
};

// Enough to reach the reasons past a long headnote and still have plenty left.
const FETCH_CHARS = 160_000;
const READ_CHARS = 60_000;
const MIN_REASONS_CHARS = 1_000;
const MAX_RESPONSE_BYTES = 3_000_000;
const SEARCH_TERMS = 3;
const SEARCH_HITS_PER_TERM = 5;

// A2AJ allows 1,000 requests an hour and 5,000 a day per address. When it says
// stop, this instance stays away for as long as it asks.
let pausedUntil = 0;

async function request(path, params, deadline) {
  if (Date.now() < pausedUntil) throw new Error("A2AJ: over the request limit");
  const timeoutMs = Math.min(A2AJ_TIMEOUT_MS, deadline - Date.now());
  if (timeoutMs <= 0) throw new Error("A2AJ: out of time");
  const response = await fetch(
    `${A2AJ_BASE_URL}/${path}?${new URLSearchParams(params)}`,
    { signal: AbortSignal.timeout(timeoutMs) },
  );
  if (response.status === 429) {
    const seconds = Number(response.headers.get("retry-after")) || 60;
    pausedUntil = Date.now() + Math.min(seconds, 3600) * 1000;
  }
  if (!response.ok) throw new Error(`A2AJ: HTTP ${response.status}`);
  if (Number(response.headers.get("content-length")) > MAX_RESPONSE_BYTES) {
    throw new Error("A2AJ: response too large");
  }
  const data = await response.json();
  return Array.isArray(data?.results) ? data.results : [];
}

const JUDGMENT_START =
  /\bjudgments?\b[^\n]{0,400}?\bdelivered(?:\s+orally)?\s+by\b|\bjudgment of the court was delivered\b/i;
const REASONS_START =
  /\breasons?\b[^\n]{0,400}?\bdelivered(?:\s+orally)?\s+by\b/i;
const FIRST_PARAGRAPH = /^\s*\[1\]\s*\S/m;

/**
 * The judges' own reasons. Supreme Court headnotes are the publisher's work and
 * aren't free to reuse like the reasons are, so they are cut before anything
 * reads the text. "" when the start of the reasons can't be found.
 */
export function judgesReasons(text, court) {
  const full = String(text || "").replace(/\u2011/g, "-");
  if (court !== "SCC") return full.slice(0, READ_CHARS);
  // The Court's judgment first: a dissent can be printed ahead of it.
  const start =
    full.match(JUDGMENT_START) ||
    full.match(REASONS_START) ||
    full.match(FIRST_PARAGRAPH);
  if (!start || full.length - start.index < MIN_REASONS_CHARS) return "";
  return full.slice(start.index, start.index + READ_CHARS);
}

function toCase(row) {
  const parsed = parseCitation(row?.citation_en);
  if (!parsed || !row.name_en || !COURTS[row.dataset]) return null;
  return {
    citation: row.citation_en,
    title: row.name_en,
    court: row.dataset,
    year: String(row.document_date_en || parsed.year).slice(0, 4),
    text: judgesReasons(row.unofficial_text_en, row.dataset),
  };
}

async function fetchCase(citation, deadline) {
  const rows = await request(
    "fetch",
    { citation, doc_type: "cases", end_char: FETCH_CHARS },
    deadline,
  );
  return rows[0] ? toCase(rows[0]) : null;
}

/** A2AJ files "M.R." with dots but "HOJ" without, so both spellings are tried. */
export function nameQueries(parties) {
  const dotted = String(parties || "")
    .replace(
      /\b(?:Her Majesty the Queen|His Majesty the King|The Queen|The King|Regina|R)\b\.?(?=\s*v\b|\s*$)/gi,
      " ",
    )
    .replace(/\bv\b\.?/g, " ")
    .replace(/[^\p{L}\p{N}'’ ]+/gu, (m) => (m === "." ? "" : " "))
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (/^[A-Z]{2,3}$/.test(w) ? `${w.split("").join(".")}.` : w))
    .join(" ");
  return [...new Set([dotted, dotted.replace(/\./g, "")])].filter(Boolean);
}

async function findByName(parties, parsed, deadline) {
  for (const query of nameQueries(parties)) {
    const rows = await request(
      "search",
      {
        query,
        search_type: "name",
        doc_type: "cases",
        dataset: parsed.courtCode,
        size: 25,
        start_date: `${parsed.year}-01-01`,
        end_date: `${parsed.year}-12-31`,
      },
      deadline,
    );
    const matches = rows.filter((row) =>
      sameCaseName(parties, row.name_en, { strict: true }),
    );
    // Two cases with that name in one year: no way to tell which was meant.
    if (matches.length > 1) return null;
    if (matches.length === 1) return fetchCase(matches[0].citation_en, deadline);
  }
  return null;
}

/**
 * Turn a citation a model wrote into the real decision, or null. The name has
 * to match, and the citation returned is always A2AJ's, never the model's.
 * Throws when A2AJ can't be reached, so an outage isn't taken for "no such case".
 */
export async function findDecision({ citation, title }, deadline) {
  const parsed = parseCitation(citation);
  const parties = parsed?.parties || title;
  const court = COURTS[parsed?.courtCode];
  if (!parties || !court || Number(parsed.year) < court.from) return null;

  let direct = null;
  if (parsed.scrVolume) {
    direct = `[${parsed.year}] ${parsed.scrVolume} SCR ${parsed.scrPage}`;
  } else if (!parsed.isLegacy) {
    direct = `${parsed.year} ${parsed.courtCode} ${parsed.number}`;
  }
  if (direct) {
    const found = await fetchCase(direct, deadline);
    if (found && sameCaseName(parties, found.title)) return found;
  }
  // CanLII numbers aren't in A2AJ, and models sometimes get a number wrong.
  return findByName(parties, parsed, deadline);
}

/** The courts and dates the user's filters allow. */
export function searchScope(filters = {}, now = new Date()) {
  const { jurisdiction = "all", courtLevel = "all", dateRange = "all" } = filters;
  const courts = Object.entries(COURTS)
    .filter(([, c]) => courtLevel === "all" || c.level === courtLevel)
    .filter(
      ([, c]) =>
        jurisdiction === "all" || !c.province || c.province === jurisdiction,
    )
    // Trial decisions bind no one, so they are searched only when asked for.
    .filter(
      ([, c]) =>
        courtLevel !== "all" || c.level === "scc" || c.level === "appeal",
    )
    .map(([code]) => code);
  const fromYear =
    dateRange === "all" ? null : now.getFullYear() - Number(dateRange);
  return { courts, fromYear };
}

/** Citations found with a model's own legal search terms, best placed first. */
export async function searchDecisions(terms, filters, deadline) {
  const { courts, fromYear } = searchScope(filters);
  if (courts.length === 0) return [];
  const ask = (query) =>
    request(
      "search",
      {
        query,
        search_type: "full_text",
        doc_type: "cases",
        dataset: courts.join(","),
        size: SEARCH_HITS_PER_TERM,
        ...(fromYear ? { start_date: `${fromYear}-01-01` } : {}),
      },
      deadline,
    );
  const settled = await Promise.allSettled(
    terms.slice(0, SEARCH_TERMS).map(async (term) => {
      const rows = await ask(term);
      if (rows.length > 0) return rows;
      // Decisions rarely write a section the way the search terms do.
      const loose = term
        .split(" AND ")
        .filter((part) => !/^"?ss?\. ?\d/.test(part.trim()))
        .join(" AND ");
      return loose && loose !== term ? ask(loose) : [];
    }),
  );
  if (settled.length > 0 && settled.every((s) => s.status === "rejected")) {
    throw settled[0].reason;
  }
  const points = new Map();
  for (const { value: rows = [] } of settled) {
    rows.forEach((row, i) => {
      if (!parseCitation(row.citation_en)) return;
      points.set(
        row.citation_en,
        (points.get(row.citation_en) || 0) + 1 / (i + 1),
      );
    });
  }
  return [...points].sort((a, b) => b[1] - a[1]).map(([citation]) => citation);
}

export { fetchCase };
