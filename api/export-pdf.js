// /api/export-pdf.js — Vercel Serverless Function
// Generates a branded CaseDive PDF from analysis results.

import { redis, rateLimitHeaders } from "./_rateLimit.js";
import { checkRequestRateLimit } from "./_subscription.js";
import PDFDocument from "pdfkit";
import { randomUUID, createHash } from "crypto";
import {
  applyStandardApiHeaders,
  handleOptionsAndMethod,
  isPlainObject,
  respondRateLimit,
  validateJsonRequest,
} from "./_apiCommon.js";
import {
  logRequestStart,
  logRateLimitCheck,
  logValidationError,
  logSuccess,
} from "./_logging.js";
import { API_REDIS_TIMEOUT_MS } from "./_constants.js";
import { withRedisTimeout } from "./_redisTimeout.js";
import { orderedSections } from "../src/lib/resultSections.js";

// Printed on white, so the site's teal (#2DD4BF) is darkened to stay readable.
const ACCENT = "#0F766E";
const TEXT = "#2c2825";
const TEXT_SECONDARY = "#6b6258";
const BORDER = "#d8d0c4";
const MARGIN = 60;
// Room under the text for the footer.
const BOTTOM_MARGIN = 72;
// The results cover statutes, case law and the Charter, not only the Code.
const DOC_TITLE = "Legal research summary";
const FOOTER_TEXT =
  "Educational tool only — not legal advice. Verify citations at canlii.org";
// Sentence case, as in docs/design-system.md, in the page's order.
const SECTION_LABELS = {
  criminal_code: "Criminal Code",
  civil_law: "Other statutes",
  case_law: "Case law",
  charter: "Charter rights",
};
// Bump when the layout changes, so a cached copy of the old layout isn't served.
// v3: the pre-2000 case label is reworded to match the page.
const PDF_LAYOUT_VERSION = "v3";

// Strip control characters and PDF structure keywords that could corrupt the document.
// Preserves printable ASCII, \n, \t. Does NOT strip Unicode.
function sanitizePdfText(str) {
  if (typeof str !== "string") return "";
  return (
    str
      // eslint-disable-next-line no-control-regex -- stripping control chars is the point
      .replace(/[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f]/g, "") // control chars (keep \n \t)
      .replace(/%%EOF/gi, "") // PDF end-of-file marker
      .slice(0, 20_000)
  ); // hard cap per field
}

// Strip HTML tags and sanitize a string field for PDF insertion.
function cleanField(str) {
  if (typeof str !== "string") return "";
  let prev;
  let out = str;
  do {
    prev = out;
    out = out.replace(/<\/?[^>]+>/g, "");
  } while (out !== prev);
  return sanitizePdfText(out);
}

const MAX_SUMMARY_LEN = 5_000;
const MAX_ANALYSIS_LEN = 10_000;
const MAX_ARRAY_ITEMS = 20;
const MAX_CASE_LAW_ITEMS = 10;

