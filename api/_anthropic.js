// api/_anthropic.js
// One Messages API call. Server-side only: the key must never reach the browser.
import {
  ANALYZE_MAX_TOKENS,
  ANTHROPIC_MESSAGES_URL,
  ANTHROPIC_MODEL_ID,
} from "./_constants.js";

function apiError(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// An error partway through a stream arrives as an event, after a 200.
const STREAM_ERROR_STATUS = { rate_limit_error: 429, overloaded_error: 529 };

/**
 * Read a streamed reply into the fields callAnthropic returns, passing each
 * piece of answer text to onText. Thinking is not text, so it is never passed.
 */
async function readStream(response, onText) {
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let stopReason = null;
  let outputTokens = null;
  let finished = false;

  const handle = (line) => {
    if (!line.startsWith("data:")) return;
    const event = JSON.parse(line.slice(5));
    if (event.type === "content_block_delta") {
      if (event.delta?.type !== "text_delta") return;
      text += event.delta.text;
      onText(event.delta.text);
    } else if (event.type === "message_delta") {
      stopReason = event.delta?.stop_reason ?? stopReason;
      outputTokens = event.usage?.output_tokens ?? outputTokens;
    } else if (event.type === "message_stop") {
      finished = true;
    } else if (event.type === "error") {
      throw apiError(
        event.error?.message || "Anthropic API stream error",
        STREAM_ERROR_STATUS[event.error?.type] || 500,
      );
    }
  };

  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    lines.forEach(handle);
  }
  if (!finished) throw apiError("Anthropic API stream ended early", 502);
  return { text, stopReason, outputTokens };
}

/**
 * @param {{ onText?: (piece: string) => void }} options Pass onText to stream
 *   the reply. What is returned is the same either way.
 */
export async function callAnthropic({
  messages,
  system,
  apiKey,
  timeoutMs,
  model = ANTHROPIC_MODEL_ID,
  maxTokens = ANALYZE_MAX_TOKENS,
  effort = null,
  onText = null,
}) {
  const response = await fetch(ANTHROPIC_MESSAGES_URL, {
    // Covers reading the reply too, so a stream that stalls is cut off.
    signal: AbortSignal.timeout(timeoutMs),
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      ...(onText ? { stream: true } : {}),
      ...(effort ? { output_config: { effort } } : {}),
      system: [
        { type: "text", text: system, cache_control: { type: "ephemeral" } },
      ],
      messages,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw apiError(
      errData.error?.message || `Anthropic API error: ${response.status}`,
      response.status,
    );
  }

  let reply;
  if (onText) {
    reply = await readStream(response, onText);
  } else {
    const data = await response.json();
    reply = {
      text: data.content?.map((b) => b.text || "").join("") || "",
      stopReason: data.stop_reason ?? null,
      outputTokens: data.usage?.output_tokens ?? null,
    };
  }
  return {
    ...reply,
    // "max_tokens" means the JSON was cut off, so a retry is likely to fail too.
    text: reply.text.replace(/```json|```/g, "").trim(),
  };
}
