// Sends an /api/analyze answer to the browser as it is written.
//
// The model writes one JSON object. Each top-level key ("section") goes out as
// soon as it is complete, so cards show seconds before the answer is finished.
// The last line is the full result, the same object a JSON reply carries, and
// the browser replaces everything with it. One JSON object per line:
//
//   {"type":"section","requestId":"…","key":"criminal_code","value":[…]}
//   {"type":"done","result":{…}}      or      {"type":"error","error":"…"}

export const STREAM_CONTENT_TYPE = "application/x-ndjson";

// What may be shown early, and the shape the page needs. case_law is left out
// on purpose: those are the model's own citations, and only cases that
// retrieval has checked may be shown.
const LIST = (v) => Array.isArray(v);
const TEXT = (v) => typeof v === "string";
const EARLY_SECTIONS = {
  summary: TEXT,
  criminal_code: LIST,
  civil_law: LIST,
  charter: LIST,
  analysis: TEXT,
  suggestions: LIST,
};

/**
 * Finds complete top-level keys in a JSON object that arrives in pieces.
 * Returns push(text). It goes quiet for good at the first thing it can't read,
 * because the finished text is parsed separately and is what counts.
 * @param {(key: string, value: unknown) => void} onSection
 */
export function createSectionReader(onSection) {
  let text = "";
  let pos = 0; // next character to look at
  let start = -1; // where the current `"key": value` begins
  let depth = 0;
  let inString = false;
  let escaped = false;
  let stopped = false;

  const emit = (end) => {
    const segment = text.slice(start, end);
    if (!segment.trim()) return;
    let entry;
    try {
      [entry] = Object.entries(JSON.parse(`{${segment}}`));
    } catch {
      stopped = true;
      return;
    }
    onSection(entry[0], entry[1]);
  };

  return function push(chunk) {
    if (stopped) return;
    text += chunk;
    if (start === -1) {
      // Only an opening code fence may come before the object. With any other
      // preamble nothing is shown early; the finished text is still parsed.
      const open = text.indexOf("{");
      if (open === -1) return;
      if (!/^\s*(?:```(?:json)?\s*)?$/.test(text.slice(0, open))) {
        stopped = true;
        return;
      }
      start = open + 1;
      pos = start;
      depth = 1;
    }
    for (; pos < text.length && !stopped; pos++) {
      const c = text[pos];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === "{" || c === "[") depth++;
      else if (c === "}" || c === "]") {
        depth--;
        if (depth === 0) {
          emit(pos);
          stopped = true;
        }
      } else if (c === "," && depth === 1) {
        emit(pos);
        start = pos + 1;
      }
    }
  };
}

/**
 * One way to answer, whether or not the browser asked for a stream. Streaming
 * starts with the first section, so a cached answer or an early failure is
 * still a plain JSON reply with its own status code.
 */
export function createResponder(req, res, requestId) {
  const accepts = String(req.headers.accept || "").includes(
    STREAM_CONTENT_TYPE,
  );
  let started = false;

  // The reader may have closed the tab. The answer is still finished and cached.
  const write = (event) => {
    if (res.destroyed || res.writableEnded) return;
    res.write(`${JSON.stringify(event)}\n`);
  };

  return {
    accepts,
    get started() {
      return started;
    },
    section(key, value) {
      if (!accepts || !EARLY_SECTIONS[key]?.(value)) return;
      if (!started) {
        started = true;
        res.setHeader("Content-Type", `${STREAM_CONTENT_TYPE}; charset=utf-8`);
        // A proxy that compresses or buffers would hold the sections back.
        res.setHeader("Cache-Control", "no-store, no-transform");
        res.setHeader("X-Accel-Buffering", "no");
        res.status(200);
      }
      write({ type: "section", requestId, key, value });
    },
    send(status, body) {
      if (!started) return res.status(status).json(body);
      write(
        status === 200
          ? { type: "done", result: body }
          : { type: "error", error: body.error },
      );
      return res.end();
    },
  };
}