function isExportableItem(item) {
  return (
    isPlainObject(item) &&
    (item.citation == null || typeof item.citation === "string")
  );
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// What one result shows: a case's name over its citation, or a section.
export function pdfEntry(item, key, verifs = {}) {
  const citation = sanitizePdfText(item.citation || item.section || "");
  const verification = verifs[citation];
  const title =
    key === "case_law"
      ? cleanField(item.title || verification?.title || "").trim()
      : "";
  const hasName = Boolean(title) && title !== citation;
  return {
    heading: hasName ? title : citation,
    subline: hasName ? citation : "",
    check: key === "case_law" ? caseCheckLabel(citation, verification) : null,
    summary: sanitizePdfText(item.summary || item.description || ""),
  };
}

// The CanLII check's answer, worded as on the page. No answer, no label.
function caseCheckLabel(citation, verification) {
  const status = verification?.status;
  if (status === "verified") return { text: "Verified on CanLII", ok: true };
  if (status !== "unverified" && status !== "not_found") return null;
  const year = Number(/^\[?(\d{4})/.exec(citation)?.[1]);
  const text =
    year > 0 && year < 2000
      ? "Decided before 2000 — check CanLII"
      : "Not confirmed — check CanLII";
  return { text, ok: false };
}

function entryHeight(doc, entry, width) {
  let height = doc
    .font("Times-Bold")
    .fontSize(11)
    .heightOfString(entry.heading || " ", { width });
  if (entry.subline || entry.check) {
    height += doc.font("Helvetica").fontSize(9).heightOfString("X") + 1;
  }
  if (entry.summary) {
    height +=
      doc
        .font("Times-Roman")
        .fontSize(11)
        .heightOfString(entry.summary, { width, lineGap: 2 }) + 2;
  }
  return height;
}

function drawDivider(doc, margin) {
  const [r, g, b] = hexToRgb(BORDER);
  doc
    .moveTo(margin, doc.y)
    .lineTo(doc.page.width - margin, doc.y)
    .strokeColor(r, g, b)
    .lineWidth(0.5)
    .stroke();
  doc.moveDown(0.5);
}

export default async function handler(req, res) {
  const requestId = req.headers["x-vercel-id"] || randomUUID();
  const startMs = Date.now();
  logRequestStart(req, "export-pdf", requestId);
  applyStandardApiHeaders(req, res, "POST, OPTIONS", "Content-Type");

  if (handleOptionsAndMethod(req, res, "POST")) return;
  if (
    !validateJsonRequest(req, res, {
      requestId,
      endpoint: "export-pdf",
      maxBytes: 200_000,
      logValidationError,
    })
  ) {
    return;
  }

  const { result: rlResult, identity: rlIdentity } =
    await checkRequestRateLimit(req, "export-pdf");
  logRateLimitCheck(requestId, "export-pdf", rlResult, rlIdentity);
  const rlHeaders = rateLimitHeaders(rlResult);
  Object.entries(rlHeaders).forEach(([k, v]) => res.setHeader(k, v));
  if (respondRateLimit(res, rlResult)) return;

  const body = req.body;

  const cacheKey = `cache:export-pdf:${PDF_LAYOUT_VERSION}:${createHash("sha256").update(JSON.stringify(body)).digest("hex")}`;
  if (redis) {
    try {
      const cached = await withRedisTimeout(
        redis.get(cacheKey),
        API_REDIS_TIMEOUT_MS,
      );
      if (cached) {
        const pdfBuffer = Buffer.from(cached, "base64");
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="casedive-analysis.pdf"',
        );
        res.setHeader("Content-Length", pdfBuffer.length);
        logSuccess(
          requestId,
          "export-pdf",
          200,
          Date.now() - startMs,
          rlResult,
          { cached: true, pdfSize: pdfBuffer.length },
        );
        return res.status(200).send(pdfBuffer);
      }
    } catch {
      // Best-effort cache: on a Redis error, carry on without it.
    }
  }

  let {
    scenario,
    summary,
    criminal_code,
    case_law,
    civil_law,
    charter,
    analysis,
    verifications,
  } = body;
  scenario = cleanField(scenario || "").slice(0, 2_000);

  if (
    !summary &&
    !analysis &&
    !criminal_code &&
    !case_law &&
    !civil_law &&
    !charter
  ) {
    logValidationError(
      requestId,
      "export-pdf",
      "Results data is required",
      "data",
    );
    return res.status(400).json({ error: "Results data is required" });
  }

  // Sanitize and cap all text fields before PDF insertion
  summary = cleanField(summary).slice(0, MAX_SUMMARY_LEN);
  analysis = cleanField(analysis).slice(0, MAX_ANALYSIS_LEN);
  if (Array.isArray(criminal_code))
    criminal_code = criminal_code.slice(0, MAX_ARRAY_ITEMS);
  if (Array.isArray(case_law)) case_law = case_law.slice(0, MAX_CASE_LAW_ITEMS);
  if (Array.isArray(civil_law)) civil_law = civil_law.slice(0, MAX_ARRAY_ITEMS);
  if (Array.isArray(charter)) charter = charter.slice(0, MAX_ARRAY_ITEMS);

  const listsAreValid = [criminal_code, case_law, civil_law, charter].every(
    (list) => !Array.isArray(list) || list.every(isExportableItem),
  );
  if (!listsAreValid) {
    logValidationError(requestId, "export-pdf", "Invalid list item", "data");
    return res.status(400).json({ error: "Invalid item in results data" });
  }

  const verifs =
    verifications && typeof verifications === "object" ? verifications : {};
  const dateStr = new Date().toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Build PDF in memory. Pages are buffered so the footer can go on each one.
  const chunks = [];
  const doc = new PDFDocument({
    size: "LETTER",
    bufferPages: true,
    margins: {
      top: MARGIN,
      bottom: BOTTOM_MARGIN,
      left: MARGIN,
      right: MARGIN,
    },
    info: {
      Title: `CaseDive — ${DOC_TITLE}`,
      Author: "casedive.ca",
      Subject: "Canadian Legal Research",
    },
  });

  doc.on("data", (chunk) => chunks.push(chunk));

  const margin = MARGIN;
  const pageWidth = doc.page.width - margin * 2;
  const [tr, tg, tb] = hexToRgb(TEXT);
  const [sr, sg, sb] = hexToRgb(TEXT_SECONDARY);
  const [ar, ag, ab] = hexToRgb(ACCENT);
  const bottomLimit = () => doc.page.height - doc.page.margins.bottom;
  // Start a new page unless `height` fits on this one.
  const ensureSpace = (height) => {
    if (doc.y + height > bottomLimit()) doc.addPage();
  };
  const labelHeight = () =>
    doc.font("Helvetica-Bold").fontSize(9).heightOfString("X") + 12;

  const sectionLabel = (text) => {
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(sr, sg, sb)
      .text(text, margin, doc.y);
    doc.moveDown(0.4);
  };

  const bodyText = (text, size = 12) =>
    doc
      .font("Times-Roman")
      .fontSize(size)
      .fillColor(tr, tg, tb)
      .text(text, margin, doc.y, { width: pageWidth, lineGap: 3 });

  // ── Header ─────────────────────────────────────────────────────────────────
  doc
    .font("Times-Bold")
    .fontSize(20)
    .fillColor(tr, tg, tb)
    .text("casedive.ca", margin, MARGIN, { continued: true })
    .font("Times-Roman")
    .fillColor(sr, sg, sb)
    .text(`  —  ${DOC_TITLE}`, { continued: false });

  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(sr, sg, sb)
    .text(dateStr, margin, doc.y + 4);

  doc.moveDown(0.8);
  drawDivider(doc, margin);

  // ── User Scenario ──────────────────────────────────────────────────────────
  if (scenario) {
    sectionLabel("Scenario");
    bodyText(scenario);
    doc.moveDown(1);
    drawDivider(doc, margin);
  }

  // ── Scenario Summary ───────────────────────────────────────────────────────
  if (summary) {
    sectionLabel("Scenario summary");
    bodyText(summary);
    doc.moveDown(1);
  }

  // ── Law Sections ───────────────────────────────────────────────────────────
  const sectionData = { criminal_code, case_law, civil_law, charter };

  for (const { key } of orderedSections(sectionData)) {
    const label = SECTION_LABELS[key];
    const items = sectionData[key];
    if (!Array.isArray(items) || items.length === 0) continue;

    const entries = items.map((item) => pdfEntry(item, key, verifs));
    // Keep the section's label with its first entry.
    ensureSpace(labelHeight() + entryHeight(doc, entries[0], pageWidth));
    drawDivider(doc, margin);
    sectionLabel(label);
    doc.moveDown(0.2);

    for (const entry of entries) {
      const pageBefore = doc.bufferedPageRange().count;
      ensureSpace(entryHeight(doc, entry, pageWidth));
      // A section that runs onto a new page says so at the top.
      if (doc.bufferedPageRange().count !== pageBefore) {
        sectionLabel(`${label} (continued)`);
        doc.moveDown(0.2);
      }

      // Heading: the case name, or the citation when there is none
      doc
        .font("Times-Bold")
        .fontSize(11)
        .fillColor(tr, tg, tb)
        .text(entry.heading, margin, doc.y, { width: pageWidth });

      // Citation under a case name, with the CanLII check beside it
      if (entry.subline || entry.check) {
        doc.font("Helvetica").fontSize(9).fillColor(sr, sg, sb);
        doc.text(entry.subline, margin, doc.y + 1, {
          width: pageWidth,
          continued: Boolean(entry.check),
        });
        if (entry.check) {
          if (entry.check.ok) doc.fillColor(ar, ag, ab);
          doc.text(`${entry.subline ? "  ·  " : ""}${entry.check.text}`, {
            continued: false,
          });
        }
      }

      if (entry.summary) {
        doc
          .font("Times-Roman")
          .fontSize(11)
          .fillColor(tr, tg, tb)
          .text(entry.summary, margin, doc.y + 2, {
            width: pageWidth,
            lineGap: 2,
          });
      }

      doc.moveDown(0.8);
    }
  }

  // ── Legal Analysis ─────────────────────────────────────────────────────────
  // One point per paragraph, as on the page, with the accent bar beside all of
  // them. Each paragraph draws its own piece of the bar so it follows page breaks.
  const analysisLines = analysis
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (analysisLines.length > 0) {
    const paraOptions = { width: pageWidth - 14, lineGap: 3 };
    const paraFont = (line) =>
      line.startsWith("Right now:") ? "Times-Bold" : "Times-Roman";
    const paraHeight = (line) =>
      doc.font(paraFont(line)).fontSize(12).heightOfString(line, paraOptions);
    const PARA_GAP = 8;

    ensureSpace(labelHeight() + paraHeight(analysisLines[0]) + 20);
    drawDivider(doc, margin);
    sectionLabel("Legal analysis");
    doc.moveDown(0.2);

    analysisLines.forEach((line, i) => {
      const height = paraHeight(line);
      const pageBefore = doc.bufferedPageRange().count;
      ensureSpace(height);
      const newPage = doc.bufferedPageRange().count !== pageBefore;
      // Close the gap to the paragraph above, unless this one starts a page.
      const barTop = i === 0 || newPage ? doc.y : doc.y - PARA_GAP;
      doc
        .font(paraFont(line))
        .fontSize(12)
        .fillColor(tr, tg, tb)
        .text(line, margin + 14, doc.y, paraOptions);
      doc
        .rect(margin, barTop, 2, doc.y - barTop)
        .fillColor(ar, ag, ab)
        .fill();
      doc.y += PARA_GAP;
    });

    doc.moveDown(0.6);
  }

  // ── Footer on every page ───────────────────────────────────────────────────
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    // Writing inside the bottom margin would otherwise start a new page.
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    const footerY = doc.page.height - bottom + 20;
    const [br, bg, bb] = hexToRgb(BORDER);
    doc
      .moveTo(margin, footerY - 8)
      .lineTo(doc.page.width - margin, footerY - 8)
      .strokeColor(br, bg, bb)
      .lineWidth(0.5)
      .stroke();
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(sr, sg, sb)
      .text(FOOTER_TEXT, margin, footerY, {
        width: pageWidth,
        align: "left",
        lineBreak: false,
      });
    if (count > 1) {
      doc.text(`Page ${i - start + 1} of ${count}`, margin, footerY, {
        width: pageWidth,
        align: "right",
        lineBreak: false,
      });
    }
    doc.page.margins.bottom = bottom;
  }

  doc.end();

  await new Promise((resolve) => doc.once("end", resolve));

  const pdfBuffer = Buffer.concat(chunks);

  if (redis) {
    try {
      await withRedisTimeout(
        redis.setex(cacheKey, 7 * 24 * 60 * 60, pdfBuffer.toString("base64")),
        API_REDIS_TIMEOUT_MS,
      );
    } catch {
      // Best-effort cache: on a Redis error, carry on without it.
    }
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="casedive-analysis.pdf"',
  );
  res.setHeader("Content-Length", pdfBuffer.length);

  logSuccess(requestId, "export-pdf", 200, Date.now() - startMs, rlResult, {
    pdfSize: pdfBuffer.length,
  });
  return res.status(200).send(pdfBuffer);
}
