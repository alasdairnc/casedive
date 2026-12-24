// api/_anthropic.js
// One Messages API call. Server-side only: the key must never reach the browser.
import {
  ANALYZE_MAX_TOKENS,
  ANTHROPIC_MESSAGES_URL,
  ANTHROPIC_MODEL_ID,
} from "./_constants.js";

export async function callAnthropic({
  messages,
  system,
  apiKey,
  timeoutMs,
  model = ANTHROPIC_MODEL_ID,
  maxTokens = ANALYZE_MAX_TOKENS,
  effort = null,
}) {
  const response = await fetch(ANTHROPIC_MESSAGES_URL, {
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
      ...(effort ? { output_config: { effort } } : {}),
      system: [
        { type: "text", text: system, cache_control: { type: "ephemeral" } },
      ],
      messages,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    const err = new Error(
      errData.error?.message || `Anthropic API error: ${response.status}`,
    );
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const text = data.content?.map((b) => b.text || "").join("") || "";
  return {
    text: text.replace(/```json|```/g, "").trim(),
    // "max_tokens" means the JSON was cut off, so a retry is likely to fail too.
    stopReason: data.stop_reason ?? null,
    outputTokens: data.usage?.output_tokens ?? null,
  };
}
