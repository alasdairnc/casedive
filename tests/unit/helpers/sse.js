// A streamed Messages API reply, cut into small pieces that ignore line and
// character boundaries, the way a network does.
export function sseBody(events, size = 7) {
  const bytes = new TextEncoder().encode(
    events
      .map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`)
      .join(""),
  );
  return new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += size) {
        controller.enqueue(bytes.slice(i, i + size));
      }
      controller.close();
    },
  });
}

export function replyEvents(text, stopReason = "end_turn") {
  const pieces = text.match(/[\s\S]{1,11}/g) || [];
  return [
    { type: "message_start", message: { id: "msg_1" } },
    { type: "content_block_start", index: 0, content_block: { type: "text" } },
    { type: "ping" },
    ...pieces.map((piece) => ({
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text: piece },
    })),
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason: stopReason },
      usage: { output_tokens: 42 },
    },
    { type: "message_stop" },
  ];
}
