// Reads an /api/analyze reply. The endpoint streams new answers one section at
// a time (api/_answerStream.js) and sends cached answers and errors as JSON.

const STREAM_TYPE = "application/x-ndjson";

export const ANALYZE_ACCEPT = `${STREAM_TYPE}, application/json`;

// The server gives up at 60 seconds. A phone that changes networks can leave a
// connection that neither ends nor fails.
export const ANALYZE_TIMEOUT_MS = 65_000;

const DROPPED =
  "The connection dropped before the answer was finished. Please try again.";

/**
 * Resolves with the finished result. While a streamed answer is being written,
 * onPartial gets everything received so far, with a new object each time.
 * @param {Response} response a successful reply
 * @param {(partial: object) => void} onPartial
 */
export async function readAnalyzeResponse(response, onPartial) {
  const type = response.headers.get("content-type") || "";
  if (!type.includes(STREAM_TYPE)) return response.json();

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let partial = {};

  for (;;) {
    let chunk;
    try {
      chunk = await reader.read();
    } catch {
      throw new Error(DROPPED);
    }
    buffer += decoder.decode(chunk.value, { stream: !chunk.done });
    const lines = buffer.split("\n");
    buffer = lines.pop();

    let changed = false;
    for (const line of lines) {
      if (!line) continue;
      const event = JSON.parse(line);
      if (event.type === "error") throw new Error(event.error);
      if (event.type === "done") return event.result;
      if (event.type === "section") {
        partial = {
          ...partial,
          [event.key]: event.value,
          meta: { requestId: event.requestId },
        };
        changed = true;
      }
    }
    if (chunk.done) throw new Error(DROPPED);
    if (changed) onPartial(partial);
  }
}
